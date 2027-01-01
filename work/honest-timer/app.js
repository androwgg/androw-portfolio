import { h, ic, store, mount, demoBar, num, pl } from '../_kit/kit.js';
import { seed, phase, parts, honest } from './logic.js';
const st = store('honest-timer', seed), d = () => st.d, up = () => { st.save(); go(); }; let go;
const TXT = { before: ['العرض لسه مبدأش', 'هيبدأ بعد'], on: ['العرض شغال', 'باقي'], last: ['آخر ساعات', 'باقي'], over: ['العرض خلص', 'وخلص بجد'], sold: ['الكمية خلصت', 'قبل الوقت'] };
const two = (n) => String(n).padStart(2, '0'), sl = (k, t, a, b, s, f = num) => h('label.sl', h('span', t, h('b.n', f(d()[k]))), h('input', { type: 'range', min: a, max: b, step: s, value: d()[k], 'data-k': k, oninput: (e) => { d()[k] = +e.target.value; up(); } }));
go = mount(document.getElementById('app'), () => {
  const p = phase(d()), [a, b] = TXT[p.p], P = parts(p.l), L = honest(d()), live = p.p === 'on' || p.p === 'last', end = Math.max(1, d().hours);
  return [demoBar(() => { st.reset(); up(); }), h('main', { id: 'main', class: p.p }, h('section.bn', { 'aria-live': 'off' }, h('h1.st', a), h('div.ck', { role: 'timer', 'aria-label': `${P[0]} يوم و${P[1]} ساعة و${P[2]} دقيقة` }, [['يوم', P[0]], ['ساعة', P[1]], ['دقيقة', P[2]]].map(([t, v]) => h('span', h('b.n', two(v)), h('small', t)))),
      h('div.pc', h('span', b), h('strong.n', num(p.price)), h('span', 'جنيه'), live ? h('s.n', num(d().was)) : null, live ? h('em', `فاضل ${pl(d().left, ['قطعة', 'قطعتين', 'قطع'], true)}`) : null)),
    h('section.tl', h('label', { for: 'at' }, 'اسحب الوقت لحد بعد ما العرض يخلص'), h('div.tr', { css: { '--a': (24 / (end + 48) * 100) + '%', '--b': ((end + 24) / (end + 48) * 100) + '%' } }, h('input', { id: 'at', type: 'range', min: -24, max: end + 24, step: .25, value: d().at, 'data-k': 'at', oninput: (e) => { d().at = +e.target.value; up(); } })), h('div.tk', h('span', 'قبل'), h('span', 'العرض'), h('span', 'بعد'))),
    h('section.st2', h('div', h('h2', 'إعدادات العرض'), sl('was', 'السعر الأصلي', 100, 3000, 10), sl('now', 'سعر العرض', 50, 3000, 10), sl('hours', 'مدة العرض بالساعات', 6, 480, 6), sl('left', 'القطع الموجودة', 0, 60, 1)),
      h('div', h('h2', 'عملت نفس العرض قبل كده؟'), h('div.pw', ['الأسبوع اللي فات', 'من أسبوعين', 'من 3 أسابيع'].map((t, i) => h('label.chk', h('input', { type: 'checkbox', checked: !!d().past[i], 'data-k': 'w' + i, onchange: (e) => { d().past[i] = +e.target.checked; up(); } }), t))), h('ul.hn', { role: 'status' }, L.length ? L.map((x) => h('li', ic('alert'), x)) : h('li.ok2', ic('check'), 'العرض ده صادق: له نهاية، والسعر هيرجع لوحده.')))))];
});
