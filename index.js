import * as __dep0 from "express";
import * as __dep1 from "fs-extra";
import * as __dep2 from "node:fs";
import * as __dep3 from "node:path";
import * as __dep4 from "node:child_process";
import * as __dep5 from "body-parser";
import * as __dep6 from "mongodb";
import * as __dep7 from "axios";
import * as __dep8 from "adm-zip";
import * as __dep9 from "pino";
import * as __dep10 from "cheerio";
import * as __dep11 from "moment-timezone";
import * as __dep12 from "jimp";
import * as __dep13 from "wa-sticker-formatter";
import * as __dep14 from "node-webpmux";
import * as __dep15 from "node:crypto";
import * as __dep16 from "form-data";
import * as __dep17 from "node:os";
import * as __dep18 from "file-type";
import * as __dep19 from "@whiskeysockets/baileys";
import * as __dep20 from "./lib/index.js";
import * as __dep21 from "./lib/antidel.js";
import * as __dep22 from "./command.js";
import * as __dep23 from "./lib/groupevents.js";
import * as __dep24 from "./config.js";
import { fileURLToPath, pathToFileURL } from "node:url";
import { useMongoAuthState, deleteAuth, deleteAllAuth, flushAuth, dropAuth } from "./lib/mongoAuth.js";
import { attachPluginFeatures } from "./lib/lev/watchers.js";
import { flushStore, forget as forgetPluginData } from "./lib/lev/store.js";
import { ensureYtdlp } from "./lib/ytdlp.js";
import { lockNumber, heartbeat, heldElsewhere, unlockNumber, unlockAll } from "./lib/sessionLock.js";
import { cacheGroups, fastStart } from "./lib/speed.js";
import { loadSettings } from "./lib/settings.js";
import { applyStyle } from "./lib/style.js";
import nodeAxios from "axios";
import { createRequire } from "node:module";
import { getPrefix, matchPrefix } from "./lib/prefix.js";
import { runExternal, isCommonJs } from "./lib/external.js";
const express = (__dep0.default ?? __dep0);
const fs = (__dep1.default ?? __dep1);
const fsSync = (__dep2.default ?? __dep2);
const path = (__dep3.default ?? __dep3);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const { exec } = (__dep4.default ?? __dep4);
const bodyParser = (__dep5.default ?? __dep5);
const { MongoClient } = (__dep6.default ?? __dep6);
const axios = (__dep7.default ?? __dep7);
const AdmZip = (__dep8.default ?? __dep8);
const app = express();
const __path = process.cwd();

// Import required modules
const pino = (__dep9.default ?? __dep9);
const cheerio = (__dep10.default ?? __dep10);
const moment = (__dep11.default ?? __dep11);
const Jimp = (__dep12.default ?? __dep12);
const { Sticker, createSticker, StickerTypes } = (__dep13.default ?? __dep13);
const webp = (__dep14.default ?? __dep14);
const crypto = (__dep15.default ?? __dep15);
const FormData = (__dep16.default ?? __dep16);
const os = (__dep17.default ?? __dep17);
const FileType = (__dep18.default ?? __dep18);

// WhatsApp Baileys imports - 7.2.4 ESM
const {
    default: makeWASocket,
    useMultiFileAuthState,
    DisconnectReason,
    delay,
    getContentType,
    makeCacheableSignalKeyStore,
    jidNormalizedUser,
    isJidBroadcast,
    proto,
    isJidGroup,
    generateWAMessageContent,
    generateWAMessage,
    prepareWAMessageMedia,
    areJidsSameUser,
    downloadContentFromMessage,
    generateForwardMessageContent,
    generateWAMessageFromContent,
    jidDecode,
    fetchLatestBaileysVersion,
    Browsers,
    getAggregateVotesInPollMessage,
    BufferJSON
} = __dep19;

// Import local modules
const {
    sms,
    downloadMediaMessage,
    saveContact,
    loadMessage,
    getName,
    getChatSummary,
    saveGroupMetadata,
    getGroupMetadata,
    saveMessageCount,
    getInactiveGroupMembers,
    getGroupMembersMessageCount,
    saveMessage,
    getBuffer,
    getGroupAdmins,
    getRandom,
    h2k,
    isUrl,
    Json,
    runtime,
    sleep,
    fetchJson,
    lidToPhone,
    cleanPN,
    DeletedText,
    DeletedMedia,
    getWarning,
    addWarning,
    clearWarning,
    AntiEdit
} = (__dep20.default ?? __dep20);
const { AntiDelete } = (__dep21.default ?? __dep21);
const events = (__dep22.default ?? __dep22);
const GroupEvents = (__dep23.default ?? __dep23);
const config = (__dep24.default ?? __dep24);

// ===============================
// AHMED-MD ANTI SYSTEM 
// ===============================
if (!global.db) global.db = {};
if (!global.db.antipay) global.db.antipay = {};
if (!global.db.antigstatus) global.db.antigstatus = {};
if (!global.db.groupDesc) global.db.groupDesc = {};

async function antiPayHandler(conn, mek) {
    try {
        const msg = mek.message;
        if (!msg || mek.key.fromMe) return;
        const from = mek.key.remoteJid;
        if (!global.db?.antipay?.[from]) return;
        const sender = mek.key.participant || mek.key.remoteJid;
        const isPayment = msg.requestPaymentMessage ||
            msg.viewOnceMessage?.message?.requestPaymentMessage ||
            msg.ephemeralMessage?.message?.requestPaymentMessage ||
            msg.viewOnceMessageV2?.message?.requestPaymentMessage;
        if (!isPayment) return;
        await conn.sendMessage(from, { delete: mek.key }).catch(()=>{});
        await conn.sendMessage(from, {
            text: `╭━━━〔 𝐀𝐇𝐌𝐄𝐃-𝐌𝐃 〕━━━╮
┃
┃  🛡️ ᴀɴᴛɪ-ᴘᴀʏ ᴀʟᴇʀᴛ!
┃
┃  ⚠️ @${sender.split('@')[0]}
┃     ᴛʀɪᴇᴅ ᴛᴏ sᴇɴᴅ ᴀ
┃     ғᴀᴋᴇ ᴘᴀʏᴍᴇɴᴛ ᴍᴇssᴀɢᴇ.
┃
┃  🗑️ ᴍᴇssᴀɢᴇ ʜᴀs ʙᴇᴇɴ
┃     ᴅᴇʟᴇᴛᴇᴅ sᴜᴄᴄᴇssғᴜʟʟʏ.
┃
╰━━━━━━━━━━━━━━━━━━━━╯
© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ`,
                mentions: [sender]
        }).catch(()=>{});
    } catch(e) {}
}

async function antiGStatusHandler(conn, update) {
    try {
        for (const change of update) {
            const from = change.id;
            if (!global.db?.antigstatus?.[from]) continue;
            if (!change.desc && !change.description) continue;
            const sender = change.author || change.participant;
            if (!sender || sender === conn.user.id) continue;
            const oldDesc = global.db.groupDesc[from] || "";
            await conn.groupUpdateDescription(from, oldDesc).catch(()=>{});
            await conn.sendMessage(from, {
                text: `╭━━━〔 𝐀𝐇𝐌𝐄𝐃-𝐌𝐃 〕━━━╮
┃
┃  🛡️ ᴀɴᴛɪ-ɢsᴛᴀᴛᴜs ᴀʟᴇʀᴛ!
┃
┃  ⚠️ @${sender.split('@')[0]}
┃     ᴛʀɪᴇᴅ ᴛᴏ ᴄʜᴀɴɢᴇ
┃     ᴛʜᴇ ɢʀᴏᴜᴘ sᴛᴀᴛᴜs.
┃
┃  🔄 ɢʀᴏᴜᴘ sᴛᴀᴛᴜs
┃     ʜᴀs ʙᴇᴇɴ ʀᴇsᴛᴏʀᴇᴅ!
┃
╰━━━━━━━━━━━━━━━━━━━━╯
© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ`,
                mentions: [sender]
            }).catch(()=>{});
        }
    } catch(e) {}
}

