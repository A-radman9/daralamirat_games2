import { image } from './load.js';
import * as THREE from 'three/webgpu';
import { texture, uv, vertexColor, instancedBufferAttribute, vec3, float, positionLocal, normalLocal, sin, time, positionWorld } from 'three/tsl';
import { Builder, Frame, pts, rng } from './build.js';
import { barkMat } from './look.js';
import { showroom, strip, flank, villaWall, yardWall, lot } from './facade.js';
import { words, landmarkMats, hospital, tower, metro, lampPost } from './landmarks.js';
import { roads, buildRoads } from './roads.js';
import { DOORS } from './store.js';
import { Signs, known, isKnown, stickers, exitSigns } from './opposite.js';
import { Axis, inStreet, buildRoad, newer, inRow, streetShop } from './street.js';
// distance that decides how much detail a spot gets: from the store, or from the drive west to the hospital
const reach = (x, y) => { const t = Math.max(0, Math.min(1, ((x + 600) * -1150 + (y + 255) * -525) / (1150 ** 2 + 525 ** 2))); return Math.min(Math.hypot(x, y), 90 + Math.hypot(x + 600 + 1150 * t, y + 255 + 525 * t)); };
const FAR = { wood: 380, paint: 300, spill: 200, mark: 420, sign: 420, shop: 620, metal: 560, lit: 560 }; // metres at which small parts stop being drawn
export const STORE = 1308983290;
const W = [1, 1, 1], BEIGE = [[0.74, 0.62, 0.47], [0.8, 0.71, 0.58], [0.7, 0.57, 0.42], [0.83, 0.78, 0.7], [0.66, 0.55, 0.44], [0.78, 0.67, 0.55], [0.6, 0.47, 0.35]];
const CLAD = [[0.62, 0.52, 0.4], [0.2, 0.2, 0.21], [0.7, 0.68, 0.64], [0.42, 0.31, 0.22], [0.09, 0.09, 0.1], [0.72, 0.63, 0.5]];
const GENERIC = ['صيدلية', 'مطعم مندي', 'قهوة مختصة', 'مغسلة ملابس', 'بقالة الحي', 'حلاق', 'مخبز وحلويات', 'عطور وبخور', 'أدوات منزلية', 'ورد وهدايا', 'مكتبة وقرطاسية', 'بصريات', 'عيادات أسنان', 'خياط رجالي', 'مفروشات', 'جوالات وصيانة', 'عصائر', 'تأجير سيارات', 'مواد غذائية', 'مستلزمات أطفال'];

