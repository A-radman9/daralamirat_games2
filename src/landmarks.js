// The buildings everybody on Anas bin Malik steers by: Dr. Sulaiman Al Habib hospital, its metro station and viaduct, and the towers behind.
import * as THREE from 'three/webgpu';
import { Fn, uv, vertexColor, vec2, vec3, float, mix, smoothstep, step, fract, floor, hash, abs, length, texture, positionLocal } from 'three/tsl';
import { Frame, pts, rng } from './build.js';

export function landmarkMats(M) {
  const std = (o) => new THREE.MeshStandardNodeMaterial(o);
  // Curtain wall: uv in metres, tint in vertex colour. White spandrel every floor, fine mullions, some rooms lit.
  const wall = (floorH, band, bandCol, lit, bay) => { const m = std({ metalness: 0 }), p = uv(), fy = fract(p.y.div(floorH)), sp = step(fy, band), mu = step(fract(p.x.div(bay)), .06).mul(float(1).sub(sp)), cell = floor(p.x.div(bay)).add(floor(p.y.div(floorH)).mul(131)), h = hash(cell.add(500)); const room = float(1).sub(sp).mul(float(1).sub(mu));
    m.colorNode = mix(vertexColor().mul(h.mul(.5).add(.75)), bandCol, sp).mul(float(1).sub(mu.mul(.5))); m.roughnessNode = mix(float(.08), float(.6), sp); m.emissiveNode = vec3(1.5, .95, .5).mul(step(1 - lit, hash(cell.add(77)))).mul(room).mul(h.mul(.45).add(.12)).add(vertexColor().mul(room).mul(.16)); m.envMapIntensity = 1.5; return m; };
  M.curtain = wall(4.2, .2, vec3(.74, .74, .7), .09, 1.5); M.bluewall = wall(4, .07, vec3(.2, .24, .28), .07, 1.4); M.slab = std({ vertexColors: true, roughness: .7 });
  // Station shell: white panels punched with staggered eye-shaped openings
  { const m = (M.shell = std({ roughness: .38, metalness: .05, side: THREE.DoubleSide })), p = uv(), row = floor(p.y), q = vec2(fract(p.x.add(row.mul(.5))).sub(.5), fract(p.y).sub(.5)), e = length(q.mul(vec2(1.25, 1.9))), hole = smoothstep(.43, .39, e); m.colorNode = mix(vec3(.8, .79, .76), vec3(.03, .035, .04), hole); m.emissiveNode = vec3(1.1, .75, .42).mul(hole).mul(.09).add(vec3(.1, .085, .08).mul(float(1).sub(hole))); }
}

export const words = (scene, F, t, u, v, d, w, h, col, font = '700 $px "Segoe UI","SF Arabic",Tahoma,sans-serif', bg) => {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w); const g = c.getContext('2d', { willReadFrequently: true }); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, 1024, c.height); } g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; let s = c.height * .8; do { g.font = font.replace('$', s); s -= 3; } while (g.measureText(t).width > 990); g.fillText(t, 512, c.height * .53);
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; const m = new THREE.MeshBasicNodeMaterial({ transparent: !bg, depthWrite: !!bg, side: THREE.DoubleSide }), k = texture(x, uv()); m.colorNode = bg ? k.rgb.mul(1.3) : vec3(...col); if (!bg) m.opacityNode = k.a;
  const G = new THREE.BufferGeometry().setFromPoints([[u - w / 2, v], [u + w / 2, v], [u + w / 2, v + h], [u - w / 2, v + h]].map(([a, b]) => new THREE.Vector3(...F.P(a, b, d)))); G.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); G.setIndex([0, 1, 2, 0, 2, 3]); G.computeVertexNormals(); const o = new THREE.Mesh(G, m); o.renderOrder = 11; scene.add(o);
};
const hmgLogo = (scene, F, u, v, d, s) => { // red tile with the white petal cross
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#c4161c'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { g.save(); g.translate(128, 128); g.rotate(i * Math.PI / 2 + Math.PI / 4); g.beginPath(); g.ellipse(0, -60, 27, 48, 0, 0, 7); g.fill(); g.restore(); }
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicNodeMaterial(); m.colorNode = texture(x, uv()).rgb.mul(1.5); const G = new THREE.BufferGeometry().setFromPoints([[u, v], [u + s, v], [u + s, v + s], [u, v + s]].map(([a, b]) => new THREE.Vector3(...F.P(a, b, d)))); G.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); G.setIndex([0, 1, 2, 0, 2, 3]); scene.add(new THREE.Mesh(G, m)); };

