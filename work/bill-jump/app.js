import { h, s, store, mount, demoBar, num, egp, field } from '../_kit/kit.js';
import { seed, split, SAY, GEAR, hours, reading } from './logic.js';
const st = store('bill-jump', seed); let go; const up = () => { st.save(); go(); }, sg = (n) => h('bdi', { dir: 'ltr' }, `${n >= 0 ? '+' : '-'}${num(Math.abs(Math.round(n)))}`);
const L = { days: 'أيام زيادة', use: 'استهلاك', price: 'سعر الكيلو' }, C = { days: '#8fd0ff', use: '#ff7a59', price: '#ffe14d' };
function steps(a, b, r) {
  const H = 420, seq = ['days', 'use', 'price'], pts = [a.sum]; for (const k of seq) pts.push(pts.at(-1) + r[k]); const top = Math.max(...pts) * 1.12, y = (v) => H - 50 - v / top * (H - 90), W = 110, gap = 26, x = (i) => 820 - 20 - (i + 1) * W - i * (gap + 20);
  const col = (i, v0, v1, f, t, val) => { const hi = y(Math.max(v0, v1)), ht = Math.max(4, Math.abs(y(v0) - y(v1))); return s('g', null, s('rect', { x: x(i), y: hi, width: W, height: ht, fill: f }), s('text', { x: x(i) + W / 2, y: hi - 12, 'text-anchor': 'middle', class: 'v' }, val), s('text', { x: x(i) + W / 2, y: H - 18, 'text-anchor': 'middle', class: 'l' }, t)); };
  const q = (n) => '\u2066' + (n >= 0 ? '+' : '-') + num(Math.abs(Math.round(n))) + '\u2069';
  return s('svg', { viewBox: `0 0 820 ${H}`, class: 'st', role: 'img', 'aria-label': `من ${egp(a.sum)} لـ${egp(b.sum)}: أيام ${num(r.days)}، استهلاك ${num(r.use)}، سعر ${num(r.price)}` }, s('path', { d: `M0 ${H - 50}H820`, class: 'gr' }), col(0, 0, a.sum, '#cfd3e6', 'اللي فاتت', num(a.sum)), seq.map((k, i) => col(i + 1, pts[i], pts[i + 1], C[k], L[k], q(r[k]))), col(4, 0, b.sum, '#fff', 'الجديدة', num(b.sum)));
}
go = mount(document.getElementById('app'), () => {
  const d = st.d, r = split(d.a, d.b), rd = reading(d.br, d.mr), ex = r ? r.ub - r.ua : 0;
  const inp = (o, k, key, t) => field(t, h('input', { type: 'number', min: 0, inputmode: 'numeric', value: o[k], 'data-k': key, oninput: (e) => { o[k] = Math.min(1e7, Math.max(0, +e.target.value || 0)); up(); } }));
  return [demoBar(() => { st.reset(); up(); }, 'أرقام وهمية. اكتب أرقام فاتورتينك.'), h('main', { id: 'main' },
    h('section.nt', h('div.wrap.g', h('div.pp', [['a', 'الفاتورة اللي فاتت'], ['b', 'الفاتورة الجديدة']].map(([k, t]) => h('fieldset', { class: k }, h('legend', t), inp(d[k], 'sum', k + 's', 'المبلغ (ج.م)'), inp(d[k], 'kwh', k + 'k', 'الكيلووات'), inp(d[k], 'days', k + 'd', 'عدد الأيام')))),
      h('div.an', h('h1', { 'aria-live': 'polite' }, r ? (r.diff > 0 ? [`زادت ${egp(r.diff)}. أكتر سبب: `, h('em', SAY[r.top][0])] : 'الفاتورة مزادتش') : 'كمّل أرقام الفاتورتين'), r && r.diff > 0 ? h('p', SAY[r.top][1]) : null, r ? steps(d.a, d.b, r) : null))),
    h('section.wrap.lw', h('div', h('h2', 'الزيادة دي تساوي إيه في البيت؟'), r && ex > 0 ? [h('p', `استهلاكك زاد ${num(ex, 1)} كيلووات في اليوم. ده نفس تشغيل:`), h('ul.gr2', GEAR.map(([t, kw]) => h('li', h('span', t), h('div.bar', { css: { '--w': `${Math.min(100, hours(ex, kw) / 12 * 100)}%` } }, h('i')), h('b', `${num(hours(ex, kw), 1)} ساعة`))))] : h('p', 'استهلاكك في اليوم مزادش.')),
      h('div', h('h2', 'القراية صح؟'), h('p', 'قارن القراية المكتوبة في الفاتورة باللي على العداد دلوقتي.'), h('div.in', inp(d, 'br', 'br', 'في الفاتورة'), inp(d, 'mr', 'mr', 'على العداد')), h('p.rs', rd === null ? 'اكتب القرايتين.' : rd > 0 ? [h('b', `الفاتورة سابقة العداد بـ${num(rd)} كيلووات. `), 'كده القراية تقديرية أو غلط. صوّر العداد وقدّم شكوى.'] : [h('b', 'طبيعي. '), 'العداد لازم يكون أعلى من الفاتورة لأنك استهلكت بعدها.']))),
    h('p.wrap.ft', 'قدرة الأجهزة أرقام تقريبية، والرقم المظبوط مكتوب على ورقة الجهاز. الكهربا والغاز والوقود زادوا 22.8% في سنة لحد أكتوبر 2026 (بيانات الجهاز المركزي للإحصاء، نقلًا عن زاوية ثالثة).'))];
});
