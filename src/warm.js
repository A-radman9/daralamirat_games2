/* The graphics card has to translate a few hundred shader programs before it can draw them. Drawn normally they are translated one
   after another while the page stands still. Here the whole scene is "drawn" first with nothing ready: that hands every program over
   at once, the driver works on them side by side, and things whose program is not ready yet are simply left out of that picture. */
export async function compileAll(renderer, steps, tell, breathe) {
  const b = renderer.backend, make = b.createRenderPipeline; let all = 0, done = 0, built = 0; const say = () => tell(.65 * built + .35 * (all ? done / all : 0));
  try { for (let k = 0; k < 6; k++) {
    const l = []; b.createRenderPipeline = function (o, p) { if (p) return make.call(this, o, p); const q = []; make.call(this, o, q); for (const w of q) { all++; l.push(w.then(() => { done++; if (built === 1) say(); })); } };
    for (let i = 0; i < steps.length; i++) { steps[i](k); if (!k) { built = (i + 1) / steps.length; say(); await breathe(); } }
    if (!l.length) break; await Promise.all(l); // a second round finds what only shows once the first is there
  } } finally { delete b.createRenderPipeline; }
}
