// The two grade-separated junctions: Anas bin Malik flying over King Abdulaziz Rd, and King Fahd Rd in its cutting under Anas bin Malik.
import { Frame, pts } from './build.js';
import { column, lampPost } from './landmarks.js';
const CON = [.6, .56, .5], DARK = [.2, .185, .17], STONE = [.43, .345, .25], STEEL = [.42, .41, .4], W = [1, 1, 1];

/** A road centre line sampled at equal steps with a height at each sample. d is metres to the right of travel. */
export class Strip {
  constructor(o) { Object.assign(this, o); this.p = pts(o.p); this.n = this.p.length; this.ds = o.L / (this.n - 1); const a = this.p[0], b = this.p[this.n - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); this.dir = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; this.reach = (o.top || o.w) + 2; }
  idx(s) { return Math.max(0, Math.min(this.n - 2, Math.floor(s / this.ds))); }
  H(s) { const i = this.idx(s), k = Math.max(0, Math.min(1, s / this.ds - i)); return this.h[i] + (this.h[i + 1] - this.h[i]) * k; }
  at(s, d = 0) { const i = this.idx(s), a = this.p[i], b = this.p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], k = s - i * this.ds; return { x: a[0] + t[0] * k + t[1] * d, y: a[1] + t[1] * k - t[0] * d, t }; }
  /** [s, d] of a map point, or null when it is off the strip. */
  loc(x, y) {
    const a = this.p[0], u = (x - a[0]) * this.dir[0] + (y - a[1]) * this.dir[1], v = (x - a[0]) * this.dir[1] - (y - a[1]) * this.dir[0]; if (u < -3 || u > this.L + 3 || Math.abs(v) > this.reach + 25) return null;
    let best = 1e9, r = null; const c = Math.round(u / this.ds); for (let i = Math.max(0, c - 7); i < Math.min(this.n - 1, c + 7); i++) { const p = this.p[i], q = this.p[i + 1], ex = q[0] - p[0], ey = q[1] - p[1], l = Math.hypot(ex, ey), k = ((x - p[0]) * ex + (y - p[1]) * ey) / l, m = Math.max(0, Math.min(l, k)), D = Math.hypot(x - p[0] - ex / l * m, y - p[1] - ey / l * m); if (D < best) { best = D; r = [i * this.ds + k, ((x - p[0]) * ey - (y - p[1]) * ex) / l]; } }
    return r && r[0] >= 0 && r[0] <= this.L ? r : null;
  }
}
const cross = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return n.map((x) => x / l); };

export function roads(geo) {
  const up = new Strip(geo.up), cut = new Strip(geo.cut), covered = (s) => cut.over.some(([a, b]) => s >= a && s <= b);
  const slope = (h, d) => { d = Math.abs(d); return d <= cut.w ? h : h * Math.max(0, 1 - (d - cut.w) / (cut.top - cut.w)); };
  /** Height of the road under a point for something that is now at height z; null means ordinary ground. */
  const surf = (x, y, z) => { const a = up.loc(x, y); if (a && Math.abs(a[1]) <= up.w) { const h = up.H(a[0]); if (z > h - 1.6) return h; } const b = cut.loc(x, y); if (b && Math.abs(b[1]) <= cut.top && (!covered(b[0]) || z < -1.6)) return slope(cut.H(b[0]), b[1]); return null; };
  /** Height of the carriageway itself, for paint and traffic that always stays on it. */
  const deck = (k, x, y) => { const S = k === 'up' ? up : cut, a = S.loc(x, y); return a && Math.abs(a[1]) <= S.w ? S.H(a[0]) : null; };
  return { up, cut, covered, surf, deck, walls: [] };
}

