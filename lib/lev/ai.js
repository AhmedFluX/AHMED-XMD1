import axios from 'axios';
import * as db from './store.js';

const key = (name, id) => db.get(id, 'vars', {})[name] || process.env[name];
async function chat(url, apiKey, model, prompt, name) {
    if (!apiKey) return `Set the key first: setvar ${name}=your_key`;
    try {
        const { data } = await axios.post(url, { model, messages: [{ role: 'user', content: prompt }] }, { headers: { Authorization: `Bearer ${apiKey}` }, timeout: 90000 });
        return data.choices?.[0]?.message?.content || 'No answer';
    } catch (e) { return `API error: ${e.response?.data?.error?.message || e.message}`; }
}
export const getGPTResponse = (p, id) => chat('https://api.openai.com/v1/chat/completions', key('OPENAI_API_KEY', id), key('OPENAI_MODEL', id) || 'gpt-4o-mini', p, 'OPENAI_API_KEY');
export const groqResponse = (p, id) => chat('https://api.groq.com/openai/v1/chat/completions', key('GROQ_API_KEY', id), key('GROQ_MODEL', id) || 'llama-3.3-70b-versatile', p, 'GROQ_API_KEY');
export const openRouter = (p, id) => chat('https://openrouter.ai/api/v1/chat/completions', key('OPENROUTER_API_KEY', id), key('OPENROUTER_MODEL', id) || 'openrouter/auto', p, 'OPENROUTER_API_KEY');
export const gemini = (p, _img, id) => chat('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', key('GEMINI_API_KEY', id), key('GEMINI_MODEL', id) || 'gemini-flash-latest', p, 'GEMINI_API_KEY');
export const getDallEResponse = async (prompt, id) => {
    const k = key('OPENAI_API_KEY', id);
    if (!k) return 'Set the key first: setvar OPENAI_API_KEY=your_key';
    const { data } = await axios.post('https://api.openai.com/v1/images/generations', { model: 'gpt-image-1', prompt }, { headers: { Authorization: `Bearer ${k}` }, timeout: 180000 });
    return Buffer.from(data.data[0].b64_json, 'base64');
};
export async function chatBot(message) {
    const on = db.get(message.id, `lydia:${message.jid}:`, false) || db.get(message.id, `lydia:${message.jid}:${message.participant}`, false);
    if (!on || !message.text) return null;
    const answer = await groqResponse(message.text, message.id);
    return /^(Set the key|API error)/.test(answer) ? null : answer;
}
