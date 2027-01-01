import { h, s, store, mount, demoBar, num, t12 } from '../_kit/kit.js';
import { seed, day, need, supply } from './logic.js';
const st = store('tank-level', seed), d = () => st.d, up = () => { st.save(); go(); }; let go;
const ck = (x) => t12(`${String(Math.floor(x) % 24).padStart(2, '0')}:${String(Math.round(x % 1 * 60)).padStart(2, '0')}`);
const R = (k, t, a, b, q, f = num) => h('label.sl', h('span', t, h('b.n', f(d()[k]))), h('input', { type: 'range', min: a, max: b, step: q, value: d()[k], 'data-k': k, oninput: (e) => { d()[k] = +e.target.value; up(); } }));
go = mount(document.getElementById('app'), () => {
  const r = day(d()), x = r.S[Math.min(143, Math.round(d().at * 6))], p = x.l / d().cap, y = 470 - 360 * p, n = r.short ? need(d()) : null;
  return [demoBar(() => { st.reset(); up(); }, 'استهلاك الفرد تقديري، والحساس هنا محاكاة.'), h('main', { id: 'main' },
    h('section.tk', s('svg', { viewBox: '0 0 560 620', role: 'img', 'aria-label': `الخزان فيه ${Math.round(p * 100)}%` },
      s('path', { d: 'M90 110c0-40 380-40 380 0v360c0 40-380 40-380 0z', class: 'bo' }), s('clipPath', { id: 'c' }, s('path', { d: 'M102 112c0-30 356-30 356 0v356c0 32-356 32-356 0z' })),
      s('g', { 'clip-path': 'url(#c)' }, s('path', { class: 'wa', d: `M-140 ${y}q70-16 140 0t140 0 140 0 140 0 140 0 140 0V640H-140z` }), s('path', { class: 'wb', d: `M-140 ${y + 9}q70 14 140 0t140 0 140 0 140 0 140 0 140 0V640H-140z` })),
      [25, 50, 75].map((q) => s('g', { class: 'tc' }, s('path', { d: `M458 ${470 - 3.6 * q}h-26` }))), s('path', { class: 'pi', d: 'M90 520v60M470 180h46v400' }), s('rect', { x: 496, y: 560, width: 40, height: 44, rx: 6, class: x.on ? 'mo on' : 'mo' }), s('path', { class: 'pi', d: 'M60 606h460' })),
      h('div.rd', h('strong.n', `${Math.round(p * 100)}%`), h('span', `${num(x.l)} لتر، ${ck(d().at)}`), h('span', { class: x.w ? 'ok3' : 'no3' }, x.w ? (x.on ? 'الموتور شغال' : 'مية الحكومة موجودة') : 'المية قاطعة'))),
    h('section.ct', h('h1', { 'aria-live': 'polite' }, r.short > 1 ? `الخزان هيفضى ${ck(r.empty)}` : 'المية هتكفي طول اليوم'), h('p.mt', r.short > 1 ? [`هيبقى ناقصك ${num(r.short)} لتر. `, n ? `محتاج خزان ${num(n)} لتر، أو قلل الاستهلاك.` : 'حتى أكبر خزان مش هيكفي.'] : `أقل منسوب ${num(r.low.l)} لتر الساعة ${ck(r.low.h)}.`),
      h('div.gr', s('svg', { viewBox: '0 0 144 60', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, r.S.map((q, i) => q.w ? null : s('rect', { x: i, y: 0, width: 1.05, height: 60, class: 'cut' })), s('path', { class: 'ar', d: `M0 60${r.S.map((q, i) => `L${i} ${60 - q.l / d().cap * 58}`).join('')}L143 60z` }), s('path', { class: 'cu', d: `M${d().at * 6} 0v60` })), h('label', h('span.vh', 'الساعة'), h('input', { type: 'range', min: 0, max: 23.5, step: .5, value: d().at, dir: 'ltr', 'data-k': 'at', 'aria-valuetext': ck(d().at), oninput: (e) => { d().at = +e.target.value; up(); } })), h('p.sm', { dir: 'ltr' }, h('span', '12 ص'), h('span', '12 ظ'), h('span', '12 ص'))),
      h('label.chk', h('input', { type: 'checkbox', checked: d().auto, 'data-k': 'au', onchange: (e) => { d().auto = e.target.checked; up(); } }), 'الموتور يشتغل لوحده، ويملا قبل معاد القطع'),
      h('div.sg2', R('people', 'عدد الأفراد', 1, 14, 1), R('cap', 'حجم الخزان', 250, 4000, 250), R('offFrom', 'المية بتقطع من', 0, 23, 1, ck), R('offFor', 'بتقطع كام ساعة', 0, 20, 1), R('each', 'لتر للفرد في اليوم', 60, 300, 10), R('low', 'يشتغل لما المنسوب يبقى %', 10, 80, 5))))];
});