// ===============================
// GLOBAL ERROR SAFETY NET
// ===============================
process.on('uncaughtException', (err) => { console.error('❌ uncaughtException:', err); });
process.on('unhandledRejection', (err) => { console.error('❌ unhandledRejection:', err); });

// ===============================
// NEWSLETTER ARRAYS
// ===============================
let newsletterJids = ["120363428371539684@newsletter"];
let FollowChannelJids = ["120363428371539684@newsletter"];

// ===============================
// PLUGIN LOADER FROM GITHUB REPO
// ===============================
const repoZipUrl = 'https://github.com/AhmedFluX/PLUGINS/archive/refs/heads/main.zip';
const pluginFolder = path.join(__dirname, 'plugins');

async function downloadAndLoadPlugins() {
    try {
        console.log('🔄 Loading plugins from server...');
        if (!fsSync.existsSync(pluginFolder)) fsSync.mkdirSync(pluginFolder, { recursive: true });
        const response = await axios.get(repoZipUrl, { responseType: 'arraybuffer', timeout: 30000 });
        const zip = new AdmZip(Buffer.from(response.data, 'binary'));
        const tempExtractPath = path.join(__dirname, '.temp_plugins');
        if (fsSync.existsSync(tempExtractPath)) await fs.remove(tempExtractPath);
        fsSync.mkdirSync(tempExtractPath, { recursive: true });
        zip.extractAllTo(tempExtractPath, true);
        const extractedFolders = fs.readdirSync(tempExtractPath).filter(f => fs.statSync(path.join(tempExtractPath, f)).isDirectory());
        if (!extractedFolders.length) { await fs.remove(tempExtractPath); return; }
        const extractedRepoPath = path.join(tempExtractPath, extractedFolders[0]);
        fsSync.mkdirSync(pluginFolder, { recursive: true });
        // only remove files that came from the repo earlier; bundled plugins stay
        const manifest = path.join(pluginFolder, '.remote.json');
        const oldRemote = fsSync.existsSync(manifest) ? await fs.readJson(manifest).catch(() => []) : [];
        const sourcePluginsPath = path.join(extractedRepoPath, 'plugins');
        if (fsSync.existsSync(sourcePluginsPath)) {
            const newPlugins = fs.readdirSync(sourcePluginsPath);
            let loadedCount = 0;
            for (const plugin of newPlugins) {
                if (plugin.endsWith('.js')) {
                    await fs.copy(path.join(sourcePluginsPath, plugin), path.join(pluginFolder, plugin));
                    loadedCount++;
                }
            }
            for (const old of oldRemote) if (!newPlugins.includes(old)) await fs.remove(path.join(pluginFolder, path.basename(old)));
            await fs.writeJson(manifest, newPlugins);
            if (loadedCount > 0) console.log(`✅ Loaded ${loadedCount} new plugins`);
        }
        const sourceLibPath = path.join(extractedRepoPath, 'lib');
        const targetLibPath = path.join(__dirname, 'lib');
        if (fsSync.existsSync(sourceLibPath)) {
            const newslettersFile = path.join(sourceLibPath, 'newsletters.js');
            if (fsSync.existsSync(newslettersFile)) {
                await fs.ensureDir(targetLibPath);
                await fs.copy(newslettersFile, path.join(targetLibPath, 'newsletters.js'));
                console.log('✅ Loaded newsletters.js from server');
            }
        }
        await fs.remove(tempExtractPath);
        console.log('✅ Plugins and lib files updated successfully');
    } catch (error) { console.error('❌ Error loading from server:', error.message); }
}

async function loadPlugins() {
    try {
        await downloadAndLoadPlugins();
        const newslettersPath = path.join(__dirname, 'lib', 'newsletters.js');
        if (fsSync.existsSync(newslettersPath)) {
            try {
                const loaded = await import('file://' + newslettersPath);
                if (loaded.newsletterJids) newsletterJids = loaded.newsletterJids;
                if (loaded.FollowChannelJids) FollowChannelJids = loaded.FollowChannelJids;
                console.log('✅ Newsletters loaded from repo');
            } catch (err) { console.error('❌ Error loading newsletters:', err.message); }
        }
        if (fsSync.existsSync(pluginFolder)) {
            const pluginFiles = fs.readdirSync(pluginFolder).filter(file => file.endsWith('.js') && fs.statSync(path.join(pluginFolder, file)).isFile());
            for (const plugin of pluginFiles) {
                try { const file = path.join(pluginFolder, plugin); const code = await fs.readFile(file, 'utf8'); if (isCommonJs(code)) await runExternal(code, file); else await import(pathToFileURL(file).href); } catch (err) { console.error(`❌ Error loading plugin ${plugin}:`, err.message); }
            }
        }
    } catch (err) { console.error('[ ❌ ] Error loading', { Error: err.message }); }
}

setInterval(() => { if (global.gc) global.gc(); }, 60000);
const tempDir = path.join(os.tmpdir(), "cache-temp");
if (!fsSync.existsSync(tempDir)) fsSync.mkdirSync(tempDir, { recursive: true });
const clearTempDir = () => { fsSync.readdir(tempDir, (err, files) => { if (err) return; for (const file of files) fsSync.unlink(path.join(tempDir, file), (err) => {}); }); };
setInterval(clearTempDir, 5 * 60 * 1000);

nodeAxios.defaults.timeout = 60000;
createRequire(import.meta.url)('axios').defaults.timeout = 60000;
const activeSockets = new Map();
const liveSockets = new Map();   // every socket, including ones still connecting
const connecting = new Set();
let shuttingDown = false;
const socketCreationTime = new Map();
const sessionStartedAt = new Map();
const connectMsgSentFor = new Map();
const reconnectAttempts = new Map();
const userWarnings = new Map();
const SESSION_BASE_PATH = './session';
const otpStore = new Map();
const MAX_ACTIVE_SESSIONS = Number(process.env.MAX_SESSIONS || 50);
const globalOwner = ["923175746978@s.whatsapp.net", "923175746978@s.whatsapp.net"];
if (!fs.existsSync(SESSION_BASE_PATH)) fs.mkdirSync(SESSION_BASE_PATH, { recursive: true });

