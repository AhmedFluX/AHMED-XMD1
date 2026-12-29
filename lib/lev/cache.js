// recent messages (for .vv, anti-edit, retries) and seen contacts
const messages = new Map();
const seen = new Map();
export function remember(session, mek) {
    if (!mek?.message || !mek.key?.id) return;
    messages.set(`${mek.key.remoteJid}|${mek.key.id}`, mek);
    if (messages.size > 3000) messages.delete(messages.keys().next().value);
    const jid = mek.key.participant || mek.key.remoteJid;
    if (/@(s\.whatsapp\.net|lid)$/.test(jid || '')) {
        if (!seen.has(session)) seen.set(session, new Set());
        seen.get(session).add(jid);
    }
}
export const getMessage = (jid, id) => messages.get(`${jid}|${id}`);
export const contacts = (session) => [...(seen.get(session) || [])];
