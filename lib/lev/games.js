import * as db from './store.js';
import { jidToNum } from './utils.js';

const tag = (j) => `@${jidToNum(j)}`;
const games = new Map();
const WINS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const board = (g) => [0, 3, 6].map((r) => g.cells.slice(r, r + 3).map((c, i) => c || `${r + i + 1}️⃣`).join(' ')).join('\n');

export async function ticTacToe(jid, me, opponent, session, mode) {
    const g = { players: [me, opponent], cells: Array(9).fill(''), turn: 0, moves: [[], []], mode };
    games.set(`${session}|${jid}`, g);
    return { text: `${tag(me)} ❌ vs ${tag(opponent)} ⭕\n\n${board(g)}\n\n${tag(me)}: send 1-9` };
}
export const delTicTacToe = async (session) => { let found = false; for (const k of games.keys()) if (k.startsWith(session + '|')) { games.delete(k); found = true; } return found; };
export const isTactacToe = (jid, session) => games.has(`${session}|${jid}`);
export async function playTicTacToe(message) {
    const g = games.get(`${message.id}|${message.jid}`);
    const n = Number(message.text) - 1;
    if (!g || !/^[1-9]$/.test(message.text) || jidToNum(message.participant) !== jidToNum(g.players[g.turn]) || g.cells[n]) return false;
    const mark = g.turn ? '⭕' : '❌';
    g.cells[n] = mark;
    g.moves[g.turn].push(n);
    if (g.mode === 'infinite' && g.moves[g.turn].length > 3) g.cells[g.moves[g.turn].shift()] = '';
    const won = WINS.some((w) => w.every((i) => g.cells[i] === mark));
    const draw = !won && g.cells.every(Boolean);
    const player = g.players[g.turn];
    g.turn ^= 1;
    if (won || draw) games.delete(`${message.id}|${message.jid}`);
    await message.send(`${board(g)}\n\n${won ? `🏆 ${tag(player)} wins!` : draw ? 'Draw!' : `Turn: ${tag(g.players[g.turn])}`}`, { contextInfo: { mentionedJid: g.players } });
    return true;
}

// word chain
const chains = new Map();
async function isWord(w) {
    try { return (await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${w}`)).status !== 404; } catch { return true; }
}
export const wcg = {
    async start_game(jid, player, mode, session) {
        const key = `${session}|${jid}`;
        if (chains.has(key)) return;
        const letter = 'abcdefghilmnoprstw'[Math.floor(Math.random() * 18)];
        chains.set(key, { letter, used: new Set(), mode, scores: {} });
        const conn = chains.sender;
        await conn?.sendMessage(jid, { text: `🔤 Word Chain started!\nSend a word starting with *${letter.toUpperCase()}* (3+ letters).\nEnd: wcg end` });
    },
    async end(jid, _p, session) {
        const g = chains.get(`${session}|${jid}`);
        if (!g) return;
        chains.delete(`${session}|${jid}`);
        const top = Object.entries(g.scores).sort((a, b) => b[1] - a[1]);
        await chains.sender?.sendMessage(jid, { text: `Game over!\n${top.map(([p, s]) => `${tag(p)}: ${s}`).join('\n') || 'No scores'}`, mentions: top.map(([p]) => p) });
    }
};
export const setGameSocket = (conn) => { chains.sender = conn; };
export async function playWordChain(message) {
    const g = chains.get(`${message.id}|${message.jid}`);
    const word = message.text.trim().toLowerCase();
    if (!g || !/^[a-z]{3,}$/.test(word) || word[0] !== g.letter) return false;
    if (g.used.has(word) || !(await isWord(word))) { await message.send(g.used.has(word) ? 'Already used!' : 'Not a valid word!'); return true; }
    g.used.add(word);
    g.scores[message.participant] = (g.scores[message.participant] || 0) + 1;
    g.letter = g.mode === 'random' ? 'abcdefghilmnoprstw'[Math.floor(Math.random() * 18)] : word.slice(-1);
    await message.send(`✅ Next letter: *${g.letter.toUpperCase()}*`);
    return true;
}

// votes
export async function newVote(message, match) {
    const session = message.id;
    const key = `vote:${message.jid}`;
    const cur = db.get(session, key, null);
    if (match === 'delete') { await db.del(session, key); return ['Vote deleted']; }
    if (!match) {
        if (!cur) return ['Example:\nvote q|Question\no|1|Red\no|2|Blue'];
        return [`*${cur.question}*\n${cur.options.map((o) => `${o.id}. ${o.text} : ${Object.values(cur.votes).filter((v) => v === o.id).length}`).join('\n')}`];
    }
    if (cur) return ['Delete the current vote first: vote delete'];
    const lines = match.split('\n').map((l) => l.trim().split('|'));
    const question = lines.find((l) => l[0] === 'q')?.[1];
    const options = lines.filter((l) => l[0] === 'o' && l[2]).map((l) => ({ id: l[1], text: l[2] }));
    if (!question || options.length < 2) return ['A question (q|) and at least two options (o|id|text) are required'];
    await db.set(session, key, { question, options, votes: {} });
    return [`*${question}*\n${options.map((o) => `${o.id}. ${o.text}`).join('\n')}\n\nSend the option id to vote`, [message.jid]];
}
export async function participateInVote(message) {
    const key = `vote:${message.jid}`;
    const v = db.get(message.id, key, null);
    const opt = v?.options.find((o) => o.id === message.text.trim());
    if (!opt) return null;
    v.votes[message.participant] = opt.id;
    await db.set(message.id, key, v);
    return { text: `✅ Voted: ${opt.text}`, option: { quoted: message.data } };
}