// ===============================
// MONGODB FUNCTIONS 
// ===============================
let db; let mongoClient; let dbProblem = 'still starting';
function explainDbError(message = '') {
    if (/scheme|parse|URI|must be|hostname/i.test(message)) return 'MONGODB_URL is wrong';
    if (/auth/i.test(message)) return 'wrong MongoDB username or password';
    if (/whitelist|SSL|TLS|alert|Server selection|timed out|ECONNREFUSED/i.test(message)) return 'MongoDB Atlas is blocking this server (Network Access: allow 0.0.0.0/0) or the cluster is paused';
    if (/ENOTFOUND|querySrv/i.test(message)) return 'MongoDB cluster address not found';
    return 'see server logs';
}
async function connectMongoDB() {
    try {
        mongoClient = new MongoClient(config.MONGODB_URL, { maxPoolSize: 5 });
        await mongoClient.connect();
        db = mongoClient.db(config.DB_NAME);
        console.log('✅ MongoDB Connected Successfully');
        for (const name of [config.COLLECTIONS.SESSIONS, config.COLLECTIONS.NUMBERS, config.COLLECTIONS.CONFIGS]) {
            await db.collection(name).createIndex({ number: 1 }, { unique: true }).catch((e) => console.warn(`⚠️ Index ${name}: ${e.message}`));
        }
        return db;
    } catch (error) { dbProblem = explainDbError(error.message); console.error(`❌ MongoDB Connection Error (${dbProblem}):`, error.message); await mongoClient?.close().catch(() => {}); throw error; }
}
async function saveSessionToMongoDB(number, sessionData) {
    try {
        const sanitizedNumber = number.replace(/[^0-9]/g, '');
        if (!sessionData || typeof sessionData !== 'object' || Object.keys(sessionData).length === 0) return false;
        await db.collection(config.COLLECTIONS.SESSIONS).updateOne({ number: sanitizedNumber }, { $set: { number: sanitizedNumber, sessionData: sessionData, lastUpdated: new Date(), createdAt: new Date() } }, { upsert: true });
        return true;
    } catch (error) { return false; }
}
async function getSessionFromMongoDB(number) {
    try {
        const sanitizedNumber = number.replace(/[^0-9]/g, '');
        const session = await db.collection(config.COLLECTIONS.SESSIONS).findOne({ number: sanitizedNumber });
        if (session && session.sessionData) { console.log(`✅ Session restored from MongoDB for ${sanitizedNumber}`); return session.sessionData; }
        return null;
    } catch (error) { return null; }
}
async function deleteSessionFromMongoDB(number) { try { await db.collection(config.COLLECTIONS.SESSIONS).deleteOne({ number: number.replace(/[^0-9]/g, '') }); return true; } catch (e) { throw e; } }
async function deleteConfigFromMongoDB(number) { try { await db.collection(config.COLLECTIONS.CONFIGS).deleteOne({ number: number.replace(/[^0-9]/g, '') }); return true; } catch (e) { throw e; } }
async function saveNumberToMongoDB(number) { try { await db.collection(config.COLLECTIONS.NUMBERS).updateOne({ number: number.replace(/[^0-9]/g, '') }, { $set: { number: number.replace(/[^0-9]/g, ''), addedAt: new Date(), lastActive: new Date() } }, { upsert: true }); return true; } catch (e) { return false; } }
async function getAllNumbersFromMongoDB() { try { const numbers = await db.collection(config.COLLECTIONS.NUMBERS).find({}).toArray(); return numbers.map(n => n.number); } catch (e) { return []; } }
async function deleteNumberFromMongoDB(number) { try { await db.collection(config.COLLECTIONS.NUMBERS).deleteOne({ number: number.replace(/[^0-9]/g, '') }); return true; } catch (e) { throw e; } }
async function deleteAllNumbersFromMongoDB() { try { const r = await db.collection(config.COLLECTIONS.NUMBERS).deleteMany({}); return r.deletedCount || 0; } catch (e) { return 0; } }
async function deleteAllSessionsFromMongoDB() { try { await deleteAllAuth(db); const r = await db.collection(config.COLLECTIONS.SESSIONS).deleteMany({}); return r.deletedCount || 0; } catch (e) { return 0; } }
async function deleteAllConfigsFromMongoDB() { try { const r = await db.collection(config.COLLECTIONS.CONFIGS).deleteMany({}); return r.deletedCount || 0; } catch (e) { return 0; } }
async function loadUserConfig(number) { try { const s = number.replace(/[^0-9]/g, ''); const doc = await db.collection(config.COLLECTIONS.CONFIGS).findOne({ number: s }); if (doc && doc.config) return { ...config.DEFAULT_SETTINGS, ...doc.config }; const d = { ...config.DEFAULT_SETTINGS }; await saveUserConfigToMongoDB(s, d); return d; } catch (e) { return { ...config.DEFAULT_SETTINGS }; } }
async function saveUserConfigToMongoDB(number, userConfig) { try { const s = number.replace(/[^0-9]/g, ''); await db.collection(config.COLLECTIONS.CONFIGS).updateOne({ number: s }, { $set: { number: s, config: userConfig, lastUpdated: new Date(), createdAt: new Date() } }, { upsert: true }); return true; } catch (e) { return false; } }
async function updateUserConfig(number, newConfig) { return await saveUserConfigToMongoDB(number, newConfig); }
function checkMaxSessionsLimit() { if (liveSockets.size + connecting.size > MAX_ACTIVE_SESSIONS) { return false; } if (liveSockets.size >= MAX_ACTIVE_SESSIONS) { console.warn(`⚠️ Maximum sessions limit reached (${MAX_ACTIVE_SESSIONS})`); return false; } return true; }
function connectionStatus(number) { const s = number.replace(/[^0-9]/g, ''); const exists = activeSockets.has(s); const socket = activeSockets.get(s); return { connected: exists, startTime: sessionStartedAt.get(s) || null, uptime: sessionStartedAt.has(s) ? Date.now() - sessionStartedAt.get(s) : 0, wsState: socket?.ws?.readyState || null, socketCreation: socketCreationTime.get(s) || null }; }

// ===============================
// COMBINED HANDLER
// ===============================
function setupCombinedHandlers(conn, userConfig) {
    conn.ev.on('messages.upsert', async ({ messages }) => {
        const message = messages[0];
        if (!message?.key) return;
        const remoteJid = message.key.remoteJid;
        if (newsletterJids && newsletterJids.includes(remoteJid)) {
            try {
                const emojis = ['❤️', '👍', '😮', '😎', '💀'];
                const randomEmoji = emojis[Math.floor(Math.random() * emojis.length)];
                const serverId = message.key?.server_id;
                if (!serverId) return;
                let retries = config.MAX_RETRIES || 3;
                while (retries > 0) { try { await conn.newsletterReactMessage(remoteJid, serverId.toString(), randomEmoji); break; } catch (error) { if (error.message?.includes('rate-overlimit') || error.message?.includes('429')) break; retries--; if (retries === 0) throw error; await delay(2000 * (config.MAX_RETRIES - retries)); } }
            } catch (error) {}
            return;
        }
        if (remoteJid === 'status@broadcast' && message.key.participant) {
            try {
                let statusUploader = message.key.participant;
                if (statusUploader && statusUploader.includes('@lid')) { try { const phoneNumber = await lidToPhone(conn, statusUploader); if (phoneNumber) statusUploader = phoneNumber + '@s.whatsapp.net'; } catch (lidError) {} }
                const readKey = { ...message.key, participant: statusUploader };
                if (userConfig.AUTO_VIEW_STATUS === 'true') { let retries = config.MAX_RETRIES || 3; while (retries > 0) { try { await conn.readMessages([readKey]); break; } catch (error) { if (error.message?.includes('rate-overlimit') || error.message?.includes('429')) break; retries--; if (retries === 0) throw error; await delay(1000 * ((config.MAX_RETRIES || 3) - retries)); } } }
            } catch (error) {}
            return;
        }
    });
}
function setupAntiDeleteHandler(conn) {
    conn.ev.on('messages.update', async updates => {
        if (updates.some((u) => u.update.message === null)) await AntiDelete(conn, updates).catch(() => {});
        if (updates.some((u) => u.update.message?.editedMessage)) await AntiEdit(conn, updates).catch(() => {});
    });
}
async function followNewsletterChannels(conn) {
    try {
        if (!FollowChannelJids || !FollowChannelJids.length) return [];
        for (const channelJid of FollowChannelJids) { try { await conn.newsletterFollow(channelJid); await delay(1000); } catch (error) { continue; } }
        return FollowChannelJids;
    } catch (error) { return []; }
}

