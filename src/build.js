import * as THREE from 'three/webgpu';
export const rng = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const CELL = 700; // the CPU cost per mesh is the limit here, not triangles
/** Accumulates quads per material and per map cell, so each cell is one culled draw. */
export class Builder {
  constructor(cell = CELL) { this.m = new Map(); this.cell = cell; }
  bin(k, x, z) { const c = this.cell, id = c ? `${k}|${Math.floor(x / c)}|${Math.floor(z / c)}` : k; let b = this.m.get(id); if (!b) this.m.set(id, (b = { k, p: [], n: [], u: [], c: [], e: [], i: [] })); return b; }
  quad(k, P, N, U, c = [1, 1, 1], e) {
    const b = this.bin(k, P[0][0], P[0][2]), o = b.p.length / 3;
    for (let i = 0; i < 4; i++) { b.p.push(...P[i]); b.n.push(...N); b.u.push(U[i][0], U[i][1]); b.c.push(c[0], c[1], c[2]); if (e) b.e.push(...(e.length === 4 ? e : e[i])); }
    b.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  tri(k, pts, idx, y, c, s = 1) { // flat polygon, pts in (x,north)
    const b = this.bin(k, pts[0][0], -pts[0][1]), o = b.p.length / 3;
    for (const [x, n] of pts) { b.p.push(x, y, -n); b.n.push(0, 1, 0); b.u.push(x * s, n * s); b.c.push(...c); }
    for (const t of idx) b.i.push(o + t);
  }
  finish(scene, mats, opt = {}) {
    const out = [];
    for (const b of this.m.values()) {
      const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
      g.setAttribute('position', f(b.p, 3)); g.setAttribute('normal', f(b.n, 3)); g.setAttribute('uv', f(b.u, 2)); g.setAttribute('color', f(b.c, 3));
      if (b.e.length) { g.setAttribute('bay', f(b.e, 4)); }
      g.setIndex(b.p.length / 3 > 65535 ? new THREE.BufferAttribute(new Uint32Array(b.i), 1) : new THREE.BufferAttribute(new Uint16Array(b.i), 1));
      const o = opt[b.k] || {}, m = new THREE.Mesh(g, mats[b.k]); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; m.renderOrder = o.order || 0; m.matrixAutoUpdate = false; m.name = b.k; scene.add(m); out.push(m);
    }
    this.m.clear(); return out;
  }
}
/** Local frame on a wall: u runs to the viewer's right, v up, d outward. Points are [x, north]. */
export class Frame {
  constructor(B, a, b, y = 0) { this.B = B; this.a = a; this.y = y; const dx = b[0] - a[0], dy = b[1] - a[1]; this.L = Math.hypot(dx, dy) || 1; this.t = [dx / this.L, dy / this.L]; this.n = [this.t[1], -this.t[0]]; }
  P(u, v, d) { return [this.a[0] + this.t[0] * u + this.n[0] * d, this.y + v, -(this.a[1] + this.t[1] * u + this.n[1] * d)]; }
  dir(u, v, d) { return [this.t[0] * u + this.n[0] * d, v, -(this.t[1] * u + this.n[1] * d)]; }
  face(k, u0, u1, v0, v1, d, c, uv, e) { this.B.quad(k, [this.P(u0, v0, d), this.P(u1, v0, d), this.P(u1, v1, d), this.P(u0, v1, d)], this.dir(0, 0, 1), uv || [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c, e); }
  back(k, u0, u1, v0, v1, d, c, uv) { this.B.quad(k, [this.P(u1, v0, d), this.P(u0, v0, d), this.P(u0, v1, d), this.P(u1, v1, d)], this.dir(0, 0, -1), uv || [[u1, v0], [u0, v0], [u0, v1], [u1, v1]], c); }
  side(k, u, d0, d1, v0, v1, s, c) { const q = [this.P(u, v0, d0), this.P(u, v0, d1), this.P(u, v1, d1), this.P(u, v1, d0)], U = [[d0, v0], [d1, v0], [d1, v1], [d0, v1]]; if (s > 0) { q.reverse(); U.reverse(); } this.B.quad(k, q, this.dir(s, 0, 0), U, c); }
  flat(k, u0, u1, d0, d1, v, s, c) { const q = [this.P(u0, v, d1), this.P(u1, v, d1), this.P(u1, v, d0), this.P(u0, v, d0)], U = [[u0, d1], [u1, d1], [u1, d0], [u0, d0]]; if (s < 0) { q.reverse(); U.reverse(); } this.B.quad(k, q, [0, s, 0], U, c); }
  box(k, u0, u1, v0, v1, d0, d1, c, o = '') { this.face(k, u0, u1, v0, v1, d1, c); this.side(k, u0, d0, d1, v0, v1, -1, c); this.side(k, u1, d0, d1, v0, v1, 1, c); if (!o.includes('t')) this.flat(k, u0, u1, d0, d1, v1, 1, c); if (!o.includes('b')) this.flat(k, u0, u1, d0, d1, v0, -1, c); if (o.includes('k')) this.back(k, u0, u1, v0, v1, d0, c); }
}
export const pts = (r) => { const o = []; for (let i = 0; i < r.length; i += 2) o.push([r[i], r[i + 1]]); return o; };