function signAtlas(names) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 2048; const g = c.getContext('2d', { willReadFrequently: true }); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillStyle = '#fff';
  names.forEach((n, i) => { const x = (i % 4) * 512 + 256, y = Math.floor(i / 4) * 128 + 64; let s = 68; do { g.font = `700 ${s}px "Segoe UI","SF Arabic","Noto Sans Arabic",Tahoma,sans-serif`; s -= 3; } while (g.measureText(n).width > 480); g.fillText(n, x, y + 3); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const img = (s) => image(s).catch(() => null);
const signUV = (i) => { const u = (i % 4) / 4, v = 1 - (Math.floor(i / 4) + 1) / 16; return [[u + .004, v + .004], [u + .246, v + .004], [u + .246, v + .058], [u + .004, v + .058]]; };

export async function buildCity(scene, geo, M, tier) {
  const B = new Builder(), R = rng(41), solids = [], poles = [], bays = [], lamps = [], palms = [], shrubs = [], windows = [], tanks = [];
  const A = new Axis(geo), paved = { v: [], i: [] }, bare = { v: [], i: [] }, path = { v: [], i: [] }, walks = { v: [], i: [] }, PAVE = [.72, 1, 1.26]; // the green strips of the map along the street are paving, west of 1000 m bare ground
  for (const m of [geo.median, geo.walk]) { const put = (t, n) => { const x = (t[0][0] + t[1][0] + t[2][0]) / 3, y = (t[0][1] + t[1][1] + t[2][1]) / 3, s = inStreet(A, x, y, 90); let L = 0, e = 0; for (let k = 0; k < 3; k++) { const l = Math.hypot(t[k][0] - t[(k + 1) % 3][0], t[k][1] - t[(k + 1) % 3][1]); if (l > L) { L = l; e = k; } }
      if (s && n && L > 7) { const a = t[e], b = t[(e + 1) % 3], c = t[(e + 2) % 3], h = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; put([a, h, c], n - 1); put([h, b, c], n - 1); return; } const o = m === geo.walk ? s && Math.abs(s[1] + 8) < 75 ? path : walks : s && (s[0] < 1002 || s[1] < -A.gap(s[0]) || s[1] > 5) ? paved : bare; for (const p of t) { o.i.push(o.v.length / 2); o.v.push(...p); } };
    for (let i = 0; i < m.i.length; i += 3) put([0, 1, 2].map((j) => [m.v[2 * m.i[i + j]], m.v[2 * m.i[i + j] + 1]]), 11); }
  // ---- flat ground
  const flat = (k, g, y, c) => { for (let i = 0; i < g.i.length; i += 3) { const p = [0, 1, 2].map((j) => [g.v[2 * g.i[i + j]], g.v[2 * g.i[i + j] + 1]]), a = (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]); if (Math.abs(a) < 1e-4) continue; B.tri(k, p, a > 0 ? [0, 1, 2] : [0, 2, 1], y, c); } };
  flat('asphalt', geo.asphalt, 0, W); flat('lot', geo.lot, 0.004, W); flat('walk', walks, 0.15, W); flat('sand', bare, 0.19, W); flat('walk', paved, 0.19, PAVE); flat('walk', path, .15, PAVE); flat('sand', geo.sand, 0.11, W);
  { const s = 2600; const g = new THREE.PlaneGeometry(s, s, 1, 1).rotateX(-Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * s, u.getY(i) * s); const m = new THREE.Mesh(g, M.sand); m.position.y = -0.35; m.receiveShadow = true; m.renderOrder = 5; m.name = 'ground'; scene.add(m); M._ground = m; }
  for (const k of geo.kerb) { const p = pts(k); for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) continue; const F = new Frame(B, b, a); const s = inStreet(A, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), n = s && Math.abs(s[1] + 14) < 22 ? Math.max(1, Math.round(F.L / 1.1)) : 1; if (n > 1) { const Y = s[0] > 1002 ? [.72, .46, .05] : [.5, .46, .38]; for (let j = 0; j < n; j++) { const c = j % 2 ? Y : [.035, .035, .036], u0 = j * F.L / n, u1 = (j + 1) * F.L / n; F.face('slab', u0, u1, 0, .2, .01, c); F.flat('slab', u0, u1, -.2, .01, .2, 1, c); } continue; }
    F.face('walk', 0, F.L, 0, 0.15, 0, [0.95, 0.93, 0.9]); F.flat('walk', 0, F.L, -0.18, 0, 0.152, 1, [1.12, 1.08, 1.02]); } }
  // asphalt mask: kerb height and frontage tests
  const [bx, by, ex, ey] = geo.bounds, mw = (ex - bx + 6) * 2, mh = (ey - by + 6) * 2, mask = new Uint8Array(mw * mh), ST = 800, cv = document.createElement('canvas'); cv.width = ST; cv.height = mh; const cx = cv.getContext('2d', { willReadFrequently: true });
  for (let ox = 0; ox < mw; ox += ST) { cx.setTransform(2, 0, 0, 2, 0, 0); cx.clearRect(0, 0, ST, mh); cx.fillStyle = cx.strokeStyle = '#f00'; cx.beginPath();
  for (let i = 0; i < geo.asphalt.i.length; i += 3) for (let j = 0; j < 3; j++) { const q = geo.asphalt.i[i + j]; cx[j ? 'lineTo' : 'moveTo'](geo.asphalt.v[2 * q] - bx + 3 - ox / 2, ey + 3 - geo.asphalt.v[2 * q + 1]); } cx.fill(); cx.lineWidth = .3; cx.stroke();
    const px = cx.getImageData(0, 0, ST, mh).data, w = Math.min(ST, mw - ox); for (let j = 0; j < mh; j++) for (let i = 0; i < w; i++) mask[j * mw + ox + i] = px[(j * ST + i) * 4]; } cv.width = cv.height = 1;
  const road = (x, y) => { const i = Math.round((x - bx + 3) * 2), j = Math.round((ey + 3 - y) * 2); return i >= 0 && j >= 0 && i < mw && j < mh ? mask[j * mw + i] / 255 : 0; };
  // ---- lane paint; on = 'up' or 'cut' for the roads that climb or dip
  const G = roads(geo); let on = null;
  const stripe = (g, off, w, dash, gap, c = [1, .98, .93]) => {
    const p = pts(g); let s = 0; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .01) continue; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1], -t[0]];
      const put = (u0, u1) => { const P = (u, d) => { const x = a[0] + t[0] * u + n[0] * d, y = a[1] + t[1] * u + n[1] * d; return [x, .006 + (on && G.deck(on, x, y) || 0), -y]; }; const m = [a[0] + t[0] * (u0 + u1) / 2 + n[0] * off, a[1] + t[1] * (u0 + u1) / 2 + n[1] * off]; if (!road(m[0], m[1]) && !(on && G.deck(on, ...m) !== null)) return; B.quad('mark', [P(u0, off + w / 2), P(u1, off + w / 2), P(u1, off - w / 2), P(u0, off - w / 2)], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], c); };
      const D = on ? 4 : 12; if (!dash) for (let u = 0; u < L; u += D) put(u, Math.min(L, u + D)); else for (let u = -(s % (dash + gap)); u < L; u += dash + gap) if (u + dash > 0) put(Math.max(0, u), Math.min(L, u + dash)); s += L; } };
  const nearRoads = [];
  for (const r of geo.roads) { on = r.k === 'motorway' ? 'cut' : r.k === 'primary' && r.n.includes('أنس') ? 'up' : null; if (r.k === 'motorway') { for (const o of [-3.7, 0, 3.7]) stripe(r.g, o, .15, 3, 6); stripe(r.g, -7.3, .18, 0, 0, [1, .74, .22]); stripe(r.g, 7.3, .18, 0, 0); if (r.n) nearRoads.push(r); continue; } if (r.k === 'primary') { stripe(r.g, -1.8, .14, 3, 6); stripe(r.g, 1.8, .14, 3, 6); stripe(r.g, -5.45, .16, 0, 0, [1, .74, .22]); stripe(r.g, 5.45, .16, 0, 0); } else if (r.k === 'tertiary' || r.k === 'secondary') stripe(r.g, 0, .13, 2.4, 4.6); if (r.n) nearRoads.push(r); }
  // ---- buildings
  const names = [...GENERIC], sorted = geo.pois.filter((p) => p[2].length < 24).sort((a, b) => reach(a[0], a[1]) - reach(b[0], b[1])).slice(0, 44), poiIdx = sorted.map((p) => { names.push(p[2]); return [p[0], p[1], names.length - 1]; });
  const atlas = signAtlas(names); M.sign = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); M.sign.colorNode = vertexColor(); M.sign.opacityNode = texture(atlas, uv()).a;
  const center = (r) => { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; };
  const roof = (k, r, y, c) => { const v = r.map((p) => new THREE.Vector2(p[0], p[1])); for (const t of THREE.ShapeUtils.triangulateShape(v, [])) B.tri(k, r, t, y, c); };
  const parapet = (r, y, h, c, k = 'plaster') => { for (let i = 0; i < (r.length > 2 ? r.length : 1); i++) { const F = new Frame(B, r[i], r[(i + 1) % r.length], y); F.face(k, 0, F.L, 0, h, 0, c); F.back(k, 0, F.L, 0, h, -.18, c); F.flat(k, 0, F.L, -.18, 0, h, 1, c); } };
  const win = (F, u, v, w, h, lit) => windows.push([F.P(u, v, 0.02), Math.atan2(F.n[0], -F.n[1]), w, h, lit]);
  const roofAc = (r, H, q, n) => { const c = center(r); for (let i = 0; i < n; i++) { const a = r[q() * r.length | 0], b = r[(r.indexOf(a) + 1) % r.length], m = q(), t = Math.sqrt(q()) * .84; tanks.push([c[0] + (a[0] + (b[0] - a[0]) * m - c[0]) * t, H, c[1] + (a[1] + (b[1] - a[1]) * m - c[1]) * t, 1, Math.atan2(b[1] - a[1], b[0] - a[0])]); } };
  const S = new Signs(), S2 = new Signs(4096, 3072); newer(geo, A, road);
  for (const b of geo.b) {
    const r = pts(b.r), c = center(r), q = rng(b.id % 1e6 | 0), dist = reach(c[0], c[1]); solids.push(r); if (b.m === 'hospital') { hospital(B, scene, r); continue; } if (b.m) { tower(B, scene, r, b.m, b.h); continue; }
    if (b.id === STORE) { await store(B, M, scene, r, { S, roof, parapet }); roofAc(r, 11.1, rng(3), 34); continue; }
    { const H = known(B, S, b, r, { roof, parapet, bays }); if (H) { roofAc(r, H, q, 9); continue; } }
    { const H = streetShop(B, S2, A, b, r, { roof, parapet, bays, road, walls: G.walls, poles }); if (H) { roofAc(r, H, q, 7); continue; } }
    if (b.c) {
      const col = CLAD[q() * CLAD.length | 0], SAN = b.id === 636647566, fl = SAN ? 1 : Math.max(1 + (q() < .38 ? 1 : 0), Math.min(3, b.l - 1)), g = 4.7, H = SAN ? 10 : g + fl * 3.6 + .3; let own = poiIdx.filter((p) => r.some((a, i) => { const d = r[(i + 1) % r.length], L2 = (d[0] - a[0]) ** 2 + (d[1] - a[1]) ** 2, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (d[0] - a[0]) + (p[1] - a[1]) * (d[1] - a[1])) / L2)); return Math.hypot(a[0] + t * (d[0] - a[0]) - p[0], a[1] + t * (d[1] - a[1]) - p[1]) < 13; })).map((p) => p[2]);
      for (let i = 0; i < r.length; i++) {
        const F = new Frame(B, r[i], r[(i + 1) % r.length]); if (F.L < .4) continue; const m = F.P(F.L / 2, 0, 0), front = F.L > 9 && (road(m[0] + F.n[0] * 7, -m[2] + F.n[1] * 7) || road(m[0] + F.n[0] * 11, -m[2] + F.n[1] * 11));
        const o = { g, fl, H, col, q, own, signUV, generic: GENERIC.length, win, cols: CLAD, near: dist < 430 }; if (SAN && F.L > 100 && front) { showroom(F, o); words(scene, F, 'SANIYA', F.L / 2 - 11, 4.95, .74, 13, 1.7, [.12, .3, 2.6], '700 $px Arial,sans-serif'); words(scene, F, 'سانيه', F.L / 2 + 8, 4.95, .74, 9, 1.7, [.12, .3, 2.6]); } else if (front) strip(B, F, o); else flank(F, o);
      }
      roof('plaster', r, H, [.62, .58, .52]); parapet(r, H, .9, col.map((x) => x * .9), 'clad'); if (dist < 420) roofAc(r, H, q, SAN ? 26 : 9); continue;
    }
    const col = BEIGE[q() * BEIGE.length | 0].map((x) => x * (.68 + q() * .24)), H = (b.l || (q() < .18 ? 3 : 2)) * 3.5 + .5, body = b.q ? pts(b.q) : r;
    const near = dist < 430, k = .72 + q() * .5, trim = q() < .5 ? col.map((x) => Math.min(.66, x * k + .04)) : [[.5, .39, .27], [.58, .52, .43], [.27, .22, .18], [.42, .37, .32]][q() * 4 | 0], onRoad = (F, d) => { const m = F.P(F.L / 2, 0, 0); return near && [d, d + 4].some((e) => road(m[0] + F.n[0] * e, -m[2] + F.n[1] * e)); };
    if (b.q) { const wh = 2.6 + q(), wc = q() < .5 ? col : col.map((x) => x * .8 + .12); for (let i = 0; i < r.length; i++) { const F = new Frame(B, r[i], r[(i + 1) % r.length]); if (F.L > .1) yardWall(F, { wh, wc, trim, q, street: F.L > 9 && onRoad(F, 5) }); } }
    for (let i = 0; i < body.length; i++) { const F = new Frame(B, body[i], body[(i + 1) % body.length]); if (F.L > .1) villaWall(F, { H, col, trim, q, win, near, street: !!b.q && onRoad(F, 7) }); }
    roof('plaster', body, H, [.66, .6, .52]); parapet(body, H, 1.1, col);
    if (dist < 560) { const o = body[0], dx = c[0] - o[0], dy = c[1] - o[1], P = (k) => [o[0] + dx * k, o[1] + dy * k], a = P(.55), e = body[1], el = Math.hypot(e[0] - o[0], e[1] - o[1]) || 1, t = [(e[0] - o[0]) / el, (e[1] - o[1]) / el], F = new Frame(B, [a[0] - t[0] * 1.8, a[1] - t[1] * 1.8], [a[0] + t[0] * 1.8, a[1] + t[1] * 1.8], H); F.box('plaster', 0, 3.6, 0, 2.7, -3.2, 0, col, 'k'); F.box('stone', -.2, 3.8, 2.7, 2.88, -3.4, .2, trim, 'k'); F.box('metal', 1.3, 2.2, 0, 2.1, 0, .05, [.2, .17, .14], 'b'); tanks.push([c[0], H, c[1], 0, 0]); if (q() < .6) tanks.push([c[0] + t[0] * 2.4, H, c[1] + t[1] * 2.4, 1, q() * 3]); }
  }
  landmarkMats(M); const line = metro(B, M, scene, geo, road, poles), mp = pts(geo.metro), underRail = (x, y) => mp.some((a, i) => { const b = mp[i + 1]; if (!b) return false; const X = b[0] - a[0], Y = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * X + (y - a[1]) * Y) / (X * X + Y * Y))); return Math.hypot(x - a[0] - X * t, y - a[1] - Y * t) < 15; });
  // ---- planting, lamps
  const prim = geo.trees.filter((t) => !underRail(t[0], t[1]) && !inStreet(A, t[0], t[1])); let k = 0; const near = (t, d) => poles.some((p) => Math.hypot(p[0] - t[0], p[1] - t[1]) < d);
  for (const t of prim) { k++; if (t[2] < 3.7) { if (!near(t, 33)) { poles.push([t[0], t[1], .28]); lamps.push(t); } } }
  const palmPts = []; for (const t of prim) if (t[2] >= 3.7) { if (!palmPts.some((p) => Math.hypot(p[0] - t[0], p[1] - t[1]) < 15) && !near(t, 5)) { palmPts.push(t); poles.push([t[0], t[1], .3]); palms.push([t[0], t[1], .19, .85 + R() * .35, R() * 6.28]); } for (let i = 0; i < 2; i++) shrubs.push([t[0] + (R() - .5) * 7, t[1] + (R() - .5) * 3.2, .7 + R() * .6, R() * 6.28]); }
  for (const p of palms) for (let i = shrubs.length - 1; i >= 0; i--) if (Math.hypot(p[0] - shrubs[i][0], p[1] - shrubs[i][1]) < .5) shrubs.splice(i, 1);
  // villas get a street palm now and then
  for (const b of geo.b) if (!b.c && b.q && reach(b.r[0], b.r[1]) < 380 && R() < .16) { const r = pts(b.r), q = pts(b.q); palms.push([(r[0][0] + q[0][0]) / 2, (r[0][1] + q[0][1]) / 2, .1, .62 + R() * .4, R() * 6.28]); }
  for (const t of lamps) lampPost(B, t);
  buildRoad(B, S2, A, road, G.walls, poles, shrubs);
  gantry(B, M, scene, geo, G); buildRoads(B, G, road, poles);
  // ---- parking bays in front of the strip buildings
  for (const b of geo.b) if (b.c && !b.m && !isKnown(b.id) && !inRow(b.id) && !geo.lots.some((l) => l.id === b.id) && reach(b.r[0], b.r[1]) < 420) { const r = pts(b.r), q = rng(b.id % 7919); for (let i = 0; i < r.length; i++) { const F = new Frame(B, r[i], r[(i + 1) % r.length]); if (F.L < 16) continue; const ok = (u, d) => { const p = F.P(u, 0, d); return road(p[0], -p[2]); }; for (let u = 2; u < F.L - 2; u += 2.75) if (ok(u, 5.2) && ok(u, 10) && ok(u, 14) && ok(u, 17)) { mark(B, F, u - 1.37); if (q() < .62) bays.push([F.P(u, 0, 7.5), Math.atan2(-F.n[1], -F.n[0]) + (q() < .2 ? Math.PI : 0) + (q() - .5) * .05]); } } }
  for (const S of geo.lots) { const r = pts(geo.b.find((b) => b.id === S.id).r); lot(B, new Frame(B, r[S.e], r[(S.e + 1) % r.length]), S, { bays, poles, shrubs, q: rng(S.id % 997), busy: S.id === STORE ? .84 : .7 }); }
  { // cars along the kerbs of the two side streets, as the satellite view shows them
    const F = M._store, q = rng(77); for (const [u, s, d0, d1] of [[-7, 1, -52, -6], [-.9, -1, -50, 2], [69.9, -1, -50, 4], [76.1, 1, -52, 6]]) for (let d = d0; d < d1; d += 5.9 + q() * 1.4) if (q() < .62) { const p = F.P(u, 0, d); if (road(p[0], -p[2])) bays.push([p, Math.atan2(s * F.n[1], s * F.n[0]) + (q() - .5) * .03]); } }
  for (let i = bays.length - 1; i > 0; i--) if (bays.some((b, j) => j < i && Math.hypot(b[0][0] - bays[i][0][0], b[0][2] - bays[i][0][2]) < 2.2)) bays.splice(i, 1);
  exitSigns(S, M._store, road, poles); S.finish(scene); S2.finish(scene); if (S2.y > 3000) console.warn('signs', S2.y);
  const meshes = B.finish(scene, M, { mark: { cast: false, order: 7 }, asphalt: { cast: false, order: 6 }, lot: { cast: false, order: 6.5 }, walk: { cast: false, order: 6 }, sand: { cast: false, order: 6 }, lit: { cast: false }, sign: { cast: false, recv: false, order: 9 }, shop: { cast: false }, spill: { cast: false, recv: false, order: 10 }, glass: { cast: false }, storeglass: { cast: false, order: 9 } });
  const winCells = windowsMesh(scene, windows, tier), detail = (x, z) => { for (const w of winCells) { const s = w.boundingSphere; w.visible = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < (tier ? 470 : 280); } for (const m of low) { const s = m.geometry.boundingSphere; m.visible = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < (FAR[m.name] || (tier ? 1220 : 700)); } roofs(x, z); };
  const low = meshes.filter((m) => { m.geometry.computeBoundingBox(); m.geometry.computeBoundingSphere(); return m.geometry.boundingBox.max.y < 24; });
  const roofs = roofKit(scene, tanks, tier); const plants = planting(scene, palms, shrubs, tier);
  return { G, surf: G.surf, line, detail, road, solids, poles, bays, meshes, plants, nearRoads };
}
export const mark = (B, F, u) => B.quad('mark', [F.P(u - .06, .006, 10), F.P(u + .06, .006, 10), F.P(u + .06, .006, 4.75), F.P(u - .06, .006, 4.75)], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], [1, .98, .93]);