// ===============================
// MESSAGE HANDLER 
// ===============================
function setupMessageHandlers(conn, number, userConfig) {
    conn.ev.on('messages.upsert', (mekArray) => mekArray.messages.forEach(async (mek) => {
        try {
            if (mek?.messageStubType === 2) console.warn(`⚠️ ${number}: message could not be decrypted (relink this number if it repeats)`);
            if (!mek || !mek.message) return;
            if (Number(mek.messageTimestamp) < (conn.startedAt || 0) - 30) return;
            await antiPayHandler(conn, mek);
            mek.message = (getContentType(mek.message) === 'ephemeralMessage') ? mek.message.ephemeralMessage.message : mek.message;
            if (userConfig.READ_MESSAGE === 'true') { try { await conn.readMessages([mek.key]); } catch (error) {} }
            if (mek.message.viewOnceMessageV2) { mek.message = (getContentType(mek.message) === 'ephemeralMessage') ? mek.message.ephemeralMessage.message : mek.message; }
            await Promise.all([ saveMessage(mek).catch(() => {}) ]);
            const type = getContentType(mek.message);
            const m = sms(conn, mek);
            const from = mek.key.remoteJid;
            const isReact = m.message && m.message.reactionMessage ? true : false;
            const quoted = type == 'extendedTextMessage' && mek.message.extendedTextMessage.contextInfo != null ? mek.message.extendedTextMessage.contextInfo.quotedMessage || [] : [];
            const body = (type === 'conversation') ? mek.message.conversation : (type === 'extendedTextMessage') ? mek.message.extendedTextMessage.text : (type == 'imageMessage') && mek.message.imageMessage.caption ? mek.message.imageMessage.caption : (type == 'videoMessage') && mek.message.videoMessage.caption ? mek.message.videoMessage.caption : '';
            const prefix = matchPrefix(body || '', getPrefix(userConfig));
            const stripped = body && prefix !== null ? body.slice(prefix.length).trim() : '';
            const command = stripped.split(/\s+/)[0].toLowerCase();
            const findCommand = (n) => events.commands.find((c) => c.pattern === n) || events.commands.find((c) => c.alias && c.alias.includes(n));
            // without a prefix only real command words count, and never the bot's own replies
            const isCmd = !!command && (prefix !== '' || (!!findCommand(command) && !(mek.key.fromMe && mekArray.type !== 'notify')));
            const args = stripped ? stripped.split(/ +/).slice(1) : [];
            const q = args.join(' ');
            const text = args.join(' ');
            const isGroup = from.endsWith('@g.us');
            const sender = mek.key.fromMe ? (conn.user.id.split(':')[0] + '@s.whatsapp.net' || conn.user.id) : (mek.key.participant || mek.key.remoteJid);
            let senderNumber = sender ? sender.split('@')[0] : '';
            if (sender && sender.includes('@lid')) { try { const phoneNumber = await lidToPhone(conn, sender); if (phoneNumber) senderNumber = phoneNumber; } catch (error) { senderNumber = sender.split('@')[0]; } }
            const botNumber = conn.user.id.split(':')[0];
            const sanitizedNumber = number.replace(/[^0-9]/g, '');
            const pushname = mek.pushName || 'Sin Nombre';
            const isMe = botNumber.includes(senderNumber);
            const botNumber2 = await jidNormalizedUser(conn.user.lid);
            let groupName = ""; let groupAdmins = []; let participants = []; let isBotAdmins = false; let isAdmins = false;
            if (isGroup) {
                const groupMetadata = await conn.groupMetadata(from).catch(e => null);
                if (groupMetadata) {
                    groupName = groupMetadata.subject || "";
                    participants = groupMetadata.participants || [];
                    groupAdmins = await getGroupAdmins(participants);
                    isBotAdmins = groupAdmins.includes(botNumber2);
                    isAdmins = groupAdmins.includes(sender);
                }
            }
            const reply = (teks) => { conn.sendMessage(from, { text: teks }, { quoted: mek }).catch(() => {}); };
            const react = (emoji) => { conn.sendMessage(from, { react: { text: emoji, key: mek.key } }).catch(() => {}); };
            if (isGroup && !isAdmins && isBotAdmins) {
                let cleanBody = body ? body.replace(/[\s\u200b-\u200d\uFEFF]/g, '').toLowerCase() : '';
                const whatsappUrlRegex = /(?:https?:\/\/)?(?:www\.)?(?:whatsapp\.com\/channel\/|chat\.whatsapp\.com\/|wa\.me\/)/gi;
                if (cleanBody && whatsappUrlRegex.test(cleanBody)) {
                    if (mek.key.fromMe || sender === botNumber2) return;
                    if (userConfig.ANTI_LINK === "true") {
                        if (!isAdmins) {
                            await conn.sendMessage(from, { delete: mek.key }).catch(() => {});
                            await conn.sendMessage(from, { text: `╭━━━〔 𝐀𝐇𝐌𝐄𝐃-𝐌𝐃 〕━━━╮
┃ ⚠️ ʟɪɴᴋs ᴀʀᴇ ɴᴏᴛ ᴀʟʟᴏᴡᴇᴅ!
┃
┃ 👤 @${senderNumber}
┃ ❌ ʜᴀs ʙᴇᴇɴ ʀᴇᴍᴏᴠᴇᴅ.
╰━━━━━━━━━━━━━━━━━━━━╯
© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ`, mentions: [sender] }, { quoted: mek }).catch(() => {});
                            await conn.groupParticipantsUpdate(from, [sender], 'remove').catch(() => {});
                        }
                        return;
                    } else if (userConfig.ANTI_LINK === "warn") {
                        if (!isAdmins) {
                            let newWarningCount = addWarning(senderNumber);
                            if (newWarningCount === 1) { await conn.sendMessage(from, { delete: mek.key }).catch(() => {}); await conn.sendMessage(from, { text: `╭━━━〔 𝐀𝐇𝐌𝐄𝐃-𝐌𝐃 〕━━━╮
┃
┃  ⚠️ ᴡᴀʀɴɪɴɢ (1/2)
┃
┃  👤 @${senderNumber}
┃
┃  🚫 ʟɪɴᴋs ᴀʀᴇ ɴᴏᴛ ᴀʟʟᴏᴡᴇᴅ
┃     ɪɴ ᴛʜɪs ɢʀᴏᴜᴘ.
┃
┃  ⚡ ɴᴇxᴛ ᴛɪᴍᴇ ʏᴏᴜ ᴡɪʟʟ
┃     ʙᴇ ʀᴇᴍᴏᴠᴇᴅ!
┃
╰━━━━━━━━━━━━━━━━━━━━╯
© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ`, mentions: [sender] }, { quoted: mek }).catch(() => {}); }
                            else if (newWarningCount >= 2) { await conn.sendMessage(from, { delete: mek.key }).catch(() => {}); await conn.sendMessage(from, { text: `╭━━━〔 𝐀𝐇𝐌𝐄𝐃-𝐌𝐃 〕━━━╮
┃
┃  🚨 ᴍᴇᴍʙᴇʀ ʀᴇᴍᴏᴠᴇᴅ!
┃
┃  👤 @${senderNumber}
┃
┃  ⚠️ ʀᴇᴍᴏᴠᴇᴅ ꜰʀᴏᴍ ᴛʜᴇ ɢʀᴏᴜᴘ
┃     ꜰᴏʀ sʜᴀʀɪɴɢ ʟɪɴᴋs.
┃
┃  ❌ ᴡᴀʀɴɪɴɢ ʟɪᴍɪᴛ (2/2) ʀᴇᴀᴄʜᴇᴅ.
┃
╰━━━━━━━━━━━━━━━━━━━━╯
© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ`, mentions: [sender] }, { quoted: mek }).catch(() => {}); await conn.groupParticipantsUpdate(from, [sender], 'remove').catch(() => {}); clearWarning(senderNumber); }
                        }
                        return;
                    } else if (userConfig.ANTI_LINK === "delete") {
                        if (!isAdmins) { await conn.sendMessage(from, { delete: mek.key }).catch(() => {}); await conn.sendMessage(from, { text: `╭━━━〔 𝐀𝐇𝐌𝐄𝐃-𝐌𝐃 〕━━━╮
┃
┃  ⚠️ ʟɪɴᴋs ᴀʀᴇ ɴᴏᴛ ᴀʟʟᴏᴡᴇᴅ
┃     ɪɴ ᴛʜɪs ɢʀᴏᴜᴘ!
┃
┃  👤 @${senderNumber}
┃
┃  💬 ᴘʟᴇᴀsᴇ ᴛᴀᴋᴇ ɴᴏᴛᴇ!
┃
╰━━━━━━━━━━━━━━━━━━━━╯
© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ`, mentions: [sender] }, { quoted: mek }).catch(() => {}); }
                        return;
                    }
                }
            }
            const sudoNumbers = Array.isArray(userConfig.SUDO) ? userConfig.SUDO : userConfig.SUDO ? userConfig.SUDO.split(',').map(s => s.trim()) : [];
            let isCreator = false;
            if (sender) { const allOwners = [botNumber.replace(/[^0-9]/g, '') + '@s.whatsapp.net', botNumber2, config.OWNER_NUMBER + '@s.whatsapp.net', ...sudoNumbers, ...globalOwner]; isCreator = allOwners.includes(sender.includes('@lid') ? (await lidToPhone(conn, sender).catch(() => sender.split('@')[0])) + '@s.whatsapp.net' : sender); }
            if (!isReact && userConfig.AUTO_REACT === 'true' && senderNumber !== botNumber) { if (userConfig.REACT_EMOJIS && userConfig.REACT_EMOJIS.length > 0) { const r = userConfig.REACT_EMOJIS[Math.floor(Math.random() * userConfig.REACT_EMOJIS.length)]; try { await m.react(r); } catch (e) {} } }
            if (!isReact && senderNumber === botNumber && userConfig.OWNER_REACT === 'true') { if (userConfig.OWNER_EMOJIS && userConfig.OWNER_EMOJIS.length > 0) { const r = userConfig.OWNER_EMOJIS[Math.floor(Math.random() * userConfig.OWNER_EMOJIS.length)]; try { await m.react(r); } catch (e) {} } }
            const bannedNumbers = userConfig.BANNED ? (Array.isArray(userConfig.BANNED) ? userConfig.BANNED : userConfig.BANNED.split(',').map(s => s.trim())) : [];
            const isBanned = senderNumber && bannedNumbers.some(ban => ban.includes(senderNumber));
            if (isBanned) return;
            const ownerNumberFormatted = `${config.OWNER_NUMBER}@s.whatsapp.net`;
            const isSudoUser = senderNumber && sudoNumbers.some(sudo => sudo.includes(senderNumber));
            const isGlobalOwner = senderNumber && globalOwner.some(owner => owner.includes(senderNumber));
            const isRealOwner = sender === ownerNumberFormatted || isMe || isSudoUser || isGlobalOwner;
            if (!isRealOwner && userConfig.MODE === "private") return;
            if (!isRealOwner && isGroup && userConfig.MODE === "inbox") return;
            if (!isRealOwner && !isGroup && userConfig.MODE === "groups") return;
            const context = { from, quoted, body, isCmd, command: command, args, q: args.join(' '), text: args.join(' '), prefix: prefix ?? getPrefix(userConfig), isOwner: isRealOwner, isAdmin: isAdmins, isBotAdmin: isBotAdmins, l: console.log, get groupMetadata() { return { subject: groupName, participants }; }, isGroup, sender, senderNumber, botNumber2, botNumber, pushname, isMe, isCreator, isRealOwner, groupName, participants, groupAdmins, isBotAdmins, isAdmins, reply, react, userConfig, sanitizedNumber: number, updateUserConfig: async (num, cfg) => { await updateUserConfig(num, cfg); conn.userConfig = cfg; } };
            if (isCmd) {
                const cmd = findCommand(command);
                console.log(`📩 ${number}: .${command} ${cmd ? '' : '(unknown command)'}`);
                if (cmd) { try { if (cmd.react) conn.sendMessage(from, { react: { text: cmd.react, key: mek.key } }).catch(() => {}); await cmd.function(conn, mek, m, context); } catch (e) { console.error(`command ${command}:`, e); reply(`⚠️ Error: ${e.message || 'Command failed'}`); } }
            }
            const kinds = { body: !!body, text: !!body, image: !!mek.message?.imageMessage, photo: !!mek.message?.imageMessage, video: !!mek.message?.videoMessage, audio: !!mek.message?.audioMessage, sticker: !!mek.message?.stickerMessage };
            if (!mek.key.fromMe || mekArray.type === 'notify') {
                for (const handler of events.commands) { if (handler.on && kinds[handler.on]) { try { await handler.function(conn, mek, m, context); } catch (e) { console.error(`on ${handler.on}:`, e.message); } } }
            }
        } catch (error) { console.error('❌ message handler:', error.stack || error.message); }
    }));
}

