// The game: an order comes in, collect it from the aisles, pay, drive it to the customer.
import * as THREE from 'three/webgpu';
import { uv, float } from 'three/tsl';
import { driveMap, shopMap } from './nav.js';
// what can be ordered: name, where it says it is, and the spot in front of it (shop coordinates)
const GOODS = [['شامبو إلفيف من لوريال', 'العروض، بين A1 و B1', 10.9, -1.1], ['روج مايبيلين', 'جدار المكياج', -10.6, -.5], ['مسكرا لوريال', 'جدار المكياج', -10.6, 3], ['شامبو ألبسين', 'أول ممر A1', 8.75, 17.4], ['كريم نيوتروجينا', 'ممر A3', 4.2, 9.8], ['سيروم لوريال', 'ممر A3', 4.2, 8.2], ['مسكرا بانوراما', 'عند ركن القهوة', -11.3, -16.9],
  ['زيت شعر', 'ممر A1', 10.2, 5.5], ['غسول استحمام', 'ممر A2', 7.4, 9], ['صابون مغربي', 'ممر A4', 1.45, 5], ['صبغة شعر', 'ممر B1', 10.25, -7.5], ['ماسك شعر', 'ممر B2', 7.45, -9.5], ['شمع إزالة الشعر', 'ممر B3', 4.48, -6.5], ['مناديل أطفال', 'ممر B4', 1.48, -10], ['معجون أسنان', 'ممر B5', -1.58, -7], ['بخور', 'ممر B6', -4.64, -9], ['مناكير', 'ممر B7', -7.75, -6.5], ['رموش', 'ممر B8', -10.4, -10], ['مجفف شعر', 'ممر C1', 8.7, -19], ['ماكينة حلاقة', 'ممر C2', 3.6, -19], ['ربطات شعر', 'ممر C3', -2.95, -19], ['كريم مرطب', 'الصيدلية C4', -15.2, -18.5]];
