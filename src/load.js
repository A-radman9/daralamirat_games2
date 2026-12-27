import SIZE from 'virtual:sizes'; // { path: [bytes, version] } of everything in public/, written by vite.config.js
import { tier, small } from './env.js';
/* Every file is asked for at once, before the game itself has arrived, and the bar counts the bytes as they come in.
   The version in the address changes with the file, so browsers may keep it for ever. */
const jobs = new Map(); let got = 0, want = 0;
// ---------- the bar: downloads fill the first half, building and shader work the rest
const part = { net: 0, build: 0, gpu: 0 }, W = { net: .5, build: .15, gpu: .35 }; let shown = 0; const bar = document.querySelector('#bar i'), pct = document.querySelector('#pct');
export function progress(k, v) { part[k] = Math.max(part[k], Math.min(1, v)); shown = 0; for (const n in W) shown += W[n] * part[n]; if (bar) { bar.style.transform = `scaleX(${shown})`; bar.parentNode.setAttribute('aria-valuenow', Math.round(shown * 100)); pct.textContent = Math.floor(shown * 100) + '%'; } }
export const breathe = () => new Promise((r) => { const t = setTimeout(r, 60); requestAnimationFrame(() => setTimeout(() => { clearTimeout(t); r(); })); }); // lets the page paint
// ---------- files
async function pull(u) {
  const [size, v] = SIZE[u] || [0, 0];
  for (let k = 0; ; k++) { let n = 0; try {
    const r = await fetch(`./${u}?v=${v}`, { priority: /^(geo|mod)/.test(u) ? 'high' : 'low' }); if (!r.ok) throw Error(`${u}: ${r.status}`); const rd = r.body.getReader(), l = [];
    for (;;) { const { done, value } = await rd.read(); if (done) break; l.push(value); n += value.length; got += value.length; progress('net', got / want); }
    if (size && n !== size) throw Error(`${u}: cut short`); return new Blob(l);
  } catch (e) { got -= n; if (k === 3) throw e; await new Promise((r) => setTimeout(r, 400 * 2 ** k)); } }
}
export function file(u) { u = u.replace(/^\.\//, ''); let p = jobs.get(u); if (!p) { want += SIZE[u]?.[0] || 0; jobs.set(u, (p = pull(u))); p.catch(() => {}); } return p; }
export const json = async (u) => JSON.parse(await (await file(u)).text());
export const buffer = async (u) => (await file(u)).arrayBuffer();
export const unzip = async (u) => new Response((await file(u)).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
export async function image(u) { const a = URL.createObjectURL(await file(u)), i = new Image(); i.src = a; try { await i.decode(); } catch { await new Promise((r, e) => { if (i.complete && i.naturalWidth) return r(); i.onload = r; i.onerror = () => e(Error(u)); }); } URL.revokeObjectURL(a); return i; }
export const forget = () => jobs.clear();
// ---------- which files this device needs
export const NAMES = ['saudi', 'shemagh', 'thobe', 'abaya', 'hijab', 'girl', 'boy', 'staff', 'shirt', 'hoodie', 'jacket', 'vest'];
/** Shop pictures: full size, half size for light computers, quarter size for phones. */
export const shop = (n) => './store/' + (small && n !== 'gift.webp' ? n.replace(/\.\w+$/, '_p.webp') : tier || /^(ads|pharm)\./.test(n) ? n : n.replace('.', '_s.'));
export const ground = (n) => `./tex/${n}.${tier ? 'jpg' : 'webp'}`;
export const TEX = ['asphalt_02_diff', 'asphalt_02_nor', 'asphalt_02_rough', 'concrete_pavers_02_diff', 'concrete_pavers_02_nor', 'concrete_pavers_02_rough', 'coast_sand_01_diff', 'coast_sand_01_nor', 'painted_plaster_wall_diff', 'painted_plaster_wall_nor', 'palm_bark_diff', 'palm_bark_nor'];
export function startAll() {
  const l = tier ? '' : '_l'; ['geo.json', ...['suv', 'sedan'].flatMap((n) => ['', '_m', '_l'].map((s) => `models/${n}${s}.glb`)), ...['goods', 'ads', 'plan', 'decor', 'pharm', 'mk', 'gift'].map((n) => `store/${n}.json`),
    ...NAMES.flatMap((n) => ['json', 'bin', 'webp'].map((e) => `people/${n}${l}.${e}`)), 'tex/da_mark_white.png', ...TEX.map(ground), ...['goods.jpg', 'ads.jpg', 'plan0.webp', 'plan1.webp', 'decor.webp', 'pharm.webp', 'gift.webp', 'vid.webp', ...Array.from({ length: 10 }, (_, i) => `mk${i}.webp`)].map(shop)].forEach(file);
}
