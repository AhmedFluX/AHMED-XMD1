// Royal diamond design for every text and caption, same footer everywhere
export const FOOTER = '> ᴘoᴡᴇʀᴇᴅ вʏ ᴀнᴍᴇᴅ';
export const HEADER = '♛ 💎 *AHMED-MD* 💎 ♛';
export const LINE = '◈━━━━━━ ◆ ━━━━━━◈';
const SMALL = { 'ᴀ': 'a', 'ʙ': 'b', 'ᴄ': 'c', 'ᴅ': 'd', 'ᴇ': 'e', 'ꜰ': 'f', 'ғ': 'f', 'ɢ': 'g', 'ʜ': 'h', 'ɪ': 'i', 'ᴊ': 'j', 'ᴋ': 'k', 'ʟ': 'l', 'ᴍ': 'm', 'ɴ': 'n', 'ᴏ': 'o', 'ᴘ': 'p', 'ǫ': 'q', 'ʀ': 'r', 'ꜱ': 's', 'ᴛ': 't', 'ᴜ': 'u', 'ᴠ': 'v', 'ᴡ': 'w', 'ʏ': 'y', 'ᴢ': 'z', 'в': 'b', 'н': 'h' };
const plain = (t) => t.replace(/[\u{1D400}-\u{1D7FF}]/gu, (c) => c.normalize('NFKC')).replace(/[ᴀʙᴄᴅᴇꜰғɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡʏᴢ]/g, (c) => SMALL[c]);
const flatten = (l) => plain(l).replace(/[вн]/g, (c) => SMALL[c]);

function clean(text) {
    const lines = plain(String(text)).split('\n')
        .filter((l) => !/^[\s╭╮╰╯┌┐└┘├┤━─═┈┉⊷•◈◆]+$/u.test(l) || !l.trim())
        .map((l) => l.replace(/^\s*[╭╰][─━═]*[〔【\[]?\s*/u, '').replace(/^\s*[┃│║]\s?/u, '').replace(/\s*[〕】]\s*[─━═]*[╮⊷]*\s*$/u, '').replace(/[─━═]{3,}[╮╯⊷]*/gu, ''));
    while (lines.length && (!lines.at(-1).trim() || (/(powered\s*by|©)/i.test(flatten(lines.at(-1))) && lines.at(-1).length < 60))) lines.pop();
    return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
export function style(text) {
    const body = clean(text).replace(/^[♛💎\s*]*AHMED-MD[♛💎\s*]*\n/i, '').trim();
    // bare codes and links stay copyable
    if (/^[A-Z0-9-]{6,12}$/.test(body) || /^https?:\/\/\S+$/.test(body)) return body;
    return body ? `${HEADER}\n${LINE}\n\n${body}\n\n${LINE}\n${FOOTER}` : FOOTER;
}
export function applyStyle(conn) {
    const send = conn.sendMessage.bind(conn);
    conn.sendMessage = (jid, content, options) => {
        if (content && !String(jid).endsWith('@newsletter')) {
            const key = typeof content.text === 'string' ? 'text' : typeof content.caption === 'string' ? 'caption' : null;
            if (content.raw) { content = { ...content }; delete content.raw; }
            else if (key && content[key]) content = { ...content, [key]: style(content[key]) };
            else if (!content.caption && (content.image || content.video || content.document) && !content.edit) content = { ...content, caption: FOOTER };
        }
        return send(jid, content, options);
    };
}
