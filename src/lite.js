import * as THREE from 'three/webgpu';
// Weight cuts for the light version (phones and built-in graphics). Nothing here changes how things are drawn, only how much is.
const edge = (P, a, b) => (P[a] - P[b]) ** 2 + (P[a + 1] - P[b + 1]) ** 2 + (P[a + 2] - P[b + 2]) ** 2;
/** Cuts a static mesh into groups of triangles that share the same vertices. key(x, z, longest edge) names the group, null drops the triangle. */
function split(mesh, key) {
  const g = mesh.geometry, P = g.attributes.position.array, I = g.index.array, bins = new Map();
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, k = key((P[a] + P[b] + P[c]) / 3, (P[a + 2] + P[b + 2] + P[c + 2]) / 3, Math.sqrt(Math.max(edge(P, a, b), edge(P, b, c), edge(P, c, a))));
    if (k === null) continue; let l = bins.get(k); if (!l) bins.set(k, (l = [])); l.push(I[i], I[i + 1], I[i + 2]);
  }
  const out = []; for (const [k, l] of bins) {
    const h = new THREE.BufferGeometry(); for (const n in g.attributes) h.setAttribute(n, g.attributes[n]); h.setIndex(new THREE.BufferAttribute(new I.constructor(l), 1));
    const box = new THREE.Box3(), v = new THREE.Vector3(); for (const i of l) box.expandByPoint(v.fromArray(P, i * 3)); h.boundingBox = box; h.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(h, mesh.material); for (const p of ['castShadow', 'receiveShadow', 'renderOrder', 'matrixAutoUpdate', 'name', 'visible']) m[p] = mesh[p]; m.layers.mask = mesh.layers.mask; mesh.parent.add(m); out.push([k, m]);
  }
  return out;
}
const FINE = .95, NEAR = 110, CELL = 90;
/** Small pieces (frames, slats, railings, letters) are drawn only near the camera; walls and floors stay to the horizon. */
export function fineDetail(meshes) {
  const fine = []; for (const m of meshes) { const g = m.geometry; if (!g.index || g.index.count < 3000 || m.material.transparent) continue; const parts = split(m, (x, z, e) => (e < FINE ? `${Math.floor(x / CELL)}|${Math.floor(z / CELL)}` : 'big')); if (parts.length < 2 && parts[0]?.[0] === 'big') { parts[0][1].removeFromParent(); continue; }
    const rest = parts.find((p) => p[0] === 'big'); if (rest) { m.geometry = rest[1].geometry; rest[1].removeFromParent(); } else { m.removeFromParent(); } for (const [k, o] of parts) if (k !== 'big') fine.push(o); }
  return (x, z) => { for (const m of fine) { const s = m.geometry.boundingSphere; m.visible = Math.hypot(s.center.x - x, s.center.z - z) - s.radius < NEAR; } };
}
/** Shadow outlines in small squares, so the shadow camera draws only what stands near the player. */
export function smallShadows(scene) {
  const l = []; scene.traverse((m) => { if (m.name === 'shadow' && !m.isInstancedMesh && m.parent === scene) l.push(m); });
  for (const m of l) { split(m, (x, z, e) => (e < .22 ? null : `${Math.floor(x / 60)}|${Math.floor(z / 60)}`)); m.removeFromParent(); }
}
/** Halves big pictures before they reach the graphics card: a phone runs out of memory long before it can show them. */
export function halveTextures(scene) {
  const seen = new Set(), done = new Map(); const walk = (v, d) => {
    if (!v || typeof v !== 'object' || seen.has(v) || d > 14) return; seen.add(v);
    if (v.isTexture) { const i = v.image; if (!i || v.userData.sized || v.isDataTexture || v.isRenderTargetTexture || !(i.width * i.height > 1.2e6) || !(i instanceof HTMLCanvasElement || i instanceof HTMLImageElement || i instanceof ImageBitmap)) return;
      let c = done.get(i); if (!c) { c = document.createElement('canvas'); c.width = i.width >> 1; c.height = i.height >> 1; const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'low' /* exactly half: plain averaging of 2 x 2 */; x.drawImage(i, 0, 0, c.width, c.height); done.set(i, c); } v.image = c; v.needsUpdate = true; return; }
    if (v.isNode || v.isMaterial || Array.isArray(v)) for (const k in v) walk(v[k], d + 1); };
  scene.traverse((o) => o.isMesh && o.name !== 'people' /* faces stay sharp */ && walk(o.material, 0)); for (const [i] of done) if (i instanceof HTMLCanvasElement) i.width = i.height = 1; return done.size;
}