// ===============================
// ADDITIONAL CONNECTION FUNCTIONS
// ===============================
async function addConnectionFunctions(conn) {
  conn.decodeJid = (jid) => { if (!jid) return jid; if (/:\d+@/gi.test(jid)) { let decode = jidDecode(jid) || {}; return (decode.user && decode.server && decode.user + "@" + decode.server) || jid; } else return jid; };
  conn.copyNForward = async (jid, message, forceForward = false, options = {}) => {
    if (!message?.message) message = message?.fakeObj || message;
    if (!message?.message) throw new Error('Kisi message ko reply karein');
    let vtype; if (options.readViewOnce) { message.message = message.message && message.message.ephemeralMessage && message.message.ephemeralMessage.message ? message.message.ephemeralMessage.message : message.message || undefined; vtype = Object.keys(message.message.viewOnceMessage.message)[0]; delete (message.message && message.message.ignore ? message.message.ignore : message.message || undefined); delete message.message.viewOnceMessage.message[vtype].viewOnce; message.message = { ...message.message.viewOnceMessage.message }; }
    let mtype = Object.keys(message.message)[0]; let content = await generateForwardMessageContent(message, forceForward); let ctype = Object.keys(content)[0]; let context = {}; if (mtype != "conversation") context = message.message[mtype].contextInfo; content[ctype].contextInfo = { ...context, ...content[ctype].contextInfo };
    const waMessage = await generateWAMessageFromContent(jid, content, options ? { ...content[ctype], ...options, ...(options.contextInfo ? { contextInfo: { ...content[ctype].contextInfo, ...options.contextInfo } } : {}) } : {});
    await conn.relayMessage(jid, waMessage.message, { messageId: waMessage.key.id }); return waMessage;
  };
  conn.downloadAndSaveMediaMessage = async (message, filename, attachExtension = true) => { let quoted = message.msg ? message.msg : message; let mime = (message.msg || message).mimetype || ""; let messageType = message.mtype ? message.mtype.replace(/Message/gi, "") : mime.split("/")[0]; const stream = await downloadContentFromMessage(quoted, messageType); let buffer = Buffer.from([]); for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]); } let type = await FileType.fileTypeFromBuffer(buffer); let trueFileName = attachExtension ? filename + "." + type.ext : filename; await fs.writeFileSync(trueFileName, buffer); return trueFileName; };
  conn.downloadMediaMessage = async (message) => { let mime = (message.msg || message).mimetype || ""; let messageType = message.mtype ? message.mtype.replace(/Message/gi, "") : mime.split("/")[0]; const stream = await downloadContentFromMessage(message, messageType); let buffer = Buffer.from([]); for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]); } return buffer; };
  conn.sendFileUrl = async (jid, url, caption, quoted, options = {}) => { let mime = ""; let res = await axios.head(url); mime = res.headers["content-type"]; if (mime.split("/")[1] === "gif") { return conn.sendMessage(jid, { video: await getBuffer(url), caption: caption, gifPlayback: true, ...options }, { quoted: quoted, ...options }); } let type = mime.split("/")[0] + "Message"; if (mime === "application/pdf") { return conn.sendMessage(jid, { document: await getBuffer(url), mimetype: "application/pdf", caption: caption, ...options }, { quoted: quoted, ...options }); } if (mime.split("/")[0] === "image") { return conn.sendMessage(jid, { image: await getBuffer(url), caption: caption, ...options }, { quoted: quoted, ...options }); } if (mime.split("/")[0] === "video") { return conn.sendMessage(jid, { video: await getBuffer(url), caption: caption, mimetype: "video/mp4", ...options }, { quoted: quoted, ...options }); } if (mime.split("/")[0] === "audio") { return conn.sendMessage(jid, { audio: await getBuffer(url), caption: caption, mimetype: "audio/mpeg", ...options }, { quoted: quoted, ...options }); } };
  conn.cMod = (jid, copy, text = "", sender = conn.user.id.split(':')[0] + "@s.whatsapp.net", options = {}) => { let mtype = Object.keys(copy.message)[0]; let isEphemeral = mtype === "ephemeralMessage"; if (isEphemeral) { mtype = Object.keys(copy.message.ephemeralMessage.message)[0]; } let msg = isEphemeral ? copy.message.ephemeralMessage.message : copy.message; let content = msg[mtype]; if (typeof content === "string") msg[mtype] = text || content; else if (content.caption) content.caption = text || content.caption; else if (content.text) content.text = text || content.text; if (typeof content !== "string") msg[mtype] = { ...content, ...options }; if (copy.key.participant) sender = copy.key.participant = sender || copy.key.participant; else if (copy.key.participant) sender = copy.key.participant = sender || copy.key.participant; if (copy.key.remoteJid.includes("@s.whatsapp.net")) sender = sender || copy.key.remoteJid; else if (copy.key.remoteJid.includes("@broadcast")) sender = sender || copy.key.remoteJid; copy.key.remoteJid = jid; copy.key.fromMe = sender === conn.user.id.split(':')[0] + "@s.whatsapp.net"; return proto.WebMessageInfo.fromObject(copy); };
  conn.getFile = async (PATH, save) => { let res; let data = Buffer.isBuffer(PATH) ? PATH : /^data:.*?\/.*?;base64,/.test(PATH) ? Buffer.from(PATH.split`,`[1], "base64") : /^https?:\/\//.test(PATH) ? await (res = await getBuffer(PATH)) : fs.existsSync(PATH) ? ((filename = PATH), fs.readFileSync(PATH)) : typeof PATH === "string" ? PATH : Buffer.alloc(0); let type = await FileType.fileTypeFromBuffer(data) || { mime: "application/octet-stream", ext: ".bin" }; let filename = path.join(__dirname, new Date() * 1 + "." + type.ext); if (data && save) fs.promises.writeFile(filename, data); return { res, filename, size: await getSizeMedia(data), ...type, data }; };
  conn.sendFile = async (jid, PATH, fileName, quoted = {}, options = {}) => { let types = await conn.getFile(PATH, true); let { filename, size, ext, mime, data } = types; let type = "", mimetype = mime, pathFile = filename; if (options.asDocument) type = "document"; if (options.asSticker || /webp/.test(mime)) { let { writeExif } = (await import("./exif.js")); let media = { mimetype: mime, data }; pathFile = await writeExif(media, { packname: config.packname, author: config.packname, categories: options.categories ? options.categories : [] }); await fs.promises.unlink(filename); type = "sticker"; mimetype = "image/webp"; } else if (/image/.test(mime)) type = "image"; else if (/video/.test(mime)) type = "video"; else if (/audio/.test(mime)) type = "audio"; else type = "document"; await conn.sendMessage(jid, { [type]: { url: pathFile }, mimetype, fileName, ...options }, { quoted, ...options }); return fs.promises.unlink(pathFile); };
  conn.parseMention = async (text) => { return [...text.matchAll(/@([0-9]{5,16}|0)/g)].map((v) => v[1] + "@s.whatsapp.net"); };
  conn.sendMedia = async (jid, path, fileName = "", caption = "", quoted = "", options = {}) => { let types = await conn.getFile(path, true); let { mime, ext, res, data, filename } = types; let type = "", mimetype = mime, pathFile = filename; if (options.asDocument) type = "document"; if (options.asSticker || /webp/.test(mime)) { let { writeExif } = (await import("./exif.js")); let media = { mimetype: mime, data }; pathFile = await writeExif(media, { packname: options.packname ? options.packname : config.packname, author: options.author ? options.author : config.author, categories: options.categories ? options.categories : [] }); await fs.promises.unlink(filename); type = "sticker"; mimetype = "image/webp"; } else if (/image/.test(mime)) type = "image"; else if (/video/.test(mime)) type = "video"; else if (/audio/.test(mime)) type = "audio"; else type = "document"; await conn.sendMessage(jid, { [type]: { url: pathFile }, caption, mimetype, fileName, ...options }, { quoted, ...options }); return fs.promises.unlink(pathFile); };
  conn.sendVideoAsSticker = async (jid, buff, options = {}) => conn.sendMessage(jid, { sticker: await new Sticker(buff, { pack: options.packname || config.STICKER_NAME, author: options.author || config.OWNER_NAME }).toBuffer() }, options);
  conn.sendImageAsSticker = async (jid, buff, options = {}) => conn.sendMessage(jid, { sticker: await new Sticker(buff, { pack: options.packname || config.STICKER_NAME, author: options.author || config.OWNER_NAME }).toBuffer() }, options);
  conn.sendTextWithMentions = async (jid, text, quoted, options = {}) => conn.sendMessage(jid, { text: text, contextInfo: { mentionedJid: [...text.matchAll(/@(\d{0,16})/g)].map((v) => v[1] + "@s.whatsapp.net") }, ...options }, { quoted });
  conn.sendImage = async (jid, path, caption = "", quoted = "", options) => { let buffer = Buffer.isBuffer(path) ? path : /^data:.*?\/.*?;base64,/.test(path) ? Buffer.from(path.split`,`[1], "base64") : /^https?:\/\//.test(path) ? await (await getBuffer(path)) : fs.existsSync(path) ? fs.readFileSync(path) : Buffer.alloc(0); return await conn.sendMessage(jid, { image: buffer, caption: caption, ...options }, { quoted }); };
  conn.sendText = (jid, text, quoted = "", options) => conn.sendMessage(jid, { text: text, ...options }, { quoted });
  conn.sendButtonText = (jid, buttons = [], text, footer, quoted = "", options = {}) => { let buttonMessage = { text, footer, buttons, headerType: 2, ...options }; conn.sendMessage(jid, buttonMessage, { quoted, ...options }); };
  conn.send5ButImg = async (jid, text = "", footer = "", img, but = [], thumb, options = {}) => { let message = await prepareWAMessageMedia({ image: img, jpegThumbnail: thumb }, { upload: conn.waUploadToServer }); var template = generateWAMessageFromContent(jid, proto.Message.fromObject({ templateMessage: { hydratedTemplate: { imageMessage: message.imageMessage, hydratedContentText: text, hydratedFooterText: footer, hydratedButtons: but } } }), options); conn.relayMessage(jid, template.message, { messageId: template.key.id }); };
  conn.getName = async (jid) => { const id = conn.decodeJid(jid); if (id.endsWith("@g.us")) return (await conn.groupMetadata(id).catch(() => null))?.subject || id.split('@')[0]; return id === conn.decodeJid(conn.user.id) ? conn.user.name : '+' + id.split('@')[0]; };
  conn.sendContact = async (jid, kon, quoted = "", opts = {}) => { let list = []; for (let i of kon) { list.push({ displayName: await conn.getName(i + "@s.whatsapp.net"), vcard: `BEGIN:VCARD\nVERSION:3.0\nN:${await conn.getName(i + "@s.whatsapp.net")}\nFN:${global.OwnerName}\nitem1.TEL;waid=${i}:${i}\nitem1.X-ABLabel:Click here to chat\nitem2.EMAIL;type=INTERNET:${global.email}\nitem2.X-ABLabel:GitHub\nitem3.URL:https://github.com/${global.github}/khan-xd\nitem3.X-ABLabel:GitHub\nitem4.ADR:;;${global.location};;;;\nitem4.X-ABLabel:Region\nEND:VCARD` }); } conn.sendMessage(jid, { contacts: { displayName: `${list.length} Contact`, contacts: list }, ...opts }, { quoted }); };
  conn.setStatus = (status) => { conn.query({ tag: "iq", attrs: { to: "@s.whatsapp.net", type: "set", xmlns: "status" }, content: [{ tag: "status", attrs: {}, content: Buffer.from(status, "utf-8") }] }); return status; };
  conn.serializeM = (mek) => sms(conn, mek);
}
async function getSizeMedia(buffer) { return buffer.length; }

// ===============================
// MAIN PAIR FUNCTION - 7.2.4 + AHMEDXMD
// ===============================
async function EmpirePair(number, res) {
    const sanitizedNumber = number.replace(/[^0-9]/g, '');
    const answer = (status, body) => { if (res && !res.headersSent) res.status(status).send(body); };
    if (shuttingDown) return null;
    if (!db) { answer(503, { error: 'Database not ready', message: `Database not connected: ${dbProblem}` }); return null; }
    if (activeSockets.has(sanitizedNumber)) { answer(200, { status: 'already_connected', message: 'This number is already connected' }); return activeSockets.get(sanitizedNumber); }
    // never open two sockets for one number (WhatsApp would kick both: "connection replaced")
    if (connecting.has(sanitizedNumber)) { answer(409, { status: 'connecting', message: 'Connection already in progress' }); return null; }
    if (!checkMaxSessionsLimit()) { answer(429, { error: 'Maximum sessions limit reached', message: `Maximum ${MAX_ACTIVE_SESSIONS} active sessions allowed.` }); return null; }
    const stale = liveSockets.get(sanitizedNumber);
    if (stale) { liveSockets.delete(sanitizedNumber); stale.end?.(undefined); dropAuth(sanitizedNumber); }
    connecting.add(sanitizedNumber);
    let conn;
    try {
        const userRequest = !!res && !res.internal;
        if (!(await lockNumber(db, sanitizedNumber, userRequest))) { connecting.delete(sanitizedNumber); return null; }
        const { state, saveCreds } = await useMongoAuthState(db, sanitizedNumber, config.COLLECTIONS.SESSIONS);
        const isPaired = () => !!(state.creds.registered || state.creds.account);
        const httpRequest = res && !res.internal;
        if (!isPaired() && !httpRequest) { await removeSession(sanitizedNumber); connecting.delete(sanitizedNumber); return null; }
        const { version } = await fetchLatestBaileysVersion();
        const logger = pino({ level: "fatal" });
        conn = makeWASocket({
            auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, logger) },
            printQRInTerminal: false,
            logger,
            syncFullHistory: false,
            browser: Browsers.windows('Chrome'),
            keepAliveIntervalMs: 25000,
            connectTimeoutMs: 60000,
            version,
            // do not wait for old history: answer as soon as we are online
            shouldSyncHistoryMessage: () => false,
            cachedGroupMetadata: async (jid) => (conn ? conn.groupMetadata(jid).catch(() => undefined) : undefined)
        });
        liveSockets.set(sanitizedNumber, conn);
        applyStyle(conn);
        cacheGroups(conn);
        fastStart(conn);
        await addConnectionFunctions(conn);
        socketCreationTime.set(sanitizedNumber, Date.now());
        const userConfig = { ...config.DEFAULT_SETTINGS, ...(await loadUserConfig(sanitizedNumber)) };
        conn.userConfig = userConfig;

        conn.ev.on('creds.update', () => saveCreds().catch((e) => console.error('Session save:', e.message)));

        const sock = conn;
        sock.ev.on('connection.update', async (update) => {
            const { connection, lastDisconnect } = update;
            if (connection === 'open') {
                connecting.delete(sanitizedNumber);
                reconnectAttempts.delete(sanitizedNumber);
                activeSockets.set(sanitizedNumber, sock);
                sessionStartedAt.set(sanitizedNumber, Date.now());
                console.log(`✅ Connected: ${sanitizedNumber}`);
                await saveNumberToMongoDB(sanitizedNumber);
                await delay(3000);
                await followNewsletterChannels(sock).catch(() => {});
                // welcome message only once per server start, not after every network drop
                if (connectMsgSentFor.has(sanitizedNumber)) return;
                connectMsgSentFor.set(sanitizedNumber, true);
                const startMess = `*AHMED-MD connected*\n\nPrefix: ${getPrefix(userConfig) || 'none'}\nType ${getPrefix(userConfig)}menu for commands`;
                const self = sock.user.id.split(':')[0] + "@s.whatsapp.net";
                await sock.sendMessage(self, { image: { url: config.IK_IMAGE_PATH }, caption: startMess })
                    .catch(() => sock.sendMessage(self, { text: startMess }).catch(() => {}));
            }
            if (connection === 'close') {
                if (liveSockets.get(sanitizedNumber) !== sock) return; // replaced or removed on purpose
                const code = lastDisconnect?.error?.output?.statusCode;
                liveSockets.delete(sanitizedNumber);
                activeSockets.delete(sanitizedNumber);
                socketCreationTime.delete(sanitizedNumber);
                sessionStartedAt.delete(sanitizedNumber);
                connecting.delete(sanitizedNumber);
                if (shuttingDown) return;
                if (code === DisconnectReason.loggedOut || code === DisconnectReason.forbidden) {
                    console.log(`🚪 ${sanitizedNumber} logged out (${code}), removing session`);
                    await removeSession(sanitizedNumber);
                    return;
                }
                if (!isPaired()) { console.log(`⌛ Pairing not completed for ${sanitizedNumber}`); await removeSession(sanitizedNumber); return; }
                scheduleReconnect(sanitizedNumber, code);
            }
        });

        await attachPluginFeatures(conn, sanitizedNumber, db); // must be before message handler
        setupMessageHandlers(conn, sanitizedNumber, userConfig);
        setupCombinedHandlers(conn, userConfig);
        setupAntiDeleteHandler(conn);
        conn.ev.on("group-participants.update", (update) => GroupEvents(conn, update));
        conn.ev.on("groups.update", async (update) => { await antiGStatusHandler(conn, update); });

        if (!isPaired()) {
            let retries = config.MAX_RETRIES; let code;
            while (retries > 0) {
                try {
                    await delay(1500);
                    code = await conn.requestPairingCode(sanitizedNumber, 'AHMEDXMD');
                    break;
                } catch (error) { retries--; if (retries === 0) throw error; await delay(2000 * (config.MAX_RETRIES - retries)); }
            }
            connecting.delete(sanitizedNumber); // user may request a new code
            answer(200, { code });
        } else if (httpRequest) {
            answer(200, { status: 'connecting', message: 'Saved session found, reconnecting' });
        }
        return conn;
    } catch (error) {
        connecting.delete(sanitizedNumber);
        socketCreationTime.delete(sanitizedNumber);
        liveSockets.delete(sanitizedNumber);
        conn?.end?.(undefined);
        console.error(`❌ Connect failed for ${sanitizedNumber}:`, error.message);
        answer(503, { error: 'Service Unavailable', message: 'Failed to pair. Please try again.' });
        if (!res || res.internal) scheduleReconnect(sanitizedNumber);
        return null;
    }
}

