// Aisles B2 to B8, wall to wall as in their own films: every shelf picture stands once, in the order of the shop (tools/makeup_b.py).
const GREY = [.085, .092, .11], INK = [.016, .017, .02], WHITE = [.84, .84, .85], OAK = [1, .92, .78], PALE = [1, .97, .9], LED = [5.2, 5.1, 5.2], BLUE = [.2, .4, .75], U4 = [[0, 0], [1, 0], [1, 1], [0, 1]];
export const N = (n, k) => Array.from({ length: k }, (_, i) => `${n}_${i}`);
/** the goods of the A and B aisles: row() lays the pictures of one side end to end, post() is an oak upright */
export function shelves({ map, stack }) {
  const T = 2.32, Y0 = .15, VT = (2.4 - T) / 2.25, wide = (n) => map.w[n], hooks = new Set(map.hook);
  /** goods from u0 to u1: list of picture names, or {gap, put} for something built by hand; all stretch alike to fill the length */
  const row = (S, u0, u1, list) => {
    const fix = list.reduce((s, q) => s + (q.gap || 0), 0), nat = list.reduce((s, q) => s + (q.gap ? 0 : wide(q.n || q)), 0), k = (u1 - u0 - fix) / nat; let u = u0;
    list.forEach((q, i) => { if (q.gap) { q.put(u, u + q.gap); u += q.gap; return; } const n = q.n || q, hook = hooks.has(n), w = wide(n) * k, d = q.d || 0, a = u, b = u + w; stack(S, n, a, b, Y0, T, { d: d - .012, set: hook ? .028 : .075, lip: hook ? 0 : .012, e: q.e || 1.06, crop: [0, 1, VT, 1] });
      const seam = i && !list[i - 1].gap && n.slice(0, 4) === (list[i - 1].n || list[i - 1]).slice(0, 4) && hooks.has(list[i - 1].n || list[i - 1]) === hook; if (!seam || q.d) S.box('ip', a - .006, a + .006, Y0, T - .16, -.3, hook ? -.06 : -.045, GREY);
      S.box('oak', a, b, 0, Y0, -.38, d - .012, OAK); if (q.d) for (const e of [a, b - .014]) S.box('ip', e, e + .014, Y0, T - .04, -.3, d - .03, q.side || INK);
      if (q.blue) { S.box('gloss', a, b, .02, .13, d - .02, d + .004, BLUE); S.box('led', a, b, .135, .145, d - .02, d + .006, [1.5, 2.6, 5]); if (q.blue & 1) S.box('led', a, a + .02, Y0, T - .1, -.05, .004, LED); if (q.blue & 2) S.box('led', b - .02, b, Y0, T - .1, -.05, .004, LED); } u = b; }); };
  const post = (S, u, w = .09) => S.box('oak', u, u + w, 0, T, -.36, .004, PALE);
  return { row, post, T, Y0 };
}
export function aislesB({ B, map, paste, along, solid, box, cyl, basket, H }) {
  const { strip, stack } = paste, { row, post, T } = shelves({ map, stack });
  /** what a rack is made of: core board that rises above the goods, light line on it, oak ends */
  const Z0 = -14.2, Z1 = -3.05, Zc = (Z0 + Z1) / 2, L = Z1 - Z0;
  const rack = (x, r) => { box('oak', x - .1, x + .1, T - .3, 2.86, Z0 + .01, Z1 - .01, PALE); box('ip', x - .16, x + .16, 2.86, 2.9, Z0, Z1, INK); for (const s of [-1, 1]) box('led', Math.min(x + s * .13, x + s * .155), Math.max(x + s * .13, x + s * .155), 2.845, 2.86, Z0 + .05, Z1 - .05, LED);
    solid(x - .4, x + .4, Z0, Z1); for (const s of [-1, 1]) { const e = s > 0 ? Z1 : Z0; box('oak', x - .41, x + .41, 0, T, Math.min(e, e + s * .035), Math.max(e, e + s * .035), PALE); }
    if (r) for (const z of [-13.45, -6]) box('ip', x - .3, x + .3, T - .1, 3.36, z - .3, z + .3, WHITE); };
  const face = (x, s, list, a = .1, b = .1) => { const S = along(x + s * .4, Zc, L, s); if (a) post(S, 0, a); if (b) post(S, L - b, b); row(S, a, L - b, list); return S; };

  // rack between B1 and B2: only its B2 face, the other one is the lit B1 shelf
  { const S = along(8.95 - .4, Zc, L, -1); row(S, .0, L, N('B2R', 4)); }
  rack(5.95, 1); rack(3.01); rack(-.05, 1); rack(-3.11); rack(-6.17, 1); rack(-9.22);
  // B2: the hair creams have a white stand of their own, then a white pier with rounded shoulders
  { const S = along(5.95 + .4, Zc, L, 1); post(S, L - .1, .1); for (const u of [0, 2.32]) S.box('gloss', u, u + .07, 0, T + .1, -.36, .012, WHITE); S.box('gloss', 0, 2.39, T, T + .1, -.36, .012, WHITE); row(S, .07, 2.32, ['B2L_0']); S.box('ip', 2.39, 2.76, 0, T + .02, -.36, -.01, WHITE); const [x, y, z] = S.P(2.575, T + .02, -.2); cyl('ip', [x - .16, y - .17, z], [x + .19, y - .17, z], .185, 28, WHITE); row(S, 2.76, L - .1, ['B2L_1', 'B2L_2', 'B2L_3', 'B2L_4']); }
  face(5.95, -1, [{ n: 'B3R_0', d: .05 }, 'B3R_1', 'B3R_2', 'B3R_3', { n: 'B3R_4', d: .05 }, { n: 'B3R_5', d: .05 }]);
  face(3.01, 1, N('B3L', 4)); face(3.01, -1, N('B4R', 7));
  // B4: the doctors' brands for children, lit from inside
  const kids = (S) => ({ gap: 1.42, put: (a, b) => { const c = b - .13, y = (v) => 2.42 - v * 2.42; S.box('oak', a, b, 0, .2, -.38, .02, OAK); for (const [p, q] of [[a, a + .04], [c, c + .04]]) S.box('gloss', p, q, .2, 2.44, -.36, .06, WHITE); S.box('gloss', a, c + .04, 2.4, 2.44, -.36, .06, WHITE); const f = (u0, u1, v0, v1, e, d) => strip(S, 'zCv', u0, u1, y(v1), y(v0), d, d, u0 < a + .5 && u1 > c - .1 ? .035 : u0 < a + .5 ? .037 : .517, u1 > c - .1 ? .963 : .484, v0, v1, e);
    S.box('gloss', a + .04, c, y(.24), 2.4, -.3, .03, WHITE); f(a + .045, c - .005, .017, .126, 1.5, .036); f(a + .05, (a + c) / 2 - .02, .148, .228, 1.7, .036); f((a + c) / 2 + .02, c - .01, .148, .228, 1.7, .036); stack(S, 'zCv', a + .04, c, .2, y(.236), { d: .01, set: .09, lip: .012, e: 1.3, crop: [.045, .965, .236, .92] }); S.box('led', a + .05, c - .01, y(.24) - .012, y(.24), -.2, -.12, LED); S.box('led', c + .04, b, .2, 2.3, -.3, -.02, [1.9, 1.9, 1.85]); } });
  { const S = along(-.05 + .4, Zc, L, 1); post(S, L - .1, .1); row(S, 0, L - .1, [kids(S), 'B4L_0', { n: 'B4L_1', blue: 3, e: 1.15 }, { n: 'B4L_2', blue: 2, e: 1.15 }, 'B4L_3', 'B4L_4', 'B4L_5']); }
  // B5: brushes, then the Listerine stand at the street end
  { const S = along(-.05 - .4, Zc, L, -1); post(S, 0, .1); row(S, .1, L, [...N('B5R', 7), { gap: 1.32, put: (a, b) => { const y1 = 2.42; S.box('gloss', a, b, 0, .12, -.36, .05, WHITE); for (const [p, q] of [[a, a + .04], [b - .04, b]]) { S.box('gloss', p, q, .12, 2.0, -.36, .05, WHITE); S.box('led', p + .01, q - .01, .16, 1.96, .05, .056, LED); } strip(S, 'zLi', a + .04, b - .04, .0, .12, .055, .055, .02, 1, .945, .998, 1.15); stack(S, 'zLi', a + .04, b - .04, .12, y1, { d: .035, set: .09, lip: .028, e: 1.22, crop: [.02, 1, .0, .945] }); } }]); }
  face(-3.11, 1, N('B5L', 4)); face(-3.11, -1, N('B6R', 5));
  // B6: the dark perfume niche between two shimmering panels
  { const S = along(-6.17 + .4, Zc, L, 1), SLATE = [.1, .102, .108]; post(S, L - .1, .1); row(S, 0, L - .1, [{ gap: 1.9, put: (a, b) => { const p = a + .28, q = b - .28, y = 2.12; S.box('oak', a, b, 0, .13, -.38, .01, OAK); S.box('ip', a, b, y, 2.92, -.42, .07, SLATE); S.box('ip', a, b, .13, .32, -.36, .07, SLATE); for (const [m, n] of [[a, a + .03], [p - .035, p], [q, q + .035], [b - .03, b]]) S.box('ip', m, n, .32, y, -.36, .07, SLATE); strip(S, 'zNc', a + .03, p - .035, .32, y, .05, .05, .01, .105, .14, .84, 1.9); strip(S, 'zNc', q + .035, b - .03, .32, y, .05, .05, .775, .865, .14, .84, 1.9);
      stack(S, 'zNc', p, q, .32, y, { d: .02, set: .12, lip: .009, e: 1.15, crop: [.113, .758, .125, .87] }); S.box('led', p + .02, q - .02, y - .012, y, -.2, -.17, [2.4, 2.3, 2.2]); } }, ...N('B6L', 4)]); }
  face(-6.17, -1, N('B7R', 8)); face(-9.22, 1, N('B7L', 7)); face(-9.22, -1, N('B8R', 4));
  // B8, the wall: goods in a white opening with round corners, bin at one end and baskets at the other
  { const l = 8.6, S = along(-11.6, -7.5, l, 1), a = .5, b = l - .75, r = .16, top = T + .1; S.box('ip', 0, a, 0, 3.36, -.4, .02, WHITE); S.box('ip', b, l, 0, 3.36, -.4, .02, WHITE); S.box('ip', a, b, top, 3.36, -.4, .02, WHITE); S.box('ip', a, b, T - .1, top, -.36, -.3, PALE); S.box('led', a + .05, b - .05, top - .012, top, -.24, -.2, LED); row(S, a, b, N('B8L', 4));
    for (const [c, s] of [[a, 1], [b, -1]]) for (let i = 0; i < 6; i++) { const t = (k) => { const g = k / 6 * Math.PI / 2; return [c + s * r * (1 - Math.sin(g)), top - r * (1 - Math.cos(g))]; }, p = t(i), q = t(i + 1), Q = [[c, top], p, q].map(([u, y]) => S.P(u, y, .02)); if (s < 0) Q.reverse(); B.quad('ip', [...Q, Q[2]], S.dir(0, 0, 1), U4, WHITE); }
    solid(-12.2, -11.55, -11.85, -3.2);
    { const [x, , z] = S.P(.24, 0, .17); cyl('gloss', [x, .02, z], [x, .4, z], .13, 22, INK); cyl('gloss', [x, .4, z], [x, .45, z], .134, 22, [.05, .05, .054], .1); box('steel', x + .1, x + .18, .02, .036, z - .03, z + .03, [.6, .6, .62]); solid(x - .14, x + .15, z - .14, z + .14, 1); }
    { const [x, , z] = S.P(l - .37, 0, .3), w = .19, d = .26; for (const e of [-1, 1]) for (const f of [-1, 1]) box('ip', x + e * d - .015, x + e * d + .015, 0, .5, z + f * w - .015, z + f * w + .015, INK); box('oak', x - d, x + d, .16, .44, z - w, z + w, PALE); box('ip', x - d - .015, x + d + .015, .02, .05, z - w - .015, z + w + .015, INK); basket(x, z, .44, 9, 0, [.1, .105, .115], [.55, .56, .58]); solid(x - .28, x + .28, z - .21, z + .21, 1); } }
}
