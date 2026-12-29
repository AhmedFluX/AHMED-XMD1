// Levanter-style message wrapper on top of AHMED-MD socket
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import axios from 'axios';
import { fileTypeFromBuffer } from 'file-type';
import { downloadContentFromMessage, getContentType, jidNormalizedUser, generateForwardMessageContent, generateWAMessageFromContent, generateWAMessageContent } from '@whiskeysockets/baileys';
import { jidToNum, isGroup } from './utils.js';
import * as cache from './cache.js';

export const TEMP_DIR = path.join(os.tmpdir(), 'ahmed-media');
fs.mkdirSync(TEMP_DIR, { recursive: true });
const WRAPPERS = ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'documentWithCaptionMessage', 'editedMessage'];

export const unwrap = (msg) => {
    let m = msg || {};
    for (let i = 0; i < 5; i++) {
        const w = WRAPPERS.find((x) => m[x]?.message);
        if (!w) break;
        m = m[w].message;
    }
    return m;
};
export const typeOf = (m) => getContentType(m) || Object.keys(m || {})[0];
export const textOf = (m) => {
    m = unwrap(m);
    return m.conversation || m.extendedTextMessage?.text || m.imageMessage?.caption || m.videoMessage?.caption || m.documentMessage?.caption || '';
};
const MEDIA = { imageMessage: 'image', videoMessage: 'video', audioMessage: 'audio', stickerMessage: 'sticker', documentMessage: 'document', ptvMessage: 'video' };

export async function downloadMedia(message) {
    const m = unwrap(message);
    const type = typeOf(m);
    if (!MEDIA[type]) throw new Error('Reply to a media message');
    const chunks = [];
    for await (const c of await downloadContentFromMessage(m[type], MEDIA[type])) chunks.push(c);
    return Buffer.concat(chunks);
}
export async function saveTemp(buffer, name = '') {
    const ext = (await fileTypeFromBuffer(buffer))?.ext || 'bin';
    const base = name.includes('/') ? name : `${name || 'file'}-${Date.now()}-${Math.floor(Math.random() * 1e4)}`;
    const file = path.join(TEMP_DIR, path.normalize(`/${base}.${ext}`));
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, buffer);
    return file;
}

export class Message {
    constructor(conn, mek, ctx = {}) {
        this.client = conn;
        conn.user.jid = jidNormalizedUser(conn.user.id);
        this.id = ctx.session || jidToNum(conn.user.id);
        this.data = mek;
        this.message = { ...mek, message: unwrap(mek.message) };
        this.key = mek.key;
        this.jid = mek.key.remoteJid;
        this.fromMe = !!mek.key.fromMe;
        this.isGroup = isGroup(this.jid);
        this.participant = this.fromMe ? conn.user.jid : (mek.key.participant || this.jid);
        this.pushName = mek.pushName || '';
        const m = unwrap(mek.message);
        this.type = typeOf(m);
        this.text = textOf(m);
        this.image = !!m.imageMessage;
        this.video = !!m.videoMessage;
        this.audio = !!m.audioMessage;
        const info = m[this.type]?.contextInfo || {};
        this.mention = info.mentionedJid || [];
        this.quoted = info.quotedMessage ? mek : false;
        this.reply_message = info.quotedMessage ? this.#reply(info) : false;
    }

