// Many servers can share one database: only ONE server may run a number at a time.
// Heartbeats are batched so the locks cost only a few operations per minute.
import crypto from 'node:crypto';
const INSTANCE = `${process.env.HEROKU_APP_NAME || process.env.SERVER_ID || 'server'}-${crypto.randomUUID()}`;
const COL = 'session_locks';
const LEASE_MS = 180000;

export async function lockNumber(db, number, force = false) {
    const filter = force ? { _id: number } : { _id: number, $or: [{ owner: INSTANCE }, { until: { $lt: Date.now() } }] };
    try {
        await db.collection(COL).updateOne(filter, { $set: { owner: INSTANCE, until: Date.now() + LEASE_MS } }, { upsert: true });
        return true;
    } catch (e) {
        if (e.code === 11000) return false; // another live server holds it
        throw e;
    }
}
// renews all our numbers; returns the ones that moved to another server
export async function heartbeat(db, numbers) {
    if (!numbers.length) return [];
    await db.collection(COL).updateMany({ _id: { $in: numbers }, owner: INSTANCE }, { $set: { until: Date.now() + LEASE_MS } });
    const docs = await db.collection(COL).find({ _id: { $in: numbers } }).toArray();
    return docs.filter((d) => d.owner !== INSTANCE).map((d) => d._id);
}
export async function heldElsewhere(db) {
    const docs = await db.collection(COL).find({}).toArray();
    return new Set(docs.filter((d) => d.owner !== INSTANCE && d.until > Date.now()).map((d) => d._id));
}
export const unlockNumber = (db, number) => db.collection(COL).deleteOne({ _id: number, owner: INSTANCE });
export const unlockAll = (db) => db.collection(COL).deleteMany({ owner: INSTANCE });