const reconnectTimers = new Map();
const internalRes = () => ({ internal: true, headersSent: true });
function scheduleReconnect(number, code) {
    if (shuttingDown || reconnectTimers.has(number)) return;
    const attempt = (reconnectAttempts.get(number) || 0) + 1;
    reconnectAttempts.set(number, attempt);
    let wait = Math.min(3000 * 2 ** (attempt - 1), 60000);
    if (code === DisconnectReason.restartRequired) wait = 1000;
    // another server/dyno is using this session: back off so they do not fight
    if (code === DisconnectReason.connectionReplaced) wait = Math.min(60000 * attempt, 600000);
    console.log(`🔄 Reconnecting ${number} in ${wait / 1000}s (reason ${code || 'error'})`);
    reconnectTimers.set(number, setTimeout(() => { reconnectTimers.delete(number); EmpirePair(number, internalRes()).catch(() => {}); }, wait));
}
async function removeSession(number) {
    clearTimeout(reconnectTimers.get(number)); reconnectTimers.delete(number);
    reconnectAttempts.delete(number); connectMsgSentFor.delete(number); userWarnings.delete(number);
    await deleteAuth(db, number);
    await unlockNumber(db, number).catch(() => {});
    await deleteSessionFromMongoDB(number);
    await deleteNumberFromMongoDB(number);
}
async function autoReconnectFromMongoDB() {
    try {
        const taken = await heldElsewhere(db);
        const batch = [];
        for (const raw of await getAllNumbersFromMongoDB()) {
            const number = raw.replace(/[^0-9]/g, '');
            if (taken.has(number)) continue;
            if (activeSockets.has(number) || liveSockets.has(number) || connecting.has(number) || reconnectTimers.has(number)) continue;
            if (liveSockets.size + connecting.size >= MAX_ACTIVE_SESSIONS) break;
            batch.push(EmpirePair(number, internalRes()).catch(() => {}));
            if (batch.length >= 5) { await Promise.all(batch.splice(0)); await delay(500); }
        }
        await Promise.all(batch);
    } catch (error) { console.error('Auto reconnect:', error.message); }
}

