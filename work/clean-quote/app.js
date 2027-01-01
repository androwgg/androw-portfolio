import { h, s, ic, store, mount, demoBar, btn, field, toast, egp, num, duoTabs } from '../_kit/kit.js';
import { seed, quote, text, IT } from './logic.js';
const st = store('clean-quote', seed), d = () => st.d, up = () => { st.save(); go(); }; let go;
const add = (k, n) => { d().pick[k] = Math.max(0, Math.min(9, (d().pick[k] || 0) + n)); up(); };
const R = (x, y, w, H, c, r = 0) => s('rect', { x, y, width: w, height: H, rx: r, class: c }), P = (D, c) => s('path', { d: D, class: c });
const ART = { // every piece is drawn in place, so the room itself is the form
  win: () => [R(520, 70, 190, 190, 'w1'), R(534, 84, 76, 162, 'w2'), R(620, 84, 76, 162, 'w2')], curt: () => [P('M486 54h60c-4 90-20 150-46 220h-22z', 'c1'), P('M744 54h-60c4 90 20 150 46 220h22z', 'c1'), R(470, 44, 290, 12, 'c2', 6)],
  lamp: () => [P('M340 0v70', 'l0'), P('M290 120c0-60 100-60 100 0z', 'l1'), s('circle', { cx: 340, cy: 126, r: 13, class: 'l2' })], rug: () => [P('M150 420h520l70 90H80z', 'r1'), P('M190 434h440l46 62H144z', 'r2'), P('M330 465l80-22 80 22-80 22z', 'r1')],
  sofa: () => [R(110, 250, 330, 110, 's1', 26), R(90, 300, 54, 110, 's2', 20), R(406, 300, 54, 110, 's2', 20), R(140, 330, 270, 66, 's3', 14), P('M275 334v58', 's4')], arm: () => [R(560, 290, 150, 90, 'a1', 24), R(545, 325, 36, 80, 'a2', 14), R(690, 325, 36, 80, 'a2', 14), R(576, 344, 118, 50, 'a3', 12)] };
const ORD = ['win', 'curt', 'lamp', 'rug', 'sofa', 'arm'];
go = mount(document.getElementById('app'), () => {
  const q = quote(d());
  return [demoBar(() => { st.reset(); up(); }), h('main', { id: 'main' }, h('header', h('h1', 'دوس على اللي عايزه ينضف'), duoTabs('مين بيشوف', [['a', 'الزبون'], ['b', 'صاحب المكان']], d().view, (v) => { d().view = v; up(); })), h('div.duo', { 'data-v': d().view },
    h('section.pa', s('svg', { viewBox: '60 0 720 520', class: 'room', role: 'group', 'aria-label': 'أوضة، كل قطعة زرار' }, R(60, 0, 720, 410, 'wall'), R(60, 410, 720, 110, 'flo'),
      ORD.map((k) => { const n = d().pick[k] || 0, a = () => add(k, n ? -n : 1); return s('g', { class: 'it' + (n ? ' on' : ''), role: 'button', tabindex: 0, 'aria-pressed': String(!!n), 'aria-label': IT[k][0], 'data-k': 'i' + k, onclick: a, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); a(); } } }, ART[k]()); })),
      h('div.bill', q.n ? [h('ul', q.L.map((x) => h('li', h('span', x.t), h('span.qt', h('button', { type: 'button', 'aria-label': `قلل ${x.t}`, 'data-k': 'm' + x.k, onclick: () => add(x.k, -1) }, ic('minus')), h('b.n', x.n), h('button', { type: 'button', 'aria-label': `زوّد ${x.t}`, 'data-k': 'p' + x.k, onclick: () => add(x.k, 1) }, ic('plus'))), h('span.n', egp(x.sum))))),
        h('label.chk', h('input', { type: 'checkbox', checked: d().soon, 'data-k': 'soon', onchange: (e) => { d().soon = e.target.checked; up(); } }), 'عايزهم النهارده'),
        h('p.tot', { 'aria-live': 'polite' }, h('small', q.cut ? `بعد خصم ${egp(q.cut)}` : 'تقريبًا'), h('strong.n', `${num(q.lo)} - ${num(q.hi)}`), h('small', q.floor ? 'جنيه، ده أقل زيارة' : 'جنيه شامل الزيارة')), btn('ابعت الطلب', () => toast(text(d())), { c: 'p w', i: 'send', k: 'go' })] : h('p.empty', 'الأوضة نضيفة؟ دوس على أي قطعة.'))),
    h('section.pb', h('h2', 'أسعارك انت'), h('p', 'غيّر الرقم هنا، والزبون يشوفه فورًا.'), h('div.pr', Object.entries(IT).map(([k, [t]]) => field(t, h('input.n', { type: 'number', min: 0, max: 5000, step: 10, value: d().price[k], 'data-k': 'r' + k, oninput: (e) => { d().price[k] = Math.max(0, +e.target.value || 0); up(); } })))),
      [['visit', 'الزيارة', 1000], ['min', 'أقل فاتورة', 3000], ['off', 'خصم الكمية %', 50], ['offFrom', 'الخصم من كام قطعة', 20]].map(([k, t, m]) => h('label.sl', h('span', t, h('b.n', num(d()[k]))), h('input', { type: 'range', min: k === 'offFrom' ? 1 : 0, max: m, step: m > 100 ? 10 : 1, value: d()[k], 'data-k': k, oninput: (e) => { d()[k] = +e.target.value; up(); } }))))))];
});
