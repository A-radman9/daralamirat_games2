// Finding the way: one map of what a car can drive on around the shop, one of what a walker can reach inside it.
const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** Distances to a goal over a grid; cost(from, to, k) is the price of a step in direction k, 0 = no way. Steps are bucketed, so it is one pass. */
function flood(W, H, start, cost) {
  const F = new Float32Array(W * H).fill(Infinity), Q = [[start]]; F[start] = 0;
  for (let b = 0; b < Q.length; b++) { const l = Q[b]; if (!l) continue; for (let n = 0; n < l.length; n++) { const i = l[n]; if (Math.floor(F[i]) !== b) continue; const x = i % W, y = i / W | 0;
    for (let k = 0; k < 8; k++) { const X = x + D8[k][0], Y = y + D8[k][1]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X, c = cost(j, i, k); if (!c) continue; const d = F[i] + c; if (d < F[j] - 1e-3) { F[j] = d; (Q[Math.floor(d)] ||= []).push(j); } } } Q[b] = null; }
  return F;
}
class Grid {
  constructor(x0, y0, x1, y1, s) { Object.assign(this, { x0, y0, s, W: Math.ceil((x1 - x0) / s), H: Math.ceil((y1 - y0) / s) }); this.v = new Uint8Array(this.W * this.H); }
  i(x, y) { const a = Math.floor((x - this.x0) / this.s), b = Math.floor((y - this.y0) / this.s); return a < 0 || b < 0 || a >= this.W || b >= this.H ? -1 : b * this.W + a; }
  p(i) { return [this.x0 + (i % this.W + .5) * this.s, this.y0 + ((i / this.W | 0) + .5) * this.s]; }
  /** nearest open cell (and, with F, one the goal can be reached from) */
  open(x, y, F, r = 12) { let best = -1, m = 1e9; const c = Math.floor((x - this.x0) / this.s), d = Math.floor((y - this.y0) / this.s); for (let b = Math.max(0, d - r); b <= Math.min(this.H - 1, d + r); b++) for (let a = Math.max(0, c - r); a <= Math.min(this.W - 1, c + r); a++) { const i = b * this.W + a; if (!this.v[i] || (F && F[i] === Infinity)) continue; const q = (a - c) ** 2 + (b - d) ** 2; if (q < m) { m = q; best = i; } } return best; }
  /** the way downhill from here, at most n steps */
  path(F, x, y, n = 1e4) { let i = this.open(x, y, F); const out = []; while (i >= 0 && out.length < n) { out.push(this.p(i)); if (F[i] === 0) break; const a = i % this.W, b = i / this.W | 0; let j = -1, m = F[i]; for (const [u, v] of D8) { const X = a + u, Y = b + v; if (X < 0 || Y < 0 || X >= this.W || Y >= this.H) continue; const k = Y * this.W + X; if (F[k] < m) { m = F[k]; j = k; } } i = j; } return out; }
  far(F, x, y) { const i = this.open(x, y, F); return i < 0 ? Infinity : F[i]; }
}
/** Roads and car parks: everything level that a car fits on. Going against a one-way street costs far more than a detour. */
export function driveMap(city, geo, seg, cars) {
  const g = new Grid(-690, -590, 755, 615, 2.4), n = g.v.length, dir = new Int8Array(n * 2), slow = new Float32Array(n).fill(1);
  for (let i = 0; i < n; i++) { const [x, y] = g.p(i); if (city.road(x, y) && Math.abs(city.surf(x, y, 0) ?? 0) < .3) g.v[i] = 1; }
  const near = (x, y, r, f) => { for (let u = -r; u <= r; u += g.s / 2) for (let v = -r; v <= r; v += g.s / 2) if (u * u + v * v <= r * r) { const i = g.i(x + u, y + v); if (i >= 0) f(i, x + u, y + v); } };
  const done = new Set(); for (const l of seg.values()) for (const e of l) { if (done.has(e)) continue; done.add(e); const [a, b, lo] = e; if (lo !== undefined && lo > 1.5) continue; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let u = 0; u <= L; u += 1.5) { const x = a[0] + (b[0] - a[0]) * u / (L || 1), y = a[1] + (b[1] - a[1]) * u / (L || 1); near(x, y, 3, (i) => { const [p, q] = g.p(i), d = Math.hypot(p - x, q - y); if (d < 1.5) g.v[i] = 0; else if (d < 3) slow[i] = Math.max(slow[i], 2.5); }); } }
  { const e = new Uint8Array(n); for (let k = 1; k < 3; k++) for (let i = g.W + 1; i < n - g.W - 1; i++) if (g.v[i] && !e[i] && [1, -1, g.W, -g.W].some((d) => (k === 1 ? !g.v[i + d] : e[i + d] === 1))) { e[i] = k; slow[i] = Math.max(slow[i], k === 1 ? 3 : 1.4); } } // keep to the middle, off the kerbs
  for (const q of cars) if (!q.P) for (const e of [-1.4, 0, 1.4]) near(q.x + Math.cos(q.h) * e, q.y + Math.sin(q.h) * e, 2.9, (i) => { const [x, y] = g.p(i), u = (x - q.x) * Math.cos(q.h) + (y - q.y) * Math.sin(q.h), w = -(x - q.x) * Math.sin(q.h) + (y - q.y) * Math.cos(q.h); if (Math.abs(u) < 3.3 && Math.abs(w) < 2) g.v[i] = 0; else slow[i] = Math.max(slow[i], 3); }); // no way through between two parked cars
  for (const r of geo.roads) { if (!r.o) continue; for (let k = 0; k < r.g.length - 2; k += 2) { const x = r.g[k], y = r.g[k + 1], ex = r.g[k + 2] - x, ey = r.g[k + 3] - y, L = Math.hypot(ex, ey); for (let u = 0; u < L; u += 2) near(x + ex * u / L, y + ey * u / L, r.w / 2, (i) => { dir[i * 2] = ex / L * 100; dir[i * 2 + 1] = ey / L * 100; }); } }
  const U = D8.map(([a, b]) => { const l = Math.hypot(a, b); return [a / l, b / l, l]; });
  g.to = (x, y) => { const s = g.open(x, y); return flood(g.W, g.H, s, (j, i, k) => { if (!g.v[j]) return 0; const u = U[k], a = dir[j * 2], b = dir[j * 2 + 1]; /* driven from j to i, so against k */ const w = a || b ? -(u[0] * a + u[1] * b) / 100 : 0; return u[2] * g.s * slow[j] * (w < -.35 ? 9 : 1); }); };
  return g;
}
/** The floor of the shop in its own coordinates. */
export function shopMap(store, people = []) { // people: those who never move
  const g = new Grid(-18.4, -23, 12.4, 23.6, .25); for (let i = 0; i < g.v.length; i++) { const [x, z] = g.p(i); if (!store.inside(x, z)) continue; const [a, b] = store.push(x, z, .3); g.v[i] = Math.hypot(a - x, b - z) < .04 && !people.some((p) => Math.hypot(p.lx - x, p.lz - z) < .58) ? 1 : 0; }
  const near = new Float32Array(g.v.length).fill(1); for (let r = 0; r < 2; r++) { const was = near.slice(); for (let i = g.W + 1; i < g.v.length - g.W - 1; i++) if (g.v[i] && was[i] === 1 && [1, -1, g.W, -g.W, g.W + 1, g.W - 1, 1 - g.W, -1 - g.W].some((d) => (r ? was[i + d] === 2.2 : !g.v[i + d]))) near[i] = r ? 1.35 : 2.2; } // round corners with room to spare
  g.to = (x, z) => flood(g.W, g.H, g.open(x, z, null, 14), (j, i, k) => (g.v[j] ? (k > 3 ? 1.4142 : 1) * g.s * near[j] : 0)); return g;
}
