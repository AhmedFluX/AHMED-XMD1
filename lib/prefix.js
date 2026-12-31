// PREFIX = null / none / off / empty  =>  commands work without any prefix
export const getPrefix = (u) => { const p = String(u?.PREFIX ?? '.').trim(); return /^(|null|none|false|off)$/i.test(p) ? '' : p; };
// returns the prefix actually used by this message, or null
export function matchPrefix(body, prefix) {
    if (/^\[.+\]$/.test(prefix)) { const c = body.charAt(0); return prefix.slice(1, -1).includes(c) && c ? c : null; }
    return body.startsWith(prefix) ? prefix : null;
}
