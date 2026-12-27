import { h, s, ic, store, mount, demoBar, num, egp, pl, toast, btn, modal } from '../_kit/kit.js';
import { month, pot, who, taker, paid, inBox, left, over, pay, handOver, swap, given, got, seed } from './logic.js';
const st = store('gameya', seed); let go; const up = () => { st.save(); go(); };
// banknote rosette in the middle, one seat per member around it
function wheel(d) {
  const n = d.m.length, k = inBox(d) / pot(d), R = 41, C = 2 * Math.PI * 25.5;
  return h('div.wh', s('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' }, Array.from({ length: 24 }, (_, i) => s('ellipse', { cx: 50, cy: 50, rx: 23.4, ry: 8.6, class: 'ro', transform: `rotate(${i * 7.5} 50 50)` })), s('circle', { cx: 50, cy: 50, r: 25.5, class: 'tr' }), s('circle', { cx: 50, cy: 50, r: 25.5, class: 'fl', 'stroke-dasharray': `${C * k} ${C}`, transform: 'rotate(-90 50 50)' })),
    h('div.mid', over(d) ? [h('b', 'خلصت'), h('span', 'كل واحد قبض دوره')] : [h('span', `دور ${month(d, d.now)}`), h('b', taker(d).n), h('strong', egp(pot(d)))]),
    h('ol', d.order.map((id, i) => { const x = who(d, id), a = -Math.PI / 2 + i / n * 2 * Math.PI, ok = !over(d) && paid(d, id); return h('li', { class: (i < d.now ? 'done' : i === d.now ? 'cur' : '') + (ok ? ' pd' : ''), css: { '--x': 50 + Math.cos(a) * R + '%', '--y': 50 + Math.sin(a) * R + '%' } }, h('button', { type: 'button', 'data-k': 'w' + id, 'aria-label': `${x.n}، دور ${month(d, i)}${i < d.now ? '، قبض' : ''}${ok ? '، دفع الشهر ده' : ''}`, onclick: () => card(d, x) }, h('b', num(i + 1)), h('span', x.n), h('small', month(d, i)))); })));
}
function card(d, x) {
  const i = d.order.indexOf(x.id), ahead = d.order.slice(d.now).filter((y) => y !== x.id); let to = ahead[0];
  modal(x.n, (close) => h('div.stack', h('dl.dl', [['دوره', `${num(i + 1)}، ${month(d, i)}`], ['دفع لحد دلوقتي', egp(given(d, x.id))], ['قبض', got(d, x.id) ? egp(got(d, x.id)) : 'لسه'], ['باقي عليه', egp(d.share * d.m.length - given(d, x.id))]].map(([a, b]) => h('div', h('dt', a), h('dd', b)))),
    i >= d.now && ahead.length ? [h('label.field', h('span', 'يبدّل دوره مع'), h('select', { onchange: (e) => { to = +e.target.value; } }, ahead.map((y) => h('option', { value: y }, `${who(d, y).n}، ${month(d, d.order.indexOf(y))}`)))), btn('بدّل الدور', () => { const e = swap(d, x.id, to); if (e) return toast(e, true); close(); up(); toast('الدورين اتبدّلوا'); }, { c: 'p', i: 'swap' })] : h('p.mut', 'قبض دوره خلاص، فمينفعش يتبدّل.')));
}
go = mount(document.getElementById('app'), () => {
  const d = st.d, l = over(d) ? [] : left(d);
  return [demoBar(() => { st.reset(); up(); toast('رجعنا للشهر الرابع'); }), h('main.wrap', { id: 'main' }, h('section', { 'aria-label': 'دايرة الجمعية' }, h('h1', 'جمعية العمارة'), h('p.sub', `${pl(d.m.length, ['واحد', 'اتنين', 'أفراد'])}، ${egp(d.share)} في الشهر`), wheel(d)),
    h('section.side', over(d) ? h('div.stack', h('h2', 'الجمعية خلصت بالسلامة'), h('p', 'كل واحد دفع زي ما قبض.'), btn('ابدأ من الأول', () => { st.reset(); up(); }, { c: 'p', k: 'again' })) : [h('div.box', h('h2', { 'aria-live': 'polite' }, l.length ? `ناقص ${egp(l.length * d.share)}` : 'المبلغ كامل'), h('p', l.length ? `اتجمع ${egp(inBox(d))} من ${egp(pot(d))}` : `سلّمه لـ${taker(d).n}`), btn(`سلّم ${taker(d).n}`, () => { const n = taker(d).n, e = handOver(d); if (e) return toast(e, true); up(); toast(`${n} قبض ${egp(pot(d))}`); }, { c: 'p', k: 'hand', off: !!l.length })),
      h('ul.ls', { 'aria-label': 'دفع الشهر ده' }, d.m.map((x) => { const p = paid(d, x.id); return h('li', { class: p ? 'y' : '' }, h('button', { type: 'button', 'aria-pressed': String(p), 'data-k': 'p' + x.id, onclick: () => { pay(d, x.id); up(); } }, h('i', p ? ic('check') : null), h('span', x.n), h('small', p ? 'دفع' : 'لسه'))); })),
      l.length ? btn('انسخ رسالة تذكير', async () => { const t = `تذكير بجمعية ${month(d, d.now)}: القسط ${egp(d.share)}، ودور ${taker(d).n}. فاضل: ${l.map((x) => x.n).join('، ')}.`; try { await navigator.clipboard.writeText(t); toast('الرسالة اتنسخت، الصقها في الجروب'); } catch { modal('انسخ الرسالة', () => h('p', t)); } }, { i: 'copy', k: 'cp' }) : null]))];
});
