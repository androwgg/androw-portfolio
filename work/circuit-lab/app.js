import { h, s, ic, store, mount, demoBar, num, toast, btn, seg } from '../_kit/kit.js';
import { solve, why, TOPO, ROUNDS, board, judge, lit, seed, CELL } from './logic.js';
const st = store('circuit', seed); let go; const up = () => { st.save(); go(); };
// wires follow the current: out of the battery's + (left), up, across, down, back
const W = {
  ser: { b: [[28, 14], [60, 14], [92, 14]], w: [['M46 58H10V14H110V58H92', (r) => r.I]] },
  par: { b: [[60, 9], [60, 24], [60, 39]], w: [['M46 58H18V39', (r) => r.I], ['M18 39V24', (r) => r.b[0].i + r.b[1].i], ['M18 24V9H102V24', (r) => r.b[0].i], ['M18 24H102', (r) => r.b[1].i], ['M18 39H102', (r) => r.b[2].i], ['M102 24V39', (r) => r.b[0].i + r.b[1].i], ['M102 39V58H92', (r) => r.I]] },
  mix: { b: [[30, 25], [78, 11], [78, 39]], w: [['M46 58H10V25H50', (r) => r.I], ['M50 25V11H106V25', (r) => r.b[1].i], ['M50 25V39H106V25', (r) => r.b[2].i], ['M106 25H114V58H92', (r) => r.I]] } };
