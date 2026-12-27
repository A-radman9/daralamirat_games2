import { Frame } from './build.js';
// Front and wall detail for the shops and villas. Everything lands in the shared Builder, so it adds triangles but almost no draw calls.
const mul = (c, k) => c.map((x) => Math.min(1, x * k)), GLASS = [.012, .014, .018], DARK = [.05, .05, .052], WOOD = [.36, .19, .09];
const SIGNBG = [[.03, .03, .035], [.03, .03, .035], [.24, .025, .025], [.02, .1, .2], [.025, .12, .07], [.26, .2, .12], [.16, .05, .12], [.62, .6, .55]];
const ac = (F, u, v) => { F.box('paint', u - .42, u + .42, v, v + .58, .06, .38, [.62, .6, .56]); F.box('metal', u - .3, u + .1, v + .08, v + .5, .38, .4, [.08, .08, .08], 'tb'); };

/** One street front of a commercial strip: shops below, a different cladding every few shops above. */
export function strip(B, F, { g, fl, H, col, q, own, signUV, generic, win, cols, near }) {
  const n = Math.max(1, Math.round(F.L / 6.4)), w = F.L / n, pw = .32;
  for (let k = 0; k < n;) {
    const len = n - k <= 6 ? n - k : 3 + (q() * 3 | 0), a = k * w, b = (k + len) * w, c = k ? cols[q() * cols.length | 0] : col, mat = q() < .5 ? 'stone' : 'clad', style = q() * 5 | 0;
    for (let i = k; i < k + len; i++) shopBay(F, i * w, w, pw, c, mat, q, own, signUV, generic);
    F.box(mat, b - pw, b, 0, g, -.5, .16, c); upper(F, a, b, w, g, fl, H, c, mat, style, q, win, near); k += len;
  }
}
function shopBay(F, u, w, pw, col, mat, q, own, signUV, generic) {
  const a = u + pw, b = u + w - pw, W = b - a, blind = q() < .07, top = 3.4;
  F.box(mat, u - (u ? pw : 0), a, 0, 4.7, -.5, .16, col); F.box('stone', u - (u ? pw + .04 : 0), a + .04, 0, .45, -.5, .22, mul(col, .45), 'b');
  if (blind) { F.face('metal', a, b, .1, top, -.2, [.3, .3, .31]); for (let v = .25; v < top; v += .17) F.box('metal', a, b, v, v + .03, -.2, -.17, [.2, .2, .21], 'b'); }
  else {
    F.face('shop', a, b, .12, top, -.32, [1, 1, 1], [[0, .12], [W, .12], [W, top], [0, top]], [W, 3.5, 5.5 + q() * 4, q()]);
    const door = a + W * (.28 + q() * .44); for (const x of [door - .95, door, door + .95]) F.box('metal', x - .035, x + .035, .12, 2.45, -.32, -.2, DARK, 'tb'); for (const s of [-.1, .1]) F.box('metal', door + s - .014, door + s + .014, .85, 1.75, -.22, -.17, [.7, .7, .7], 'tb');
    for (let x = a + 1.3; x < b - .4; x += 1.45) if (Math.abs(x - door) > 1.2) F.box('metal', x - .028, x + .028, .12, top, -.32, -.24, DARK, 'tb'); F.box('metal', a, b, 2.45, 2.53, -.32, -.22, DARK); F.box('metal', a, b, .1, .2, -.36, -.2, DARK);
  }
  F.flat(mat, a, b, -.4, .1, .12, 1, [.3, .3, .3]); F.flat(mat, a, b, -.4, .16, top, -1, mul(col, .7));
  const bg = SIGNBG[q() * SIGNBG.length | 0], light = bg[0] > .5, deep = .24 + q() * .16; F.box('clad', a - .12, b + .12, top, 4.52, -.4, deep, bg);
  const si = own.length ? own.pop() : q() * generic | 0, sw = Math.min(w - 1.3, 3.9), warm = q(), sc = light ? [.05, .035, .03] : [1.3, 1.05 + warm * .2, .75 + warm * .5];
  F.face('sign', u + w / 2 - sw / 2, u + w / 2 + sw / 2, 3.95 - sw / 8.7, 3.95 + sw / 8.7, deep + .012, sc, signUV(si));
  if (q() < .5) F.box('lit', a - .1, b + .1, top - .035, top, deep - .05, deep, [2.6, 2 + warm * .4, 1 + warm]); // strip light under the sign box
}
function upper(F, a, b, w, g, fl, H, col, mat, style, q, win, near) {
  const L = b - a, tr = mul(col, col[0] > .4 ? .5 : 2.2), fh = 3.6;
  F.face(mat, a, b, g, H, 0, col); F.box(mat, a, b, 4.52, g + .12, -.4, .3, tr); // ledge over the signs
  if (style === 0) { // framed curtain wall
    const e = .55; F.face('glass', a + e, b - e, g + .5, H - .4, .06, GLASS); F.box(mat, a, a + e, g + .1, H + .5, 0, .55, col); F.box(mat, b - e, b, g + .1, H + .5, 0, .55, col); F.box(mat, a, b, H - .4, H + .5, 0, .55, col); F.box(mat, a, b, g + .1, g + .5, 0, .55, col);
    for (let u = a + e; u < b - e + .1; u += (L - 2 * e) / Math.round((L - 2 * e) / 1.5)) F.box('metal', u - .03, u + .03, g + .5, H - .4, .06, .17, [.12, .11, .1], 'tb'); for (let f = 1; f < fl; f++) F.box('clad', a + e, b - e, g + f * fh - .1, g + f * fh + .45, .06, .13, DARK); return; }
  for (let f = 0; f < fl; f++) { const y = g + f * fh + .8;
    if (style === 1) { // ribbon windows between deep slabs
      F.face('glass', a + .5, b - .5, y, y + 2.1, .05, GLASS); for (let u = a + .5; u < b - .4; u += 1.5) F.box('metal', u - .025, u + .025, y, y + 2.1, .04, .12, [.12, .11, .1], 'tb'); F.box(mat, a, b, y - .2, y, 0, .42, tr); F.box(mat, a, b, y + 2.1, y + 2.32, 0, .5, tr);
    } else if (style === 2) { // timber-look screens between tall windows
      if (!f) { const y0 = g + .5, y1 = H - .3; let k = 0; for (let u = a + .5; u < b - 1.2; k++) { const s = k % 2 ? 1 : 1.9, e = Math.min(u + s, b - .4); for (let x = u; x < e; x += .24) F.box('wood', x, x + .1, y0, y1 + .5, .02, .3, WOOD); u = e + .2; const we = Math.min(u + 1.9, b - .4); if (we - u > .8) { F.face('glass', u, we, y0, y1, .04, GLASS); for (let j = 1; j <= fl - 1; j++) F.box('clad', u, we, g + j * fh - .1, g + j * fh + .5, .04, .1, DARK); F.box('metal', u - .04, u, y0, y1, 0, .12, DARK, 'tb'); F.box('metal', we, we + .04, y0, y1, 0, .12, DARK, 'tb'); } u = we + .2; } }
    } else { // punched windows: framed pairs, or pilasters with a cornice
      const m = Math.max(1, Math.round(L / (w / 2))), s = L / m; for (let i = 0; i < m; i++) { const u = a + (i + .5) * s, ww = style === 3 ? s * .6 : 1.35; win(F, u, y + 1, ww, 2, q()); if (near) { F.box(mat, u - ww / 2 - .2, u - ww / 2 - .06, y - .1, y + 2.1, 0, .2, tr, 'tb'); F.box(mat, u + ww / 2 + .06, u + ww / 2 + .2, y - .1, y + 2.1, 0, .2, tr, 'tb'); F.box(mat, u - ww / 2 - .2, u + ww / 2 + .2, y + 2.1, y + 2.28, 0, .36, tr); if (style === 4 && q() < .4) ac(F, u + (q() - .5) * .4, y - .75); } if (!f && style === 4) F.box(mat, a + i * s - .16, a + i * s + .16, g + .12, H, 0, .26, mul(col, 1.12)); } }
  }
  F.box(mat, a, b, H - .1, H + .22, 0, style === 4 ? .5 : .24, tr);
}
/** Side and back walls of a commercial building. */
export function flank(F, { g, fl, H, col, q, win, near }) {
  const c = col.map((x) => x * .5 + .17), t = mul(c, .72); F.face('plaster', 0, F.L, 0, H, 0, c); if (!near) { for (let f = 0; f < fl; f++) for (let u = 3; u < F.L - 2; u += 4.4) win(F, u, g + f * 3.6 + 2, 1.3, 1.5, q()); return; }
  F.box('stone', 0, F.L, 0, 1.1, 0, .06, t, 'b'); for (let f = 0; f <= fl; f++) F.box('plaster', 0, F.L, g + f * 3.6 - .15, g + f * 3.6 + .1, 0, .09, t);
  const m = Math.max(1, Math.round(F.L / 4.4)), s = F.L / m; for (let i = 0; i < m; i++) { const u = (i + .5) * s; if (i) F.box('plaster', i * s - .2, i * s + .2, 0, H, 0, .11, mul(c, .93), 'tb'); for (let f = 0; f < fl; f++) { win(F, u, g + f * 3.6 + 2, 1.4, 1.5, q()); if (q() < .45) ac(F, u + .2, g + f * 3.6 + .45); } if (q() < .3) { F.box('metal', u - .55, u + .55, 0, 2.3, 0, .05, [.16, .15, .14], 'b'); F.box('lit', u - .1, u + .1, 2.6, 2.75, .02, .12, [4, 2.6, 1.3]); } }
}
/** One wall of a villa. `street` walls get a stone entrance mass with a tall stair window. */
export function villaWall(F, { H, col, trim, q, win, street, near }) {
  F.face('plaster', 0, F.L, 0, H, 0, col); let m0 = -9, m1 = -9;
  if (near) { F.box('stone', 0, F.L, 0, .85, 0, .07, mul(trim, .8), 'b'); if (F.L > 5) F.box('plaster', 0, F.L, 3.55, 3.78, 0, .1, trim); }
  if (street && F.L > 8.5) {
    const w = 3.1 + q() * .9, c = F.L * (.3 + q() * .4), d = .6, sw = .62; m0 = c - w / 2; m1 = c + w / 2; F.box('stone', m0, m1, 0, H + 1.7, 0, d, trim); F.box('stone', m0 - .12, m1 + .12, H + 1.7, H + 1.9, -.1, d + .14, mul(trim, .75));
    F.face('glass', c - sw, c + sw, 4.1, H + .5, d + .02, GLASS); for (const s of [-1, 1]) F.box('metal', c + s * sw - .06, c + s * sw + .06, 4, H + .6, d, d + .12, DARK, 'tb'); for (let v = 4; v < H + .7; v += (H - 3.4) / 4) F.box('metal', c - sw, c + sw, v - .04, v + .04, d, d + .1, DARK);
    F.box('wood', c - .75, c + .75, .3, 2.75, d, d + .05, [.16, .085, .045]); F.box('metal', c + .5, c + .55, 1, 1.9, d + .05, d + .1, [.75, .6, .3], 'tb'); F.box('stone', c - 1.25, c + 1.25, 0, .3, d, d + 1.1, mul(trim, .7), 'b'); F.box('stone', c - 1.3, c + 1.3, 3, 3.25, 0, d + 1.15, trim); F.flat('lit', c - .2, c + .2, d + .4, d + .8, 2.995, -1, [5, 3.2, 1.6]);
  }
  if (F.L <= 3.2) return; const n = Math.max(1, Math.floor(F.L / 3.7)), w = F.L / n, wh = 1.5 + q() * .5, panel = q() < .5, pc = mul(trim, .55), fr = mul(trim, 1.1);
  for (let k = 0; k < n; k++) { const u = (k + .5) * w, ww = 1.1 + (q() < .3 ? .7 : 0); if (u + ww / 2 > m0 - .3 && u - ww / 2 < m1 + .3) continue; let cnt = 0;
    for (let f = 0; f * 3.5 + 3 < H; f++) { if (q() < .1) continue; const v = f * 3.5 + 2; cnt++; win(F, u, v, ww, wh, q()); if (!near) continue;
      F.box('plaster', u - ww / 2 - .26, u + ww / 2 + .26, v + wh / 2 + .06, v + wh / 2 + .24, 0, street ? .34 : .16, fr); if (street) { F.box('plaster', u - ww / 2 - .24, u - ww / 2 - .06, v - wh / 2 - .06, v + wh / 2 + .06, 0, .18, fr, 'tb'); F.box('plaster', u + ww / 2 + .06, u + ww / 2 + .24, v - wh / 2 - .06, v + wh / 2 + .06, 0, .18, fr, 'tb'); } else if (q() < .3) ac(F, u, v - wh / 2 - .72); }
    if (near && street && panel && cnt > 1) F.box('stone', u - ww / 2 - .05, u + ww / 2 + .05, 2 + wh / 2 + .3, 5.5 - wh / 2 - .1, 0, .13, pc, 'tb'); }
  F.box('plaster', 0, F.L, H - .4, H - .12, 0, .2, trim);
}
/** Boundary wall: coping, piers, car gate, front door and lamps. */
export function yardWall(F, { wh, wc, trim, q, street }) {
  F.face('plaster', 0, F.L, 0, wh, 0, wc); F.back('plaster', 0, F.L, 0, wh, -.2, wc); F.flat('plaster', 0, F.L, -.2, 0, wh, 1, wc); if (!street) return;
  const gu = F.L * (.2 + q() * .2), gc = q() < .5 ? [.09, .06, .045] : [.2, .2, .21], du = gu + 4.1 + q(), wood = q() < .4; F.box('stone', 0, F.L, 0, .7, 0, .06, mul(trim, .75), 'b'); F.box('stone', 0, F.L, wh, wh + .14, -.26, .1, trim);
  F.box('metal', gu - 1.9, gu + 1.9, .05, 2.5, 0, .09, gc); for (let z = -1.75; z < 1.8; z += .25) F.box(wood ? 'wood' : 'metal', gu + z - .07, gu + z + .07, .15, 2.42, .09, .12, wood ? [.3, .16, .08] : mul(gc, 1.5), 'tb');
  for (const x of [gu - 2.12, gu + 2.12]) { F.box('stone', x - .24, x + .24, 0, wh + .5, -.26, .2, trim); F.box('stone', x - .3, x + .3, wh + .5, wh + .62, -.32, .26, mul(trim, .8)); F.box('lit', x - .07, x + .07, 2.1, 2.36, .2, .27, [5, 3.1, 1.5]); }
  if (du < F.L - 1.5) { F.box('stone', du - .85, du + .85, 0, wh + .35, -.24, .14, trim); F.box('wood', du - .5, du + .5, .08, 2.25, .14, .18, wood ? [.3, .16, .08] : gc); F.box('stone', du - 1, du + 1, wh + .3, wh + .45, -.3, .7, mul(trim, .8)); F.flat('lit', du - .12, du + .12, .3, .5, wh + .295, -1, [5, 3.1, 1.5]); }
  for (let u = du + 4; u < F.L - .5; u += 4) F.box('stone', u - .18, u + .18, 0, wh + .1, -.02, .1, trim, 't');
}
/** The two enclosed lots: paving, yellow bays with wheel stops, one-way arrows, planted island. */
const agave = (B, s, q) => { for (let i = 0; i < 22; i++) { const a = i * 2.4, up = 1.25 - i * .045, l = .75 + q() * .3, c = Math.cos(a), z = Math.sin(a), w = .055, k = .75 + q() * .5, col = [.13 * k, .19 * k, .1 * k], P = (t, e, o) => [s[0] + c * l * t * Math.cos(up) - z * e, .6 + l * (t * Math.sin(up) - .28 * t * t) + o, s[2] + z * l * t * Math.cos(up) + c * e], n = [c * .3, .95, z * .3]; for (const [t0, t1, w0, w1] of [[0, .55, w, w * .9], [.55, 1, w * .9, .004]]) { const Q = [P(t0, w0, 0), P(t0, -w0, 0), P(t1, -w1, 0), P(t1, w1, 0)], U = [[0, 0], [1, 0], [1, 1], [0, 1]]; B.quad('plaster', Q, n, U, col); B.quad('plaster', [...Q].reverse(), n, U, col); } } }; // the spiky plants in the concrete boxes
export function lot(B, F, S, { bays, poles, shrubs, q, busy }) {
  const Y = [1, .68, .16], line = (u, d0, d1) => B.quad('mark', [F.P(u - .055, .012, d1), F.P(u + .055, .012, d1), F.P(u + .055, .012, d0), F.P(u - .055, .012, d0)], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], Y);
  const stop = (u, d) => F.box('paint', u - .82, u + .82, 0, .12, d - .08, d + .08, [.075, .075, .078], 'kb'), face = (s) => Math.atan2(s * F.n[1], s * F.n[0]);
  const row = (a, b, d0, s, fill, keep) => { const n = Math.floor((b - a) / 2.7), w = (b - a) / n; for (let i = 0; i <= n; i++) line(a + i * w, d0, d0 + 5); for (let i = 0; i < n; i++) { const u = a + (i + .5) * w; stop(u, s < 0 ? d0 + .32 : d0 + 4.75); if (q() < fill && !(keep && keep(u))) bays.push([F.P(u + (q() - .5) * .22, 0, d0 + (s < 0 ? 2.95 : 2.1) + (q() - .5) * .3), face(s) + (q() - .5) * .05]); } };
  row(S.u0 + 2, S.u1 - 2, S.w + .1, -1, busy, null); row(S.i0 + 1.3, S.i1 - 1.7, S.r2, 1, busy * .92, null);
  const mid = (S.w + 5.1 + S.r2) / 2; for (let u = S.i0 + 4; u < S.i1; u += 13) { const p = (x, d) => F.P(x, .012, d), W = [1, .98, .93], N = [0, 1, 0], U = [[0, 0], [1, 0], [1, 1], [0, 1]]; B.quad('mark', [p(u, mid + .09), p(u + 1.8, mid + .09), p(u + 1.8, mid - .09), p(u, mid - .09)], N, U, W); B.quad('mark', [p(u - 1, mid), p(u, mid + .42), p(u, mid), p(u, mid - .42)], N, U, W); }
  const di = S.r2 + 7.6; for (let u = S.i0 + 4; u < S.i1 - 2; u += 11.2) { const p = F.P(u, 0, di); poles.push([p[0], -p[2], .12]); F.box('metal', u - .06, u + .06, .15, 5.6, di - .06, di + .06, [.09, .09, .095], 'kb'); F.box('metal', u - .1, u + .1, 5.6, 5.72, di - 1.1, di + .3, [.09, .09, .095], 'k'); F.flat('lit', u - .07, u + .07, di - 1.05, di - .3, 5.595, -1, [5, 3.9, 2.5]); for (const o of [3.6, 6.8]) if (u + o < S.i1 - 2) { const s = F.P(u + o, 0, di); shrubs.push([s[0], -s[2], .65 + q() * .3, q() * 6]); } }
  for (const u of [S.u0 - 2.4, S.u1 + 2.6]) for (let d = 4; d < 22; d += 2.2) { F.box('stone', u - .36, u + .36, .15, .62, d - .36, d + .36, [.44, .43, .41], 'kb'); const s = F.P(u, 0, d); agave(B, s, q); poles.push([s[0], -s[2], .42]); }
}
/** Saniya next door: one long showroom, glass below, white sign band, dark metal box above. */
export function showroom(F, { H, near }) {
  const n = Math.round(F.L / 7.5), w = F.L / n, white = [.62, .61, .59], brown = [.13, .1, .075]; for (let k = 0; k < n; k++) { const a = k * w + .3, b = (k + 1) * w - .3, W = b - a;
    F.box('clad', k * w - (k ? .3 : 0), a, 0, 4.9, -.6, .12, white); F.face('shop', a, b, .12, 4.7, -.4, [1, 1, 1], [[0, .12], [W, .12], [W, 4.7], [0, 4.7]], [W, 4.8, 9, .23 + (k % 5) * .13]); for (let j = 1; j < 5; j++) F.box('metal', a + W * j / 5 - .03, a + W * j / 5 + .03, .1, 4.7, -.4, -.3, DARK, 'tb'); F.box('metal', a, b, 2.7, 2.77, -.4, -.3, DARK); F.box('metal', a, b, 0, .12, -.5, -.25, DARK); }
  F.box('clad', F.L - .3, F.L, 0, 4.9, -.6, .12, white); F.box('clad', 0, F.L, 4.7, 6.9, -.6, .7, white); F.box('lit', 0, F.L, 4.66, 4.7, .5, .66, [2.6, 2.6, 2.7]);
  F.box('clad', 0, F.L, 6.9, H + .9, -.2, 1.1, brown, 'k'); if (near) for (let u = .3; u < F.L; u += .6) F.box('metal', u - .04, u + .04, 6.95, H + .85, 1.1, 1.17, [.2, .15, .11], 'tb');
}
