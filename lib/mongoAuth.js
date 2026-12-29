// MongoDB auth state: creds + ALL signal keys survive dyno restarts
import { BufferJSON, initAuthCreds, proto } from '@whiskeysockets/baileys';

const AUTH = 'whatsapp_auth';
const pending = new Set();
const track = (p) => { pending.add(p); p.finally(() => pending.delete(p)).catch(() => {}); return p; };
export const flushAuth = () => Promise.allSettled([...pending]);

const encode = (v) => JSON.stringify(v, BufferJSON.replacer);
const decode = (s) => JSON.parse(s, BufferJSON.reviver);

export async function useMongoAuthState(db, number, legacyCollection) {
    const col = db.collection(AUTH);
    await col.createIndex({ number: 1, key: 1 }, { unique: true });
    const read = async (key) => { const d = await col.findOne({ number, key }); return d ? decode(d.value) : null; };
    const write = (key, value) => track(col.updateOne({ number, key }, { $set: { value: encode(value), updatedAt: new Date() } }, { upsert: true }));

    let creds = await read('creds');
    if (!creds) {
        // migrate old sessions that only stored creds.json
        const old = await db.collection(legacyCollection).findOne({ number });
        creds = old?.sessionData ? decode(JSON.stringify(old.sessionData)) : initAuthCreds();
        if (old?.sessionData) await write('creds', creds);
    }
    return {
        state: {
            creds,
            keys: {
                get: async (type, ids) => {
                    const out = {};
                    const docs = await col.find({ number, key: { $in: ids.map((id) => `${type}-${id}`) } }).toArray();
                    for (const d of docs) {
                        let v = decode(d.value);
                        if (type === 'app-state-sync-key' && v) v = proto.Message.AppStateSyncKeyData.fromObject(v);
                        out[d.key.slice(type.length + 1)] = v;
                    }
                    return out;
                },
                set: async (data) => {
                    const ops = [];
                    for (const type in data) for (const id in data[type]) {
                        const value = data[type][id];
                        const filter = { number, key: `${type}-${id}` };
                        ops.push(value
                            ? { updateOne: { filter, update: { $set: { value: encode(value), updatedAt: new Date() } }, upsert: true } }
                            : { deleteOne: { filter } });
                    }
                    if (ops.length) await track(col.bulkWrite(ops, { ordered: false }));
                }
            }
        },
        saveCreds: () => write('creds', creds)
    };
}
export const deleteAuth = (db, number) => db.collection(AUTH).deleteMany({ number });
export const deleteAllAuth = (db) => db.collection(AUTH).deleteMany({});
