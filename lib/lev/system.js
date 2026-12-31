// lists, schedules, greetings, gist plugins, heroku/pm2 helpers
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import axios from 'axios';
import { BufferJSON } from '@whiskeysockets/baileys';
import * as db from './store.js';
import { jidToNum, parsedJid, isUrl, getUptime, c24to12 } from './utils.js';
import { forwardOrBroadCast, Message } from './message.js';


const PLUGIN_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../plugins');

// ---- numbered reply lists ----
const lists = new Map();
export function generateList(items, title, jid, participant, session) {
    lists.set(`${session}|${jid}|${jidToNum(participant)}`, { ids: items.map((i) => i.id), at: Date.now() });
    return { type: 'text', message: `${title}\n${items.map((i, n) => `*${n + 1}.* ${i.text}`).join('\n')}\n\nReply with a number` };
}
export function pickFromList(session, jid, participant, text) {
    const key = `${session}|${jid}|${jidToNum(participant)}`;
    const l = lists.get(key);
    if (!l || !/^\d{1,3}$/.test(text) || Date.now() - l.at > 600000) return null;
    const id = l.ids[Number(text) - 1];
    if (id) lists.delete(key);
    return id || null;
}

// ---- schedules (time format: min-hour-day-month) ----
export function validateTime(time) {
    const t = String(time || '').trim();
    const m = t.match(/^(\d{1,2})-(\d{1,2})(?:-(\d{1,2})-(\d{1,2}))?$/);
    return m && +m[1] < 60 && +m[2] < 24 && (!m[3] || (+m[3] >= 1 && +m[3] <= 31 && +m[4] >= 1 && +m[4] <= 12)) ? t : false;
}
export const parseSchedule = (match = '') => ({ jids: parsedJid(match), time: match.match(/(?:^|[,\s])(\d{1,2}-\d{1,2}(?:-\d{1,2}-\d{1,2})?)\s*$/)?.[1] || '', once: !/every/i.test(match) });
export async function nlpSchedule(match = '') {
    const m = match.match(/at\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
    if (!m) return null;
    let h = Number(m[1]);
    if (m[3]) h = (h % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0);
    let time = `${Number(m[2] || 0)}-${h}`;
    if (/tomorrow/i.test(match)) { const d = new Date(Date.now() + 86400000); time += `-${d.getDate()}-${d.getMonth() + 1}`; }
    return { jids: parsedJid(match), time, once: !/every/i.test(match) };
}
const pack = (m) => JSON.stringify({ key: m.reply_message.key, message: m.reply_message.message }, BufferJSON.replacer);
const addItem = (session, item) => db.update(session, 'schedules', [], (l) => { l.push(item); });
export const createSchedule = async (jid, time, message, _x, once, session) => { await addItem(session, { kind: 'msg', jids: [jid], time, once, data: pack(message) }); return time; };
export const createStatusSchedule = async (time, message, jids, session) => { await addItem(session, { kind: 'status', jids, time, once: false, data: pack(message) }); return time; };
const ofKind = (session, kind) => db.get(session, 'schedules', []).filter((s) => s.kind === kind);
export const getScheduleMessage = async (jid, session) => ofKind(session, 'msg').filter((s) => !jid || s.jids[0] === jid).map((s) => ({ jid: s.jids[0], time: s.time }));
export const getScheduleStatus = async (session) => ofKind(session, 'status');
const removeWhere = (session, fn) => db.update(session, 'schedules', [], (l) => { let n = 0; for (let i = l.length - 1; i >= 0; i--) if (fn(l[i])) { l.splice(i, 1); n++; } return n; });
export const delScheduleMessage = (jid, time, session) => removeWhere(session, (s) => s.kind === 'msg' && (jid === 'all' || (s.jids[0] === jid && (!time || s.time === time))));
export const delScheduleStatus = (match, session) => removeWhere(session, (s) => s.kind === 'status' && (match.includes('all') || match.includes(s.time)));
export const deleteScheduleTask = () => {};
export const deleteScheduleStatusTask = () => {};

export async function setMute(jid, type, enabled, session, hour, minute, msg) {
    const cur = db.get(session, `${type}:${jid}`, null);
    if (!cur && hour === undefined) return false;
    await db.set(session, `${type}:${jid}`, { ...cur, enabled, ...(hour !== undefined && { hour: +hour, minute: +minute, msg }) });
    await db.update(session, 'mutechats', [], (l) => { if (!l.includes(jid)) l.push(jid); });
    return true;
}
export const getMute = async (jid, type, session) => db.get(session, `${type}:${jid}`, null);
export const addTask = () => true;

export async function tick(conn, session) {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: process.env.TZ || 'Asia/Karachi' }));
    const [min, hr, day, mon] = [now.getMinutes(), now.getHours(), now.getDate(), now.getMonth() + 1];
    const stamp = `${mon}-${day}-${hr}-${min}`;
    if (db.get(session, 'lastTick', '') === stamp) return;
    await db.set(session, 'lastTick', stamp);
    for (const jid of db.get(session, 'mutechats', [])) {
        for (const type of ['mute', 'unmute']) {
            const t = db.get(session, `${type}:${jid}`, null);
            if (!t?.enabled || t.hour !== hr || t.minute !== min) continue;
            await conn.groupSettingUpdate(jid, type === 'mute' ? 'announcement' : 'not_announcement').catch(() => {});
            if (t.msg && t.msg !== 'null') await conn.sendMessage(jid, { text: t.msg }).catch(() => {});
        }
    }
    const due = (s) => { const [m, h, d, mo] = s.time.split('-').map(Number); return m === min && h === hr && (!d || (d === day && mo === mon)); };
    for (const s of db.get(session, 'schedules', []).filter(due)) {
        try {
            const saved = JSON.parse(s.data, BufferJSON.reviver);
            const fake = { id: session, client: conn, message: saved };
            if (s.kind === 'msg') await forwardOrBroadCast(s.jids[0], fake);
            else {
                const self = new Message(conn, { key: { remoteJid: 'status@broadcast', fromMe: true }, message: { conversation: '' } }, { session });
                await self.setStatus({ reply_message: saved }, s.jids, s.jids.length ? '' : 'contact');
            }
        } catch (e) { console.error('schedule:', e.message); }
        if (s.once) await removeWhere(session, (x) => x.data === s.data && x.time === s.time);
    }
}

