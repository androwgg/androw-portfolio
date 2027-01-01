import { h, s, store, mount, demoBar, btn, seg, num } from '../_kit/kit.js';
import { seed, run, table, pick } from './logic.js';
const st = store('queue-sim', seed), d = () => st.d, up = () => { st.save(); R = run(d()); go(); paint(); }; let go, R = run(d()), t = 34, on = !matchMedia('(prefers-reduced-motion:reduce)').matches, last = 0;
const cv = h('canvas', { role: 'img', 'aria-label': 'المحل من فوق والطابور قدام الكاشير' }), COL = ['#ff5a4d', '#ffffff', '#18b58a', '#ff9f1c', '#16213b'], clk = h('b.n');
function paint() {
  const w = cv.clientWidth, H = cv.clientHeight, k = Math.min(2, devicePixelRatio || 1); if (!w) return; cv.width = w * k; cv.height = H * k; const c = cv.getContext('2d'); c.scale(k, k); c.clearRect(0, 0, w, H);
  const n = d().tills, gap = Math.min(210, w / (n + .4)), x0 = w / 2 - gap * (n - 1) / 2, r = Math.min(27, gap / 5.6, H / 24), ty = 64; const X = (q) => x0 + gap * q;
  for (let q = 0; q < n; q++) { c.fillStyle = '#1b4bab'; c.beginPath(); c.roundRect(X(q) - gap * .36, 18, gap * .72, 34, 7); c.fill(); c.fillStyle = '#ffe14d'; c.font = '600 17px Plex'; c.textAlign = 'center'; c.fillText(q + 1, X(q), 41); }
  const body = (x, y, p, hot) => { c.fillStyle = '#0003'; c.beginPath(); c.ellipse(x + 3, y + 5, r * 1.15, r * .8, 0, 0, 7); c.fill(); c.fillStyle = COL[p.face]; c.beginPath(); c.ellipse(x, y, r * 1.15, r * .78, 0, 0, 7); c.fill(); c.fillStyle = hot ? '#ffe14d' : '#4a2b1a'; c.beginPath(); c.arc(x, y, r * .52, 0, 7); c.fill(); if (hot) { c.fillStyle = '#16213b'; c.font = '700 13px Plex'; c.fillText('!', x, y + 5); } };
  for (const p of R.C) if (p.go <= t && p.end > t) body(X(p.k), ty + r + 6, p);
  const Q = R.C.filter((p) => p.at <= t && p.go > t); if (d().line === 'one') { const per = Math.max(4, Math.floor((w - 40) / (r * 2.9))); c.strokeStyle = '#ffffff55'; c.lineWidth = 3; c.setLineDash([2, 9]); for (let a = 0; a <= Math.ceil(Q.length / per); a++) { c.beginPath(); c.moveTo(16, ty + r * 5.1 + a * r * 2.9); c.lineTo(w - 16, ty + r * 5.1 + a * r * 2.9); c.stroke(); } c.setLineDash([]); Q.forEach((p, i) => { const a = Math.floor(i / per), b = i % per; body(a % 2 ? 30 + b * r * 2.9 : w - 30 - b * r * 2.9, ty + r * 6.6 + a * r * 2.9, p, t - p.at > 5); }); }
  else for (let q = 0; q < n; q++) Q.filter((p) => p.k === q).forEach((p, i) => body(X(q), ty + r * 4.3 + i * r * 2.3, p, t - p.at > 5));
  clk.textContent = `الدقيقة ${Math.floor(t)}، واقف ${Q.length}`;
}
const tick = (q) => { if (on) { const e = Math.min(60, q - last); t = (t + e / 420) % 120; paint(); } last = q; requestAnimationFrame(tick); }; requestAnimationFrame(tick); new ResizeObserver(paint).observe(cv);
const S = (k, l, a, b, q, f) => h('label.sl', h('span', l, h('b.n', f ? f(d()[k]) : num(d()[k], 1))), h('input', { type: 'range', min: a, max: b, step: q, value: d()[k], 'data-k': k, oninput: (e) => { d()[k] = +e.target.value; up(); } }));
go = mount(document.getElementById('app'), () => {
  const T = table(d()), p = pick(d()), D = d(), mx = Math.max(6, ...T.map((x) => Math.min(30, x.avg)));
  return [demoBar(() => { st.reset(); up(); }), h('main', { id: 'main' }, h('section.sh', cv, h('div.un', clk, btn(on ? 'وقّف' : 'شغّل', () => { on = !on; go(); }, { c: 'd', i: on ? 'pause' : 'play', k: 'pl' }), btn('يوم تاني', () => { D.day = D.day % 50 + 1; up(); }, { c: 'd', i: 'reset', k: 'dy' }))),
    h('section.ct', h('h1', { 'aria-live': 'polite' }, `الزبون بيستنى ${num(R.avg, 1)} دقيقة`), h('p.mt', `أطول واحد استنى ${num(R.worst, 0)} دقيقة، و${R.long} زبون عدّوا الخمس دقايق.`),
      h('div.cmp', { role: 'group', 'aria-label': 'عدد الكاشيرات' }, T.map((x) => h('button', { type: 'button', 'aria-pressed': String(x.n === D.tills), 'data-k': 'n' + x.n, class: x.n === p ? 'best' : '', onclick: () => { D.tills = x.n; up(); } }, h('i', { css: { '--h': Math.max(3, Math.min(30, x.avg) / mx * 100) + '%' } }), h('b.n', x.avg >= 30 ? '30+' : num(x.avg, 1)), h('span', `${x.n} كاشير`)))), h('p', `الأنسب ${p} كاشير: انتظار أقل من 3 دقايق بأقل تكلفة. الكاشير عندك مشغول ${Math.round(R.use * 100)}% من وقته.`),
      seg('شكل الطابور', [['one', 'طابور واحد للكل'], ['many', 'طابور لكل كاشير']], D.line, (v) => { D.line = v; up(); }), S('perHour', 'زباين في الساعة', 10, 160, 2), S('mins', 'دقايق لكل زبون', .5, 8, .25, (v) => num(v, 2))))];
}); paint();
