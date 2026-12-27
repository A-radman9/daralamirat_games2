import { ground } from './load.js';
import { picture } from './pictures.js';
import * as THREE from 'three/webgpu';
import { Fn, vec2, vec3, float, mix, smoothstep, pow, exp, dot, max, min, abs, normalize, positionWorld, cameraPosition, normalLocal, fog, texture, uv, attribute, vertexColor, hash, floor, fract, step, select, sin, transformNormalToView, normalWorld, mx_noise_float, clamp, uniform, length, positionLocal, saturate } from 'three/tsl';
const az = (260 * Math.PI) / 180, el = (12 * Math.PI) / 180;
export const SUN = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
const S = vec3(SUN.x, SUN.y, SUN.z);
const H = normalize(vec3(SUN.x, 0, SUN.z));
export const skyBase = Fn(([d]) => {
  const h = max(d.y, 0), mu = dot(d, S), hz = saturate(dot(normalize(vec3(d.x, 0.0001, d.z)), H).mul(0.5).add(0.5)); // straight away from the sun this rounds below 0, and pow() of that is NaN: bloom then blacks out the whole picture
  const horizon = mix(vec3(0.33, 0.265, 0.32), vec3(1.02, 0.47, 0.17), pow(hz, 2.6));
  const mid = mix(vec3(0.24, 0.25, 0.36), vec3(0.62, 0.37, 0.24), pow(hz, 2.2));
  const zen = vec3(0.075, 0.13, 0.25);
  const c = mix(mix(horizon, mid, smoothstep(0, 0.16, h)), zen, smoothstep(0.05, 0.62, h)).toVar();
  c.addAssign(vec3(1.5, 0.66, 0.22).mul(pow(saturate(mu), 7)).mul(0.2)); c.addAssign(vec3(1.9, 1.0, 0.42).mul(pow(saturate(mu), 70)).mul(0.55));
  return c;
});
export function skyMaterial(full) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
  m.colorNode = Fn(() => {
    const d = normalize(positionLocal).toVar(), c = skyBase(d).toVar(), mu = saturate(dot(d, S));
    if (full) {
      const q = d.xz.div(d.y.add(0.16)), r = vec2(q.x.mul(0.42).add(q.y.mul(0.9)), q.x.mul(0.9).sub(q.y.mul(0.42)));
      const n = n2(vec2(r.x.mul(0.55), r.y.mul(2.1)), 3).add(n2(vec2(r.x.mul(1.7), r.y.mul(6)), 5).mul(0.42)).add(n2(vec2(r.x.mul(5), r.y.mul(15)), 10).mul(0.18));
      const k = smoothstep(0.08, 0.75, n).mul(smoothstep(0.02, 0.2, d.y)).mul(0.62);
      c.assign(mix(c, mix(vec3(0.5, 0.38, 0.42), vec3(1.35, 0.6, 0.27), pow(mu, 2.4)), k));
      c.addAssign(vec3(60, 34, 15).mul(smoothstep(0.99986, 0.99993, dot(d, S)))); c.addAssign(vec3(7, 3.6, 1.4).mul(pow(mu, 1400)));
    } else c.addAssign(vec3(14, 7, 2.8).mul(pow(mu, 900)));
    return mix(full ? skyBase(normalize(vec3(d.x, 0.035, d.z))).mul(0.8) : vec3(0.17, 0.135, 0.11), c, full ? smoothstep(-0.004, 0.05, d.y) : smoothstep(-0.03, 0.0, d.y));
  })();
  return m;
}
export const hazeNode = () => {
  const v = positionWorld.sub(cameraPosition), D = length(v), d = v.div(D), mu = saturate(dot(d, S));
  const col = skyBase(normalize(vec3(d.x, 0.035, d.z))).mul(0.8);
  const k = mix(0.00085, 0.0013, pow(mu, 4)), hf = mix(1, 0.62, smoothstep(0, 40, positionWorld.y));
  return fog(col, max(float(1).sub(exp(D.sub(6).max(0).mul(k).mul(hf).negate())).mul(0.97), smoothstep(520, 1200, D).mul(smoothstep(60, 25, positionWorld.y))));
};
const tex = (n, s) => { const t = picture(ground(n)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (s) t.colorSpace = THREE.SRGBColorSpace; return t; };
// Tileable gradient-like noise baked once: far cheaper than evaluating Perlin per pixel.
const noiseTex = (() => { const N = 512, C = 32, d = new Uint8Array(N * N * 4); let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let ch = 0; ch < 4; ch++) { const a = Array.from({ length: C * C }, () => rnd() * 6.2832), g = (i, j, x, y) => { const t = a[((j + C) % C) * C + ((i + C) % C)]; return Math.cos(t) * x + Math.sin(t) * y; }, f = (t) => t * t * t * (t * (t * 6 - 15) + 10); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x * C / N, v = y * C / N, i = Math.floor(u), j = Math.floor(v), p = u - i, q = v - j, A = f(p), B = f(q), n = (g(i, j, p, q) * (1 - A) + g(i + 1, j, p - 1, q) * A) * (1 - B) + (g(i, j + 1, p, q - 1) * (1 - A) + g(i + 1, j + 1, p - 1, q - 1) * A) * B; d[(y * N + x) * 4 + ch] = Math.max(0, Math.min(255, (n * .7 + .5) * 255)); } } const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
export const n2 = (p, z = 0) => texture(noiseTex, p.div(32).add(vec2(z * .137, z * .291))).element(z % 4).sub(.5).mul(1.6);
const Std = (o) => new THREE.MeshStandardNodeMaterial(o);
const wxz = positionWorld.xz;
const nz = (s, z = 0) => n2(wxz.mul(s), z);
export function materials() {
  const M = {}, pbr = (n, scale, ns, o = {}) => { const m = Std(o), a = [tex(n + '_diff', 1), tex(n + '_nor'), ...(/^(as|co.*rs)/.test(n) ? [tex(n + '_rough')] : [])]; for (const t of a) t.repeat.set(scale, scale); m.normalMap = a[1]; m.normalScale.set(ns, ns); m.userData = a; return m; };
  { const m = (M.asphalt = pbr('asphalt_02', 0.26, 0.55)), [d, , r] = m.userData, a = texture(d, uv().mul(0.26)).r, b = texture(d, uv().mul(0.071)).r;
    const wear = nz(0.045).mul(0.5).add(nz(0.4, 4).mul(0.22)); const crack = smoothstep(0.022, 0.0, abs(nz(0.16, 9).add(nz(1.1, 2).mul(0.13)))).mul(smoothstep(0.1, 0.5, nz(0.03, 5)));
    m.colorNode = mix(vec3(0.075, 0.077, 0.082), vec3(0.21, 0.207, 0.203), a.mul(0.6).add(b.mul(0.5)).add(wear.mul(0.45)).clamp(0, 1)).mul(float(1).sub(crack.mul(0.3))).mul(vertexColor());
    m.roughnessNode = texture(r, uv().mul(0.26)).g.mul(0.3).add(0.66).add(wear.mul(0.12)).min(1); }
  { const m = (M.walk = pbr('concrete_pavers_02', 0.36, 0.7)), [d, , r] = m.userData; m.colorNode = texture(d, uv().mul(0.36)).rgb.mul(vec3(1.5, 1.42, 1.34)).mul(nz(0.12).mul(0.22).add(0.86)).mul(vertexColor()); m.roughnessNode = texture(r, uv().mul(0.36)).g.mul(0.5).add(0.42); }
  { const m = (M.sand = pbr('coast_sand_01', 0.17, 0.9)), [d] = m.userData, a = texture(d, uv().mul(0.17)).rgb, b = texture(d, uv().mul(0.043)).rgb; m.colorNode = a.mul(0.55).add(b.mul(0.5)).mul(vec3(0.86, 0.72, 0.56)).mul(nz(0.05).mul(0.3).add(nz(0.7, 3).mul(0.14)).add(0.86)); m.roughness = 0.95; }
  { const m = (M.plaster = pbr('painted_plaster_wall', 0.3, 0.35)), [d] = m.userData, g = texture(d, uv().mul(0.3)).g; const st = n2(vec2(positionWorld.x.add(positionWorld.z).mul(1.6), positionWorld.y.mul(0.16)), 1); const grime = smoothstep(1.3, 0, positionWorld.y).mul(0.2); m.colorNode = vertexColor().mul(g.mul(0.35).add(0.74)).mul(st.mul(0.13).add(0.97)).mul(float(1).sub(grime)); m.roughness = 0.9; }
  { const m = (M.clad = Std({ roughness: 0.42, metalness: 0.1 })), p = uv(), j = min(smoothstep(0, 0.012, abs(fract(p.x.div(1.5)).sub(0.5)).mul(1.5)), smoothstep(0, 0.012, abs(fract(p.y.div(1.1)).sub(0.5)).mul(1.1))); m.colorNode = vertexColor().mul(j.mul(0.75).add(0.25)); }
  { // sawn stone cladding: 0.8 x 0.4 m blocks, each a little different in tone
    const m = (M.stone = Std({ roughness: 0.78 })), p = uv(), row = floor(p.y.div(0.4)), x = p.x.div(0.8).add(fract(row.mul(0.5))), y = p.y.div(0.4), id = hash(floor(x).add(row.mul(57)).add(floor(positionWorld.x.div(17)).mul(13)));
    const j = min(smoothstep(0.006, 0.02, abs(fract(x).sub(0.5)).oneMinus().sub(0.5).mul(0.8)), smoothstep(0.006, 0.02, abs(fract(y).sub(0.5)).oneMinus().sub(0.5).mul(0.4)));
    const far = smoothstep(25, 110, length(positionWorld.sub(cameraPosition))), grain = n2(vec2(positionWorld.x.add(positionWorld.z).mul(5), positionWorld.y.mul(5)), 3);
    m.colorNode = vertexColor().mul(mix(j.mul(0.4).add(0.6), 0.95, far)).mul(id.mul(0.24).add(0.88)).mul(grain.mul(0.14).add(1)); m.roughnessNode = id.mul(0.2).add(0.66); }
  { const m = (M.wood = Std({ roughness: 0.5 })); m.colorNode = vertexColor().mul(n2(vec2(positionWorld.x.add(positionWorld.z).mul(9), positionWorld.y.mul(0.8)), 7).mul(0.45).add(1)); }
  { // interlocking grey pavers of the parking lots, darker where cars turn and stand
    const m = (M.lot = pbr('concrete_pavers_02', 0.42, 0.8)), [d, , r] = m.userData, oil = smoothstep(0.05, 0.6, nz(0.33, 6)).mul(0.28), wear = nz(0.07, 2).mul(0.25); m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -1;
    m.colorNode = mix(vec3(texture(d, uv().mul(0.42)).g), texture(d, uv().mul(0.42)).rgb, 0.35).mul(vec3(0.8, 0.77, 0.74)).mul(wear.add(0.95)).mul(float(1).sub(oil)).mul(vertexColor()); m.roughnessNode = texture(r, uv().mul(0.42)).g.mul(0.45).add(0.45); }
  { const m = (M.glass = Std({ roughness: 0.05, metalness: 0.0 })), id = hash(floor(uv().x.div(1.5)).add(floor(uv().y.div(1.8)).mul(57)).add(floor(positionWorld.x.div(9)))); m.colorNode = vertexColor(); m.normalNode = transformNormalToView(normalize(normalWorld.add(vec3(id.sub(0.5), hash(id.mul(91)).sub(0.5), hash(id.mul(37)).sub(0.5)).mul(0.035)))); m.envMapIntensity = 1.5; }
  M.metal = Std({ vertexColors: true, roughness: 0.38, metalness: 0.75 }); M.paint = Std({ vertexColors: true, roughness: 0.7 });
  M.lit = new THREE.MeshBasicNodeMaterial({ vertexColors: true }); M.lit.colorNode = vertexColor();
  { const m = (M.mark = Std({ roughness: 0.62, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.colorNode = vertexColor(); m.opacityNode = smoothstep(-0.62, 0.1, nz(1.4).add(nz(6, 2).mul(0.5))).mul(0.95); }
  { const m = (M.spill = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); const e = uv(); m.colorNode = vertexColor().mul(pow(saturate(float(1).sub(e.y)), 2.2)).mul(smoothstep(0, 0.09, e.x)).mul(smoothstep(1, 0.91, e.x)); }
  { // Shop glass with a room behind every bay: bay = (width, height, depth, seed)
    const m = (M.shop = Std({ roughness: 0.06, metalness: 0, color: 0x050505 })); m.envMapIntensity = 0.8;
    m.emissiveNode = Fn(() => {
      const b = attribute('bay', 'vec4'), sd = b.w, V = normalize(positionWorld.sub(cameraPosition)), N = normalWorld, t = normalize(vec3(N.z, 0, N.x.negate()));
      const dx = dot(V, t), dy = V.y, dz = max(dot(V, N).negate(), 0.02), p = uv();
      const sx = dx.add(select(dx.greaterThanEqual(0), 1e-4, -1e-4)), sy = dy.add(select(dy.greaterThanEqual(0), 1e-4, -1e-4));
      const tx = select(dx.greaterThanEqual(0), b.x.sub(p.x), p.x.negate()).div(sx), ty = select(dy.greaterThanEqual(0), b.y.sub(p.y), p.y.negate()).div(sy), tz = b.z.div(dz);
      const tm = min(tx, min(ty, tz)), q = vec3(p.x.add(dx.mul(tm)), p.y.add(dy.mul(tm)), dz.mul(tm));
      const isB = step(tz, min(tx, ty)), isY = step(ty, min(tx, tz)).mul(float(1).sub(isB));
      const w = mix(q.z, q.x, isB), cell = vec2(floor(w.mul(4.2)), floor(q.y.mul(2.7))), r = hash(cell.x.add(cell.y.mul(71)).add(sd.mul(913)));
      const gap = step(0.1, fract(w.mul(4.2))).mul(step(0.16, fract(q.y.mul(2.7)))), sh = step(q.y, 2.6).mul(step(0.25, q.y));
      const prod = mix(vec3(0.5, 0.42, 0.34), vec3(hash(r.mul(77)), hash(r.mul(131)), hash(r.mul(17))), 0.55).mul(r.mul(0.7).add(0.3));
      const wall = mix(mix(vec3(0.72, 0.62, 0.5), vec3(0.8, 0.78, 0.74), hash(sd.mul(5))), mix(vec3(0.12), prod, gap), sh);
      const strip = smoothstep(0.1, 0.06, abs(fract(q.x.div(2.2)).sub(0.5)).mul(2.2)), up = step(0, dy);
      const fc = mix(vec3(0.5, 0.46, 0.41), mix(vec3(0.2), vec3(5, 4.5, 3.8), strip), up);
      const c = mix(wall, fc, isY).mul(mix(1, 0.45, saturate(q.z.div(b.z)))).mul(mix(vec3(1, 0.72, 0.44), vec3(1, 0.95, 0.88), hash(sd.mul(3.1)))), lit = step(0.16, hash(sd.mul(7.7)));
      return c.mul(mix(0.03, 0.55, lit));
    })(); }
  return M;
}
export const barkMat = () => { const a = tex('palm_bark_diff', 1), n = tex('palm_bark_nor'); for (const t of [a, n]) t.repeat.set(2, 7); return Std({ map: a, normalMap: n, roughness: 0.95, color: 0xd8c4ac }); };
