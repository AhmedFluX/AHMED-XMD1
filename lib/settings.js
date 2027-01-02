// settings shared by every server (kept in the database)
let db = null;
const cache = new Map();
export async function loadSettings(database) {
    db = database;
    for (const d of await db.collection('bot_settings').find({}).toArray()) cache.set(d._id, d.value);
}
setInterval(() => db && loadSettings(db).catch(() => {}), 5 * 60 * 1000).unref();
export const getSetting = (k) => cache.get(k);
export async function setSetting(k, value) {
    cache.set(k, value);
    if (db) await db.collection('bot_settings').updateOne({ _id: k }, { $set: { value } }, { upsert: true });
}
