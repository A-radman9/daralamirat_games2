// The aisle between A and B: five A-frame tables and the shelf ends that look into it, from the films "المنطقة التفاعلية" 1 and 2.
const GREY = [.085, .092, .11], INK = [.016, .017, .02], STEEL = [.2, .21, .23], OAK = [1, .92, .78], LED = [5.2, 5.1, 5.2], U4 = [[0, 0], [1, 0], [1, 1], [0, 1]];
export function cross({ B, G, map, paste, along, across, solid, box, shot, page, R }) {
  const { strip, stack } = paste, P = map.p;
  /** shelf end: goods, screen above, light panels on the two corners. Names not cut from this film are the shop's own light boxes */
  const cap = (x, z, s, goods, head, panel, o = {}) => {
    const w = .96, S = across(x, z + s * .4, w, s), y0 = .13, y1 = 2.04, z0 = Math.min(z, z + s * .42), z1 = Math.max(z, z + s * .42);
    box('oak', x - .53, x + .53, 0, .12, z0, Math.max(z1, z0), OAK); S.box('ip', 0, w, .12, 2.1, -.4, -.3, GREY); stack(S, goods, 0, w, y0, y1, { set: .075, lip: .017, e: o.e || 1.08 });
    if (o.lit) S.box('led', .01, w - .01, y1, y1 + .012, -.12, -.09, LED);
    for (const e of [-1, 1]) { const q = x + e * (w / 2 + .03), F = along(q + e * .032, z + s * .2, .4, e); box('ip', q - .03, q + .03, .12, 2.12, z0, z1, GREY); F.box('oak', 0, .02, .12, 2.12, -.004, .012, OAK); F.box('oak', .38, .4, .12, 2.12, -.004, .012, OAK);
      if (e === o.skip) continue; if (P[panel]) strip(F, panel, .02, .38, .14, 2.1, .004, .004, .03, .93, .01, .97, 1.5); else shot(panel, F, .2, .14, .36, 1.94, .004, 1.6); }
    S.box('ip', -.02, w + .02, 2.05, 2.55, -.36, -.2, INK); if (P[head]) strip(S, head, 0, w, 2.07, 2.53, -.195, -.195, .01, .99, .02, .98, 1.7); else shot(head, S, w / 2, 2.07, w, .46, -.195, 1.8);
    solid(x - .54, x + .54, z0, z1);
  };
  // the A side
  cap(8.75, .71, -1, 'gSo', 'iSo', 'jSo'); cap(5.95, .71, -1, 'gQv', 'iQv', 'qv'); cap(2.95, .71, -1, 'gCv', 'led2', 'cerave', { e: 1.3, lit: 1 });
  cap(-.05, .71, -1, 'gSk', 'iSk', 'red', { skip: -1 }); // never filmed from the front: goods of the B4 end; its hall side carries the mia screen (makeup.js)
  // the B side, this aisle
  cap(5.95, -3.01, 1, 'gNo', 'iEz', 'jNo'); cap(3.01, -3.01, 1, 'gEz', 'iEz', 'jEz'); cap(-.05, -3.01, 1, 'gVa', 'iVa', 'jEz'); cap(-3.11, -3.01, 1, 'gDe', 'iDe', 'jDe'); cap(-6.17, -3.01, 1, 'gNi', 'iNi', 'eye'); cap(-9.22, -3.01, 1, 'gMi', 'iMi', 'jMi', { e: 1.35, lit: 1 });
  // the B side, towards C
  cap(8.95, -14.24, -1, 'gOi', 'led2', 'jOi'); cap(5.95, -14.24, -1, 'gVi', 'iMi', 'jVi', { e: 1.35, lit: 1 }); cap(3.01, -14.24, -1, 'gSk', 'iSk', 'jSk'); cap(-.05, -14.24, -1, 'gLa', 'iLa', 'jLa'); cap(-3.11, -14.24, -1, 'gBo', 'led3', 'jBo'); cap(-6.17, -14.24, -1, 'gPe', 'iDe', 'jDe'); cap(-9.22, -14.24, -1, 'gMa', 'led3', 'jMa');

  // ---- tables: name -> [width, height, depth, shape, copies on top of each other, lid picture, rows deep on a step]
  const T = { tFi: [.095, .108, .095, 'j', 2, 0], tFs: [.095, .108, .095, 'j', 2, 0], tGo: [.098, .07, .098, 'j', 2, 'tGoL'], tGrn: [.082, .064, .082, 'j', 2, 'tGrL', 'tGo'], tOrg: [.088, .068, .088, 'j', 2, 'tOrL', 'tGo'], tPo: [.058, .25, .058, 'a', 1, 0], tDk: [.06, .235, .05, 'c', 1, 0], tAl: [.09, .058, .09, 'j', 2, 'tAlL'], tLo: [.07, .27, .06, 'l', 1, 0], tPi: [.086, .092, .086, 'j', 2, 'tPiL'], tCr: [.08, .086, .08, 'j', 2, 'tCrL'], tVg: [.074, .2, .04, 'c', 1, 0], tVp: [.074, .2, .04, 'c', 1, 0] };
  const L = 1.36, STEP = [[.17, .47, .3], [.49, .41, .28], [.81, .35, .26], [1.15, .17, .34]]; // height, outer edge, depth
  const uv = (n) => { const [, a, b, c, d] = P[n]; return [a, 1 - d, c - a, d - b]; };
  const lid = (n, x, y, z, r, t, e) => { const [p, a, b, c, d] = P[n], u = (k) => { const g = t + k * Math.PI / 4; return [[x + Math.sin(k * Math.PI / 4) * r, y, z + Math.cos(k * Math.PI / 4) * r], [a + (c - a) * (.5 + .47 * Math.sin(g)), 1 - b - (d - b) * (.5 + .47 * Math.cos(g))]]; }, q = Array.from({ length: 8 }, (_, k) => u(k)); for (const f of [[0, 1, 2, 3], [0, 3, 4, 7], [4, 5, 6, 7]]) B.quad('mk' + p, f.map((k) => q[k][0]), [0, 1, 0], f.map((k) => q[k][1]), [e, e, e]); };
  const bar = (x, z0, y0, z1, y1, t = .055, c = INK) => { const l = Math.hypot(z1 - z0, y1 - y0), nz = (y1 - y0) / l * t / 2, ny = -(z1 - z0) / l * t / 2, a = [z0 - nz, y0 - ny], b = [z0 + nz, y0 + ny], d = [z1 + nz, y1 + ny], e = [z1 - nz, y1 - ny], h = .02, V = (p, s) => [x + s * h, p[1], p[0]]; for (const [q, n] of [[[V(b, 1), V(a, 1), V(e, 1), V(d, 1)], [1, 0, 0]], [[V(a, -1), V(b, -1), V(d, -1), V(e, -1)], [-1, 0, 0]], [[V(b, -1), V(b, 1), V(d, 1), V(d, -1)], [0, ny * 2 / t, nz * 2 / t]], [[V(a, 1), V(a, -1), V(e, -1), V(e, 1)], [0, -ny * 2 / t, -nz * 2 / t]]]) B.quad('gloss', q, n, U4, c); };
  /** rows: bottom to top; each a list of [picture, share of the length] from west to east */
  const table = (x, z, rows, black) => {
    G.open(null, null, page + P.tFi[0]); solid(x - L / 2 - .04, x + L / 2 + .04, z - .47, z + .47, 1);
    STEP.forEach(([y, m, dp], r) => { for (const s of r < 3 ? [-1, 1] : [1]) { const zo = z + s * m, zi = zo - s * dp, a = Math.min(zo, zi), b = Math.max(zo, zi);
      box('ip', x - L / 2, x + L / 2, y - .035, y - .012, a, b, INK); box(black ? 'ip' : 'oak', x - L / 2 + .01, x + L / 2 - .01, y - .012, y, a + .01, b - .01, black ? [.05, .05, .055] : [1, .86, .56]);
      for (const f of r < 3 ? [s] : [-1, 1]) { const e = r < 3 ? zo : z + f * m; box('ip', x - L / 2, x + L / 2, y - .035, y + .02, Math.min(e, e + f * .008), Math.max(e, e + f * .008), black ? [.12, .12, .125] : STEEL); for (const t of [-.5, -.04, .42]) { const u = x + t + (r % 2) * .07; box('ip', u, u + .045, y - .033, y + .008, Math.min(e, e + f * .011), Math.max(e, e + f * .011), [.9, .86, .16]); box('ip', u + .045, u + .085, y - .033, y + .008, Math.min(e, e + f * .011), Math.max(e, e + f * .011), [.88, .88, .86]); } }
      let u0 = x - L / 2 + .02; for (const [n, q] of rows[r]) { const u1 = u0 + (L - .04) * q, [w, h, d, k, up, top, body] = T[n], c = uv(body || n), nx = Math.max(1, Math.floor((u1 - u0) / (w + .005))), gap = (u1 - u0) / nx, nz = Math.floor((dp - .03) / (d + .006));
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if (R() < .015 && j < nz - 1) continue; const px = u0 + (i + .5) * gap, pz = zo - s * (.018 + d / 2 + j * (d + .006)), edge = !j || i === 0 || i === nx - 1 || (r === 3 && j === nz - 1), f = r === 3 && j >= nz / 2 ? -s : s, t0 = (f > 0 ? 0 : Math.PI) + (R() - .5) * (d < w ? .06 : .3), cu = n === 'tFi' && (i + j) % 3 === 0 ? uv('tFs') : c;
          for (let t = edge ? 0 : up - 1; t < up; t++) { const l = (n === 'tPo' ? 2 : 1.55) * (edge ? 1 : .85) * (t < up - 1 ? .9 : 1); G.put([px, y + t * h, pz], t0, w, h, d, k, cu, l); if (r === 3 || i === 0 || i === nx - 1 || j === nz - 1) G.put([px, y + t * h, pz], t0 + Math.PI, w, h, d, k, cu, l); } // a product is half a shell: what can be seen from behind gets its other half
          if (n === 'tLo') box('ip', px - .008, px + .008, y + h - .013, y + h - .002, Math.min(pz, pz + f * .042), Math.max(pz, pz + f * .042), [.86, .86, .86]); if (top) lid(top, px, y + up * h + .0015, pz, w * .485, R() * 1.2 - .6 + (f > 0 ? 0 : Math.PI), 1); }
        u0 = u1; } } });
    for (const e of [-1, 1]) { const q = x + e * (L / 2 - .1 + .12); for (const s of [-1, 1]) bar(q, z + s * .3, 0, z + s * .1, 1.13); box('gloss', q - .02, q + .02, 0, .045, z - .3, z + .3, INK); box('gloss', q - .02, q + .02, 1.07, 1.13, z - .14, z + .14, INK); for (const [y, m] of STEP.slice(0, 3)) box('gloss', q - .015, q + .015, y - .05, y - .02, z - m + .02, z + m - .02, INK); }
    for (const s of [-1, 1]) box('gloss', x - L / 2, x + L / 2, .02, .045, z + s * .02 - .012, z + s * .02 + .012, INK);
  };
  const Z = -1.2, one = (n) => [[n, 1]];
  table(8.1, Z, [one('tGrn'), one('tOrg'), one('tGo'), one('tFi')]); table(5.95, Z, [one('tAl'), one('tAl'), [['tDk', .4], ['tPo', .6]], one('tPo')]); table(3.8, Z, [one('tLo'), one('tLo'), one('tLo'), one('tLo')]); table(1.65, Z, [one('tPi'), one('tCr'), one('tPi'), one('tPi')]); const v = [['tVp', .34], ['tVg', .66]]; table(-.5, Z, [v, v, v, v], 1);
}