/** Edges of the eight bays along the front: the spa, four of ours, three of Antika. Ours keep the width the inside was built to. */
const EDGE = [0, .75, 1.75, 2.75, 3.75, 4.75, 5.5, 6.25, 7];
async function store(B, M, scene, r, { S, roof, parapet }) {
  const F = new Frame(B, r[0], r[1]), L = F.L, n = 7, w = L / n, G = 5, V = 6.6, T = 11.1, WOODS = [.47, .3, .15], q = rng(11), E = EDGE.map((k) => k * w);
  const std = (o) => new THREE.MeshStandardNodeMaterial(o);
  M.black = std({ color: 0x0b0b0c, roughness: .3, metalness: .25 }); M.taupe = std({ roughness: .6, metalness: 0 }); M.taupe.colorNode = vertexColor();
  M.storeglass = std({ color: 0x0a0c0d, roughness: .03, transparent: true, opacity: .16, depthWrite: false }); M.storeglass.envMapIntensity = 1.6;
  // other walls
  for (let i = 1; i < r.length; i++) { const E = new Frame(B, r[i], r[(i + 1) % r.length]); E.face('clad', 0, E.L, 0, T, 0, [.42, .37, .31]); for (let u = 4; u < E.L - 3; u += 5) { E.face('glass', u - 1.1, u + 1.1, 6, 8.4, .04, [.012, .014, .018]); E.box('clad', u - 1.25, u + 1.25, 5.85, 6, 0, .2, [.3, .27, .23]); } E.box('stone', 0, E.L, 0, 1.1, 0, .06, [.24, .21, .18], 'b'); E.box('clad', 0, E.L, 5.1, 5.35, 0, .12, [.2, .18, .16]); }
  roof('plaster', r, T, [.5, .46, .42]); parapet(r, T, 1, [.05, .05, .052], 'clad');
  // ground floor: light grey render, tall glazing in thin black bars, a pale metal edge round every opening
  const STONE = [.33, .315, .295], pw = .34, EDGEC = [.62, .61, .59], span = (k) => [k ? E[k] + pw : 2 * pw, k < 7 ? E[k + 1] - pw : L - 2 * pw], own = (k) => k > 0 && k < 5;
  E.forEach((e, k) => { const u = Math.min(L - pw, Math.max(pw, e)); F.box('taupe', u - pw, u + pw, 0, G, -.7, .3, STONE); if (k && k < 8) { F.box('paint', u - .06, u + .06, 3.98, 4.1, .3, .52, [.7, .7, .68]); F.box('black', u - .05, u + .05, 3.96, 4.08, .52, .56, W); } });
  for (let k = 0; k < 8; k++) {
    const [a, b] = span(k), dim = own(k) ? [2, 1.75, 1.35] : [1, .8, .5];
    for (const [p, q, v0, v1] of [[a - .1, a, 0, 4.2], [b, b + .1, 0, 4.2], [a - .1, b + .1, 4.1, 4.2]]) F.box('paint', p, q, v0, v1, .28, .345, EDGEC); F.box('lit', a, b, 4.06, 4.1, .02, .08, dim);
    const D = own(k) ? DOORS.find((d) => d[0] > a && d[1] < b) : k === 6 ? [(a + b) / 2 - .9, (a + b) / 2 + .9] : 0;
    if (!D) F.face('storeglass', a, b, .1, 4.1, -.42, W); else { F.face('storeglass', a, b, 2.76, 4.1, -.42, W); F.face('storeglass', a, D[0], .1, 2.76, -.42, W); F.face('storeglass', D[1], b, .1, 2.76, -.42, W); if (k === 6) F.face('storeglass', D[0], D[1], .1, 2.76, -.42, W); for (const x of k === 6 ? [...D, (D[0] + D[1]) / 2] : D) F.box('black', x - .04, x + .04, .1, 2.76, -.5, -.32, W, 'tb'); }
    const m = own(k) ? 6 : 5; for (let z = 0; z <= m; z++) { const x = a + (b - a) * z / m; if (D && x > D[0] - .1 && x < D[1] + .1) { F.box('black', x - .028, x + .028, 2.7, 4.1, -.45, -.35, W, 'tb'); continue; } F.box('black', x - .028, x + .028, .1, 4.1, -.45, -.35, W, 'tb'); } F.box('black', a, b, 2.7, 2.76, -.45, -.35, W); for (const [p, q] of D && k !== 6 ? [[a, D[0]], [D[1], b]] : [[a, b]]) F.box('black', p, q, 0, .1, -.6, -.2, W);
    const c = (a + b) / 2; if (k === 6 || !k) for (const s of [-.09, .09]) F.box('metal', c + s - .015, c + s + .015, .8, 1.9, -.34, -.29, [.7, .7, .7], 'tb');
    if (own(k)) stickers(S, F, a, b, D, 31 + k);
  }
  F.box('taupe', 0, L, 4.1, 5.35, -.7, .34, STONE); F.flat('black', 0, L, -.7, .34, 4.1, -1, W); F.box('taupe', 0, L, 5.35, 5.5, 0, .46, [.055, .057, .062]);
  // timber fins between the sign band and the overhang, dark glass behind them
  F.face('glass', 0, L, 5.35, V, .02, [.02, .026, .034]); for (let u = .12; u < L; u += .36) F.box('wood', u - .05, u + .05, 5.5, V, .04, .3, WOODS, 'tb');
  // upper floor stands out over the pavement: slab, tall windows, dark band, clerestory, grey parapet
  const D1 = 1.3, slab = [.05, .052, .058]; F.flat('black', 0, L, 0, D1, V, -1, W); F.box('taupe', 0, L, V, V + .75, 0, D1, slab); F.face('taupe', 0, L, V, T, D1 - .12, slab);
  F.side('taupe', 0, 0, D1, V, T + 1, -1, slab); F.side('taupe', L, 0, D1, V, T + 1, 1, slab); F.box('taupe', 0, L, T - .25, T + 1, -.2, D1, [.2, .195, .19], 'k'); F.box('taupe', 0, L, T - 1.6, T - 1.15, D1 - .12, D1, slab);
  for (let k = 0; k < n; k++) for (const [a, s] of [[k * w - 1.05, 2.1], [k * w + w / 2 - .45, .9]]) {
    const u0 = Math.max(.1, a), u1 = a + s, g1 = Math.min(L - .1, a + w / 2 + (s > 1 ? .6 : -.6)), blind = q();
    for (let x = u0; x < u1; x += .175) F.box('wood', x, x + .09, V + .35, T + 1.25, D1 + .02, D1 + .3, WOODS); F.box('lit', u0, u1, V + .3, V + .35, D1 + .05, D1 + .27, [2, 1.8, 1.4]);
    for (const [v0, v1] of [[V + .75, T - 1.6], [T - 1.15, T - .25]]) { F.face('glass', u1 + .12, g1, v0, v1, D1 - .1, blind < .45 ? [.2, .23, .235] : [.03, .045, .065]); F.box('metal', u1 + .08, u1 + .13, v0, v1, D1 - .12, D1 + .02, slab, 'tb'); F.box('metal', g1 - .03, g1 + .02, v0, v1, D1 - .12, D1 + .02, slab, 'tb'); } }
  // ---- the neighbours' rooms: the spa and Antika's furniture hall; our own shop is in store.js
  const room = (a, b, wall, deep) => { const f = (c, s) => c.map((x) => x * s); F.face('lit', a, b, .1, 4.1, -deep, f(wall, .8)); F.side('lit', a, -deep, -.5, .1, 4.1, 1, f(wall, .5)); F.side('lit', b, -deep, -.5, .1, 4.1, -1, f(wall, .5)); F.flat('lit', a, b, -deep, -.5, .11, 1, f(wall, .35)); F.flat('lit', a, b, -deep, -.5, 4.09, -1, f(wall, .6)); for (let u = a + 1; u < b - .5; u += 1.6) F.flat('lit', u, u + .16, -deep / 2 - .1, -deep / 2 + .1, 4.08, -1, [4, 3.4, 2.4]); };
  const seat = (u, d, l, c) => { const e = c.map((x) => x * .6), t = (a, b, v0, v1, d0, d1) => { F.face('lit', a, b, v0, v1, d1, e); F.side('lit', a, d0, d1, v0, v1, -1, e.map((x) => x * .8)); F.side('lit', b, d0, d1, v0, v1, 1, e.map((x) => x * .8)); F.flat('lit', a, b, d0, d1, v1, 1, c); }; t(u, u + l, .2, .55, d - .9, d); t(u, u + l, .55, 1, d - 1.1, d - .85); t(u - .2, u, .2, .75, d - 1.1, d); t(u + l, u + l + .2, .2, .75, d - 1.1, d); };
  { const [a, b] = span(0); room(a, b, [.9, .76, .54], 2); const m = (b - a) / 5; for (const z of [0, 1, 3, 4]) F.face('lit', a + z * m + .04, a + (z + 1) * m - .04, .1, 4.05, -.6, [.85, .73, .53]); }
  { const a = span(5)[0], b = span(7)[1]; room(a, b, [.95, .78, .56], 6.5); seat(a + 1.4, -2.2, 2.2, [.42, .37, .3]); seat(a + 1.2, -4.6, 2.6, [.2, .24, .2]); seat(b - 4, -2.3, 2.3, [.38, .33, .27]); seat(b - 4.4, -4.8, 2.6, [.3, .2, .13]); seat((a + b) / 2 - 1.2, -5.2, 2.4, [.45, .42, .36]); }
  for (const k of [5, 7]) { const [a, b] = span(k), N = 20, m = (b - a) / 2, wide = (v) => (v > 1.35 ? .42 + (m - .42) * ((v - 1.35) / 2.72) ** 1.25 : .42 + (1.35 - v) * .12), Z = [.12, .7, 1.35, 1.8, 2.3, 2.8, 3.3, 3.7, 4.07]; // white curtains, met at the top and tied back
    for (const s of [0, 1]) for (let i = 0; i < N; i++) for (let z = 0; z < 8; z++) { const P = (t, v) => F.P(s ? b - t * wide(v) : a + t * wide(v), v, -.62 + .05 * Math.sin(t * 34)), t0 = i / N, t1 = (i + 1) / N, h = .62 + .2 * Math.sin(t0 * 34 + 1) * Math.min(1, 1.2 - z * .06), c = [1.5 * h, 1.4 * h, 1.22 * h], Q = [P(t0, Z[z]), P(t1, Z[z]), P(t1, Z[z + 1]), P(t0, Z[z + 1])]; if (s) Q.reverse(); B.quad('lit', Q, F.dir(0, 0, 1), [[0, 0], [1, 0], [1, 1], [0, 1]], c); } }
  { const [a, b] = span(6), m = (b - a) / 5; S.board(F, a + m + .05, a + 2 * m - .05, 2.8, 4.06, -.38, 'sofa', (g, W, H) => { g.fillStyle = '#cbb99c'; g.fillRect(0, 0, W, H); g.fillStyle = '#4a3f33'; g.font = `700 ${H * .3}px Arial`; g.fillText('4', W / 2, H * .42); g.fillStyle = '#efe6d6'; g.fillRect(W * .2, H * .72, W * .6, H * .12); g.fillRect(W * .2, H * .66, W * .1, H * .14); g.fillRect(W * .7, H * .66, W * .1, H * .14); g.fillStyle = '#7a6a55'; g.fillRect(W * .3, H * .14, W * .4, H * .03); }, { px: 90, glow: .35 }); }
  // signs
  const text = (t, font, dir, gap = 0) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d', { willReadFrequently: true }); g.direction = dir; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.letterSpacing = gap + 'px'; let s = 112; do { g.font = font.replace('$', s); s -= 2; } while (g.measureText(t).width > 1000); g.fillText(t, 512, 66); return c; };
  const sign = (src, a, b, v0, v1, tone = [1.7, 1.7, 1.8]) => { const t = new THREE.CanvasTexture(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; for (const [o, dd, c] of [[.035, .347, [.03, .03, .03]], [0, .38, tone]]) { const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }); m.colorNode = vec3(...c); m.opacityNode = texture(t, uv()).a.mul(o ? .75 : 1); const g = new THREE.BufferGeometry().setFromPoints([[a, v0], [b, v0], [b, v1], [a, v1]].map(([x, y]) => new THREE.Vector3(...F.P(x + o, y - o, dd)))); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const h = new THREE.Mesh(g, m); h.renderOrder = o ? 11 : 12; scene.add(h); } };
  const ar = '700 $px "Segoe UI","SF Arabic","Noto Kufi Arabic",Tahoma,sans-serif', en = '700 $px "Segoe UI",Arial,sans-serif', steel = [.95, .93, .88];
  sign(text('SALON & BEAUTY SUPPLY', en, 'ltr'), E[1] + .5, E[2] - .5, 4.32, 5.12); sign(text('DAR ALAMIRAT', en, 'ltr'), E[2] + .1, E[3] - 1.05, 4.27, 5.12); sign(text('دار الاميرات', ar, 'rtl'), E[3] + 1.05, E[4] - .1, 4.25, 5.15); sign(text('منتجات الصالون والعناية', ar, 'rtl'), E[4] + .45, E[5] - .4, 4.3, 5.15);
  sign(text('ANTIKA', '400 $px "Bookman Old Style","Rockwell","Times New Roman",serif', 'ltr', 14), E[5] + 1.9, E[6] + 5.1, 4.24, 5.26, steel); sign(text('انـــتـــيـــكـــا', '400 $px "Segoe UI","SF Arabic",Tahoma,sans-serif', 'rtl'), E[6] + 4, E[7] + 5.4, 4.22, 5.22, steel);
  sign(text('Spa', 'italic 700 $px "Segoe Script","Brush Script MT",cursive', 'ltr'), .3, 4.6, 4.42, 4.95, [.5, .45, .36]);
  const mk = await img('./tex/da_mark_white.png'); if (mk) { const c = document.createElement('canvas'); c.width = 389; c.height = 332; c.getContext('2d', { willReadFrequently: true }).drawImage(mk, 61, 90, 389, 332, 0, 0, 389, 332); sign(c, E[3] - .68, E[3] + .68, 4.17, 5.3); }
  // light falling on the pavement
  for (let k = 0; k < 8; k++) { const a = E[k] - .6, b = E[k + 1] + .6, c = own(k) ? [.2, .19, .175] : [.1, .08, .055]; B.quad('spill', [F.P(a, .165, 2.65), F.P(b, .165, 2.65), F.P(b, .165, .1), F.P(a, .165, .1)], [0, 1, 0], [[0, 1], [1, 1], [1, 0], [0, 0]], c); }
  for (let k = 1; k < n; k++) F.box('metal', k * w - .06, k * w + .06, .15, 1.05, 1.9, 2.02, [.03, .03, .032], 'kb'); // pavement bollards
  M._store = F;
}
function gantry(B, M, scene, geo, G) { // overhead direction signs before King Abdulaziz Rd
  const r = geo.roads.find((r) => r.id === 636647570) || geo.roads.find((r) => r.k === 'primary'), put = (rd, at, title, sub) => { const p = pts(rd.g); let L = 0, i = 0; for (; i < p.length - 2; i++) { const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); if (L + l > at) break; L += l; } const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], c = [a[0] + t[0] * (at - L), a[1] + t[1] * (at - L)], n = [t[1], -t[0]], F = new Frame(B, [c[0] - n[0] * 7.2, c[1] - n[1] * 7.2], [c[0] + n[0] * 7.2, c[1] + n[1] * 7.2], G.deck('up', ...c) || 0); const g = [.45, .45, .46];
    for (const u of [0, 14.4]) F.box('metal', u - .14, u + .14, 0, 7.4, -.14, .14, g, 'k'); for (const v of [6.1, 7.2]) F.box('metal', 0, 14.4, v, v + .12, -.1, .1, g, 'k'); for (let u = .9; u < 14; u += 1.2) F.box('metal', u - .03, u + .03, 6.1, 7.2, -.04, .04, g, 'k');
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 384; const x = cv.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#0b5a39'; x.fillRect(0, 0, 1024, 384); x.strokeStyle = '#fff'; x.lineWidth = 9; x.strokeRect(13, 13, 998, 358); x.fillStyle = '#fff'; x.textAlign = 'center'; x.direction = 'rtl'; x.font = '700 104px "Segoe UI",Tahoma,sans-serif'; x.fillText(title, 512, 150); x.direction = 'ltr'; x.font = '600 60px "Segoe UI",Arial'; x.fillText(sub, 512, 245); x.font = '700 70px Arial'; x.fillText('↑', 512, 338); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; const m = new THREE.MeshStandardNodeMaterial({ map: tx, roughness: .5, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: .16 }); const gg = new THREE.BufferGeometry().setFromPoints([[4.2, 5.2], [10.6, 5.2], [10.6, 7.6], [4.2, 7.6]].map(([u, v]) => new THREE.Vector3(...F.P(u, v, .2)))); gg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); gg.setIndex([0, 1, 2, 0, 2, 3]); gg.computeVertexNormals(); const o = new THREE.Mesh(gg, m); o.castShadow = true; scene.add(o); F.box('metal', 4.15, 10.65, 5.15, 7.65, .1, .185, g, 'k'); };
  put(r, 40, 'طريق الملك عبدالعزيز', 'King Abdulaziz Rd');
}
function windowsMesh(scene, list, tier) {
  const g = (() => { const B = new Builder(), F = new Frame(B, [-.5, 0], [.5, 0]); const fr = [.5, .47, .43]; F.face('x', .05, .95, -.46, .46, .03, [0, 0, 0]); F.box('x', -.02, .05, -.5, .5, 0, .09, fr, 'tb'); F.box('x', .95, 1.02, -.5, .5, 0, .09, fr, 'tb'); F.box('x', -.05, 1.05, .46, .53, 0, .16, fr); F.box('x', -.05, 1.05, -.54, -.46, 0, .16, fr); F.box('x', .48, .52, -.46, .46, .03, .06, [.1, .1, .1], 'tb'); const b = [...B.m.values()][0], G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); G.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); G.setIndex(b.i); return G; })();
  const cells = new Map(); for (const w of list) { const d = reach(w[0][0], -w[0][2]); if (d > (tier ? 520 : 330)) continue; const k = `${Math.floor(w[0][0] / 130)}|${Math.floor(w[0][2] / 130)}`; (cells.get(k) || cells.set(k, []).get(k)).push(w); }
  const O = new THREE.Object3D(), out = []; for (const c of cells.values()) {
    const lit = new THREE.InstancedBufferAttribute(new Float32Array(c.length * 3), 3), m = new THREE.MeshStandardNodeMaterial({ metalness: 0 }), glass = vertexColor().r.lessThan(.01), L = instancedBufferAttribute(lit); m.colorNode = glass.select(vec3(.015, .018, .022), vertexColor()); m.roughnessNode = glass.select(float(.07), float(.6)); m.emissiveNode = glass.select(L, vec3(0)); m.envMapIntensity = 1.25;
    const I = new THREE.InstancedMesh(g, m, c.length); c.forEach((w, i) => { O.position.set(...w[0]); O.rotation.set(0, w[1], 0); O.scale.set(w[2], w[3], 1); O.updateMatrix(); I.setMatrixAt(i, O.matrix); if (w[4] > .8) { const v = .5 + (w[4] - .8) * 5; lit.setXYZ(i, 1.5 * v, .85 * v, .38 * v); } }); I.receiveShadow = true; I.name = 'windows'; I.computeBoundingSphere(); scene.add(I); out.push(I);
  } return out;
}
function roofKit(scene, list, tier) { const near = [];
  const tank = new THREE.LatheGeometry([[0, 0], [.75, 0], [.78, .1], [.78, 1.35], [.7, 1.5], [.25, 1.62], [.25, 1.74], [0, 1.74]].map((p) => new THREE.Vector2(...p)), 18), ac = new THREE.BoxGeometry(1.5, .95, .75).translate(0, .6, 0); const O = new THREE.Object3D();
  for (const [t, g, c] of [[0, tank, 0xd9d3c8], [1, ac, 0xb9b4aa]]) { const l = list.filter((x) => x[3] === t), I = new THREE.InstancedMesh(g, new THREE.MeshStandardNodeMaterial({ color: c, roughness: .55 }), l.length); l.forEach((p, i) => { O.position.set(p[0], p[1], -p[2]); O.rotation.set(0, p[4], 0); O.updateMatrix(); I.setMatrixAt(i, O.matrix); }); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; scene.add(I);
    if (!tier) { I.castShadow = false; const all = I.instanceMatrix.array.slice(), a = I.instanceMatrix.array; near.push((x, z) => { let n = 0; for (let i = 0; i < l.length; i++) if (Math.hypot(l[i][0] - x, -l[i][2] - z) < 190) a.set(all.subarray(i * 16, i * 16 + 16), 16 * n++); I.count = n; I.instanceMatrix.needsUpdate = true; }); } }
  return (x, z) => near.forEach((f) => f(x, z));
}
function planting(scene, palms, shrubs, tier) {
  const R = rng(5), mk = (P, C, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const crown = (nf, nl, lw) => { const P = [], C = [], I = []; const q = (a, b, c, d, k) => { const o = P.length / 3; for (const v of [a, b, c, d]) P.push(v.x, v.y, v.z); for (let i = 0; i < 4; i++) C.push(...k); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    for (let f = 0; f < nf; f++) { const g = f * 2.39996, t = f / nf, lift = 1.25 - t * 1.75, len = 3.1 + R() * .5, dir = new THREE.Vector3(Math.cos(g), 0, Math.sin(g)), side = new THREE.Vector3(-dir.z, 0, dir.x), pos = (s) => new THREE.Vector3().addScaledVector(dir, .12 + len * s * Math.cos(lift * .55) * (1 - .1 * s)).add(new THREE.Vector3(0, len * (Math.sin(lift * .8) * s - (1.02 - t * .25) * s * s), 0)); const dry = t > .88, base = dry ? [.3, .2, .1] : [.105 + R() * .035, .15 + R() * .04, .045];
      for (let s = 0; s < 6; s++) { const a = pos(s / 6), b = pos((s + 1) / 6), h = .05 * (1 - s / 7); q(a.clone().addScaledVector(side, h), a.clone().addScaledVector(side, -h), b.clone().addScaledVector(side, -h * .8), b.clone().addScaledVector(side, h * .8), dry ? base : [.2, .2, .08]); }
      for (let l = 0; l < nl; l++) { const s = .14 + .86 * l / (nl - 1), p = pos(s), fw = pos(Math.min(1, s + .05)).sub(pos(s - .05)).normalize(), ll = .62 * Math.sin(Math.min(1, s * 1.05 + .12) * Math.PI) ** .6 + .08; for (const k of [1, -1]) { const v = side.clone().multiplyScalar(k * .8).addScaledVector(fw, .62).add(new THREE.Vector3(0, .24 - (R() * .3), 0)).normalize(), e = p.clone().addScaledVector(v, ll), w = fw.clone().multiplyScalar(lw), m = p.clone().lerp(e, .5); m.y += .02; const cc = base.map((x) => x * (.8 + R() * .45)); q(p.clone().sub(w), m.clone().sub(w), e, m.clone().add(w), cc); } } }
    return mk(P, C, I); };
  const hi = crown(38, 30, .028), lo = crown(20, 9, .085), leaf = new THREE.MeshStandardNodeMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .5 }); leaf.emissiveNode = vertexColor().mul(vec3(.34, .2, .05)).mul(.7);
  const trunkG = (s, r) => { const g = new THREE.CylinderGeometry(.19, .27, 1, s, r, true).translate(0, .5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .09 * Math.sin(p.getY(i) * 47); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } return g; };
  const bark = barkMat(), O = new THREE.Object3D(), inst = (g, m, n, cast = true) => { const I = new THREE.InstancedMesh(g, m, Math.max(1, n)); I.castShadow = cast; I.receiveShadow = true; I.frustumCulled = false; I.count = 0; scene.add(I); return I; };
  const near = inst(hi, leaf, 70), far = inst(lo, leaf, palms.length), tr = inst(trunkG(9, 10), bark, palms.length);
  palms.forEach((p, i) => { O.position.set(p[0], p[2], -p[1]); O.rotation.set((p[4] % .1) - .05, p[4], (p[4] * 7 % .1) - .05); O.scale.set(1, 7.2 * p[3], 1); O.updateMatrix(); tr.setMatrixAt(i, O.matrix); O.scale.setScalar(.85 + p[3] * .22); const h = new THREE.Vector3(0, 7.2 * p[3], 0).applyEuler(O.rotation); O.position.add(h); O.updateMatrix(); p.m = O.matrix.clone(); }); tr.count = palms.length;
  const sh = (() => { const P = [], C = [], I = []; for (let i = 0; i < 230; i++) { const a = R() * 6.28, e = Math.asin(R()), r = .42 + R() * .3, n = new THREE.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e) * .95, Math.sin(a) * Math.cos(e)), c = n.clone().multiplyScalar(r).add(new THREE.Vector3(0, .08, 0)), t = new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize(), b = t.clone().cross(n).normalize(), o = P.length / 3, s = .055 + R() * .05, pk = R() < .1; for (const [x, y] of [[-1, 0], [0, -.5], [1, 0], [0, .5]]) { const v = c.clone().addScaledVector(t, x * s * 1.5).addScaledVector(b, y * s * 1.7); P.push(v.x, v.y, v.z); const d = .45 + r; C.push(...(pk ? [.42 * d, .05, .16 * d] : [.1 * d, .15 * d, .045 * d])); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); } return mk(P, C, I); })();
  const shI = inst(sh, leaf, 420, false);
  const upd = (x, z) => { let a = 0, b = 0; for (const p of palms) { const d = Math.hypot(p[0] - x, -p[1] - z); if (d < (tier ? 52 : 26) && a < 70) near.setMatrixAt(a++, p.m); else if (d < (tier ? 620 : 330)) far.setMatrixAt(b++, p.m); } near.count = a; far.count = b; near.instanceMatrix.needsUpdate = far.instanceMatrix.needsUpdate = true; let s = 0; for (const p of shrubs) if (s < 420 && Math.hypot(p[0] - x, -p[1] - z) < (tier ? 120 : 70)) { O.position.set(p[0], p[4] || .18, -p[1]); O.rotation.set(0, p[3], 0); O.scale.setScalar(p[2]); O.updateMatrix(); shI.setMatrixAt(s++, O.matrix); } shI.count = s; shI.instanceMatrix.needsUpdate = true; };
  return { upd };
}
