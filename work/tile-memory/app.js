import { h, store, mount, demoBar, num, pl, btn, seg } from '../_kit/kit.js';
import { SIZE, deal, flip, clear, done, seed } from './logic.js';
const st = store('tiles', seed); let go, tm = 0; clear(st.d); const up = () => { st.save(); go(); };
const NAME = ['نجمة تمن', 'وردة', 'شمس', 'مشربية', 'نجمة ست', 'زهرة', 'ضفيرة', 'خاتم', 'ورقة', 'درع', 'نجمة اتناشر', 'شبكة'];
const tile = (k) => h('img', { src: `t${k}.webp`, alt: '', width: 340, height: 340, draggable: false }); Array.from({ length: 12 }, (_, i) => { new Image().src = `t${i}.webp`; });
const again = () => { clearTimeout(tm); deal(st.d, Date.now() % 1e9); up(); };
function tap(i) { const r = flip(st.d, i); if (!r) return; up(); if (r === 'miss') { clearTimeout(tm); tm = setTimeout(() => { clear(st.d); up(); }, 850); } }
go = mount(document.getElementById('app'), () => {
  const d = st.d, [c, r] = SIZE[d.sz], fin = done(d);
  return [demoBar(() => { st.reset(); up(); }, 'أحسن نتيجة محفوظة على جهازك بس.'), h('main.wrap', { id: 'main' }, h('header', h('div', h('h1', { 'aria-live': 'polite' }, fin ? 'الحيطة كملت' : `فاضل ${pl((d.t.length - d.got.length) / 2, ['زوج', 'زوجين', 'أزواج'])}`), h('p', `${num(d.n)} محاولة${d.best[d.sz] ? `، وأحسن نتيجة ${num(d.best[d.sz])}` : ''}`)), h('div.row', seg('الحجم', Object.entries(SIZE).map(([k, v]) => [k, v[2]]), d.sz, (v) => { d.sz = v; again(); }, 'sz'), btn('وزّع تاني', again, { c: fin ? 'p' : '', k: 'new', i: 'reset' }))),
    h('div.bd', { class: 'z' + d.sz, css: { '--c': c, '--r': r } }, d.t.map((k, i) => { const on = d.open.includes(i) || d.got.includes(i); return h('button', { type: 'button', class: on ? d.got.includes(i) ? 'on got' : 'on' : '', 'data-k': 't' + i, 'aria-label': `بلاطة ${i + 1}: ${on ? NAME[k] : 'مقلوبة'}`, onclick: () => tap(i) }, on ? tile(k) : h('i')); })))];
});
