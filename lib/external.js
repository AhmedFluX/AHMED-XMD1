// Runs CommonJS plugins (AHMED / KHAN style and Levanter style) inside this ESM bot
import path from 'node:path';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import * as command from '../command.js';
import config from '../config.js';
import * as libIndex from './index.js';
import * as lev from './lev/index.js';

const LIB = path.dirname(fileURLToPath(import.meta.url));
const nodeRequire = createRequire(import.meta.url);
const flatten = (m) => {
    if (m?.[Symbol.toStringTag] !== 'Module') return m;
    const d = m.default;
    const named = Object.keys(m).filter((k) => k !== 'default');
    if (typeof d === 'function') {
        if (!named.length) return d;
        // keep both: callable default AND the named exports (e.g. Baileys, node-fetch)
        const fn = function (...args) { return new.target ? Reflect.construct(d, args) : d.apply(this, args); };
        for (const [k, v] of [...Object.entries(d), ...named.map((k) => [k, m[k]]), ['default', d]]) Object.defineProperty(fn, k, { value: v, enumerable: true, writable: true, configurable: true });
        return fn;
    }
    if (!d || typeof d !== 'object') return m;
    return Object.getPrototypeOf(d) === Object.prototype ? { ...m, ...d } : d; // keep class instances intact
};
const fakevCard = { key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }, message: { contactMessage: { displayName: '© 𝐀𝐇𝐌𝐄𝐃-𝐌𝐃', vcard: 'BEGIN:VCARD\nVERSION:3.0\nFN:AHMED-MD\nEND:VCARD' } } };

function pluginRequire(spec) {
    if (!spec.startsWith('.') && !spec.startsWith('/')) return flatten(nodeRequire(spec));
    const clean = spec.replace(/^.*?\/\.\./, '..').replace(/\.js$/, '').replace(/\/+$/, '');
    const base = clean.split('/').pop();
    if (['command', 'arslan'].includes(base)) return command;
    if (['config', 'set', 'settings'].includes(base)) return config;
    if (base === 'fakevCard') return Object.assign({ ...fakevCard }, { fakevCard });
    if (base === 'lib') return { ...libIndex, ...lev };
    const exact = path.resolve(LIB, '..', 'plugins', spec.endsWith('.js') ? spec : `${spec}.js`);
    if (fs.existsSync(exact)) return flatten(nodeRequire(exact));
    const file = path.join(LIB, `${base}.js`);
    if (fs.existsSync(file)) return flatten(nodeRequire(file));
    return { ...lev, ...command };
}

const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
export const isCommonJs = (code) => /\brequire\s*\(|module\.exports/.test(code) && !/^\s*(import\s+[\w{*'"]|export\s)/m.test(code);
export async function runExternal(code, filename) {
    const module = { exports: {} };
    await new AsyncFunction('require', 'module', 'exports', '__filename', '__dirname', code)(pluginRequire, module, module.exports, filename, path.dirname(filename));
}