/** Extrudes a ring [x, north] (anticlockwise), keeping uv continuous around it. */
function prism(B, k, r, y0, y1, c) { let s = 0; for (let i = 0; i < r.length; i++) { const F = new Frame(B, r[i], r[(i + 1) % r.length]); if (F.L < .05) continue; F.face(k, 0, F.L, y0, y1, 0, c, [[s, y0], [s + F.L, y0], [s + F.L, y1], [s, y1]]); s += F.L; } }
function lid(B, k, r, y, c) { const v = r.map((p) => new THREE.Vector2(...p)); for (const t of THREE.ShapeUtils.triangulateShape(v, [])) B.tri(k, r, t, y, c); }
const loc = (F, a) => a.map(([u, d]) => { const p = F.P(u, 0, d); return [p[0], -p[2]]; });

export function hospital(B, scene, r) {
  const F = new Frame(B, [-1691, -666], [-1505, -582]), G = [.06, .27, .22], W = [.7, .7, .67];
  prism(B, 'curtain', r, 0, 16.8, G); lid(B, 'plaster', r, 16.8, [.6, .58, .54]); prism(B, 'slab', r, 16.8, 18, W);
  const mid = loc(F, [[62, -3], [142, -3], [142, -52], [62, -52]]); prism(B, 'curtain', mid, 16.8, 37.8, G); lid(B, 'plaster', mid, 37.8, [.6, .58, .54]); prism(B, 'slab', mid, 37.8, 39.4, W);
  // each wing: two slabs with bowed ends, a dark glass link between them
  for (const w of [0, 138]) {
    const link = loc(F, [[w + 26, -11], [w + 40, -11], [w + 40, -50], [w + 26, -50]]); prism(B, 'curtain', link, 16.8, 84, [.02, .05, .05]); lid(B, 'plaster', link, 84, W);
    for (const [u0, u1, H] of [[w + 1, w + 29, w ? 92.4 : 96.6], [w + 37, w + 65, w ? 96.6 : 92.4]]) {
      const bow = (d, s) => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [s > 0 ? u0 + (u1 - u0) * t : u1 - (u1 - u0) * t, d + s * 5.5 * Math.sin(Math.PI * t)]; }), ring = [...bow(-6, 1), ...bow(-54, -1)], R = loc(F, ring);
      prism(B, 'curtain', R, 16.8, H, G); lid(B, 'plaster', R, H, [.6, .58, .54]); prism(B, 'slab', R, H, H + 1.4, W); prism(B, 'slab', loc(F, ring.map(([u, d]) => [(u - (u0 + u1) / 2) * .985 + (u0 + u1) / 2, (d + 30) * .985 - 30]).reverse()), H, H + 1.4, W);
      for (const e of [u0 + .2, u1 - .2]) for (const d of [-53.4, -7]) F.box('slab', e - .5, e + .5, 16.8, H + 1.4, d - .6, d + .6, W, 'k');
      const core = loc(F, [[u0 + 6, -20], [u1 - 6, -20], [u1 - 6, -42], [u0 + 6, -42]]); prism(B, 'slab', core, H, H + 5, [.55, .54, .52]); lid(B, 'plaster', core, H + 5, [.5, .5, .48]);
      hmgLogo(scene, F, (u0 + u1) / 2 - 2.6, H - 8, .05, 5.2);
    }
  }
  for (let u = 4; u < 204; u += 8) F.box('slab', u - .3, u + .3, 0, 5, 0, .5, W, 't'); F.box('slab', 82, 122, 5, 5.8, 0, 9, W, 'k'); for (const u of [84, 97, 107, 120]) F.box('slab', u - .4, u + .4, 0, 5, 7.6, 8.4, W, 'k'); F.box('lit', 83, 121, 4.9, 4.98, .3, 8.7, [2.2, 1.9, 1.5]);
  words(scene, F, 'مستشفى د. سليمان الحبيب', 102, 27.5, -2.8, 58, 6.6, [2.1, 2.1, 2.1]); words(scene, F, 'Dr. Sulaiman Al Habib Hospital', 102, 22.6, -2.8, 48, 3.9, [1.8, 1.8, 1.8], '600 $px "Segoe UI",Arial,sans-serif'); words(scene, F, 'الطوارئ', 36, 6.6, .45, 13, 3, 0, undefined, '#c4161c');
  // helipad on the wing next to the station
  { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#8d8f8e'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#fff'; g.lineWidth = 16; g.beginPath(); g.arc(256, 256, 236, 0, 7); g.stroke(); g.fillStyle = '#c4161c'; g.beginPath(); g.arc(256, 256, 130, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '700 200px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', 256, 268); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const o = new THREE.Mesh(new THREE.CylinderGeometry(13, 11, 1.4, 40), [new THREE.MeshStandardNodeMaterial({ color: 0x9a9a96 }), new THREE.MeshStandardNodeMaterial({ map: t, roughness: .8 }), new THREE.MeshStandardNodeMaterial({ color: 0x777773 })]); o.position.set(...F.P(189, 103.6, -31)); o.castShadow = o.receiveShadow = true; scene.add(o); }
}

