// One simple look everywhere: plain text, no boxes / small-caps, same footer
export const FOOTER = '> ᴘoᴡᴇʀᴇᴅ вʏ ᴀнᴍᴇᴅ';
const SMALL = { 'ᴀ': 'a', 'ʙ': 'b', 'ᴄ': 'c', 'ᴅ': 'd', 'ᴇ': 'e', 'ꜰ': 'f', 'ғ': 'f', 'ɢ': 'g', 'ʜ': 'h', 'ɪ': 'i', 'ᴊ': 'j', 'ᴋ': 'k', 'ʟ': 'l', 'ᴍ': 'm', 'ɴ': 'n', 'ᴏ': 'o', 'ᴘ': 'p', 'ǫ': 'q', 'ʀ': 'r', 'ꜱ': 's', 'ᴛ': 't', 'ᴜ': 'u', 'ᴠ': 'v', 'ᴡ': 'w', 'ʏ': 'y', 'ᴢ': 'z', 'в': 'b', 'н': 'h' };
const plain = (t) => t
    .replace(/[\u{1D400}-\u{1D7FF}]/gu, (c) => c.normalize('NFKC'))
    .replace(/[ᴀʙᴄᴅᴇꜰғɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡʏᴢ]/g, (c) => SMALL[c]);
const OLD_FOOTER = /(powered\s*by|©)/i;
const flatten = (line) => plain(line).replace(/[вн]/g, (c) => SMALL[c]);

export function style(text) {
    let lines = plain(String(text)).split('\n')
        .filter((l) => !/^[\s╭╮╰╯┌┐└┘├┤━─═┈┉⊷•]+$/u.test(l) || !l.trim())
        .map((l) => l.replace(/^\s*[╭╰][─━═]*[〔【\[]?\s*/u, '').replace(/^\s*[┃│║]\s?/u, '').replace(/\s*[〕】]\s*[─━═]*[╮⊷]*\s*$/u, '').replace(/[─━═]{3,}[╮╯⊷]*/gu, ''));
    while (lines.length && (!lines.at(-1).trim() || (OLD_FOOTER.test(flatten(lines.at(-1))) && lines.at(-1).length < 60))) lines.pop();
    const body = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
    return body ? `${body}\n\n${FOOTER}` : FOOTER;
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
