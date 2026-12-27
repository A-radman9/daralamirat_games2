// Aisles A1, A2 and the body-care side of A4, wall to wall as in their own films: every shelf picture stands once, in the order of the shop (tools/makeup_b.py).
// The Korean, skin-care and dermatologist fronts of A3 and A4 are in aisles.js.
import { N, shelves } from './baisles.js';
const WHITE = [.84, .84, .85], OAK = [1, .92, .78], PALE = [1, .97, .9], LED = [5.2, 5.1, 5.2], ROSE = [.8, .56, .57], TEAL = [.05, .2, .31];
export function aislesA({ B, map, paste, along, solid, box, niche }) {
  const { strip, stack } = paste, { row, post, T } = shelves({ map, stack }), n = (k) => Object.keys(map.w).filter((q) => q.startsWith(k + '_')).length;

  // A1, the wall: two white openings with round shoulders, the pier between them where it is in the shop
  { const L = 14.8, m = 7.85, S = along(11.6, 8.4, L, -1); niche(S, L, m); row(S, .1, m - .16, N('A1R', 4)); row(S, m + .16, L - .1, ['A1R_4', 'A1R_5']); solid(11.55, 12.2, .9, 15.9); }

  // the rack between A1 and A2: low oak board behind the top row, so the ceiling shows above it
  { const L = 15.52, z = 8.51, x = 8.75, Z = [z - L / 2, z + L / 2]; box('oak', x - .1, x + .1, T - .32, 2.5, Z[0] + .01, Z[1] - .01, PALE); solid(x - .4, x + .4, ...Z); for (const e of Z) box('oak', x - .42, x + .42, 0, T, e - .02, e + .02, PALE);
    const S1 = along(x + .4, z, L, 1); post(S1, .02, .07); post(S1, L - .09, .07); for (const [u, w] of [[.09, .02], [L - .11, .02]]) S1.box('ip', u, u + w, .15, T - .05, -.34, -.03, WHITE); row(S1, .11, L - .11, N('A1L', n('A1L')));
    // hooks at the back of the shop, body wash, and the lit Johnson's stand near the street
    const johnson = { gap: 1.12, put: (a, b) => { const p = a + .035, q = b - .035, y = (v) => 2.44 * (1 - v), D = .05; S.box('gloss', a, b, 0, .24, -.38, .1, ROSE); strip(S, 'zJo', a, b, 0, .24, .103, .103, .02, .98, .905, 1, 1.05); S.flat('gloss', a, b, -.02, .1, .24, 1, ROSE); for (const [m, n] of [[a, p], [q, b]]) { S.box('ip', m, n, .24, 2.2, -.36, D + .01, WHITE); S.box('led', m + .008, n - .008, .26, 2.18, D + .01, D + .016, LED); } stack(S, 'zJo', p, q, .24, y(0), { d: D, set: .1, lip: .02, e: 1.3, crop: [.055, .93, 0, .9] }); } };
    const S = along(x - .4, z, L, -1); post(S, .02, .07); post(S, L - .09, .07); S.box('ip', .09, .11, .15, T - .02, -.34, -.01, WHITE); row(S, .11, L - .09, [...N('A2R', 9), johnson, 'A2R_9']); }

  // A2, the other side: deodorants under a wooden top, the white shelf unit that stands forward, soaps, and Vichy in its blue frame at the back
  { const L = 14.24, S = along(6.35, 7.87, L, 1), top = (a, b) => { S.box('ash', a, b, 2.44, 2.5, -.395, -.12, PALE); S.box('ip', a, b, T - .1, 2.44, -.395, -.33, WHITE); for (const e of [a, b - .03]) S.box('ash', e, e + .03, T - .1, 2.44, -.395, -.14, PALE); };
    const vichy = { gap: 1.12, put: (a, b) => { const y = (v) => 2.12 * (1 - v), u = (c) => a + (b - a) * c, D = .12, y0 = .225; S.box('slat', a, L, 0, 3.28, -.395, -.38, [1.05, 1, .9]); S.box('oak', a + .02, b, 0, y0 - .02, -.38, D + .03, OAK); S.flat('oak', a + .02, b, -.38, D + .03, y0 - .02, 1, OAK);
      const l = u(.095), r = u(.918), t = y(.03); for (const [m, n] of [[u(.03), l], [r, u(.985)]]) S.box('gloss', m, n, y0 - .02, y(0), -.36, D, TEAL); S.box('gloss', l, r, t, y(0), -.36, D, TEAL); strip(S, 'zVy', u(.4), u(.6), y(.03), y(0), D + .004, D + .004, .4, .6, 0, .03, 1.2);
      stack(S, 'zVy', l, r, y0 - .02, t, { d: D - .02, set: .1, lip: .02, e: 1.3, crop: [.095, .918, .03, .893] }); S.box('led', l + .01, r - .01, t - .012, t, -.1, -.03, LED);
      const c = u(.318), p0 = y(.524), p1 = y(.09); S.box('gloss', a, c, p0, p1, 0, D + .06, TEAL); strip(S, 'zVy', a, c, p0, p1, D + .063, D + .063, .002, .316, .09, .524, 1.15); } };
    post(S, 0, .1); row(S, .1, L - .02, ['A2L_0', 'A2L_1', { n: 'A2L_2', d: .1, side: WHITE }, { n: 'A2L_3', d: .04 }, { n: 'A2L_4', d: .04 }, vichy]);
    const w = (n) => map.w[n], k = (L - .12 - 1.12) / (w('A2L_0') + w('A2L_1') + w('A2L_2') + w('A2L_3') + w('A2L_4')), a = .1 + (w('A2L_0') + w('A2L_1')) * k, b = a + w('A2L_2') * k; top(.1, a); top(b, L - 1.14); S.box('ash', a, (a + b) / 2, T - .1, 2.62, -.395, -.35, PALE); S.box('slat', (a + b) / 2, b, T - .1, 3.28, -.395, -.35, [1.05, 1, .9]); solid(5.55, 6.35, .75, 14.99); }

  // A4, body care: long shelves under a white panel
  { const L = 15.52, S = along(2.55, 8.51, L, -1); S.box('ash', 0, L, 1.95, 2.46, -.4, -.3, PALE); S.box('ip', 0, L, 2.46, 3.28, -.4, -.26, [.95, .95, .94]); S.box('led', 0, L, 3.28, 3.292, -.29, -.26, [2, 2, 2]); for (const u of [.02, L - .07]) S.box('ash', u, u + .05, 0, T, -.36, .004, PALE); row(S, .07, L - .07, N('A4R', n('A4R'))); solid(2.55, 3.35, .75, 16.27); }
}