const mix2 = (a, b, k) => a + (b - a) * k;
/** Stacks scaled copies of a plan outline: f(t) gives the scale at height t. */
function loft(B, k, plan, c, H, n, f, col) { for (let j = 0; j < n; j++) { const s0 = f(j / n), s1 = f((j + 1) / n), y0 = H * j / n, y1 = H * (j + 1) / n; let u = 0; for (let i = 0; i < plan.length; i++) { const a = plan[i], b = plan[(i + 1) % plan.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), P = (p, s, y) => [c[0] + p[0] * s, y, -(c[1] + p[1] * s)]; B.quad(k, [P(a, s0, y0), P(b, s0, y0), P(b, s1, y1), P(a, s1, y1)], [(b[1] - a[1]) / L, (s0 - s1) * 20 / (y1 - y0), (b[0] - a[0]) / L], [[u, y0], [u + L, y0], [u + L, y1], [u, y1]], col); u += L; } } lid(B, 'plaster', plan.map((p) => [c[0] + p[0] * f(1), c[1] + p[1] * f(1)]), H, [.4, .4, .4]); }

export function tower(B, scene, r, m, H) {
  const c = r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length], [0, 0]), A = .424, rot = (u, v) => [u * Math.cos(A) - v * Math.sin(A), u * Math.sin(A) + v * Math.cos(A)];
  if (m === 'rafal') { prism(B, 'bluewall', r, 0, 20, [.06, .09, .12]); lid(B, 'plaster', r, 20, [.5, .48, .45]); prism(B, 'slab', r, 20, 21, [.6, .58, .55]); const plan = Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.2832, e = .72; return rot(20 * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e, 15 * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e); }); loft(B, 'bluewall', plan, c, H, 26, (t) => 1.06 - .4 * t ** 2.4, [.05, .1, .15]); return; }
  if (m === 'ramla') { const q = rng(4), n = 38, h = H / n, F = new Frame(B, loc0(c, rot(-1, 0)), loc0(c, rot(1, 0))); F.box('bluewall', -8, 10, 0, H - 4, -9, 9, [.02, .025, .03], 'k'); for (let i = 0; i < n; i++) { const t = i / n, g = 11 + 10 * Math.max(0, 1 - t * 1.7) ** 1.2 + (t > .85 ? 1.5 : 0) + q() * 1.6, d = 10.5 + 7 * Math.max(0, 1 - t * 1.7) ** 1.2 + q() * 1.2; F.box('slab', 1 - g, 1 + g, i * h + 2.6, i * h + 3.75, -d, d, [.2 + q() * .05, .13, .09], 'k'); } return; }
  prism(B, 'bluewall', r, 0, H, [.045, .07, .09]); lid(B, 'plaster', r, H, [.4, .4, .4]); prism(B, 'slab', r, H, H + 3, [.3, .3, .31]);
  for (let i = 0; i < r.length; i++) { const F = new Frame(B, r[i], r[(i + 1) % r.length]); for (let u = 2; u < F.L; u += 4.2) F.box('slab', u - .18, u + .18, 0, H + 3, 0, .8, [.5, .49, .47], 'b'); }
}
const loc0 = (c, p) => [c[0] + p[0], c[1] + p[1]];

