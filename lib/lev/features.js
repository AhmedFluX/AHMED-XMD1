// State functions used by the plugins
import * as db from './store.js';
import { normalizeUrl, jidToNum, parsedJid } from './utils.js';

const patch = (s, ns, def, data) => db.update(s, ns, def, (v) => Object.assign(v, data));
const csv = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

// variables
export const getVars = async (id) => db.get(id, 'vars', {});
export const setVar = async (obj, id) => patch(id, 'vars', {}, obj);
export const delVar = async (key, id) => db.update(id, 'vars', {}, (v) => { delete v[key]; });

// warnings
export async function setWarn(user, jid, id, limit, step = 1) {
    return db.update(id, 'warn', {}, (w) => {
        const key = `${jid}|${user}`;
        w[key] = step < 0 ? 0 : (w[key] || 0) + 1;
        return w[key];
    });
}
export const deleteWarn = async (user, jid, id) => db.update(id, 'warn', {}, (w) => { delete w[`${jid}|${user}`]; });

// antilink
const AL = { enabled: false, action: 'null', allowedUrls: '' };
export const getAntiLink = async (jid, id) => db.get(id, `antilink:${jid}`, AL);
export const setAntiLink = async (jid, value, id) => patch(id, `antilink:${jid}`, AL, typeof value === 'boolean' ? { enabled: value } : { action: value });
export const setAllowedUrl = async (jid, allowedUrls, id) => patch(id, `antilink:${jid}`, AL, { allowedUrls });

// antiword
const AW = { enabled: false, action: 'null', words: '' };
export const getWord = async (jid, id) => db.get(id, `antiword:${jid}`, AW);
export const setWord = async (jid, value, id) => patch(id, `antiword:${jid}`, AW, typeof value === 'boolean' ? { enabled: value } : value === '' ? { words: '' } : { action: value });
export const addWord = async (jid, words, id) => db.update(id, `antiword:${jid}`, AW, (v) => { v.words = [...new Set([...csv(v.words), ...csv(words)])].join(','); });
export const removeWord = async (jid, words, id) => db.update(id, `antiword:${jid}`, AW, (v) => { const rm = csv(words); v.words = csv(v.words).filter((w) => !rm.includes(w)).join(','); });

// antifake
const AF = { enabled: false, code: '' };
export const getFake = async (jid, id) => db.get(id, `antifake:${jid}`, AF);
export const setFake = async (jid, enabled, code, id) => patch(id, `antifake:${jid}`, AF, code === undefined ? { enabled } : { enabled, code });
export const addCode = async (jid, codes, id) => db.update(id, `antifake:${jid}`, AF, (v) => { v.code = [...new Set([...csv(v.code), ...csv([].concat(codes).join(','))])].join(','); });
export const removeCode = async (jid, codes, id) => db.update(id, `antifake:${jid}`, AF, (v) => { const rm = csv([].concat(codes).join(',')); v.code = csv(v.code).filter((c) => !rm.includes(c)).join(','); });

// anti group-mention / anti group-status
const GM = { enabled: false, action: 'delete', filter: '' };
export const setGroupMention = async (data, id) => patch(id, 'antigm', GM, data);
export const getGroupMention = (id) => db.get(id, 'antigm', GM);
export const getAntiGstatus = async (id) => {
    const v = db.get(id, 'antigstatus', { enabled: false, filter: '' });
    return { ...v, jids: parsedJid(v.filter) };
};
export const setAntiGstatus = async (data, id) => patch(id, 'antigstatus', { enabled: false, filter: '' }, data);
export const addAntiGstatusFilter = async (jid, id) => db.update(id, 'antigstatus', { enabled: false, filter: '' }, (v) => { v.filter = [...new Set([...parsedJid(v.filter), ...parsedJid(jid)])].join(','); });
export const removeAntiGstatusFilter = async (jid, id) => db.update(id, 'antigstatus', { enabled: false, filter: '' }, (v) => { const rm = parsedJid(jid); v.filter = parsedJid(v.filter).filter((j) => !rm.includes(j)).join(','); });

// view once
const VV = { mode: 'off', dest: '', scope: null, only: [], ignore: [] };
export const getAntiVv = async (id) => db.get(id, 'antivv', VV);
export const setAntiVv = async (data, id) => patch(id, 'antivv', VV, data);

// anti spam
export const getSpam = async (jid, id) => db.get(id, `spam:${jid}`, { enabled: false, level: 'medium', action: 'kick' });
export const setSpam = async (jid, enabled, level, action, id) => patch(id, `spam:${jid}`, { level: 'medium', action: 'kick' }, { enabled, ...(level && { level }), ...(action && { action }) });
export const setAntiSpamLevel = async (jid, level, id) => patch(id, `spam:${jid}`, {}, { enabled: true, level });
export const setAntiSpamAction = async (jid, action, id) => patch(id, `spam:${jid}`, {}, { enabled: true, action });

export const setPdm = async (jid, value, id) => db.set(id, `pdm:${jid}`, value === 'on');
export const setAfk = async (isAfk, reason, since, participant, id) => db.set(id, 'afk', { isAfk, reason, since, participant });

// filters
export const getFilter = async (jid, id) => db.get(id, `filter:${jid}`, []);
export const setFilter = async (jid, pattern, text, status, id) => db.update(id, `filter:${jid}`, [], (list) => {
    const i = list.findIndex((f) => f.pattern === pattern);
    if (i >= 0) list[i] = { pattern, text }; else list.push({ pattern, text });
});
export async function deleteFilter(jid, pattern, id) {
    const list = db.get(id, `filter:${jid}`, []);
    const next = list.filter((f) => f.pattern !== pattern);
    await db.set(id, `filter:${jid}`, next);
    return next.length !== list.length;
}