// ---- greetings / alive ----
export async function renderGreeting(conn, jid, template, user) {
    const meta = await conn.groupMetadata(jid);
    let text = template.replace(/&mention/g, user ? `@${jidToNum(user)}` : '').replace(/&name/g, meta.subject).replace(/&desc/g, meta.desc || '').replace(/&size/g, meta.participants.length);
    let media = null;
    if (text.includes('&pp')) {
        text = text.replace(/&pp/g, '');
        media = await conn.profilePictureUrl(user || jid, 'image').catch(() => null);
    }
    const link = isUrl(text);
    if (!media && link && /\.(jpe?g|png|mp4)(\?|$)/i.test(link)) { media = link; text = text.replace(link, ''); }
    const mentions = user ? [user] : [];
    if (!media) return { msg: text.trim(), options: { mentions }, type: 'text' };
    const type = /\.mp4/i.test(media) ? 'video' : 'image';
    return { msg: { url: media }, options: { caption: text.trim(), mentions }, type };
}
export const greetingsPreview = (message, type, session) => renderGreeting(message.client, message.jid, db.get(session, `greet:${type}:${message.jid}`, {}).message || '', message.participant);
export async function aliveMessage(match, message) {
    if (match) await db.set(message.id, 'alive', match);
    const msg = (db.get(message.id, 'alive', "I'm here and ready! 🚀\nUptime : #uptime")).replace('#uptime', getUptime());
    return { msg, options: {}, type: 'text' };
}