export function metro(B, M, scene, geo, road, poles) {
  const p = pts(geo.metro), cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const L = cum[cum.length - 1];
  const at = (s) => { s = Math.max(0, Math.min(L, s)); let i = 0; while (i < p.length - 2 && cum[i + 1] < s) i++; const l = cum[i + 1] - cum[i], k = (s - cum[i]) / l, t = [(p[i + 1][0] - p[i][0]) / l, (p[i + 1][1] - p[i][1]) / l]; return { x: p[i][0] + t[0] * l * k, y: p[i][1] + t[1] * l * k, t }; };
  let S = 0, best = 1e9; for (let s = 0; s < L; s += 1) { const q = at(s), d = Math.hypot(q.x + 1407, q.y + 614); if (d < best) { best = d; S = s; } }
  const con = [.56, .53, .48], Y = 11.2;
  for (let s = 0; s < L; s += 14) { const a = at(s), b = at(Math.min(L, s + 14.05)), F = new Frame(B, [a.x, a.y], [b.x, b.y]); if (F.L < .5) continue; F.box('slab', 0, F.L, Y - 1.7, Y - .5, -2.4, 2.4, con, 'kt'); F.box('slab', 0, F.L, Y - .5, Y, -4.8, 4.8, con, 'k'); for (const d of [-4.8, 4.5]) F.box('slab', 0, F.L, Y, Y + 1.25, d, d + .3, con, 'kb'); for (const d of [-2.9, -1.4, 1.4, 2.9]) F.box('metal', 0, F.L, Y, Y + .16, d - .05, d + .05, [.4, .36, .32], 'kb'); }
  for (let s = 12; s < L; s += 33) { if (Math.abs(s - S) < 92) continue; let o = 0; for (const k of [0, 5, -5, 10, -10, 14, -14]) { const q = at(s + k); if (!road(q.x, q.y) && !road(q.x + 1.6, q.y) && !road(q.x - 1.6, q.y)) { o = k; break; } } const q = at(s + o); column(B, q, 1.15, Y - 1.7, con); poles.push([q.x, q.y, 1.25]); }
  // ---- station: frame centred on it, u along the line, d to its side
  const c = at(S), O = (u, d) => [c.x + c.t[0] * u + c.t[1] * d, c.y + c.t[1] * u - c.t[0] * d], F = new Frame(B, O(0, 0), O(1, 0)), stone = [.66, .62, .55];
  F.box('slab', -88, 88, 7.6, 9.6, -11, 11, con, 'k'); F.box('lit', -50, 50, 7.5, 7.58, -8, -7.6, [2.6, 2.3, 1.9]); F.box('lit', -50, 50, 7.5, 7.58, 7.6, 8, [2.6, 2.3, 1.9]);
  for (const s of [1, -1]) { const a = s > 0 ? 50 : -88, b = a + 38; for (const e of [1, -1]) { const d0 = e > 0 ? 6.5 : -20, d1 = d0 + 13.5; F.box('slab', a, b, 8.4, 9.6, d0, d1, stone, 'k'); F.box('curtain', a + 1, b - 1, 9.6, 15.6, d0 + .8, d1 - .8, [.04, .07, .08], 'k'); F.box('slab', a - .8, b + .8, 15.6, 17, d0 - .5, d1 + .5, [.74, .72, .68], 'k');
      for (const u of [a + 6, b - 6]) for (const d of [d0 + 2, d1 - 2]) { const q = O(u, d); if (![[0, 0], [1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].some(([i, j]) => road(q[0] + i, q[1] + j))) { column(B, { x: q[0], y: q[1] }, .8, 8.4, stone); poles.push([...q, .9]); } } } }
  for (const u of [-40, -26, 28, 42]) for (const d of [-7, 0, 7]) { const q = O(u, d); if (![[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([i, j]) => road(q[0] + i, q[1] + j))) { column(B, { x: q[0], y: q[1] }, 1, 7.6, con); poles.push([...q, 1.1]); } }
  { const nu = 56, nv = 22, P = [], U = [], I = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const t = i / nu * 2 - 1, k = Math.max(0, 1 - Math.abs(t) ** 2.5) ** .62, a = Math.PI * (j / nv * 1.24 - .12); P.push(...F.P(t * 52, 11 + Math.sin(a) * (3 + 11.5 * k), Math.cos(a) * (4.6 + 9.4 * k))); U.push(i / nu * 38, j / nv * 17); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const o = new THREE.Mesh(g, M.shell); o.castShadow = o.receiveShadow = true; scene.add(o); }
  words(scene, new Frame(B, O(69, 20.2), O(70, 20.2)), 'محطة د. سليمان الحبيب', 0, 11.6, 0, 26, 2.6, [2.2, 2.2, 2.2]); words(scene, new Frame(B, O(-69, -20.2), O(-70, -20.2)), 'محطة د. سليمان الحبيب', 0, 11.6, 0, 26, 2.6, [2.2, 2.2, 2.2]);
  // ---- trains, four cars each, one per direction
  const body = new THREE.BoxGeometry(18.4, 3.1, 2.75, 1, 1, 1).translate(0, 1.95, 0), m = new THREE.MeshStandardNodeMaterial({ roughness: .3, metalness: .3 }), X = positionLocal, side = step(1.37, abs(X.z)), win = side.mul(step(1.9, X.y)).mul(step(X.y, 2.95)).mul(step(.12, fract(X.x.div(2.6)))), blue = side.mul(step(X.y, 1.05)); m.colorNode = mix(mix(vec3(.78, .79, .8), vec3(.02, .16, .42), blue), vec3(.02), win); m.emissiveNode = vec3(1.25, 1.15, .95).mul(win).mul(.8);
  const T = new THREE.InstancedMesh(body, m, 8), D = new THREE.Object3D(); T.castShadow = T.receiveShadow = true; T.frustumCulled = false; scene.add(T); const run = [{ s: S - 150, dir: 1, w: 0, v: 14 }, { s: S + 420, dir: -1, w: 0, v: 14 }];
  const step_ = (dt) => { run.forEach((r, n) => { const head = r.s + r.dir * 28.5, to = (S - r.s) * r.dir; let v = 17; if (to > 0 && to < 150) v = Math.max(.6, Math.sqrt(2 * .95 * to)); if (to > 0 && to < .8 && r.w < 14) { r.w += dt; v = 0; } if (to < -200) r.w = 0; r.v += Math.max(-1.6 * dt, Math.min(1.1 * dt, v - r.v)); if (v === 0) r.v = 0; r.s += r.v * r.dir * dt; if (r.s > L + 60) r.s = -60; if (r.s < -60) r.s = L + 60;
      for (let i = 0; i < 4; i++) { const s = r.s + (i - 1.5) * 19, q = at(s), off = r.dir * 2.15, hide = s < 9 || s > L - 9; D.position.set(q.x + q.t[1] * off, Y + .1, -(q.y - q.t[0] * off)); D.rotation.y = Math.atan2(q.t[1], q.t[0]); D.scale.setScalar(hide ? .001 : 1); D.updateMatrix(); T.setMatrixAt(n * 4 + i, D.matrix); } }); T.instanceMatrix.needsUpdate = true; };
  step_(0); return { step: step_, S, L, at, run };
}
export function column(B, q, R, h, c) { const n = 10, r = Array.from({ length: n }, (_, i) => [q.x + Math.cos(i / n * 6.2832) * R, q.y + Math.sin(i / n * 6.2832) * R]); prism(B, 'slab', r, 0, h, c); const w = R * 1.9; prism(B, 'slab', [[q.x - w, q.y - w], [q.x + w, q.y - w], [q.x + w, q.y + w], [q.x - w, q.y + w]], h - 1, h, c); }
/** Street lamp at t = [x, north, , direction of the road]; y = foot, arms = sides it reaches out to. */
export function lampPost(B, t, y0 = 0, arms = [1, -1], top = 10.5) { const [x, y, , a] = t, c = Math.cos(a), s = Math.sin(a), g = [.32, .31, .3], F = new Frame(B, [x - c * .09, y - s * .09], [x + c * .09, y + s * .09], y0 + top - 10.5); const z = 10.5 - top; F.box('metal', -.12, .3, z + .15, z + .6, -.21, .21, g, 'k'); F.box('metal', 0, .18, z + .5, 10.5, -.09, .09, g, 'ktb'); for (const k of arms) { const d = (v) => (k > 0 ? [v, v + 1.02] : [-v - 1.02, -v]); for (let i = 0; i < 3; i++) { const [d0, d1] = d(i), y0 = 10.3 + i * .16; F.box('metal', .05, .13, y0, y0 + .09, d0, d1, g, 'k'); } const [d0, d1] = d(2.85); F.box('metal', -.08, .26, 10.74, 10.86, d0, d1, g, 'k'); F.flat('lit', -.04, .22, d0 + .06, d1 - .06, 10.735, -1, [4.5, 3.1, 1.7]); } }
