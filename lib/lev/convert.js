// Turns a Levanter (CommonJS) plugin into an AHMED-MD (ESM) plugin
const LIB = '../lib/lev/index.js';
export function convert(source) {
    const head = [];
    let code = source.replace(/\r\n/g, '\n');
    code = code.replace(/^(?:const|let|var)\s+(\{[^}]*\}|\w+)\s*=\s*require\(\s*['"]([^'"]+)['"]\s*\)(\.\w+)?;?[ \t]*$/gm, (_m, names, from) => {
        const local = /^\.\.\/(lib|config)/.test(from);
        if (from === '../config') head.push(`import ${names} from '../config.js'`);
        else if (names.startsWith('{')) {
            const list = names.slice(1, -1).split(',').map((x) => x.trim()).filter(Boolean).map((x) => x.replace(/\s*:\s*/, ' as ').replace(/^default as (\w+)$/, 'default as $1'));
            head.push(`import { ${list.join(', ')} } from '${local ? LIB : from}'`);
        } else head.push(`import ${names} from '${from}'`);
        return '';
    });
    if (/__dirname/.test(code)) head.push(`import { fileURLToPath } from 'node:url'`, `const __dirname = fileURLToPath(new URL('.', import.meta.url))`);
    return `${head.join('\n')}\n\n${code.replace(/^\n+/, '')}`;
}
