import { h, s, store, mount, demoBar, num, egp, field, seg } from '../_kit/kit.js';
import { ITEMS, SAY, seed, judge, own } from './logic.js';
const st = store('real-deal', seed); let go; const up = () => { st.save(); go(); };
const pct = (n) => h('bdi', { dir: 'ltr' }, `${num(n)}%`);
function chart(p, r) {
  const all = [...p.days, p.now], top = Math.max(...all, p.was) * 1.08, W = 720, H = 300, x = (i) => 20 + i / p.days.length * (W - 90), y = (v) => H - 34 - v / top * (H - 60);
  let d = `M${x(0)} ${y(p.days[0])}`; p.days.forEach((v, i) => { d += `H${x(i)}V${y(v)}`; }); d += `H${x(p.days.length)}V${y(p.now)}h46`;
  const a = p.days.length - 30;
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ch', role: 'img', 'aria-label': `السعر قبل العرض بـ60 يوم. الأرخص في آخر 30 يوم ${egp(r.low)}، والسعر دلوقتي ${egp(p.now)}` },
    s('rect', { x: x(a), y: 10, width: x(p.days.length) - x(a), height: H - 44, class: 'zn' }), s('path', { d: `M20 ${y(r.low)}H${W - 20}`, class: 'lw' }), s('path', { d, class: 'pr' }), s('circle', { cx: x(p.days.length) + 46, cy: y(p.now), r: 9, class: 'nw' }));
}
go = mount(document.getElementById('app'), () => {
  const d = st.d, mine = d.id === 'own', p = mine ? own(d.own) : ITEMS.find((x) => x.id === d.id), r = p && judge(p), w = r && SAY[r.k], inp = (k, t) => field(t, h('input', { type: 'number', min: 1, inputmode: 'numeric', value: d.own[k], 'data-k': 'o' + k, oninput: (e) => { d.own[k] = Math.min(1e7, Math.max(0, +e.target.value || 0)); up(); } }));
  return [demoBar(() => { st.reset(); up(); }, 'منتجات وأسعار وهمية.'), h('main', { id: 'main', class: r?.k || '' }, h('div.wrap',
    h('div.pk', seg('المنتج', [...ITEMS.map((x) => [x.id, x.t]), ['own', 'حاجة شوفتها']], d.id, (v) => { d.id = v; up(); }, 'i')),
    mine ? h('div.own', inp('was', 'السعر المشطوب'), inp('now', 'سعر العرض'), inp('low', 'أرخص سعر شوفته قبل العرض')) : null,
    p ? h('div.g', h('div.st', h('div.lbl', h('span', 'المكتوب على العرض'), h('strong', pct(r.claim)), h('p', h('del', egp(p.was)), ' ', h('b', egp(p.now)))), h('div.tru', h('span', 'الخصم الحقيقي'), h('strong', r.real > 0 ? pct(r.real) : 'صفر'), h('p', r.real > 0 ? `أرخص من قبل العرض بـ${egp(r.save)}` : r.save === 0 ? 'نفس السعر القديم' : `أغلى من قبل العرض بـ${egp(-r.save)}`))),
      h('section', h('h1', w[0]), h('p.why', w[1], !mine && r.up ? ` زاد ${num(r.up)}% في الأيام اللي قبل العرض.` : ''), mine ? null : chart(p, r), mine ? null : h('ul.key', h('li.a', 'السعر كل يوم'), h('li.b', `أرخص سعر في آخر 30 يوم: ${egp(r.low)}`), h('li.c', 'سعر العرض')))) : h('p.why', 'اكتب التلات أسعار، وسعر العرض يكون أقل من المشطوب.'),
    h('p.ft', 'الحساب بيقارن بأرخص سعر في الـ30 يوم اللي قبل العرض، نفس فكرة قاعدة الاتحاد الأوروبي. وفي موسم الجمعة البيضا 2026 جهاز حماية المستهلك حذّر من الخصومات الوهمية، وأحال 1,043 محل و260 صفحة للنيابة بسبب عدم إعلان الأسعار (الأهرام أونلاين).')))];
});