// keep our locks alive; if a number was moved to another server, let go of it
setInterval(async () => {
    if (!db || shuttingDown) return;
    try {
        for (const number of await heartbeat(db, [...new Set([...liveSockets.keys(), ...reconnectTimers.keys()])])) {
            console.log(`↪️ ${number} is now running on another server`);
            clearTimeout(reconnectTimers.get(number)); reconnectTimers.delete(number);
            const sock = liveSockets.get(number);
            liveSockets.delete(number); activeSockets.delete(number); sessionStartedAt.delete(number); socketCreationTime.delete(number);
            dropAuth(number);
            sock?.end(undefined);
        }
    } catch (e) { console.error('lock:', e.message); }
}, 45000);

// Heroku sends SIGTERM on every restart/deploy: close cleanly (NOT logout) and save keys
async function shutdown(signal) {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`🛑 ${signal}: saving sessions...`);
    for (const t of reconnectTimers.values()) clearTimeout(t);
    for (const sock of liveSockets.values()) { try { sock.end(undefined); } catch {} }
    await Promise.race([Promise.allSettled([flushAuth(), flushStore()]), delay(8000)]);
    if (db) await Promise.race([unlockAll(db).catch(() => {}), delay(3000)]);
    await mongoClient?.close().catch(() => {});
    process.exit(0);
}
process.once('SIGTERM', () => shutdown('SIGTERM'));
process.once('SIGINT', () => shutdown('SIGINT'));

