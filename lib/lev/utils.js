import os from 'node:os';

if (!String.prototype.format) {
    Object.defineProperty(String.prototype, 'format', {
        value: function (...args) { return this.replace(/\{(\d+)\}/g, (m, i) => (args[i] !== undefined ? args[i] : m)); }
    });
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const jidToNum = (jid = '') => String(jid).split('@')[0].split(':')[0];
export const isGroup = (jid = '') => String(jid).endsWith('@g.us');
export const isUser = (jid = '') => /@(s\.whatsapp\.net|lid)$/.test(String(jid));
export const parsedJid = (text = '') => String(text).match(/[0-9]+(-[0-9]+)?@(g\.us|s\.whatsapp\.net|lid|newsletter)/g) || [];
export const isAdmin = (participants = [], jid = '') => {
    const ids = [].concat(jid).filter(Boolean).map(jidToNum);
    return participants.some((p) => p.admin && [p.id, p.lid, p.phoneNumber].filter(Boolean).some((x) => ids.includes(jidToNum(x))));
};
export const isUrl = (text = '') => String(text || '').match(/https?:\/\/[^\s]+/)?.[0] || false;
export const escapeRegExp = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const addSpace = (i, total) => ' '.repeat(Math.max(0, String(total).length - String(i).length));
export const getFloor = (n) => Math.floor(Number(n));
export const c24to12 = (t = '') => { const [h, m] = String(t).split(':').map(Number); return `${h % 12 || 12}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
export const secondsToHms = (s) => {
    s = Math.floor(Number(s) || 0);
    const parts = [[Math.floor(s / 86400), 'd'], [Math.floor((s % 86400) / 3600), 'h'], [Math.floor((s % 3600) / 60), 'm'], [s % 60, 's']];
    return parts.filter(([v]) => v).map(([v, u]) => v + u).join(' ') || '0s';
};
export const formatDate = (d) => new Date(d).toLocaleString('en-GB', { timeZone: process.env.TZ || 'Asia/Karachi' });
export const formatTime = (ts) => formatDate(Number(ts) * 1000);
export const sortObject = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
export const getCommon = (lists, any) => {
    const count = new Map();
    for (const l of lists) for (const id of new Set(l)) count.set(id, (count.get(id) || 0) + 1);
    return [...count].filter(([, n]) => (any ? n > 1 : n === lists.length)).map(([id]) => id);
};
export const normalizeUrl = (u) => String(u).trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');
export const getNumbers = (match = '') => {
    const clean = String(match).replace(/[^0-9x,]/gi, '').split(',').filter(Boolean);
    const out = [];
    for (const n of clean) {
        const x = (n.match(/x/gi) || []).length;
        if (!x) out.push(n + '@s.whatsapp.net');
        else if (x <= 2) for (let i = 0; i < 10 ** x; i++) { let j = 0; const d = String(i).padStart(x, '0'); out.push(n.replace(/x/gi, () => d[j++]) + '@s.whatsapp.net'); }
    }
    return out;
};

// ---- fonts ----
const upper = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', lower = upper.toLowerCase(), digits = '0123456789';
const range = (a, A, d) => (c) => {
    if (upper.includes(c) && A) return String.fromCodePoint(A + upper.indexOf(c));
    if (lower.includes(c) && a) return String.fromCodePoint(a + lower.indexOf(c));
    if (digits.includes(c) && d) return String.fromCodePoint(d + digits.indexOf(c));
    return c;
};
const small = [...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ'];
const FONTS = {
    mono: range(0x1d68a, 0x1d670, 0x1d7f6),
    bold: range(0x1d5ee, 0x1d5d4, 0x1d7ec),
    italic: range(0x1d622, 0x1d608),
    bolditalic: range(0x1d656, 0x1d63c),
    double: (c) => ({ C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' })[c] || range(0x1d552, 0x1d538, 0x1d7d8)(c),
    gothic: range(0x1d586, 0x1d56c),
    wide: range(0xff41, 0xff21, 0xff10),
    bubble: range(0x24d0, 0x24b6),
    small: (c) => small[lower.indexOf(c.toLowerCase())] || c
};
const names = Object.keys(FONTS);
export const fontType = (m) => names[Number(m) - 1] || (names.includes(String(m).toLowerCase()) ? String(m).toLowerCase() : 'mono');
export const textToStylist = (text = '', type = 'mono') => [...String(text)].map(FONTS[type] || FONTS.mono).join('');
export const stylishTextGen = (text = '') => names.map((n, i) => `${i + 1}. ${textToStylist(text, n)}`).join('\n');

export const getUptime = () => secondsToHms(process.uptime());
export const getRam = () => `${Math.round(process.memoryUsage().rss / 1048576)}MB / ${Math.round(os.totalmem() / 1048576)}MB`;
export const getDate = () => { const d = new Date(new Date().toLocaleString('en-US', { timeZone: process.env.TZ || 'Asia/Karachi' })); return [d, d.toLocaleTimeString('en-US')]; };
export const getPlatform = () => (process.env.DYNO ? 'Heroku' : os.platform());
