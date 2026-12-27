import { h, s, ic, store, mount, demoBar, num, toast, btn, dlong, t12 } from '../_kit/kit.js';
import { CITY, P, phase, jump, hijri, hms, seed, LEN } from './logic.js';
const st = store('mosque', seed); st.d.shift = 0; let go, seen = ''; const now = () => Date.now() + st.d.shift, up = () => { st.save(); go(); };
const hm = (m) => { const [a, b] = t12(`${Math.floor(m / 60) % 24}:${m % 60}`).split(' '); return [a, b]; };
const clock = (c) => { const [a, b] = hm(c.sec / 60 | 0); return [a, String(c.sec % 60).padStart(2, '0'), b]; };
// red and cream stone courses, like the old mosques; one arch per prayer
function arch(k, n, t, gap, on) {
  const c = []; for (let i = 0; i < 9; i++) c.push(s('path', { d: `M${50 + Math.cos(Math.PI * i / 9) * 50} ${50 - Math.sin(Math.PI * i / 9) * 50}A50 50 0 0 0 ${50 + Math.cos(Math.PI * (i + 1) / 9) * 50} ${50 - Math.sin(Math.PI * (i + 1) / 9) * 50}L${50 + Math.cos(Math.PI * (i + 1) / 9) * 36} ${50 - Math.sin(Math.PI * (i + 1) / 9) * 36}A36 36 0 0 1 ${50 + Math.cos(Math.PI * i / 9) * 36} ${50 - Math.sin(Math.PI * i / 9) * 36}z`, class: i % 2 ? 'b' : 'a' }));
  const [a, b] = hm(t);
  return h('li', { class: on ? 'on' : '' }, s('svg', { viewBox: '0 0 100 50', 'aria-hidden': 'true' }, s('path', { d: 'M14 50A36 36 0 0 1 86 50z', class: 'in' }), c), h('div.nb', h('h3', n), h('p.tm', h('b', a), h('small', b)), h('p.iq', gap === null ? '\u00a0' : `الإقامة بعد ${num(gap)}`)));
}
function wall(d) {
  const p = phase(d, now()), [a, sec, b] = clock(p.c), date = new Date(p.c.y, p.c.m - 1, p.c.d, 12); seen = p.s + p.k + p.c.d;
  if (p.s === 'pray') return h('section.wall.quiet', { 'aria-label': 'شاشة المسجد' }, h('p.q1', `صلاة ${p.n}`), h('p.q2', 'استووا واعتدلوا'), h('p.q3', 'من فضلك اقفل صوت الموبايل'), h('p.q4', { 'data-c': 'mini' }, `${a} ${b}`));
  return h('section.wall', { 'aria-label': 'شاشة المسجد' }, h('div.hdr', h('div', h('p.dt', dlong(date)), h('p.hj', hijri(now(), d.adj))), h('p.ck', h('b', { 'data-c': 'hm' }, a), h('span', h('i', { 'data-c': 'ss' }, sec), h('small', { 'data-c': 'ap' }, b)))),
    h('div.nx', { class: p.s }, h('span', p.s === 'iqama' ? `الإقامة لصلاة ${p.n} بعد` : `باقي على ${p.n === 'الجمعة' ? 'أذان الجمعة' : 'أذان ' + p.n}${p.tom ? ' بكرة' : ''}`), h('bdi', { dir: 'ltr', 'data-c': 'left' }, hms(p.left))),
    h('ol.ar', arch('fajr', 'الفجر', p.t.fajr, d.gap.fajr, p.k === 'fajr'), arch('rise', 'الشروق', p.t.rise, null, false), P.slice(1).map(([k, n]) => arch(k, k === 'dhuhr' && p.c.wd === 5 ? 'الجمعة' : n, p.t[k], d.gap[k], p.k === k))), d.msg.trim() ? h('p.msg', d.msg) : null);
}
const step = (k, n, v, lo, hi, on) => h('div.sp', h('span', n), h('button.icb', { type: 'button', 'aria-label': 'نقّص ' + n, disabled: v <= lo, 'data-k': k + '-', onclick: () => on(v - 1) }, ic('minus')), h('b', num(v)), h('button.icb', { type: 'button', 'aria-label': 'زوّد ' + n, disabled: v >= hi, 'data-k': k + '+', onclick: () => on(v + 1) }, ic('plus')));
const see = (w) => { st.d.shift = 0; st.d.shift = w ? jump(st.d, Date.now(), w) : 0; go(); document.querySelector('.wall').scrollIntoView({ block: 'nearest' }); };
go = mount(document.getElementById('app'), () => {
  const d = st.d;
  return [demoBar(() => { st.reset(); up(); toast('رجعنا للإعدادات الأصلية'); }, 'المواقيت محسوبة فلكيًا بزوايا هيئة المساحة المصرية.'), h('main', { id: 'main' }, h('h1.vh', 'شاشة مواقيت الصلاة'), wall(d),
    h('div.wrap.set', h('section', h('h2', 'شوف الشاشة في كل وقت'), h('div.row', btn('قبل الأذان', () => see('adhan'), { k: 'ja' }), btn('قرب الإقامة', () => see('iqama'), { k: 'ji' }), btn('وقت الصلاة', () => see('pray'), { k: 'jp' }), btn('دلوقتي', () => see(null), { k: 'jn', c: 'p' })), h('p.mut', `وقت الصلاة الشاشة بتسكت ${num(LEN)} دقيقة عشان متشغلش حد.`), btn('ملء الشاشة', () => { const w = document.querySelector('.wall'); w.requestFullscreen ? w.requestFullscreen().catch(() => toast('المتصفح رفض ملء الشاشة', true)) : toast('المتصفح ده مش بيدعم ملء الشاشة', true); }, { k: 'fs' })),
      h('section', h('h2', 'المدينة والإعلان'), h('label.field', h('span', 'المدينة'), h('select', { 'data-k': 'ct', onchange: (e) => { d.city = e.target.value; up(); } }, Object.entries(CITY).map(([k, [n]]) => h('option', { value: k, selected: k === d.city }, n)))), h('label.field', h('span', 'إعلان المسجد'), h('textarea', { maxlength: 140, value: d.msg, 'data-k': 'ms', oninput: (e) => { d.msg = e.target.value; up(); } })), step('hj', 'ظبط الهجري بالأيام', d.adj, -2, 2, (v) => { d.adj = v; up(); })),
      h('section', h('h2', 'الإقامة بعد الأذان بكام دقيقة'), P.map(([k, n]) => step(k, n, d.gap[k], 1, 45, (v) => { d.gap[k] = v; up(); })))), h('p.wrap.foot', 'قبل التركيب في مسجد حقيقي بنراجع المواقيت على التقويم الرسمي للمحافظة، والفرق بيبقى دقيقة أو اتنين.'))];
});
setInterval(() => {
  const p = phase(st.d, now()); if (p.s + p.k + p.c.d !== seen) return go(); const [a, sec, b] = clock(p.c), set = (k, v) => { const e = document.querySelector(`[data-c="${k}"]`); if (e && e.textContent !== v) e.textContent = v; };
  set('hm', a); set('ss', sec); set('ap', b); set('left', hms(p.left)); set('mini', `${a} ${b}`);
}, 250);