export function buildRoads(B, G, road, poles) {
  const { up, cut, covered, walls } = G;
  // cross-section shared by the pieces on both sides of s, so no light shows through the joints
  const node = (S, s) => { const a = S.at(Math.max(0, s - .01)), b = S.at(Math.min(S.L, s + .01)), q = S.at(s), x = a.t[0] + b.t[0], y = a.t[1] + b.t[1], l = Math.hypot(x, y); q.t = [x / l, y / l]; return q; };
  // sweeps a section [d, y] along the strip between the given distances; going anticlockwise seen from ahead gives outward faces
  const sweep = (S, k, ss, prof, c, world) => { for (let j = 0; j < ss.length - 1; j++) { const s0 = ss[j], s1 = ss[j + 1]; if (s1 - s0 < .01) continue; const A = node(S, s0), Z = node(S, s1), p0 = prof(s0), p1 = prof(s1), P = (q, [d, y]) => [q.x + q.t[1] * d, y, -(q.y - q.t[0] * d)]; let v = 0;
    for (let i = 0; i < p0.length - 1; i++) { const q = [P(A, p0[i]), P(Z, p1[i]), P(Z, p1[i + 1]), P(A, p0[i + 1])], l = Math.hypot(p0[i + 1][0] - p0[i][0], p0[i + 1][1] - p0[i][1]); if (l < .005) continue; B.quad(k, q, cross(q[0], q[1], q[2]), world ? q.map((e) => [e[0], -e[2]]) : [[s0, v], [s1, v], [s1, v + l], [s0, v + l]], c); v += l; } } };
  const steps = (S, a, b) => { const o = [a]; for (let i = Math.ceil((a + .01) / S.ds); i * S.ds < b - .01; i++) o.push(i * S.ds); o.push(b); return o; };
  const across = (S, s, dir, w, y = 0) => { const a = S.at(s, -w), b = S.at(s, w); return dir < 0 ? new Frame(B, [a.x, a.y], [b.x, b.y], y) : new Frame(B, [b.x, b.y], [a.x, a.y], y); };
  const wall = (S, d, ss, lo, hi) => { for (let j = 0; j < ss.length - 1; j++) { const a = S.at(ss[j], d), b = S.at(ss[j + 1], d), h = S.H((ss[j] + ss[j + 1]) / 2); walls.push([[a.x, a.y], [b.x, b.y], lo(h), hi(h)]); } };
  const every = (a, b, n) => { const o = []; for (let s = a; s < b; s += n) o.push(s); o.push(b); return o; };
  const rail = (S, d, ss, y) => { sweep(S, 'metal', ss, (s) => { const h = y(s); return [[d + .035, h], [d + .035, h + .07], [d - .035, h + .07], [d - .035, h], [d + .035, h]]; }, STEEL); for (const s of ss) { const q = S.at(s, d), F = new Frame(B, [q.x - .03 * q.t[0], q.y - .03 * q.t[1]], [q.x + .03 * q.t[0], q.y + .03 * q.t[1]], y(s) - .3); F.box('metal', 0, .06, 0, .32, -.03, .03, STEEL, 'ktb'); } };

  // ---------- the flyover
  { const S = up, L = S.L, w = S.w, r = S.solid, all = steps(S, 0, L), H = (s) => S.H(s), hb = (s) => .85 * Math.min(1, .35 + Math.min(s, L - s) / 14);
    for (const [a, b] of [[w - .45, .32], [-.32, -w + .45]]) sweep(S, 'asphalt', all, (s) => [[a, H(s)], [b, H(s)]], W, true);
    sweep(S, 'slab', all, (s) => [[.32, H(s)], [.13, H(s) + hb(s)], [-.13, H(s) + hb(s)], [-.32, H(s)]], CON);
    for (const [a, b] of [[0, r], [L - r, L]]) { const ss = steps(S, a, b); // walled ramp
      sweep(S, 'slab', ss, (s) => [[w, -.2], [w, H(s) + hb(s)], [w - .28, H(s) + hb(s)], [w - .45, H(s)]], CON); sweep(S, 'slab', ss, (s) => [[-w + .45, H(s)], [-w + .28, H(s) + hb(s)], [-w, H(s) + hb(s)], [-w, -.2]], CON);
      sweep(S, 'slab', ss, (s) => [[w + .07, H(s) - .28], [w + .07, H(s) - .02], [w, H(s) - .02]], CON.map((x) => x * .82)); sweep(S, 'slab', ss, (s) => [[-w, H(s) - .02], [-w - .07, H(s) - .02], [-w - .07, H(s) - .28]], CON.map((x) => x * .82));
      for (let s = a + 3; s < b; s += 3) for (const e of [1, -1]) { const h = H(s) - .3; if (h < .5) continue; const q = S.at(s, e * w), F = e > 0 ? new Frame(B, [q.x, q.y], [q.x + q.t[0] * .05, q.y + q.t[1] * .05]) : new Frame(B, [q.x, q.y], [q.x - q.t[0] * .05, q.y - q.t[1] * .05]); F.face('slab', 0, .05, 0, h, .015, DARK); }
      const end = a ? a : b, F = across(S, end, a ? -1 : 1, w); F.face('slab', 0, 2 * w, 0, H(end) - .3, .05, CON.map((x) => x * .9)); walls.push([[F.a[0], F.a[1]], [F.a[0] + F.t[0] * F.L, F.a[1] + F.t[1] * F.L], -2, H(end) - 3]); }
    // box girder with cantilevered edges
    sweep(S, 'slab', steps(S, r, L - r), (s) => { const h = H(s); return [[-w + .45, h], [-w + .28, h + .85], [-w, h + .85], [-w, h - .35], [-11.4, h - .8], [-9.4, h - 1.9], [9.4, h - 1.9], [11.4, h - .8], [w, h - .35], [w, h + .85], [w - .28, h + .85], [w - .45, h]]; }, CON);
    for (const d of [w - .14, .14 - w]) rail(S, d, all.filter((s) => s > 16 && s < L - 16), (s) => H(s) + 1.12);
    // 18 lines of two columns, moved along when a line would stand in a lane
    const free = (s) => [6.4, -6.4].every((d) => [[0, 0], [1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].every(([i, j]) => { const q = S.at(s, d); return !road(q.x + i, q.y + j); })), N = 18, gap = (L - 2 * r) / (N + 1); G.piers = [r];
    for (let i = 1; i <= N; i++) { const s0 = r + gap * i; let s = null; for (let k = 0; k < 13 && s === null; k++) for (const e of [k, -k]) if (free(s0 + e) && s0 + e - G.piers[G.piers.length - 1] > 12) { s = s0 + e; break; } if (s === null) continue; G.piers.push(s);
      for (const d of [6.4, -6.4]) { const q = S.at(s, d); column(B, q, .95, H(s) - 1.9, CON); poles.push([q.x, q.y, 1.05, 0]); } }
    G.piers.push(L - r);
    for (let i = 0; i < G.piers.length; i++) { const s = G.piers[i]; if (i % 5 === 0 || i === G.piers.length - 1) for (const [a, b] of [[w - .45, .32], [-.32, -w + .45]]) sweep(S, 'slab', [s - .14, s + .14], (z) => [[a, H(z) + .012], [b, H(z) + .012]], DARK); if (i) { const m = (s + G.piers[i - 1]) / 2, h = H(m) - 1.9; for (const d of [-5.5, 5.5]) { const q = S.at(m, d), F = new Frame(B, [q.x - q.t[0] * .7, q.y - q.t[1] * .7], [q.x + q.t[0] * .7, q.y + q.t[1] * .7], h); F.box('lit', 0, 1.4, -.1, -.01, -.16, .16, [3.4, 2.7, 1.8], 't'); } } }
    for (let s = 24, i = 0; s < L - 10; s += 21, i++) { const e = i % 2 ? 1 : -1, q = S.at(s, e * (w - .1)); lampPost(B, [q.x, q.y, 0, Math.atan2(q.t[1], q.t[0])], H(s) + .3, [-e]); }
    const seg = every(0, L, 8); for (const d of [w - .3, .3 - w]) { wall(S, d, seg.filter((s) => s <= r + 8), () => -2, (h) => h + 3); wall(S, d, seg.filter((s) => s >= r && s <= L - r + 8), (h) => h - 2, (h) => h + 3); wall(S, d, seg.filter((s) => s >= L - r), () => -2, (h) => h + 3); } wall(S, 0, seg, (h) => h - 2, (h) => h + 3); }

  // ---------- the cutting
  { const S = cut, L = S.L, H = (s) => S.H(s), f = S.w, i = f - .4, T = S.top, lw = (s) => Math.min(.8, -H(s)), edges = [0, ...S.over.flat(), L], all = [...new Set([...steps(S, 0, L), ...edges])].sort((a, b) => a - b), pin = (s, k) => s + (k ? -.02 : .02);
    sweep(S, 'asphalt', all, (s) => [[i, H(s)], [-i, H(s)]], W, true); sweep(S, 'slab', all, (s) => { const b = Math.min(.95, .25 - H(s)); return [[.32, H(s)], [.13, H(s) + b], [-.13, H(s) + b], [-.32, H(s)]]; }, CON);
    for (let n = 0; n < edges.length - 1; n++) { const a = edges[n], b = edges[n + 1], ss = steps(S, a, b);
      if (n % 2) { // under a deck: upright abutments, beams, soffit, parapets
        sweep(S, 'slab', ss, (s) => [[i, -1.35], [i, H(s)]], CON.map((x) => x * .85)); sweep(S, 'slab', ss, (s) => [[-i, H(s)], [-i, -1.35]], CON.map((x) => x * .85)); sweep(S, 'slab', ss, () => [[-T, -1.35], [T, -1.35]], CON.map((x) => x * .7));
        for (let s = a + .9; s < b - .5; s += 2.3) across(S, s, -1, i).box('slab', 0, 2 * i, -1.95, -1.35, -.5, 0, CON.map((x) => x * .8), 'tk');
        for (const [s, e] of [[a, -1], [b, 1]]) { const F = across(S, s, e, T + .3); F.box('slab', 0, F.L, -1.95, .95, -.38, .02, CON, 'k'); for (let u = 1; u < F.L; u += 2) F.box('metal', u - .03, u + .03, .95, 1.25, -.2, -.14, STEEL, 'ktb'); F.box('metal', 0, F.L, 1.23, 1.3, -.205, -.135, STEEL, 'k'); const h = H(s) + lw(s); // wing walls closing the slope
          for (const k of [0, 1]) { const x = (v) => (k ? F.L - v : v), t = .3, m = .3 + T - i, q = [F.P(x(t), .1, 0), F.P(x(m), H(s), 0), F.P(x(m), .1, 0)]; if (k) q.reverse(); B.quad('slab', [...q, q[2]], F.dir(0, 0, 1), [[0, 0], [5, 0], [5, 7], [5, 7]], CON.map((x) => x * .9)); }
          walls.push([[F.a[0], F.a[1]], [F.a[0] + F.t[0] * F.L, F.a[1] + F.t[1] * F.L], -1.2, 3]); }
        for (const d of [-9, 9]) for (let s = a + 4; s < b - 2; s += 7) { const q = S.at(s, d), F = new Frame(B, [q.x, q.y], [q.x + q.t[0] * 1.3, q.y + q.t[1] * 1.3], -1.95); F.box('lit', 0, 1.3, -.1, 0, -.14, .14, [3.4, 2.7, 1.8], 't'); }
      } else {
        sweep(S, 'stone', ss, (s) => [[T, .12], [f, H(s) + lw(s)]], STONE); sweep(S, 'stone', ss, (s) => [[-f, H(s) + lw(s)], [-T, .12]], STONE);
        sweep(S, 'slab', ss, (s) => [[f, H(s) + lw(s)], [i, H(s) + lw(s)], [i, H(s)]], CON); sweep(S, 'slab', ss, (s) => [[-i, H(s)], [-i, H(s) + lw(s)], [-f, H(s) + lw(s)]], CON);
        const deep = ss.filter((s) => H(s) < -.45); if (deep.length > 1) { sweep(S, 'slab', deep, () => [[T + .32, .1], [T + .32, .8], [T, .8], [T, -.1]], CON); sweep(S, 'slab', deep, () => [[-T, -.1], [-T, .8], [-T - .32, .8], [-T - .32, .1]], CON); for (const d of [T + .16, -T - .16]) { rail(S, d, deep, () => 1.1); wall(S, d, deep.filter((_, j) => j % 2 === 0 || j === deep.length - 1), () => -1.2, () => 3); } }
      } }
    const seg = every(0, L, 8); for (const d of [i, -i]) wall(S, d, seg.filter((s) => H(s) < -.45), (h) => h - 2, (h) => h + 1.6); wall(S, 0, seg, (h) => h - 2, (h) => h + 1.6);
    for (let s = 14; s < L; s += 40) { let q = s; for (let k = 0; k < 24 && S.over.some(([a, b]) => q > a - 8 && q < b + 8); k++) q++; const p = S.at(q); if (S.over.some(([a, b]) => q > a - 8 && q < b + 8)) continue; lampPost(B, [p.x, p.y, 0, Math.atan2(p.t[1], p.t[0])], H(q) + .4, [1, -1], 13); } }
}
