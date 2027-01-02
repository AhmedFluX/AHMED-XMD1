// group info is asked for on every message: cache it instead of calling WhatsApp each time
const TTL = 5 * 60 * 1000;
export function cacheGroups(conn) {
    const fetch = conn.groupMetadata.bind(conn);
    const cache = new Map();
    conn.groupMetadata = (jid) => {
        const hit = cache.get(jid);
        if (hit && Date.now() - hit.at < TTL) return hit.value;
        const value = fetch(jid);
        cache.set(jid, { at: Date.now(), value });
        value.catch(() => cache.delete(jid));
        return value;
    };
    const drop = (id) => cache.delete(id);
    conn.ev.on('group-participants.update', (u) => drop(u.id));
    conn.ev.on('groups.update', (list) => list.forEach((g) => drop(g.id)));
    const change = (name) => { const fn = conn[name]?.bind(conn); if (fn) conn[name] = async (jid, ...a) => { try { return await fn(jid, ...a); } finally { drop(jid); } }; };
    ['groupParticipantsUpdate', 'groupSettingUpdate', 'groupUpdateSubject', 'groupUpdateDescription'].forEach(change);
}

// Baileys holds messages back while it syncs what arrived offline; release them every second
export function fastStart(conn) {
    let timer;
    conn.ev.on('connection.update', ({ connection }) => {
        if (connection === 'close') clearInterval(timer);
        if (connection !== 'open') return;
        let left = 180;
        clearInterval(timer);
        timer = setInterval(() => { conn.ev.flush?.(); if (--left <= 0) clearInterval(timer); }, 1000);
    });
}