    #reply(info) {
        const conn = this.client;
        const q = unwrap(info.quotedMessage);
        const type = typeOf(q);
        const sender = info.participant || this.jid;
        const fromMe = [conn.user.id, conn.user.lid].filter(Boolean).map(jidToNum).includes(jidToNum(sender));
        const key = { remoteJid: this.jid, fromMe, id: info.stanzaId, participant: this.isGroup ? sender : undefined };
        const original = { key, message: info.quotedMessage };
        const node = typeof q[type] === 'object' ? q[type] : {};
        const text = textOf(q);
        const r = {
            key, type, jid: sender, participant: sender, fromMe, text, txt: !!text,
            mimetype: node.mimetype || '', ptt: !!node.ptt, animated: !!node.isAnimated,
            image: !!q.imageMessage, video: !!q.videoMessage, audio: !!q.audioMessage,
            sticker: !!q.stickerMessage, document: !!q.documentMessage,
            message: info.quotedMessage,
            getOriginal: async () => cache.getMessage(this.jid, info.stanzaId) || original,
            downloadMediaMessage: () => downloadMedia(info.quotedMessage),
            downloadAndSaveMediaMessage: async (name) => saveTemp(await downloadMedia(info.quotedMessage), name),
            getStickerAudio: async () => null,
            downloadStickerAudio: async () => null
        };
        return r;
    }

    // send(content, options, type, jid)
    async send(content, options = {}, type = 'text', jid) {
        const conn = this.client;
        const to = jid || this.jid;
        const opt = { ...(options || {}) };
        const quoted = opt.quoted && opt.quoted.key ? opt.quoted : opt.quoted === true ? this.data : undefined;
        delete opt.quoted;
        const ci = { ...(opt.contextInfo || {}) };
        delete opt.contextInfo;
        if (ci.mentionedJid) { opt.mentions = ci.mentionedJid; delete ci.mentionedJid; }
        if (Object.keys(ci).length) opt.contextInfo = ci;
        delete opt.buffer; delete opt.isAnimated;
        if (opt.filename) { opt.fileName = opt.filename; delete opt.filename; }
        const media = typeof content === 'string' && /^https?:\/\//.test(content) ? { url: content } : content;
        let body;
        if (type === 'delete') return conn.sendMessage(to, { delete: content });
        if (type === 'react') return conn.sendMessage(to, { react: { text: content.text, key: content.key } });
        if (type === 'text') body = { text: String(content ?? ''), ...opt };
        else if (type === 'audio_sticker') {
            await conn.sendMessage(to, { sticker: content.sticker }, { quoted });
            return conn.sendMessage(to, { audio: content.audio, mimetype: 'audio/mp4' });
        } else if (type === 'poll') body = { poll: content, ...opt };
        else if (type === 'document') body = { document: media, mimetype: 'application/octet-stream', fileName: 'file', ...opt };
        else if (type === 'audio') body = { audio: media, mimetype: 'audio/mpeg', ...opt };
        else body = { [type]: media, ...opt };
        return conn.sendMessage(to, body, quoted ? { quoted } : {});
    }

    async sendFromUrl(source, opts = {}) {
        if (Array.isArray(source)) { for (const s of source) await this.sendFromUrl(s, opts); return; }
        let buffer = source;
        if (!Buffer.isBuffer(source)) {
            const res = await axios.get(source, { responseType: 'arraybuffer', timeout: 180000, maxContentLength: 100 * 1048576, headers: { 'User-Agent': 'Mozilla/5.0' } });
            buffer = Buffer.from(res.data);
        }
        const ft = await fileTypeFromBuffer(buffer);
        const mime = opts.mimetype || ft?.mime || 'application/octet-stream';
        let type = mime.split('/')[0];
        if (mime === 'image/webp') type = 'sticker';
        else if (!['image', 'video', 'audio'].includes(type)) type = 'document';
        const o = { ...opts, mimetype: mime };
        if (type === 'document') o.fileName ||= `file.${ft?.ext || 'bin'}`;
        return this.send(buffer, o, type);
    }

    async groupMetadata(jid = this.jid, full = false) {
        const meta = await this.client.groupMetadata(jid);
        return full ? { ...meta, creation: meta.creation, size: meta.participants.length } : meta.participants;
    }
    async #members(users, action, jid) {
        const list = [].concat(users).filter(Boolean).map((u) => (String(u).includes('@') ? u : `${String(u).replace(/\D/g, '')}@s.whatsapp.net`));
        if (!list.length) return [];
        return this.client.groupParticipantsUpdate(jid || this.jid, list, action);
    }
    Kick(u, jid) { return this.#members(u, 'remove', jid); }
    async Add(u, jid) { const r = await this.#members(u, 'add', jid); return r?.[0]?.status; }
    Promote(u, jid) { return this.#members(u, 'promote', jid); }
    Demote(u, jid) { return this.#members(u, 'demote', jid); }
    Block(jid) { return this.client.updateBlockStatus(jid, 'block'); }
    Unblock(jid) { return this.client.updateBlockStatus(jid, 'unblock'); }
    GroupSettingsChange(jid, announce) { return this.client.groupSettingUpdate(jid, announce ? 'announcement' : 'not_announcement'); }
    updateProfilePicture(buffer, jid) { return this.client.updateProfilePicture(jid || this.client.user.jid, buffer); }
    profilePictureUrl(jid) { return this.client.profilePictureUrl(jid, 'image'); }
    async onWhatsapp(jids) {
        if (!Array.isArray(jids)) { const [r] = await this.client.onWhatsApp(jids); return !!r?.exists; }
        const found = (await this.client.onWhatsApp(...jids)) || [];
        return jids.map((jid) => ({ jid, exist: found.some((f) => f.exists && jidToNum(f.jid) === jidToNum(jid)) }));
    }
    async fetchStatus(jids) {
        const list = [].concat(jids);
        const res = (await this.client.fetchStatus(...list)) || [];
        const out = res.map((r) => ({ id: r.id, status: r.status?.status ?? r.status, date: r.status?.setAt ?? r.setAt }));
        return out;
    }
    inviteCode(jid) { return this.client.groupInviteCode(jid || this.jid); }
    revokeInvite(jid) { return this.client.groupRevokeInvite(jid || this.jid); }
    infoInvite(code) { return this.client.groupGetInviteInfo(code); }
    acceptInvite(code) { return this.client.groupAcceptInvite(code); }
    leftFromGroup(jid) { return this.client.groupLeave(jid); }
    getGids() { return this.client.groupFetchAllParticipating(); }
    clearChat() { return this.client.chatModify({ delete: true, lastMessages: [{ key: this.key, messageTimestamp: this.data.messageTimestamp }] }, this.jid); }
    getChannelMetadata(id) { return this.client.newsletterMetadata(String(id).endsWith('@newsletter') ? 'jid' : 'invite', id); }
    async newsletterReactMessage(channel, serverId, emoji) {
        const jid = String(channel).endsWith('@newsletter') ? channel : (await this.getChannelMetadata(channel))?.id;
        return this.client.newsletterReactMessage(jid, serverId, emoji);
    }
    async setStatus(message, jids, match) {
        const src = message.reply_message.message;
        const list = match === 'contact' || !jids.length ? cache.contacts(this.id) : jids;
        const content = await generateForwardMessageContent({ key: message.reply_message.key, message: src }, false);
        const msg = generateWAMessageFromContent('status@broadcast', content, { userJid: this.client.user.jid });
        await this.client.relayMessage('status@broadcast', msg.message, { messageId: msg.key.id, statusJidList: [...new Set([...list, this.client.user.jid])] });
        return list.length;
    }
    async groupStatus(message, jid) {
        const r = message.reply_message;
        let content;
        if (r.image) content = { image: await r.downloadMediaMessage(), caption: r.text };
        else if (r.video) content = { video: await r.downloadMediaMessage(), caption: r.text };
        else content = { text: r.text };
        const inner = await generateWAMessageContent(content, { upload: this.client.waUploadToServer });
        const msg = generateWAMessageFromContent(jid, { groupStatusMessageV2: { message: inner } }, { userJid: this.client.user.jid });
        return this.client.relayMessage(jid, msg.message, { messageId: msg.key.id });
    }
    async uploadVoice(file) { const { toOpus } = await import('./media.js'); return toOpus(file); }
}

export async function forwardOrBroadCast(jid, message, options = {}) {
    const src = message.reply_message ? await message.reply_message.getOriginal() : message.message;
    const msg = structuredClone(unwrap(src.message));
    const type = typeOf(msg);
    if (type === 'conversation') return message.client.sendMessage(jid, { text: msg.conversation, mentions: options.contextInfo?.mentionedJid });
    if (msg[type]?.viewOnce) msg[type].viewOnce = false;
    const content = await generateForwardMessageContent({ key: src.key, message: msg }, false);
    const ctype = Object.keys(content)[0];
    content[ctype].contextInfo = { ...content[ctype].contextInfo, ...options.contextInfo };
    const out = generateWAMessageFromContent(jid, content, { userJid: message.client.user.id, quoted: options.quoted });
    await message.client.relayMessage(jid, out.message, { messageId: out.key.id });
    return out;
}
