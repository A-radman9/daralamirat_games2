import * as THREE from 'three/webgpu';
// Shadow maps only need the outline of things, not one draw per material. Everything that casts is merged here by
// position alone and put on layer 2, which only the shadow cameras see. The shadows are the same, with far fewer draws.
const LAYER = 2, mats = {}, mat = (side) => (mats[side] ||= new THREE.MeshBasicNodeMaterial({ side }));
function merge(list) {
  let nv = 0, ni = 0; for (const { g } of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), I = new Uint32Array(ni), v = new THREE.Vector3(); let a = 0, b = 0;
  for (const { g, m } of list) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (m) v.applyMatrix4(m); v.toArray(P, (a + i) * 3); } const n = g.index ? g.index.count : p.count; for (let i = 0; i < n; i++) I[b + i] = a + (g.index ? g.index.getX(i) : i); a += p.count; b += n; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); return g;
}
const only = (m) => { m.castShadow = true; m.receiveShadow = false; m.layers.set(LAYER); m.name = 'shadow'; return m; };
export function mergeShadows(scene, city, hero, fleet, cams) {
  const cells = new Map(), done = new Set();
  for (const m of city) { if (!m.castShadow || m.material.positionNode || m.material.castShadowNode || m.material.alphaTest) continue; const p = m.geometry.attributes.position, k = `${m.material.side}|${Math.floor(p.getX(0) / 700)}|${Math.floor(p.getZ(0) / 700)}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(m); done.add(m); }
  for (const l of cells.values()) { const o = only(new THREE.Mesh(merge(l.map((m) => ({ g: m.geometry }))), mat(l[0].material.side))); o.matrixAutoUpdate = false; scene.add(o); }
  for (const g of [hero.body, ...hero.wheels.map((w) => w.sp.children[0])]) { const l = g.children.filter((m) => m.isMesh && m.castShadow); if (!l.length) continue; l.forEach((m) => done.add(m)); g.add(only(new THREE.Mesh(merge(l.map((m) => ({ g: m.geometry }))), mat(THREE.FrontSide)))); }
  for (const k in fleet.b) { const b = fleet.b[k]; b.cast = []; for (const mul of [1, 4]) { const l = b.parts.filter((p) => p.mul === mul && !p.lamp && p.I.castShadow); if (!l.length) continue; const src = l[0].I, I = only(new THREE.InstancedMesh(merge(l.flatMap((p) => p.I.userData.cast.map((g) => ({ g })))), mat(THREE.FrontSide), src.instanceMatrix.count)); I.instanceMatrix = src.instanceMatrix; I.frustumCulled = false; I.count = 0; l.forEach((p) => done.add(p.I)); scene.add(I); b.cast.push([I, src, mul > 1]); } }
  scene.traverse((m) => { if (m.isLight) m.layers.enable(LAYER); /* the renderer drops lights a shadow camera cannot see */ if (!m.isMesh || !m.castShadow || m.name === 'shadow') return; if (done.has(m)) m.castShadow = false; else m.layers.enable(LAYER); });
  for (const c of cams) c.layers.set(LAYER);
}
