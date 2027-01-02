// MongoDB auth state with a memory cache. Messages never wait for the database:
// keys are written in batches every few seconds and on shutdown.
import { BufferJSON, initAuthCreds, proto } from '@whiskeysockets/baileys';

const AUTH = 'whatsapp_auth';
const FLUSH_MS = Number(process.env.AUTH_FLUSH_MS || 5000);
const sessions = new Map(); // number -> { col, cache, dirty, timer }

const encode = (v) => JSON.stringify(v, BufferJSON.replacer);
const decode = (s) => JSON.parse(s, BufferJSON.reviver);

async function flushOne(number) {
    const s = sessions.get(number);
    if (!s) return;
    clearTimeout(s.timer); s.timer = null;
    await s.writing;
    const keys = [...s.dirty];
    s.dirty.clear();
    if (!keys.length) return;
    const ops = keys.map((key) => {
        const value = s.cache.get(key);
        const filter = { number, key };
        return value
            ? { updateOne: { filter, update: { $set: { value: encode(value), updatedAt: new Date() } }, upsert: true } }
            : { deleteOne: { filter } };
    });
    s.writing = s.col.bulkWrite(ops, { ordered: false }).catch((e) => {
        console.error(`auth save ${number}:`, e.message);
        keys.forEach((k) => s.dirty.add(k)); // try again later
        schedule(number);
    });
    await s.writing;
}
function schedule(number) {
    const s = sessions.get(number);
    if (s && !s.timer) s.timer = setTimeout(() => flushOne(number), FLUSH_MS);
}
export const flushAuth = () => Promise.allSettled([...sessions.keys()].map(flushOne));
// another server owns the number now: forget without writing
export function dropAuth(number) { clearTimeout(sessions.get(number)?.timer); sessions.delete(number); }

export async function useMongoAuthState(db, number, legacyCollection) {
    let s = sessions.get(number);
    if (!s) {
        const col = db.collection(AUTH);
        await col.createIndex({ number: 1, key: 1 }, { unique: true }).catch(() => {});
        s = { col, cache: new Map(), dirty: new Set(), timer: null, writing: null };
        const saved = await col.findOne({ number, key: 'creds' });
        if (saved) s.cache.set('creds', decode(saved.value));
        else {
            const old = await db.collection(legacyCollection).findOne({ number });
            if (!old?.sessionData) await col.deleteMany({ number }); // stale keys would break decryption
            s.cache.set('creds', old?.sessionData ? decode(JSON.stringify(old.sessionData)) : initAuthCreds());
            if (old?.sessionData) s.dirty.add('creds');
        }
        // load every key at once so the first messages do not wait on the database
        for (const d of await col.find({ number }).toArray()) if (!s.cache.has(d.key)) s.cache.set(d.key, decode(d.value));
        sessions.set(number, s);
        schedule(number);
    }
    const creds = s.cache.get('creds');
    return {
        state: {
            creds,
            keys: {
                get: async (type, ids) => {
                    const missing = ids.map((id) => `${type}-${id}`).filter((k) => !s.cache.has(k));
                    if (missing.length) {
                        const docs = await s.col.find({ number, key: { $in: missing } }).toArray();
                        for (const d of docs) if (!s.cache.has(d.key)) s.cache.set(d.key, decode(d.value));
                        for (const k of missing) if (!s.cache.has(k)) s.cache.set(k, null);
                    }
                    const out = {};
                    for (const id of ids) {
                        let v = s.cache.get(`${type}-${id}`);
                        if (!v) continue;
                        if (type === 'app-state-sync-key') v = proto.Message.AppStateSyncKeyData.fromObject(v);
                        out[id] = v;
                    }
                    return out;
                },
                set: async (data) => {
                    for (const type in data) for (const id in data[type]) {
                        s.cache.set(`${type}-${id}`, data[type][id] || null);
                        s.dirty.add(`${type}-${id}`);
                    }
                    schedule(number);
                }
            }
        },
        saveCreds: async () => { s.dirty.add('creds'); schedule(number); }
    };
}
export const deleteAuth = (db, number) => { dropAuth(number); return db.collection(AUTH).deleteMany({ number }); };
export const deleteAllAuth = (db) => { for (const n of sessions.keys()) dropAuth(n); return db.collection(AUTH).deleteMany({}); };
