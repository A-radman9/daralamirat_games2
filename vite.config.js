import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const pub = join(dirname(fileURLToPath(import.meta.url)), 'public');
// size and version of every public file, so the loading bar is honest and changed files get a new address
const sizes = { name: 'sizes', resolveId: (i) => (i === 'virtual:sizes' ? '\0sizes' : null), load(i) { if (i !== '\0sizes') return null; const o = {}, walk = (d) => { for (const e of readdirSync(join(pub, d), { withFileTypes: true })) { const p = d ? `${d}/${e.name}` : e.name; if (e.isDirectory()) walk(p); else { const b = readFileSync(join(pub, p)); o[p] = [b.length, createHash('md5').update(b).digest('hex').slice(0, 8)]; } } }; walk(''); return `export default ${JSON.stringify(o)}`; } };
export default defineConfig({ base: './', plugins: [sizes], server: { host: '127.0.0.1', port: 5200, strictPort: true }, build: { target: 'esnext', chunkSizeWarningLimit: 2000 } });