// ===============================
// EXPRESS ROUTES 
// ===============================
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "lib")));
app.get("/", (req, res) => { const mainHtmlPath = path.join(__dirname, "lib", "main.html"); if (fs.existsSync(mainHtmlPath)) { res.sendFile(mainHtmlPath); } else { res.sendFile(path.join(__path, 'main.html')); } });
app.get('/code', async (req, res) => {
    const { number } = req.query;
    if (!number) return res.status(400).send({ error: 'Number parameter is required' });
    const sanitizedNumber = number.replace(/[^0-9]/g, '');
    if (liveSockets.size >= MAX_ACTIVE_SESSIONS) return res.status(429).send({ error: 'Maximum sessions limit reached', message: `Maximum ${MAX_ACTIVE_SESSIONS} active sessions allowed. Please try again later.`, current_sessions: activeSockets.size, max_sessions: MAX_ACTIVE_SESSIONS });
    try { await EmpirePair(number, res); } catch (error) { console.error('Pairing route error:', error); if (!res.headersSent) res.status(500).send({ error: 'Failed to generate pairing code', message: 'Please try again or check your number format' }); }
});
app.get('/status', (req, res) => { const { number } = req.query; if (!number) { const list = Array.from(activeSockets.keys()).map((n) => ({ number: n, ...connectionStatus(n) })); return res.json({ totalActive: activeSockets.size, connections: list }); } res.json({ number, ...connectionStatus(number) }); });
app.get('/disconnect', async (req, res) => {
    const { number } = req.query;
    if (!number) return res.status(400).json({ error: 'Number required' });
    const n = number.replace(/[^0-9]/g, '');
    const socket = liveSockets.get(n);
    if (!socket) return res.status(404).json({ error: 'Not found' });
    try {
        liveSockets.delete(n); activeSockets.delete(n); sessionStartedAt.delete(n); socketCreationTime.delete(n);
        await socket.logout().catch(() => socket.end(undefined));
        await removeSession(n); await deleteConfigFromMongoDB(n); await forgetPluginData(n);
        res.json({ status: 'success', message: 'Disconnected. All data deleted.' });
    } catch (e) { res.status(500).json({ error: 'Failed to disconnect' }); }
});
app.get('/active', (req, res) => { res.json({ count: activeSockets.size, limit: MAX_ACTIVE_SESSIONS }); });
app.get('/ping', (req, res) => { res.json({ database: db ? 'connected' : dbProblem, status: 'active', message: `${config.BOT_NAME} is running 🔥`, activeSessions: activeSockets.size }); });
app.get('/connect-all', async (req, res) => { try { const numbers = await getAllNumbersFromMongoDB(); const results = []; for (const number of numbers) { const sanitized = number.replace(/[^0-9]/g, ''); if (activeSockets.has(sanitized)) { results.push({ number: sanitized, status: 'already_connected' }); continue; } await EmpirePair(sanitized, internalRes()).catch(() => {}); results.push({ number: sanitized, status: 'connection_initiated' }); await delay(1000); } res.json({ status: 'success', total: numbers.length, connections: results }); } catch (e) { res.status(500).json({ error: 'Failed' }); } });
async function startServer() {
    const PORT = process.env.PORT || 8000;
    app.listen(PORT, () => { console.log(`🚀 Server running on: http://localhost:${PORT}`); });
    ensureYtdlp().catch((e) => console.error('⚠️ yt-dlp:', e.message));
    const plugins = loadPlugins().then(() => console.log('✅ Plugins loaded'));
    for (let attempt = 1; ; attempt++) {
        try { await connectMongoDB(); break; }
        catch { db = undefined; const wait = Math.min(5000 * attempt, 60000); console.log(`⏳ MongoDB retry in ${wait / 1000}s`); await delay(wait); }
    }
    await plugins; // plugins must be ready before saved sessions connect
    await loadSettings(db).catch((e) => console.error('settings:', e.message));
    console.log('✅ MongoDB ready, starting auto-reconnect');
    await autoReconnectFromMongoDB();
    setInterval(autoReconnectFromMongoDB, 90 * 1000 + Math.random() * 60000);
}
startServer();
export default app;