// ---- gist plugins (owner only) ----
export const parseGistUrls = (text = '') => (String(text).match(/https:\/\/gist\.(github|githubusercontent)\.com\/[^\s,]+/g) || []).map((u) => {
    const url = new URL(u);
    if (url.hostname === 'gist.github.com') { url.hostname = 'gist.githubusercontent.com'; url.pathname = url.pathname.replace(/\/$/, '') + '/raw'; }
    return url.href;
});
export const pluginsList = (code) => [...String(code).matchAll(/pattern:\s*['"`](\w+)/g)].map((m) => m[1]);
export async function installPlugin(file, session) {
    const code = fs.readFileSync(file, 'utf8');
    const { runExternal, isCommonJs } = await import('../external.js');
    if (isCommonJs(code)) return runExternal(code, path.join(PLUGIN_DIR, path.basename(file)));
    fs.mkdirSync(PLUGIN_DIR, { recursive: true });
    const target = path.join(PLUGIN_DIR, `gist-${path.basename(file, '.js')}.mjs`);
    fs.writeFileSync(target, code);
    await import(`${pathToFileURL(target).href}?v=${Date.now()}`);
}
export const getPlugin = async (session, name) => {
    const all = db.get(session, 'gists', {});
    if (name) return { url: all[name] };
    const list = Object.entries(all).map(([n, url]) => ({ name: n, url }));
    return list.length ? list : null;
};
export const setPlugin = async (name, url, session) => db.update(session, 'gists', {}, (v) => { v[name] = url; });
export const delPlugin = async (name, session) => db.update(session, 'gists', {}, (v) => { const had = !!v[name]; delete v[name]; return had; });
export const removePlugin = () => {};
export async function restoreGists(session) {
    for (const [name, url] of Object.entries(db.get(session, 'gists', {}))) {
        try {
            const file = path.join(PLUGIN_DIR, `${session}${name}.js`);
            fs.mkdirSync(PLUGIN_DIR, { recursive: true });
            fs.writeFileSync(file, (await axios.get(url, { responseType: 'text' })).data);
            await installPlugin(file, session);
            fs.unlinkSync(file);
        } catch (e) { console.error(`gist ${name}:`, e.message); }
    }
}

// ---- process control ----
export const restartInstance = () => setTimeout(() => process.kill(process.pid, 'SIGTERM'), 1000);
export const loadBaileys = () => import('@whiskeysockets/baileys');
const unsupported = (what) => () => { throw new Error(`${what} is not supported in AHMED-MD yet`); };
export const isUpdate = unsupported('Auto update (redeploy from GitHub instead)');
export const updateNow = unsupported('Auto update');
export const backupFilesToDrive = unsupported('Google Drive backup'), listDriveFiles = unsupported('Google Drive'), deleteDriveFile = unsupported('Google Drive'), downloadDriveFile = unsupported('Google Drive'), driveUpload = unsupported('Google Drive');
export const initiateUserToken = unsupported('Google login'), validateUserCode = unsupported('Google login'), setGAuthCredentials = unsupported('Google login'), clearGAuth = unsupported('Google login'), refreshUserToken = unsupported('Google login'), setupBackupCron = unsupported('Google backup');
export const addCalendarEvent = unsupported('Google Calendar'), listCalendarEvents = unsupported('Google Calendar'), deleteCalendarEvent = unsupported('Google Calendar');
export const addGoogleTask = unsupported('Google Tasks'), listGoogleTasks = unsupported('Google Tasks'), deleteGoogleTask = unsupported('Google Tasks'), updateGoogleTask = unsupported('Google Tasks'), completeGoogleTask = unsupported('Google Tasks'), getGoogleTaskLists = unsupported('Google Tasks'), setGoogleTaskList = unsupported('Google Tasks'), getGoogleTaskList = unsupported('Google Tasks');
export const startYtLogin = unsupported('ytlogin (set YTDLP_COOKIES instead)'), clearYtCreds = unsupported('ytlogin'), isYtLoggedIn = unsupported('ytlogin (set YTDLP_COOKIES instead)');
export const bing = unsupported('Bing image'), dall3 = unsupported('Bing DALL-E (use .dall with OPENAI_API_KEY)');
export { c24to12 };
