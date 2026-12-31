// group protection and other background features
import { commands } from '../../command.js';
import config from '../../config.js';
import * as db from './store.js';
import * as cache from './cache.js';
import { Message, unwrap, typeOf, textOf, forwardOrBroadCast } from './message.js';
import { textHandlers, contextFor, SPAM_LEVELS } from './index.js';
import { useSession } from './features.js';
import { getPrefix, matchPrefix } from '../prefix.js';
import { pickFromList, renderGreeting, tick, restoreGists } from './system.js';
import { playTicTacToe, playWordChain, setGameSocket } from './games.js';
import { jidToNum, normalizeUrl, escapeRegExp, isGroup } from './utils.js';

const spam = new Map();
const csv = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
const me = (conn) => jidToNum(conn.user.id) + '@s.whatsapp.net';

async function groupRole(conn, jid, user) {
    const meta = await conn.groupMetadata(jid).catch(() => null);
    const nums = (ids) => ids.filter(Boolean).map(jidToNum);
    const find = (ids) => meta?.participants.find((p) => [p.id, p.lid, p.phoneNumber].some((x) => x && nums(ids).includes(jidToNum(x))));
    return { userAdmin: !!find([user])?.admin, botAdmin: !!find([conn.user.id, conn.user.lid])?.admin };
}
async function punish(conn, mek, action, reason) {
    const jid = mek.key.remoteJid, user = mek.key.participant;
    const role = await groupRole(conn, jid, user);
    if (role.userAdmin || !role.botAdmin) return false;
    await conn.sendMessage(jid, { delete: mek.key }).catch(() => {});
    let text = `🚫 @${jidToNum(user)} ${reason}`;
    let kick = action === 'kick';
    if (action === 'warn') {
        const session = conn.sessionId;
        const limit = Number(db.get(session, 'vars', {}).WARN_LIMIT) || 3;
        const count = await db.update(session, 'warn', {}, (w) => (w[`${jid}|${user}`] = (w[`${jid}|${user}`] || 0) + 1));
        text += ` (${count}/${limit})`;
        kick = count >= limit;
        if (kick) await db.update(session, 'warn', {}, (w) => { delete w[`${jid}|${user}`]; });
    }
    await conn.sendMessage(jid, { text, mentions: [user] }).catch(() => {});
    if (kick) await conn.groupParticipantsUpdate(jid, [user], 'remove').catch(() => {});
    return true;
}

