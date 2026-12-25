import { h, ic, store, mount, toast, btn, demoBar, num, egp, pl, t12 } from '../_kit/kit.js';
import { CAP, seed, L, left, eta, book, tick, hm } from './logic.js';
const st = store('bus', seed), ST = ['كرسي', 'كرسيين', 'كراسي'], MN = ['دقيقة', 'دقيقتين', 'دقايق']; let go, sel = 'mal', my = [], tk = null;
const up = () => { st.save(); go(); }, taken = () => L(st.d, sel).cars[0].t, pick = (id) => { sel = id; my = []; tk = null; go(); };
const pay = () => { const l = L(st.d, sel), r = book(st.d, sel, my); if (r.er) { my = my.filter((x) => !taken().includes(x)); toast(r.er, true); return go(); } tk = { to: l.to, car: r.car, seats: my, sum: r.sum, bay: l.bay, full: r.full }; my = []; up(); };
const pass = (m) => { const g = tick(st.d, m); my = my.filter((x) => !taken().includes(x)); toast(g.length ? 'طلعت: ' + g.join('، ') : 'لسه محدش كمّل'); up(); };
const line = (l) => { const f = left(l); return h('li', h('button.ln', { type: 'button', 'data-k': 'l' + l.id, 'aria-pressed': String(l.id === sel), class: f <= 3 ? 'soon' : '', onclick: () => pick(l.id) }, h('b.bay', num(l.bay)), h('strong', l.to), h('span.fill', { 'aria-hidden': 'true' }, Array.from({ length: CAP }, (_, i) => h('i', { class: i < CAP - f ? 'on' : '' }))), h('span.lf', `فاضل ${pl(f, ST)}`), h('span.et', `تطلع بعد حوالي ${pl(eta(l), MN, 1)}`), h('span.fr', egp(l.fare)))); };
const seatB = (i) => { const t = taken().includes(i), m = my.includes(i); return h('button.st', { type: 'button', disabled: t, 'data-k': 's' + i, 'aria-pressed': String(m), 'aria-label': `كرسي ${i}${t ? '، محجوز' : ''}`, onclick: () => { my = m ? my.filter((x) => x !== i) : [...my, i]; tk = null; go(); } }, num(i)); };
function bus() {
  const l = L(st.d, sel);
  return h('section.kio', { 'aria-label': 'حجز كرسي' }, h('h2', 'اختار كرسيك ' + (l.to.startsWith('ال') ? 'لل' + l.to.slice(2) : 'لـ' + l.to)), h('p.mt', `عربية ${l.cars[0].n}، رصيف ${l.bay}. وراها ${pl(l.cars.length - 1, ['عربية', 'عربيتين', 'عربيات'], 1)} في الدور.`),
    h('div.van', h('div.frt', h('span.drv', 'السواق'), seatB(1), seatB(2)), h('div.rws', Array.from({ length: 12 }, (_, i) => seatB(i + 3)))),
    tk ? h('div.tkt', { role: 'status' }, h('b', `كرسي ${tk.seats.join(' و')}`), h('p', `${tk.to}، عربية ${tk.car}، رصيف ${tk.bay}`), h('p', tk.full ? 'كملت بيك، والعربية طالعة دلوقتي!' : 'استنى جنب الرصيف، الشاشة هتقولك لما تكمل.'), h('strong', egp(tk.sum)))
      : h('div.py', h('p', { 'aria-live': 'polite' }, my.length ? `${pl(my.length, ST)}: ${egp(my.length * l.fare)}` : 'دوس على كرسي فاضي.'), btn('احجز وادفع', pay, { c: 'p', i: 'card', off: !my.length, k: 'pay' })));
}
go = mount(document.getElementById('app'), () => { const d = st.d; return [demoBar(() => { st.reset(); pick('mal'); up(); toast('رجعنا للبيانات الأصلية'); }), h('main.wrap', { id: 'main' }, h('header.head', h('h1', 'العربية بتطلع لما تكمل'), h('p', 'اللوحة بتقولك أنهي عربية قربت، بدل ما تلف على السواقين.')),
  h('div.pos', h('section.brd', { 'aria-label': 'لوحة الموقف' }, h('div.top', h('h2', 'موقف المثال'), h('time', t12(hm(d.now)))), h('ul', d.lines.map(line)), h('p.log', ic('truck'), h('span', 'آخر عربيات طلعت: ', d.log.slice(0, 3).map((x) => `${x.to} ${t12(hm(x.at))}`).join('، ')))), bus()),
  h('div.sim', h('span', 'للتجربة: عدّي الوقت وشوف العربيات بتكمل.'), btn('عدّي 5 دقايق', () => pass(5), { i: 'clock', k: 'p5' })), h('p.foot', 'الخطوط والأسعار والأرقام أمثلة. الوقت محسوب من سرعة الركاب، مش ميعاد ثابت. والدفع هنا تمثيلي.'))]; });
