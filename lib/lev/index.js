// Levanter-compatible handler layer for AHMED-MD
import { readFileSync } from 'node:fs';
import './utils.js';
import { cmd, commands } from '../../command.js';
import config from '../../config.js';
import * as db from './store.js';
import { Message } from './message.js';
import { useSession } from './features.js';
import { jidToNum } from './utils.js';
import { getPrefix, matchPrefix } from '../prefix.js';

export * from './utils.js';
export * from './features.js';
export * from './media.js';
export * from './downloads.js';
export * from './ai.js';
export * from './system.js';
export { ticTacToe, delTicTacToe, isTactacToe, wcg, newVote, participateInVote } from './games.js';
export { Message, forwardOrBroadCast, TEMP_DIR } from './message.js';
// names exported by two modules need an explicit pick
export { c24to12 } from './utils.js';
export { normalizeUrl } from './utils.js';

export const lang = JSON.parse(readFileSync(new URL('./en.json', import.meta.url), 'utf8'));
export const uploadFile = () => { throw new Error('Google Drive is not supported in AHMED-MD yet'); };
export const SPAM_LEVELS = { low: { count: 10, seconds: 8, description: '10 messages in 8s' }, medium: { count: 7, seconds: 7, description: '7 messages in 7s' }, high: { count: 5, seconds: 6, description: '5 messages in 6s' } };
export const VALID_LEVELS = Object.keys(SPAM_LEVELS);
export const VALID_ACTIONS = ['warn', 'delete', 'kick'];

const set = (s) => new Set(s.split(' '));
// anyone may use these (subject to bot MODE)
const PUBLIC = set('help menu list ping alive sticker circle take mp4 mp3 audix play alexa song music ytmp3 yta song3 play3 music3 video vid ytv ytmp4 ytvideo photo rotate reverse cut trim page pdf merge compress bass treble histo vector crop low pitch avec avm black ytv yta yts song video insta tiktok fb twitter reddit pinterest story spotify mediafire apk img movie news weather trt tts fancy gpt dall gemini groq or qr ss fullss upload jid whois exif rmbg poll tictactoe wcg wrg ytdl ytmp3 sketch pencil color cartoon dark enhance skull kiss bokeh wanted look gandm makeup demon bloody zombie horned');
// group admins (and owner)
const ADMIN = set('kick add promote demote invite mute unmute revoke ginfo tag warn antilink antiword antifake welcome goodbye pdm filter stop antispam amute aunmute msgs reset inactive dlt vote gstatus');

export const textHandlers = [];
const table = new Map();

export function bot(opts, fn) {
    if (opts.on) { textHandlers.push({ ...opts, fn }); return; }
    const name = opts.pattern.split(/[ $(?]/)[0].toLowerCase();
    const source = opts.pattern.replace(/\$$/, '');
    const variant = { re: new RegExp(`^${source}$`, 'is'), opts, fn };
    let entry = table.get(name);
    if (!entry) {
        entry = [];
        table.set(name, entry);
        cmd({ pattern: name, desc: opts.desc || '', category: opts.type || 'misc', dontAddCommandList: opts.dontAddCommandList, lev: true }, (conn, mek, _m, ctx) => run(conn, mek, name, ctx));
    }
    // re-installing a plugin replaces the old handler
    const i = entry.findIndex((v) => v.opts.pattern === opts.pattern);
    if (i >= 0) entry[i] = variant; else entry.push(variant);
}

export function ownerOf(conn, ctx) {
    const u = conn.userConfig || {};
    const ids = [config.OWNER_NUMBER, ...[].concat(u.SUDO || [])].map((x) => jidToNum(x));
    return ctx.isMe || ids.includes(ctx.senderNumber);
}
export const contextFor = (conn, message) => {
    const u = conn.userConfig || {};
    const vars = db.get(message.id, 'vars', {});
    const afk = db.get(message.id, 'afk', {});
    const list = commands.filter((c) => c.pattern).map((c) => ({ name: c.pattern, pattern: c.pattern, desc: c.desc, type: c.category || 'misc', dontAddCommandList: c.dontAddCommandList }));
    return {
        ...u, WARN_LIMIT: 3, LANG: 'en', RMBG_KEY: process.env.RMBG_KEY, GEMINI_API_KEY: process.env.GEMINI_API_KEY,
        WARN_MESSAGE: '⚠️ WARNING &mention\nReason: &reason\nRemaining: &remaining/&warn',
        WARN_RESET_MESSAGE: 'Warnings reset for &mention\nRemaining: &remaining/&warn',
        WARN_KICK_MESSAGE: '&mention removed: warning limit reached',
        ...vars, PREFIX: getPrefix(u), p: getPrefix(u), VERSION: u.VERSION || config.VERSION,
        isAfk: !!afk.isAfk, reason: afk.reason, commands: list, pluginsCount: list.length
    };
};

async function run(conn, mek, name, ctx) {
    const session = ctx.sanitizedNumber;
    const message = new Message(conn, mek, { session });
    useSession(session);
    const line = ctx.body.slice((matchPrefix(ctx.body, getPrefix(conn.userConfig)) ?? '').length).trim();
    const text = name + line.slice(name.length);
    for (const v of table.get(name)) {
        const m = text.match(v.re);
        if (!m) continue;
        if (db.get(session, 'tog', {})[name]) return;
        const owner = ownerOf(conn, ctx);
        const allowed = owner || v.opts.fromMe === false
            || (v.opts.fromMe !== true && (PUBLIC.has(name) || (ADMIN.has(name) && ctx.isGroup && ctx.isAdmins)))
            || (ctx.isGroup && db.get(session, `zushi:${ctx.from}`, []).includes(name));
        if (!allowed) return void (await message.send('❌ You are not allowed to use this command.', { quoted: mek }));
        if (v.opts.onlyGroup && !ctx.isGroup) return void (await message.send('❌ This command works only in groups.', { quoted: mek }));
        {
            const send = message.send.bind(message);
            // no ``` boxes; fancy output keeps its fonts
            message.send = (content, options = {}, type = 'text', jid) => send(typeof content === 'string' && content.startsWith('```') && content.endsWith('```') ? content.slice(3, -3) : content, name === 'fancy' ? { ...options, raw: true } : options, type, jid);
        }
        return v.fn(message, (m[1] || '').trim(), contextFor(conn, message));
    }
}