async function moderate(conn, mek, session) {
    const jid = mek.key.remoteJid;
    if (!isGroup(jid) || mek.key.fromMe) return false;
    const raw = mek.message;
    const text = textOf(raw);

    const link = db.get(session, `antilink:${jid}`, null);
    if (link?.enabled) {
        const urls = text.match(/(?:https?:\/\/|www\.)[^\s]+|chat\.whatsapp\.com\/\S+|wa\.me\/\S+/gi) || [];
        const rules = csv(link.allowedUrls).filter((r) => r !== 'null');
        const allow = rules.filter((r) => r[0] !== '!').map(normalizeUrl), deny = rules.filter((r) => r[0] === '!').map((r) => normalizeUrl(r.slice(1)));
        const bad = urls.some((u) => { const n = normalizeUrl(u); if (deny.length) return deny.some((d) => n.startsWith(d)); return !allow.some((a) => n.startsWith(a)); });
        if (bad) return punish(conn, mek, link.action === 'null' ? 'delete' : link.action, 'links are not allowed');
    }
    const word = db.get(session, `antiword:${jid}`, null);
    if (word?.enabled && csv(word.words).some((w) => new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(w)}($|[^\\p{L}\\p{N}])`, 'iu').test(text))) {
        return punish(conn, mek, word.action === 'null' ? 'delete' : word.action, 'that word is not allowed');
    }
    const sp = db.get(session, `spam:${jid}`, null);
    if (sp?.enabled) {
        const lv = SPAM_LEVELS[sp.level] || SPAM_LEVELS.medium;
        const key = `${session}|${jid}|${mek.key.participant}`;
        const times = [...(spam.get(key) || []), Date.now()].filter((t) => Date.now() - t < lv.seconds * 1000);
        spam.set(key, times);
        if (times.length >= lv.count) { spam.delete(key); return punish(conn, mek, sp.action, 'stop spamming'); }
    }
    const gm = db.get(session, 'antigm', null);
    if (gm?.enabled && !String(gm.filter).includes(jid) && (raw.groupStatusMentionMessage || unwrap(raw).groupStatusMentionMessage)) {
        return punish(conn, mek, gm.action, 'group mention in status is not allowed');
    }
    const gs = db.get(session, 'antigstatus', null);
    if (gs?.enabled && !String(gs.filter).includes(jid) && (raw.groupStatusMessageV2 || raw.groupStatusMessage)) {
        return punish(conn, mek, 'delete', 'group status is not allowed');
    }
    return false;
}

// setvar values override bot settings; delvar restores the old value
function applyVars(conn, session) {
    const vars = db.get(session, 'vars', {});
    conn.overridden ||= new Map();
    for (const [k, old] of conn.overridden) if (!(k in vars)) { conn.userConfig[k] = old; conn.overridden.delete(k); }
    for (const [k, v] of Object.entries(vars)) {
        if (!(k in config.DEFAULT_SETTINGS) || k === 'SUDO' || /^ANTI_(DELETE|EDIT)/.test(k)) continue;
        if (!conn.overridden.has(k)) conn.overridden.set(k, conn.userConfig[k]);
        conn.userConfig[k] = v;
    }
}

// delete / edit recovery
function destination(conn, value, chat) {
    const [dest, scope] = String(value || '').split(/\s+/);
    if (!dest || ['off', 'false', 'null'].includes(dest)) return null;
    const g = isGroup(chat);
    if ((scope === 'pm' && g) || (scope === 'gm' && !g) || (scope === 'no-pm' && !g) || (scope === 'no-gm' && g)) return null;
    return dest === 'p' ? me(conn) : dest === 'g' ? chat : dest;
}
async function recover(conn, mek, session) {
    const p = mek.message?.protocolMessage || mek.message?.editedMessage?.message?.protocolMessage;
    if (!p?.key || mek.key.fromMe) return;
    const edited = p.editedMessage;
    if (p.type !== 0 && !edited) return;
    const chat = mek.key.remoteJid;
    const vars = db.get(session, 'vars', {});
    const to = destination(conn, edited ? vars.ANTI_EDIT : vars.ANTI_DELETE, chat);
    const old = cache.getMessage(chat, p.key.id);
    if (!to || !old) return;
    const who = mek.key.participant || chat;
    const head = `${edited ? '✏️ Edited' : '🗑️ Deleted'} message from @${jidToNum(who)}${edited ? `\nNew: ${textOf(edited)}` : ''}`;
    await conn.sendMessage(to, { text: head, mentions: [who] }).catch(() => {});
    await forwardOrBroadCast(to, { client: conn, message: old }).catch(() => {});
}

async function personal(conn, mek, message) {
    const session = message.id;
    const mine = mek.key.fromMe;
    const addressed = !message.isGroup || message.mention.some((j) => [conn.user.id, conn.user.lid].filter(Boolean).map(jidToNum).includes(jidToNum(j)));
    const afk = db.get(session, 'afk', null);
    if (afk?.isAfk && !mine && addressed) {
        await message.send(String(afk.reason).replace('#lastseen', `${Math.floor((Date.now() / 1000 - afk.since) / 60)} min ago`), { quoted: mek });
    }
    const mention = db.get(session, 'mention', null);
    if (mention?.enabled && mention.message && !mine && message.isGroup && addressed) await message.send(mention.message, { quoted: mek });
    const greet = db.get(session, 'vars', {}).PERSONAL_MESSAGE;
    if (greet && greet !== 'null' && !mine && !message.isGroup) {
        const first = await db.update(session, 'greeted', {}, (v) => { const n = !v[message.jid] || Date.now() - v[message.jid] > 86400000; if (n) v[message.jid] = Date.now(); return n; });
        if (first) await message.send(greet);
    }
}

async function count(mek, message) {
    if (!message.isGroup || mek.key.fromMe) return;
    await db.update(message.id, `msgs:${message.jid}`, {}, (all) => {
        const u = (all[message.participant] ||= { name: '', total: 0, time: 0, items: {} });
        u.name = message.pushName; u.total++; u.time = Date.now();
        const kind = (message.type || 'text').replace('Message', '');
        u.items[kind] = (u.items[kind] || 0) + 1;
    });
}

// sticker commands and numbered replies are turned into normal commands
function rewrite(conn, mek, session) {
    const sticker = mek.message?.stickerMessage?.fileSha256;
    const prefix = getPrefix(conn.userConfig).replace(/^\[(.).*\]$/, '$1');
    let run = sticker && db.get(session, 'cmds', {})[Buffer.from(sticker).toString('base64')];
    run ||= pickFromList(session, mek.key.remoteJid, mek.key.fromMe ? me(conn) : mek.key.participant || mek.key.remoteJid, textOf(mek.message).trim());
    if (run) mek.message = { conversation: prefix + run };
}

// must be attached BEFORE the main message handler
export async function attachPluginFeatures(conn, session, database) {
    conn.sessionId = session;
    conn.startedAt = Math.floor(Date.now() / 1000);
    await db.initStore(database, session);
    setGameSocket(conn);

    conn.ev.on('messages.upsert', async ({ messages, type }) => {
        for (const mek of messages) {
            try {
                if (!mek.message || mek.key.remoteJid === 'status@broadcast') continue;
                if (Number(mek.messageTimestamp) < conn.startedAt - 30) continue; // old backlog
                useSession(session);
                // apply setvar values that match bot settings (MODE, PREFIX ...)
                applyVars(conn, session);
                rewrite(conn, mek, session);
                if (mek.message.protocolMessage || mek.message.editedMessage) { await recover(conn, mek, session); continue; }
                cache.remember(session, mek);
                if (mek.message.reactionMessage) continue;
                const message = new Message(conn, mek, { session });
                if (await moderate(conn, mek, session)) continue;
                await count(mek, message);
                await personal(conn, mek, message);
                const send = db.get(session, 'vars', {}).SEND_READ;
                if (send && send !== 'false' && !mek.key.fromMe) await conn.readMessages([mek.key]).catch(() => {});
                if (type !== 'notify' && !mek.key.fromMe) continue;
                const used = matchPrefix(message.text, getPrefix(conn.userConfig));
                const word = used === null ? '' : message.text.slice(used.length).trim().split(/\s+/)[0].toLowerCase();
                if (used === null ? false : used !== '' || commands.some((c) => c.pattern === word)) continue;
                if (await playTicTacToe(message) || await playWordChain(message)) continue;
                for (const h of textHandlers) {
                    if (h.fromMe === false && mek.key.fromMe && h.type !== 'vote') continue;
                    if (h.fromMe === true && !mek.key.fromMe) continue;
                    await h.fn(message, message.text, contextFor(conn, message)).catch((e) => console.error(`handler ${h.type}:`, e.message));
                }
            } catch (e) { console.error('plugin watcher:', e.message); }
        }
    });

    conn.ev.on('group-participants.update', async ({ id, participants, action, author }) => {
        try {
            for (const p of participants) {
                const user = typeof p === 'string' ? p : p.id;
                const phone = typeof p === 'string' ? p : p.phoneNumber || p.id;
                if (action === 'add') {
                    const fake = db.get(session, `antifake:${id}`, null);
                    if (fake?.enabled && /s\.whatsapp\.net$/.test(phone)) {
                        const codes = csv(fake.code), num = jidToNum(phone);
                        const block = codes.filter((c) => c.startsWith('!')).map((c) => c.slice(1)), allow = codes.filter((c) => !c.startsWith('!'));
                        if (block.some((c) => num.startsWith(c)) || (allow.length && !allow.some((c) => num.startsWith(c)))) {
                            await conn.groupParticipantsUpdate(id, [user], 'remove').catch(() => {});
                            continue;
                        }
                    }
                }
                const kind = action === 'add' ? 'welcome' : action === 'remove' ? 'goodbye' : null;
                const greet = kind && db.get(session, `greet:${kind}:${id}`, null);
                if (greet?.enabled) {
                    const { msg, options, type } = await renderGreeting(conn, id, greet.message, user);
                    await conn.sendMessage(id, type === 'text' ? { text: msg, ...options } : { [type]: msg, ...options });
                }
                if ((action === 'promote' || action === 'demote') && db.get(session, `pdm:${id}`, false)) {
                    await conn.sendMessage(id, { text: `${action === 'promote' ? '⬆️' : '⬇️'} @${jidToNum(user)} was ${action}d${author ? ` by @${jidToNum(author)}` : ''}`, mentions: [user, author].filter(Boolean) });
                }
            }
        } catch (e) { console.error('group watcher:', e.message); }
    });

    conn.ev.on('call', async (calls) => {
        for (const call of calls) {
            const v = db.get(session, 'vars', {}).REJECT_CALL;
            if (call.status === 'offer' && (v === 'true' || conn.userConfig?.ANTI_CALL === 'true')) {
                await conn.rejectCall(call.id, call.from).catch(() => {});
                await conn.sendMessage(call.from, { text: conn.userConfig.REJECT_MSG || config.REJECT_MSG }).catch(() => {});
            }
        }
    });

    let timer;
    conn.ev.on('connection.update', async ({ connection }) => {
        if (connection === 'open') {
            clearInterval(timer);
            await restoreGists(session);
            timer = setInterval(() => {
                tick(conn, session).catch((e) => console.error('tick:', e.message));
                if (db.get(session, 'vars', {}).ALWAYS_ONLINE === 'true') conn.sendPresenceUpdate('available').catch(() => {});
            }, 20000);
        }
        if (connection === 'close') clearInterval(timer);
    });
}
