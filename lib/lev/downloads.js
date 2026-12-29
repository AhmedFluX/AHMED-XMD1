// Downloader functions powered by yt-dlp
import axios from 'axios';
import * as cheerio from 'cheerio';
import yt from 'yt-search';
import { download, info, safeUrl } from '../ytdlp.js';
import { secondsToHms } from './utils.js';

export const YT_URL_REGEX = /(?:https?:\/\/)?(?:www\.|m\.|music\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})/;
const watch = (id) => (/^https?:/.test(id) ? id : `https://www.youtube.com/watch?v=${id}`);
const shape = (v) => ({ id: v.videoId, title: v.title, duration: v.timestamp, seconds: v.seconds, view: v.views, published: v.ago || '', author: v.author?.name || '', description: v.description, thumbnail: { url: v.thumbnail }, isMusic: false });

export async function yts(query, single = false, limit) {
    if (single) return [shape(await yt({ videoId: query }))];
    const id = YT_URL_REGEX.exec(query)?.[1];
    if (id) return [shape(await yt({ videoId: id }))];
    return (await yt(query)).videos.slice(0, limit ? 10 : 10).map(shape);
}
export const song = async (url) => {
    const r = await download(url, { audio: true });
    return { ...r, thumbnail: { url: r.thumbnail } };
};
export const video = async (id, _session, opts = {}) => (await download(watch(id), { quality: parseInt(opts.videoQuality) || 720 })).buffer;
export const y2mate = {
    get: async (id) => {
        const v = await yt({ videoId: id });
        return { title: v.title, thumbnail: v.thumbnail, time: v.timestamp || secondsToHms(v.seconds), video: { '360p': 1, '480p': 1, '720p': 1 } };
    },
    dl: async (id, type, q) => (await download(watch(id), { audio: type === 'audio', quality: parseInt(q) || 720 })).buffer
};

const one = async (url) => (await download(url)).buffer;
export const facebook = async (url) => [{ quality: 'HD', url: await directUrl(url, 1080) }, { quality: 'SD', url: await directUrl(url, 480) }].filter((x, i, a) => x.url && a.findIndex((y) => y.url === x.url) === i);
async function directUrl(url, height) {
    const j = await info(url);
    const list = (j.formats || [j]).filter((f) => f.url && /^https?/.test(f.protocol || 'https') && f.vcodec !== 'none' && f.acodec !== 'none');
    const best = list.filter((f) => !f.height || f.height <= height).pop() || list.pop();
    return best?.url || j.url;
}
export const instagram = async (url) => {
    const j = await info(url).catch(() => null);
    if (j?.entries?.length) return j.entries.map((e) => e.url).filter(Boolean);
    if (j) return [await one(url)];
    const og = await ogMedia(url);
    return og ? [og] : [];
};
export const tiktok = async (url) => [{ quality: 'video', url: await one(url) }];
export const twitter = async (url) => [{ quality: 'video', url: await directUrl(url, 1080) }];
export const reddit = async (url) => one(url);
export const story = async (match) => {
    const url = /^https?:/.test(match) ? match : `https://www.instagram.com/stories/${encodeURIComponent(match.replace('@', ''))}/`;
    const j = await info(url);
    return (j.entries || [j]).map((e) => e.url).filter(Boolean);
};
async function ogMedia(url) {
    const { data } = await axios.get(safeUrl(url), { headers: { 'User-Agent': 'facebookexternalhit/1.1' }, timeout: 30000 });
    const $ = cheerio.load(data);
    return $('meta[property="og:video"]').attr('content') || $('meta[property="og:image"]').attr('content') || null;
}
export const pinterest = async (url) => { const m = await ogMedia(url); return m ? [m] : []; };
export const pinterestSearch = async (query, limit = 5) => {
    const data = { options: { query, scope: 'pins', page_size: 25 }, context: {} };
    const res = await axios.get('https://www.pinterest.com/resource/BaseSearchResource/get/', { params: { source_url: `/search/pins/?q=${encodeURIComponent(query)}`, data: JSON.stringify(data) }, headers: { 'X-Pinterest-PWS-Handler': 'www/search/[scope].js', 'User-Agent': 'Mozilla/5.0' } });
    return (res.data?.resource_response?.data?.results || []).map((r) => r.images?.orig?.url).filter(Boolean).slice(0, Number(limit) || 5);
};
export async function mediafire(url) {
    const { data } = await axios.get(safeUrl(url), { headers: { 'User-Agent': 'Mozilla/5.0' } });
    return cheerio.load(data)('#downloadButton').attr('href') || null;
}
export const IsSpotify = (s = '') => String(s).match(/open\.spotify\.com\/(?:intl-\w+\/)?(track|playlist|album)\//)?.[1] || false;
const spotifyTitle = async (url) => {
    const { data } = await axios.get(safeUrl(url), { headers: { 'User-Agent': 'facebookexternalhit/1.1' } });
    const $ = cheerio.load(data);
    return `${$('meta[property="og:title"]').attr('content') || ''} ${($('meta[property="og:description"]').attr('content') || '').split('·')[0]}`.trim();
};
export const dowloadTrack = async (input) => {
    const q = /^https?:/.test(input) ? await spotifyTitle(input) : input;
    const r = await download(`ytsearch1:${q}`, { audio: true });
    return { buffer: r.buffer, title: r.title };
};
export const getSpotifyPlaylist = async (url) => {
    const id = url.match(/(playlist|album)\/(\w+)/);
    const { data } = await axios.get(`https://open.spotify.com/embed/${id[1]}/${id[2]}`);
    const json = JSON.parse(cheerio.load(data)('#__NEXT_DATA__').html());
    return (json.props.pageProps.state.data.entity.trackList || []).slice(0, 10).map((t) => ({ title: `${t.title} ${t.subtitle}` }));
};
export async function apkMirror(query) {
    if (/^\d+;;/.test(query) || /^https?:/.test(query)) return { status: 201, result: query.split(';;').pop() };
    const { data } = await axios.get('https://ws75.aptoide.com/api/7/apps/search', { params: { query, limit: 8 } });
    const list = (data?.datalist?.list || []).map((a) => ({ title: `${a.name} ${a.file.vername}`, url: a.file.path }));
    return { status: 201, result: list };
}