const WHO = ['نورة', 'سارة', 'أم خالد', 'ريم', 'هند', 'لطيفة', 'أم عبدالله', 'منيرة', 'دانة', 'الجوهرة'], SAY = [['وصل متأخر بس وصل، شكرًا', 'الله يعطيك العافية'], ['شكرًا، يعطيك العافية', 'تمام، كل شي موجود'], ['ما شاء الله، وصل بسرعة!', 'أحسن توصيل بالرياض!']];
const KEY = 'da-orders', PAY = [-7.25, 18.65], IN = [8.45, 22.6], OUT = [-.7, 22.6], $ = (s) => document.querySelector(s), ar = (n) => Math.round(n).toLocaleString('en'), clock = (t) => { const s = Math.abs(Math.ceil(t)); return `${t < 0 ? '-' : ''}${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };

/** The golden marker: a ring on the ground and an arrow head above it. */
function marker(scene) {
  const g = new THREE.Group(), gold = (o) => new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(1.9, 1.15, .32), fog: false, transparent: true, depthWrite: false, ...o });
  const ring = new THREE.Mesh(new THREE.RingGeometry(.42, .56, 40).rotateX(-Math.PI / 2), gold({ opacity: .85, side: THREE.DoubleSide })), tip = new THREE.Mesh(new THREE.ConeGeometry(.17, .34, 4).rotateX(Math.PI), gold({ opacity: 1 })), beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 26, 20, 1, true).translate(0, 13, 0), gold({})); beam.material.opacityNode = float(.3).mul(uv().y.oneMinus().pow(3));
  ring.position.y = .03; g.add(ring, tip, beam); for (const m of g.children) { m.layers.enable(1); m.frustumCulled = false; m.renderOrder = 8; } g.name = 'marker'; scene.add(g);
  return { g, put(x, y, z, big, t) { g.position.set(x, z, -y); const k = big ? 2.4 : 1; ring.scale.setScalar(k * (1 + Math.sin(t * 3.5) * .07)); tip.scale.setScalar(big ? 2 : 1); tip.position.y = (big ? 3.1 : 1.95) + Math.sin(t * 3) * .09; tip.rotation.y = t * 1.6; beam.visible = !!big; beam.scale.set(k, 1, k); } };
}

export function makeGame({ scene, city, geo, store, seg, traffic, me, ped, staff, customers, shove, onFoot, hits, play, toShop }) {
  const drive = driveMap(city, geo, seg, traffic.cars), shop = shopMap(store, staff), mark = marker(scene), home = [me.x, me.y], toHome = drive.to(...home), door = store.world(IN[0], 24.4);
  let save = { money: 0, done: 0, best: 0 }; try { save = { ...save, ...JSON.parse(localStorage.getItem(KEY)) }; } catch {} const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
  // customers live on the real streets of the district: a spot on the pavement, clear of walls, that a car can drive up to
  const homes = []; for (const r of geo.roads) { if (!r.n || r.k !== 'residential' || /^(رقم|ممر)/.test(r.n)) continue; for (const f of [.5, .35, .65]) { const n = r.g.length / 2 - 1, k = Math.min(n - 1, Math.floor(n * f)) * 2, x = (r.g[k] + r.g[k + 2]) / 2, y = (r.g[k + 1] + r.g[k + 3]) / 2, ex = r.g[k + 2] - r.g[k], ey = r.g[k + 3] - r.g[k + 1], L = Math.hypot(ex, ey), i = drive.i(x, y); if (i < 0 || L < 12 || toHome[i] === Infinity || toHome[i] > 1300) continue;
    let ok = null; for (const s of [1, -1]) { for (let d = r.w / 2 + .9; d < r.w / 2 + 3 && !ok; d += .5) { const p = [x - ey / L * s * d, y + ex / L * s * d], q = shove(...p, .5, .15); if (!city.road(...p) && Math.hypot(q[0] - p[0], q[1] - p[1]) < .02) ok = p; } } if (ok) { homes.push({ x: ok[0], y: ok[1], h: Math.atan2(y - ok[1], x - ok[0]), n: r.n, d: toHome[i] }); break; } } } homes.sort((a, b) => a.d - b.d);
  const ui = { job: $('#job'), title: $('#job h2 span'), time: $('#job time'), list: $('#job ul'), map: $('#map'), guide: $('#guide'), arrow: $('#guide i'), text: $('#guide span'), card: $('#card'), money: $('#money') }, mapG = ui.map.getContext('2d');
  let phase = 'wait', job = null, goal = null, F = null, t = 0, wait = 1.2, uiT = 0, hit0 = 0, hitT = 0, bumps = 0, card = null, near = false, showT = 0;
  const cashier = shop.p(shop.open(...PAY)), spots = GOODS.map(([n, at, x, z]) => { const p = shop.p(shop.open(x, z)); return { n, at, x: p[0], z: p[1], f: null }; }), floor = (x, y, g) => city.surf(x, y, g) ?? (city.road(x, y) ? 0 : .15);
  const rnd = (a) => a[Math.random() * a.length | 0], pickN = (n) => { const a = [...spots], o = []; while (o.length < n) o.push(a.splice(Math.random() * a.length | 0, 1)[0]); return o; };
  const here = () => (onFoot() ? ped : me), local = () => store.local(ped.x, ped.y), inside = () => onFoot() && ped.in;
  // shop: distances run to each spot; the walk is spots nearest first
  const field = (s) => (s.f ||= shop.to(s.x, s.z)), till = { x: cashier[0], z: cashier[1] }, exit = { x: OUT[0], z: OUT[1] };
  function setGoal(g) { goal = g; F = null; if (g && g.kind === 'shop') F = field(g.s); if (g && g.kind === 'road') F = g.F || drive.to(g.x, g.y); }
  const nearest = () => { const [x, z] = inside() ? local() : IN; return job.items.filter((i) => !i.got).sort((a, b) => shop.far(field(a.s), x, z) - shop.far(field(b.s), x, z))[0]; };
  function offer() {
    const lv = save.done, n = Math.min(5, 2 + (lv + 1 >> 1)), span = Math.min(homes.length, 8 + lv * 5), from = Math.max(0, span - 14), to = homes[from + (Math.random() * (span - from) | 0)], items = pickN(n).map((s) => ({ s, got: false }));
    let x = IN[0], z = IN[1], walk = 0; const left = [...items]; while (left.length) { left.sort((a, b) => shop.far(field(a.s), x, z) - shop.far(field(b.s), x, z)); const i = left.shift(); walk += shop.far(field(i.s), x, z); x = i.s.x; z = i.s.z; } walk += shop.far(field(till), x, z) + 60;
    const limit = Math.ceil((walk / 1.9 + n * 5 + 20 + to.d / 8.5 + 25) * Math.max(1, 1.45 - lv * .05) / 5) * 5; job = { who: rnd(WHO), items, to, limit, left: limit, pay: 10 + n * 5 + Math.round(to.d / 60) }; phase = 'offer';
    if (onFoot() && Math.hypot(me.x - home[0], me.y - home[1]) < 2) { const l = drive.path(drive.to(to.x, to.y), me.x, me.y, 7), e = l[l.length - 1]; if (e && (e[0] - me.x) * Math.cos(me.h) + (e[1] - me.y) * Math.sin(me.h) < 0) me.h += Math.PI; } // the car waits facing the way out
    show(`طلب جديد من ${job.who}`, `<ul>${items.map((i) => `<li>${i.s.n}</li>`).join('')}</ul><p>التوصيل: ${to.n}</p><p>الوقت ${clock(limit)} · الأجرة ${job.pay} ريال</p>`, 'استلم الطلب', start);
  }
  function start() { phase = 'pick'; bumps = 0; play('take'); aim(); draw(); }
  function aim() { if (phase === 'pick') { const i = nearest(); if (i) return setGoal({ kind: 'shop', s: i.s, item: i, text: i.s.n, sub: i.s.at }); phase = 'pay'; } if (phase === 'pay') return setGoal({ kind: 'shop', s: till, text: 'ادفع عند الكاشير', sub: '' }); if (phase === 'go') return setGoal({ kind: 'road', x: job.to.x, y: job.to.y, text: job.who, sub: job.to.n }); if (phase === 'back') return setGoal({ kind: 'road', x: home[0], y: home[1], F: toHome, text: 'ارجع للمحل', sub: 'فيه طلب جديد' }); setGoal(null); }
  function finish(ok) {
    const c = customers; if (ok) { const late = job.left < 0, clean = bumps < 3, quick = job.left > job.limit * .25, stars = late ? 1 : 1 + (quick ? 1 : 0) + (clean ? 1 : 0), pay = late ? Math.round(job.pay / 2) : job.pay + (stars === 3 ? 10 : 0); save.money += pay; save.done++; save.best = Math.max(save.best, stars); keep(); play('win');
      show(`<b class="stars">${'★'.repeat(stars)}<s>${'★'.repeat(3 - stars)}</s></b>`, `<p>«${rnd(SAY[stars - 1])}»</p><p>+${pay} ريال</p><p class="dim">${late ? 'تأخرت على الطلب، فأخذت نص الأجرة' : [quick ? 'وصلت بدري' : 'وصلت على آخر الوقت', clean ? 'والسيارة سليمة' : `وصدمت ${bumps} مرات`].join('، ')}</p>`, 'الطلب الجاي', next, 'أتمشى شوي'); }
    else { play('lose'); show('الطلب انلغى', `<p>${job.who} انتظرت كثير ولغت الطلب</p>`, 'حاول مرة ثانية', next, 'أتمشى شوي'); }
    phase = 'end'; setGoal(null); if (ok) c.done = 6; draw();
  }
  function next() { job = null; toShop(); phase = 'wait'; wait = .9; setGoal(null); draw(); }
  function roam() { card = null; ui.card.className = ''; job = null; phase = 'back'; aim(); draw(); }
  function show(h, body, btn, f, other) { card = f; showT = performance.now(); ui.card.innerHTML = `<h2>${h}</h2>${body}<button>${btn}</button>${other ? `<button class="plain">${other}</button>` : ''}`; const o = ui.card.querySelector('.plain'); if (o) o.onclick = roam; ui.card.className = 'up'; ui.card.querySelector('button').onclick = press; }
  function press() { if (!card || performance.now() - showT < 350) return; const f = card; card = null; ui.card.className = ''; f(); }
  /** what the button by the thumb does here, or null */
  function ask() { if (!goal || !near) return null; if (phase === 'pick') return ['خذ ' + goal.text, () => { goal.item.got = true; play('take'); aim(); draw(); }]; if (phase === 'pay') return ['ادفع', () => { play('pay'); phase = 'go'; job.F = 0; aim(); hit0 = hits(); draw(); }]; if (phase === 'go') return ['سلّم الطلب', () => finish(true)]; return null; }
  function draw() { // the panel; only when something changed
    ui.money.textContent = `${ar(save.money)} ريال`; const on = job && ['pick', 'pay', 'go'].includes(phase); ui.job.classList.toggle('up', !!on); if (on) { ui.title.textContent = `طلب ${job.who}`; ui.list.innerHTML = phase === 'go' ? '' : job.items.map((i) => `<li class="${i.got ? 'got' : i === goal?.item ? 'now' : ''}">${i.s.n}<small>${i.s.at}</small></li>`).join('') + `<li class="${phase === 'pay' ? 'now' : ''}">الكاشير</li>`; }
  }
  const lines = new Path2D(); for (const r of geo.roads) { for (let i = 0; i < r.g.length; i += 2) lines[i ? 'lineTo' : 'moveTo'](r.g[i], r.g[i + 1]); }
  function drawMap(p, yaw, path) { const S = ui.map.width, k = S / 230, g = mapG; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, S, S); g.save(); g.beginPath(); g.arc(S / 2, S / 2, S / 2, 0, 7); g.clip(); g.fillStyle = '#1b130fd0'; g.fillRect(0, 0, S, S); g.translate(S / 2, S * .62); g.rotate(yaw - Math.PI / 2); g.scale(k, -k); g.translate(-p.x, -p.y); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#ffffff50'; g.lineWidth = 7; g.stroke(lines); if (path.length > 1) { g.strokeStyle = '#ffc46b'; g.lineWidth = 6; g.beginPath(); path.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); } g.fillStyle = '#ff8a3c'; g.beginPath(); g.arc(goal.x, goal.y, 8, 0, 7); g.fill(); g.restore(); g.save(); g.translate(S / 2, S * .62); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -11); g.lineTo(8, 9); g.lineTo(0, 5); g.lineTo(-8, 9); g.fill(); g.restore(); }
  /** where to go next from here: the next stretch of the way, and how long it still is */
  function way() {
    const p = here(), foot = onFoot();
    if (goal.kind === 'shop') { if (!inside()) return [...door, Math.hypot(door[0] - p.x, door[1] - p.y), []]; const [x, z] = local(), l = shop.path(F, x, z, 9), e = l[l.length - 1] || [goal.s.x, goal.s.z]; return [...store.world(...e), shop.far(F, x, z), []]; }
    if (inside()) { const [x, z] = local(), f = field(exit), l = shop.path(f, x, z, 9), e = Math.hypot(x - OUT[0], z - OUT[1]) < 1.6 ? [OUT[0], 26] : l[l.length - 1] || [OUT[0], 26]; return [...store.world(...e), shop.far(f, x, z), []]; }
    const D = Math.hypot(goal.x - p.x, goal.y - p.y); if (foot) { const c = Math.hypot(me.x - p.x, me.y - p.y); if (D < 45 || (phase === 'back' && D < 90)) return [goal.x, goal.y, D, []]; return [me.x, me.y, c, [], 'اركب السيارة']; }
    if (D < 16) return [goal.x, goal.y, D, []]; const l = drive.path(F, p.x, p.y), e = l[Math.min(6, l.length - 1)] || [goal.x, goal.y]; return [...e, drive.far(F, p.x, p.y), l.slice(0, 90)];
  }
  function step(dt, yaw) {
    t += dt; const p = here(), c = customers; if (hits() > hit0) { hit0 = hits(); if (t - hitT > 1.2 && phase === 'go' && !onFoot()) bumps++; hitT = t; }
    if (phase === 'wait') { if ((wait -= dt) < 0) offer(); } else if (phase === 'back') { if (inside() || Math.hypot(p.x - home[0], p.y - home[1]) < 28 && Math.abs(p.v) < 3) offer(); }
    if (['pick', 'pay', 'go'].includes(phase)) { job.left -= dt; if (job.left < -Math.max(60, job.limit * .5)) finish(false); }
    if (phase === 'go') { if (c.at !== job) { c.at = job; c.done = 0; c.x = job.to.x; c.y = job.to.y; c.z = floor(c.x, c.y, .15); c.h = job.to.h; c.v = 0; c.seen = 0; } c.hide = 0; } else if (c.done > 0) c.done -= dt; else c.hide = 1;
    if (!c.hide) { const d = Math.hypot(p.x - c.x, p.y - c.y), h = d < 14 ? Math.atan2(p.y - c.y, p.x - c.x) : job?.to.h ?? c.h; c.h += Math.atan2(Math.sin(h - c.h), Math.cos(h - c.h)) * Math.min(1, dt * 4); c.pose(dt); }
    near = false; mark.g.visible = false; if (goal) {
      if (goal.kind === 'shop') { const w = store.world(goal.s.x, goal.s.z); mark.put(...w, .17, false, t); mark.g.visible = inside(); near = inside() && Math.hypot(p.x - w[0], p.y - w[1]) < 1.15; }
      else { const car = onFoot() && !inside() && Math.hypot(goal.x - p.x, goal.y - p.y) > 90; if (car) { if (Math.hypot(me.x - p.x, me.y - p.y) > 4) { mark.put(me.x, me.y, me.g, true, t); mark.g.visible = true; } } else if (!inside()) { mark.put(goal.x, goal.y, floor(goal.x, goal.y, 0), true, t); mark.g.visible = true; } near = phase === 'go' && Math.hypot(goal.x - p.x, goal.y - p.y) < (onFoot() ? 2.6 : 8.5) && Math.abs(p.v) < (onFoot() ? 9 : 1.2); } }
    if ((uiT -= dt) < 0) { uiT = .1; const live = !!goal; ui.guide.classList.toggle('up', live); if (phase === 'pick') { const i = nearest(); if (i !== goal.item && inside()) { const [x, z] = local(); if (shop.far(field(i.s), x, z) < shop.far(F, x, z) - 3) { aim(); draw(); } } }
      if (job) { ui.time.textContent = clock(job.left); ui.time.className = job.left < 0 ? 'late' : job.left < 20 ? 'soon' : ''; }
      const map = live && !onFoot() && goal.kind === 'road'; ui.map.classList.toggle('up', map); if (live) { const [x, y, d, path, say] = way(); let a = yaw - Math.atan2(y - p.y, x - p.x); ui.arrow.style.transform = `rotate(${a}rad)`; const s = near ? goal.text : `${say || goal.text}${goal.sub && !say ? ' · ' + goal.sub : ''} · ${ar(d)} م`; if (ui.text.textContent !== s) ui.text.textContent = s; if (map) drawMap(p, yaw, path); } }
  }
  draw(); return { step, ask, press, get open() { return !!card; }, warm(v) { mark.put(...home, 0, true, 0); mark.g.visible = v; }, homes, spots, drive, shop, field, till, exit, get phase() { return phase; }, get goal() { return goal; }, get F() { return F; }, get job() { return job; }, save, offer };
}
