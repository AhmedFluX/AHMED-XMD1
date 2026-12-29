import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import axios from 'axios';
import FormData from 'form-data';
import ffmpegInstaller from '@ffmpeg-installer/ffmpeg';
import sharp from 'sharp';
import { TEMP_DIR, saveTemp } from './message.js';

const run = promisify(execFile);
const ff = ffmpegInstaller.path;
const tmp = (ext) => path.join(TEMP_DIR, `out-${Date.now()}-${Math.floor(Math.random() * 1e5)}.${ext}`);
async function ffmpeg(args, ext) {
    const out = tmp(ext);
    await run(ff, ['-y', '-hide_banner', '-loglevel', 'error', ...args, out], { timeout: 240000, maxBuffer: 1 << 24 });
    const buf = fs.readFileSync(out);
    fs.unlinkSync(out);
    return buf;
}
const num = (v, d = 0) => (Number.isFinite(Number(v)) ? String(Number(v)) : String(d));
const H264 = ['-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p'];

export async function getFfmpegBuffer(file, name, mode) {
    const ext = name.split('.').pop();
    const [kind, level] = String(mode).split(',');
    const map = {
        right: ['-vf', 'transpose=1'], left: ['-vf', 'transpose=2'], flip: ['-vf', 'hflip'],
        opus: ['-vn', '-c:a', 'libopus'], mp3: ['-vn', '-c:a', 'libmp3lame'],
        photo: ['-frames:v', '1'], videor: ['-vf', 'reverse', '-af', 'areverse', ...H264], audior: ['-af', 'areverse'],
        compress: [...H264, '-crf', '32', '-vf', 'scale=trunc(iw/4)*2:-2'],
        bass: ['-vn', '-af', `bass=g=${num(level, 10)}`], treble: ['-vn', '-af', `treble=g=${num(level, 10)}`],
        pitch: ['-vn', '-af', 'asetrate=44100*0.8,aresample=44100'], lowmp3: ['-vn', '-af', 'asetrate=44100*1.25,aresample=44100'],
        histo: ['-filter_complex', '[0:a]showspectrum=s=640x480:slide=scroll,format=yuv420p[v]', '-map', '[v]', '-map', '0:a', ...H264],
        vector: ['-filter_complex', '[0:a]avectorscope=s=480x480,format=yuv420p[v]', '-map', '[v]', '-map', '0:a', ...H264],
        avec: ['-filter_complex', '[0:a]showwaves=s=640x360:mode=line,format=yuv420p[v]', '-map', '[v]', '-map', '0:a', ...H264]
    };
    return ffmpeg(['-i', file, ...(map[kind] || [])], ext);
}
export const audioCut = (f, start, dur) => ffmpeg(['-ss', num(start), '-t', num(dur), '-i', f, '-vn'], 'mp3');
export const videoTrim = (f, start, dur) => ffmpeg(['-ss', num(start), '-t', num(dur), '-i', f, ...H264], 'mp4');
export async function videoHeightWidth(file) {
    const { stderr } = await run(ff, ['-hide_banner', '-i', file]).catch((e) => e);
    const m = String(stderr).match(/Video:.*?(\d{2,5})x(\d{2,5})/);
    return { width: Number(m?.[1] || 0), height: Number(m?.[2] || 0) };
}
export const cropVideo = (f, w, h, x, y) => ffmpeg(['-i', f, '-vf', `crop=${num(w)}:${num(h)}:${num(x)}:${num(y)}`, ...H264], 'mp4');
export const blackVideo = (f) => ffmpeg(['-f', 'lavfi', '-i', 'color=c=black:s=640x640', '-i', f, '-map', '0:v', '-map', '1:a', '-shortest', ...H264], 'mp4');
export async function mergeVideo() {
    const dir = path.join(TEMP_DIR, 'merge');
    const files = fs.readdirSync(dir).sort((a, b) => parseInt(a) - parseInt(b));
    const inputs = files.flatMap((f) => ['-i', path.join(dir, f)]);
    const scale = files.map((_, i) => `[${i}:v]scale=720:720:force_original_aspect_ratio=decrease,pad=720:720:-1:-1,setsar=1,fps=30[v${i}];`).join('');
    const join = files.map((_, i) => `[v${i}][${i}:a]`).join('');
    const out = await ffmpeg([...inputs, '-filter_complex', `${scale}${join}concat=n=${files.length}:v=1:a=1[v][a]`, '-map', '[v]', '-map', '[a]', ...H264], 'mp4');
    fs.rmSync(dir, { recursive: true, force: true });
    return out;
}
export async function avm(files) {
    const dir = path.join(TEMP_DIR, 'avm');
    const video = files.find((f) => f.startsWith('video'));
    const audio = files.find((f) => f.startsWith('audio'));
    if (!video || !audio) throw new Error('Add one video and one audio first');
    const out = await ffmpeg(['-i', path.join(dir, video), '-i', path.join(dir, audio), '-map', '0:v', '-map', '1:a', '-shortest', ...H264], 'mp4');
    fs.rmSync(dir, { recursive: true, force: true });
    return out;
}
export async function PDF() {
    const { default: PDFDocument } = await import('pdfkit');
    const dir = path.join(TEMP_DIR, 'pdf');
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).sort((a, b) => parseInt(a) - parseInt(b)) : [];
    if (!files.length) throw new Error('Add pages first with page <number>');
    const doc = new PDFDocument({ autoFirstPage: false });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    const done = new Promise((r) => doc.on('end', r));
    for (const f of files) {
        const img = await sharp(path.join(dir, f)).jpeg().toBuffer();
        const { width, height } = await sharp(img).metadata();
        doc.addPage({ size: [width, height] }).image(img, 0, 0, { width, height });
    }
    doc.end();
    await done;
    fs.rmSync(dir, { recursive: true, force: true });
    return Buffer.concat(chunks);
}
export const toOpus = (file) => ffmpeg(['-i', file, '-vn', '-t', '30', '-c:a', 'aac'], 'm4a');

