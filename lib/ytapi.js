// last fallback when YouTube blocks yt-dlp: public download APIs used by the old plugins
import axios from 'axios';
const AUDIO = ['https://api.siputzx.my.id/api/d/ytmp3?url=', 'https://api.nexoracle.com/downloader/ytmp3?apikey=free&url=', 'https://api.ryzendesu.vip/api/downloader/ytmp3?url=', 'https://api.akuari.my.id/downloader/youtube?link='];
const VIDEO = ['https://api.nexoracle.com/downloader/ytmp4?apikey=free&url=', 'https://arslan-apis-v2.vercel.app/download/ytmp4?url=', 'https://btch-downloader-api-green.vercel.app/api/download/youtube?url='];

function findLink(data, audio) {
    const found = [];
    (function walk(v, key = '') {
        if (typeof v === 'string') { if (/^https?:\/\//.test(v) && !/youtu\.?be|ytimg|\.(jpe?g|png|webp)(\?|$)/i.test(v)) found.push({ key, v }); }
        else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, `${key}.${k}`);
    })(data);
    const want = audio ? /mp3|audio/i : /mp4|video/i;
    return (found.find((f) => want.test(f.key)) || found.find((f) => /download|dl|url|link/i.test(f.key)))?.v;
}
export async function apiDownload(url, audio, maxBytes) {
    for (const base of audio ? AUDIO : VIDEO) {
        try {
            const { data } = await axios.get(base + encodeURIComponent(url), { timeout: 20000 });
            const link = findLink(data, audio);
            if (!link) continue;
            const res = await axios.get(link, { responseType: 'arraybuffer', timeout: 90000, maxContentLength: maxBytes });
            const type = String(res.headers['content-type'] || '');
            if (res.data.byteLength < 20000 || /text|json|html/.test(type)) continue;
            return Buffer.from(res.data);
        } catch {}
    }
    return null;
}
