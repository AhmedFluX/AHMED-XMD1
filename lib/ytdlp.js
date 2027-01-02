// yt-dlp system: finds or downloads the binary, then downloads media
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import axios from 'axios';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import { getSetting } from './settings.js';
import { apiDownload } from './ytapi.js';

const run = promisify(execFile);
const BIN_DIR = path.join(process.cwd(), 'bin');
const ASSET = process.platform === 'win32' ? 'yt-dlp.exe'
    : process.platform === 'darwin' ? 'yt-dlp_macos'
    : process.arch === 'arm64' ? 'yt-dlp_linux_aarch64' : 'yt-dlp_linux';
const LOCAL = path.join(BIN_DIR, ASSET);
export const MAX_MB = Number(process.env.MAX_DOWNLOAD_MB || 100);
let binPromise;

export function ensureYtdlp() {
    binPromise ||= (async () => {
        for (const bin of [process.env.YTDLP_PATH, LOCAL, 'yt-dlp'].filter(Boolean)) {
            try { await run(bin, ['--version']); return bin; } catch {}
        }
        console.log('⬇️ Downloading yt-dlp...');
        fs.mkdirSync(BIN_DIR, { recursive: true });
        const res = await axios.get(`https://github.com/yt-dlp/yt-dlp/releases/latest/download/${ASSET}`, { responseType: 'stream', timeout: 120000 });
        const tmp = LOCAL + '.part';
        await new Promise((ok, fail) => res.data.pipe(fs.createWriteStream(tmp)).on('finish', ok).on('error', fail));
        fs.renameSync(tmp, LOCAL);
        fs.chmodSync(LOCAL, 0o755);
        await run(LOCAL, ['--version']);
        console.log('✅ yt-dlp ready');
        return LOCAL;
    })().catch((e) => { binPromise = null; throw e; });
    return binPromise;
}

// cookies come from the .ytcookies command (all servers) or YTDLP_COOKIES (file path or base64)
let cookieFile, cookieSource;
function cookies() {
    const v = getSetting('ytCookies') || process.env.YTDLP_COOKIES || '';
    if (v === cookieSource) return cookieFile;
    cookieSource = v; cookieFile = null;
    if (v && fs.existsSync(v)) cookieFile = v;
    else if (v) { cookieFile = path.join(os.tmpdir(), 'yt-cookies.txt'); fs.writeFileSync(cookieFile, Buffer.from(v, 'base64'), { mode: 0o600 }); }
    return cookieFile;
}

export async function ytdlp(args, timeout = 300000) {
    const bin = await ensureYtdlp();
    const base = ['--no-warnings', '--no-playlist', '--js-runtimes', 'node', '--ffmpeg-location', ffmpegInstaller.path];
    if (cookies()) base.push('--cookies', cookies());
    try {
        const { stdout } = await run(bin, [...base, ...args], { timeout, maxBuffer: 64 * 1024 * 1024 });
        return stdout;
    } catch (e) {
        const line = String(e.stderr || e.message).split('\n').find((l) => l.startsWith('ERROR')) || 'download failed';
        throw new Error(line.replace('ERROR: ', '').slice(0, 300));
    }
}

// only real web links reach yt-dlp (blocks option injection and local/private addresses)
export function safeUrl(u) {
    const url = new URL(String(u).trim());
    if (!/^https?:$/.test(url.protocol) || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|\[)|^172\.(1[6-9]|2\d|3[01])\./.test(url.hostname)) throw new Error('Invalid link');
    return url.href;
}

export async function info(url) { return JSON.parse(await ytdlp(['-J', '--', safeUrl(url)], 90000)); }

export async function search(query, limit = 10) {
    const out = await ytdlp(['-J', '--flat-playlist', '--', `ytsearch${limit}:${query}`], 90000);
    return JSON.parse(out).entries || [];
}

// returns { buffer, title, author, thumbnail, ext }
export async function download(url, opts = {}) {
    const youtube = /^ytsearch|youtu\.?be/.test(url);
    let failure;
    // normal try, then other YouTube "players" which are blocked less often
    for (const player of youtube ? [null, 'tv,web_safari', 'android_vr'] : [null]) {
        try { return await fetchMedia(url, { ...opts, player }); }
        catch (e) { failure = e; if (!/not a bot|Sign in|403|format is not available|player response/i.test(e.message)) break; }
    }
    if (!youtube) throw failure;
    let title = opts.title || url.match(/^ytsearch\d*:(.+)$/)?.[1];
    if (/^https?:/.test(url)) {
        const buffer = await apiDownload(url, !!opts.audio, MAX_MB * 1048576);
        if (buffer) return { buffer, title: title || 'media', author: '', ext: opts.audio ? 'mp3' : 'mp4' };
        title ||= (await axios.get('https://www.youtube.com/oembed', { params: { url, format: 'json' } }).catch(() => null))?.data?.title;
    }
    if (opts.audio && title) { try { return await fetchMedia(`scsearch1:${title}`, opts); } catch {} }
    if (/not a bot|Sign in/i.test(failure.message)) throw new Error('YouTube ne is server ko block kiya hai. Developer .ytcookies set kare');
    throw failure;
}
async function fetchMedia(url, { audio = false, quality = 720, player = null } = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ydl-'));
    try {
        const target = /^(yt|sc)search/.test(url) ? url : safeUrl(url);
        const format = audio
            ? ['-f', 'ba/b', '-x', '--audio-format', 'mp3', '--audio-quality', '128K']
            : ['-f', `bv*[height<=${quality}][vcodec^=avc1]+ba[ext=m4a]/b[height<=${quality}][ext=mp4]/bv*[height<=${quality}]+ba/b`, '--merge-output-format', 'mp4'];
        const out = await ytdlp([...(player ? ['--extractor-args', `youtube:player_client=${player}`] : []), ...format, '--max-filesize', `${MAX_MB}M`, '--no-simulate', '--print', '%(.{title,uploader,thumbnail})j', '-o', path.join(dir, 'file.%(ext)s'), '--', target]);
        const file = fs.readdirSync(dir).find((f) => f.startsWith('file.') && !f.endsWith('.part'));
        if (!file) throw new Error(`File is larger than ${MAX_MB}MB or unavailable`);
        const meta = JSON.parse(out.trim().split('\n').pop());
        const buffer = fs.readFileSync(path.join(dir, file));
        if (buffer.length > MAX_MB * 1048576) throw new Error(`File is larger than ${MAX_MB}MB`);
        return { buffer, title: meta.title || 'media', author: meta.uploader || '', thumbnail: meta.thumbnail, ext: path.extname(file).slice(1) };
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