// stickers
async function makeSticker(input, id, packname, author, type = 'default') {
    const { Sticker } = await import('wa-sticker-formatter');
    const config = (await import('../../config.js')).default;
    return new Sticker(input, { pack: packname ?? config.STICKER_NAME, author: author ?? config.OWNER_NAME, type, quality: 60 }).toBuffer();
}
export const sticker = (_mode, file, _type, id) => makeSticker(fs.readFileSync(file), id);
export const circleSticker = (file, _v, id) => makeSticker(fs.readFileSync(file), id, undefined, undefined, 'circle');
export const addExif = (media, match = '', id) => { const [pack, author] = String(match).split(','); return makeSticker(media, id, pack || undefined, author || undefined); };
export async function extractExif(buffer) {
    const webp = (await import('node-webpmux')).default;
    const img = new webp.Image();
    await img.load(buffer);
    if (!img.exif) return null;
    try {
        const j = JSON.parse(img.exif.subarray(22).toString('utf8'));
        return { packId: j['sticker-pack-id'], packname: j['sticker-pack-name'], author: j['sticker-pack-publisher'], emojis: (j.emojis || []).join(' ') };
    } catch { return null; }
}
export async function webpToMp4(file) {
    const meta = await sharp(file, { animated: true }).metadata();
    const gif = tmp('gif');
    await sharp(file, { animated: true }).gif().toFile(gif);
    const out = await ffmpeg(['-i', gif, '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2', ...H264, ...(meta.pages > 1 ? [] : ['-t', '1'])], 'mp4');
    fs.unlinkSync(gif);
    return out;
}
export async function hasAudioStream(file) {
    const { stderr } = await run(ff, ['-hide_banner', '-i', file]).catch((e) => e);
    return /Audio:/.test(String(stderr));
}
export async function addAudioToVideo(video, audio) {
    const v = await saveTemp(video, 'v');
    const a = await saveTemp(audio, 'a');
    return ffmpeg(['-i', v, '-i', a, '-map', '0:v', '-map', '1:a', '-shortest', ...H264], 'mp4');
}
export async function addAudioMetaData(buffer, title = '', artist = '', album = '', cover) {
    const src = await saveTemp(buffer, 'meta');
    let art;
    if (typeof cover === 'string' && cover.startsWith('http')) {
        try { art = await saveTemp(await sharp((await axios.get(cover, { responseType: 'arraybuffer' })).data).jpeg().toBuffer(), 'cover'); } catch {}
    }
    return ffmpeg(['-i', src, ...(art ? ['-i', art, '-map', '0:a', '-map', '1:v', '-c:v', 'copy', '-disposition:v', 'attached_pic'] : ['-map', '0:a']), '-c:a', 'libmp3lame', '-id3v2_version', '3', '-metadata', `title=${title}`, '-metadata', `artist=${artist}`, '-metadata', `album=${album}`], 'mp3');
}