// welcome / goodbye
export const getMessage = async (jid, type, id) => db.get(id, `greet:${type}:${jid}`, null);
export const setMessage = async (jid, type, message, enabled, id) => db.set(id, `greet:${type}:${jid}`, { message, enabled });
export const enableGreetings = async (jid, type, value, id) => patch(id, `greet:${type}:${jid}`, {}, { enabled: value === 'on' || value === true });
export const deleteMessage = async (jid, type, id) => db.del(id, `greet:${type}:${jid}`);
export const clearGreetings = () => {};

// mention reply
export const getMention = async (id) => db.get(id, 'mention', { enabled: false, message: '' });
export const mentionMessage = async (id) => db.get(id, 'mention', {}).message || '';
export const enableMention = async (value, id) => patch(id, 'mention', {}, typeof value === 'boolean' ? { enabled: value } : { message: value, enabled: true });
export const clearFiles = () => {};

// lydia chat bot
export const setLydia = async (jid, on, user, id) => db.set(id, `lydia:${jid}:${user || ''}`, on);

// sticker commands & toggles
const stickerKey = (m) => {
    const sha = m?.message?.stickerMessage?.fileSha256 || m?.message?.message?.stickerMessage?.fileSha256;
    return sha ? Buffer.from(sha).toString('base64') : null;
};
export const setCmd = async (name, reply, id) => { const k = stickerKey(reply); if (!k) return 0; await patch(id, 'cmds', {}, { [k]: name }); return 1; };
export const getCmd = async (id) => Object.values(db.get(id, 'cmds', {}));
export const delCmd = async (nameOrReply, id) => db.update(id, 'cmds', {}, (v) => {
    const k = typeof nameOrReply === 'string' ? Object.keys(v).find((x) => v[x] === nameOrReply) : stickerKey(nameOrReply);
    if (!k || !v[k]) return 0;
    delete v[k]; return 1;
});
export const TogCmd = async (cmd, value, id) => db.update(id, 'tog', {}, (v) => { if (value === 'off') v[cmd] = true; else delete v[cmd]; });

// zushi / yami / ope : commands others may use in a chat
export async function zushi(match, jid, id) {
    const names = csv(match.replace(/\s+/g, ','));
    return db.update(id, `zushi:${jid}`, [], (list) => { for (const n of names) if (!list.includes(n)) list.push(n); return [...list]; });
}
export const yami = async (jid, id) => db.get(id, `zushi:${jid}`, []);
export async function ope(jid, match, id) {
    const list = db.get(id, `zushi:${jid}`, []);
    const names = match.trim() === 'all' ? list : csv(match.replace(/\s+/g, ','));
    await db.set(id, `zushi:${jid}`, list.filter((n) => !names.includes(n)));
    return names.filter((n) => list.includes(n));
}

// message statistics
export async function getMsg(jid, user) {
    const all = db.get(jid && currentSession, `msgs:${jid}`, {});
    return user ? all[user] : Object.keys(all).length ? all : null;
}
export const resetMsgs = async (jid, user) => db.update(currentSession, `msgs:${jid}`, {}, (v) => { for (const k of Object.keys(v)) if (!user || k === user) delete v[k]; });
// getMsg/resetMsgs get no session id from the plugin, so the dispatcher sets it
let currentSession = '';
export const useSession = (id) => { currentSession = id; };

export const getJid = async (jid) => jid;
export const getName = async (gid, jid) => db.get(currentSession, `msgs:${gid}`, {})[jid]?.name || jidToNum(jid);

export function parseNewsLetterJId(url = '') {
    const m = String(url).match(/whatsapp\.com\/channel\/([0-9A-Za-z]+)(?:\/(\d+))?/);
    return m ? { channelId: m[1], serverId: m[2] } : null;
}
export { normalizeUrl };

// budget
export const isValidDate = (s) => /^\d{1,2}-\d{1,2}-\d{4}$/.test(String(s).trim());
const day = (s) => { const [d, m, y] = s.trim().split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
export async function setBudget(user, type, amount, remark, kind = 'expense') {
    return db.update(currentSession, `budget:${user}`, [], (list) => {
        list.push({ type: (type || 'other').trim(), amount: Number(amount) || 0, remark: (remark || '').trim(), kind, at: Date.now() });
        return `${type} : ${amount}`;
    });
}
export const delBudget = async (user, type) => db.update(currentSession, `budget:${user}`, [], (list) => {
    for (let i = list.length - 1; i >= 0; i--) if (list[i].type === type.trim()) list.splice(i, 1);
});
export async function summary(user, from, to) {
    const a = from && isValidDate(from) ? day(from) : 0;
    const b = to && isValidDate(to) ? day(to) + 86400000 : Date.now();
    const rows = db.get(currentSession, `budget:${user}`, []).filter((r) => r.at >= a && r.at <= b);
    const total = (k) => rows.filter((r) => r.kind === k).reduce((s, r) => s + r.amount, 0);
    const { default: PDFDocument } = await import('pdfkit');
    const doc = new PDFDocument();
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    const done = new Promise((r) => doc.on('end', r));
    doc.fontSize(18).text('Budget Summary').moveDown().fontSize(11);
    for (const r of rows) doc.text(`${new Date(r.at).toLocaleDateString('en-GB')}  ${r.kind}  ${r.type}: ${r.amount}  ${r.remark}`);
    doc.moveDown().text(`Income: ${total('income')}`).text(`Expense: ${total('expense')}`).text(`Balance: ${total('income') - total('expense')}`);
    doc.end();
    await done;
    return Buffer.concat(chunks);
}
export const nlpBudget = async () => null;