function bulb(d, c, i, r, tap) {
  const [x, y] = c.b[i], on = board(d).on[i], p = r.b[i].p, g = Math.min(1, Math.sqrt(p / 1.6)), pick = d.mode === 'quiz' && !d.run && d.guess[i];
  const lab = d.mode === 'free' ? `لمبة ${i + 1}، ${on ? (p ? 'منورة' : 'مطفية') : 'متشالة'}. دوس ${on ? 'تشيلها' : 'تركبها'}` : `لمبة ${i + 1}${on ? '' : ' متشالة'}${pick ? '، متوقع تنور' : ''}`;
  return s('g', { transform: `translate(${x} ${y})`, class: 'bl' + (tap ? ' tap' : ''), role: tap ? 'button' : 'img', tabindex: tap ? 0 : null, 'aria-label': lab, 'aria-pressed': tap ? String(d.mode === 'free' ? !!on : !!pick) : null, 'data-k': 'b' + i }, s('rect', { x: -8, y: -8, width: 16, height: 16, fill: 'transparent' }),
    p ? [s('circle', { r: 7 + 6 * g, fill: '#ffe27a', opacity: 0.1 + 0.16 * g }), s('circle', { r: 6 + 2.5 * g, fill: '#ffe27a', opacity: 0.18 + 0.3 * g })] : null,
    on ? [s('circle', { r: 5, class: 'gl', fill: p ? `rgba(255,226,122,${0.25 + 0.75 * g})` : '#17332d' }), s('path', { d: 'M-5 0H-2.4L-1.2-2L0 0L1.2-2L2.4 0H5', class: p ? 'fl h' : 'fl' })] : s('path', { d: 'M-5-2.6V2.6M5-2.6V2.6', class: 'fl' }), on ? null : s('rect', { x: -4.6, y: -1.2, width: 9.2, height: 2.4, fill: '#17332d' }), pick ? s('circle', { r: 6.6, class: 'pick' }) : null, s('text', { y: -6.8, x: 7.4, class: 'nu' }, i + 1));
}
function draw(d) {
  const b = board(d), c = W[b.topo], r = solve(b), dead = r.blown, ok = b.sw && !dead, tapB = (i) => { if (d.mode === 'free') d.on[i] = !d.on[i]; else if (!d.run && b.on[i]) d.guess[i] = !d.guess[i]; else return; up(); };
  const el = s('svg', { viewBox: '0 0 120 70', class: 'bd', role: 'group', 'aria-label': `دايرة ${TOPO[b.topo]}` },
    c.w.map(([p]) => s('path', { d: p, class: 'w' })), ok ? c.w.map(([p, f]) => { const a = f(r); if (a < 1e-6) return null; const e = s('path', { d: p, class: 'el' }); e.style.setProperty('--t', Math.min(6, 0.42 / a) + 's'); return e; }) : null,
    b.short ? s('path', { d: 'M46 58V67H74V58', class: 'w sh' }) : null,
    s('path', { d: 'M46 58H74', class: 'bg' }), Array.from({ length: b.cells }, (_, i) => { const w = 28 / b.cells, x = 47 + i * w; return s('g', s('rect', { x, y: 54.4, width: w - 1.4, height: 7.2, rx: 0.8, fill: '#c98a3a' }), s('rect', { x: x - 0.9, y: 56.6, width: 1, height: 2.8, fill: '#e8dfc8' }), s('rect', { x: x + (w - 1.4) * 0.55, y: 54.4, width: (w - 1.4) * 0.45, height: 7.2, fill: '#23211c' })); }),
    s('g', { transform: 'translate(28 58)' }, s('rect', { x: -5, y: -2.4, width: 10, height: 4.8, rx: 1.2, class: 'fu' }), dead ? s('path', { d: 'M-5 0H-2L-1 1.4M1.4-1.2L2.4 0H5', class: 'fl' }) : s('path', { d: 'M-5 0H5', class: 'fl' }), s('text', { y: -4.4, class: 'nu m' }, 'فيوز')),
    s('path', { d: 'M74 58H80', class: 'w' }), s('g', { class: 'swi' + (d.mode === 'free' ? ' tap' : ''), role: d.mode === 'free' ? 'button' : 'img', tabindex: d.mode === 'free' ? 0 : null, 'aria-label': 'المفتاح ' + (b.sw ? 'مقفول' : 'مفتوح'), 'aria-pressed': d.mode === 'free' ? String(b.sw) : null, 'data-k': 'sw' }, s('rect', { x: 77, y: 48, width: 18, height: 17, fill: 'transparent' }), s('path', { d: 'M80 58H92', class: 'bg' }), s('path', { d: b.sw ? 'M80 58H92' : 'M80 58L90.5 51', class: 'w' }), s('circle', { cx: 80, cy: 58, r: 1.2, class: 'dt' }), s('circle', { cx: 92, cy: 58, r: 1.2, class: 'dt' })),
    [0, 1, 2].map((i) => bulb(d, c, i, r, d.mode === 'free' || (!d.run && b.on[i]))));
  const act = (k) => k === 'sw' ? (d.sw = !d.sw, up()) : tapB(+k[1]);
  el.querySelectorAll('.tap').forEach((g) => { const k = g.getAttribute('data-k'); g.addEventListener('click', () => act(k)); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(k); } }); }); return el;
}
function free(d) {
  const r = solve(d);
  return h('div.pan', h('section', h('h2', 'التوصيل'), seg('التوصيل', Object.entries(TOPO), d.topo, (v) => { d.topo = v; up(); }, 'tp'), h('label.sl', h('span', 'البطاريات ', h('b', `${num(d.cells)}، يعني ${num(d.cells * CELL, 1)} فولت`)), h('input', { type: 'range', min: 1, max: 4, value: d.cells, 'data-k': 'ce', oninput: (e) => { d.cells = +e.target.value; up(); } })), h('label.chk', h('input', { type: 'checkbox', checked: d.short, 'data-k': 'so', onchange: (e) => { d.short = e.target.checked; up(); if (d.short && d.sw) toast('الفيوز فصل', true); } }), 'وصّل سلك بين طرفين البطارية')),
    h('section', h('h2', 'العدّاد'), h('p.big', h('bdi', { dir: 'ltr' }, `${num(r.I, 2)} A`)), h('ul.mt', r.b.map((x, i) => h('li', h('span', 'لمبة ' + (i + 1)), h('i', { css: { '--w': Math.min(100, x.p / 2.4 * 100) + '%' } }), h('bdi', { dir: 'ltr' }, `${num(x.v, 1)} V`))))), h('section', h('h2', 'ليه كده؟'), h('p.why', { 'aria-live': 'polite' }, why(d)), h('p.mut', 'دوس على أي لمبة تشيلها، وعلى المفتاح تفتحه.')));
}
function quiz(d) {
  const b = board(d), done = d.marks.filter((x) => x !== undefined && x !== null).length, ok = d.marks[d.r], a = lit({ ...b, sw: true }), end = d.run && d.r === ROUNDS.length - 1;
  const next = () => { d.r = end ? 0 : d.r + 1; if (end) d.marks = []; d.guess = [false, false, false]; d.run = false; up(); };
  return h('div.pan', h('section', h('p.st', `دايرة ${num(d.r + 1)} من ${num(ROUNDS.length)}`), h('h2.qh', ROUNDS[d.r].t), d.run ? null : h('p', 'دوس على كل لمبة شايف إنها هتنور. لو مفيش ولا واحدة، شغّل على طول.'), d.run ? btn(end ? 'العب من الأول' : 'الدايرة اللي بعدها', next, { c: 'p', k: 'nx' }) : btn('شغّل الدايرة', () => { judge(d); up(); }, { c: 'p', k: 'go', i: 'bolt' })),
    h('section', { 'aria-live': 'polite' }, d.run ? [h('p.vd', { class: ok ? 'yes' : 'no' }, ic(ok ? 'check' : 'x'), ok ? 'توقعك صح' : a.some(Boolean) ? `اللي نوّر: ${a.map((x, i) => x ? i + 1 : 0).filter(Boolean).join(' و ')}` : 'ولا لمبة نوّرت'), h('p.why', why({ ...b, sw: true }))] : null),
    h('section', h('h2', `صح في ${num(d.marks.filter(Boolean).length)} من ${num(done)}`), h('ol.dots', ROUNDS.map((_, i) => h('li', { class: d.marks[i] === true ? 'yes' : d.marks[i] === false ? 'no' : '' }, num(i + 1), h('span.vh', d.marks[i] === true ? 'صح' : d.marks[i] === false ? 'غلط' : 'لسه'))))));
}
go = mount(document.getElementById('app'), () => { const d = st.d; return [demoBar(() => { st.reset(); up(); toast('رجعنا للأول'); }, 'تجربة للشرح، ومفيش أي بيانات بتتبعت.'), h('main', { id: 'main' }, h('header.wrap.hd', h('h1', d.mode === 'free' ? 'شيل لمبة، وشوف مين يطفي' : 'مين هينوّر؟'), seg('الطريقة', [['free', 'جرّب بإيدك'], ['quiz', 'توقّع الأول']], d.mode, (v) => { d.mode = v; up(); }, 'md')), h('div.bw', draw(d)), h('div.wrap', d.mode === 'free' ? free(d) : quiz(d), h('p.foot', `كل لمبة 15 أوم، والأسلاك من غير مقاومة. في الحقيقة مقاومة اللمبة بتزيد لما تسخن.`)))]; });