// hosting, screenshot, background removal
export async function uploadFile(file) {
    const form = new FormData();
    form.append('reqtype', 'fileupload');
    form.append('fileToUpload', fs.createReadStream(file));
    const { data } = await axios.post('https://catbox.moe/user/api.php', form, { headers: form.getHeaders(), maxBodyLength: Infinity });
    return String(data).trim();
}
export const getUrl = (file) => uploadFile(file);
export const getImgUrl = async (url) => {
    const res = await axios.get(url, { maxRedirects: 5 });
    const final = res.request?.res?.responseUrl || url;
    return new URL(final).searchParams.get('imgurl') || final;
};
export async function takeScreenshot(url, mode) {
    const target = `https://image.thum.io/get/png/width/1280/${mode === 'full' ? 'fullpage/' : 'crop/720/'}noanimate/${url}`;
    return Buffer.from((await axios.get(target, { responseType: 'arraybuffer', timeout: 60000 })).data);
}
export async function removeBg(file, key) {
    if (!key) return 'Set the key first: setvar RMBG_KEY=your_key (from remove.bg)';
    const form = new FormData();
    form.append('image_file', fs.createReadStream(file));
    form.append('size', 'auto');
    try {
        const res = await axios.post('https://api.remove.bg/v1.0/removebg', form, { headers: { ...form.getHeaders(), 'X-Api-Key': key }, responseType: 'arraybuffer' });
        return Buffer.from(res.data);
    } catch (e) { return `remove.bg error (${e.response?.status || e.message})`; }
}
export async function photoEditor(input, effect) {
    const img = sharp(input).rotate();
    const fx = {
        sketch: () => img.grayscale().convolve({ width: 3, height: 3, kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1] }).negate({ alpha: false }),
        pencil: () => img.grayscale().normalize().sharpen({ sigma: 3 }),
        color: () => img.modulate({ saturation: 1.8 }),
        dark: () => img.modulate({ brightness: 0.55 }),
        enhance: () => img.normalize().sharpen(),
        cartoon: () => img.median(5).modulate({ saturation: 1.5 }).sharpen({ sigma: 2 })
    };
    if (!fx[effect]) throw new Error(`"${effect}" effect needs an external AI service that is not available`);
    return fx[effect]().jpeg().toBuffer();
}
export const tts = async (lang, text) => {
    const google = await import('google-tts-api');
    const api = google.default?.getAllAudioBase64 ? google.default : google;
    const parts = await api.getAllAudioBase64(text, { lang: lang || 'en' });
    return Buffer.concat(parts.map((p) => Buffer.from(p.base64, 'base64')));
};
export const trt = async (text, to = 'en', from) => {
    const { data } = await axios.get('https://translate.googleapis.com/translate_a/single', { params: { client: 'gtx', sl: from || 'auto', tl: to, dt: 't', q: text } });
    return data[0].map((x) => x[0]).join('');
};
export const getJson = async (url) => (await axios.get(url, { timeout: 60000, validateStatus: () => true })).data;
