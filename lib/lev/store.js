// Per-session settings store (MongoDB, cached in memory)
let db = null;
const cache = new Map();
const loaded = new Set();
const COL = 'plugin_data';

export async function initStore(database, session) {
    db = database;
    if (!db || loaded.has(session)) return;
    const docs = await db.collection(COL).find({ session }).toArray();
    for (const d of docs) cache.set(d._id, d.value);
    loaded.add(session);
}
const k = (session, ns) => `${session}|${ns}`;
export const get = (session, ns, def) => {
    const v = cache.get(k(session, ns));
    return v === undefined ? structuredClone(def) : structuredClone(v);
};
export async function set(session, ns, value) {
    cache.set(k(session, ns), value);
    if (db) await db.collection(COL).updateOne({ _id: k(session, ns) }, { $set: { session, value } }, { upsert: true }).catch((e) => console.error('store:', e.message));
    return value;
}
export async function del(session, ns) {
    cache.delete(k(session, ns));
    if (db) await db.collection(COL).deleteOne({ _id: k(session, ns) }).catch(() => {});
}
export const update = async (session, ns, def, fn) => { const v = get(session, ns, def); const r = fn(v); await set(session, ns, v); return r; };
export const forget = async (session) => {
    for (const key of cache.keys()) if (key.startsWith(session + '|')) cache.delete(key);
    loaded.delete(session);
    if (db) await db.collection(COL).deleteMany({ session }).catch(() => {});
};
