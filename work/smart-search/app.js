import { h, ic, store, mount, demoBar, egp, pl } from '../_kit/kit.js';
import { seed, find, TRY, P } from './logic.js';
const st = store('smart-search', seed), d = () => st.d, up = () => { st.save(); go(); }; let go;
const WHY = { same: 'لقيناها زي ما كتبتها', typo: 'صلّحنا الإملا لوحدنا', syn: 'نفس الحاجة باسم تاني', keys: 'الكيبورد كان إنجليزي' };
const strict = (q) => P.filter((p) => p.t.includes(q.trim())).length;
go = mount(document.getElementById('app'), () => {
  const q = d().q, r = find(q), n = q.trim() ? strict(q) : 0;
  return [demoBar(() => { st.reset(); up(); }), h('main', { id: 'main' }, h('div.bx', h('h1', h('label', { for: 'q' }, 'اكتب اسم المنتج زي ما تحب، حتى لو غلط')), h('div.in', ic('search'), h('input', { id: 'q', type: 'search', value: q, autocomplete: 'off', spellcheck: 'false', maxlength: 40, 'data-k': 'q', oninput: (e) => { d().q = e.target.value; up(); } })),
      h('div.tr', { role: 'group', 'aria-label': 'جرّب' }, TRY.map((t) => h('button', { type: 'button', 'data-k': 't' + t, 'aria-pressed': String(t === q), onclick: () => { d().q = t; up(); } }, h('bdi', t))))),
    h('div.vs', { 'aria-live': 'polite' }, h('p', h('b.n', n), h('span', 'نتيجة في البحث العادي')), h('p.me', h('b.n', r.L.length), h('span', r.how ? WHY[r.how] : 'نتيجة في البحث ده', r.read ? h('em', `قريناها: ${r.read}`) : null))),
    r.L.length ? h('ol.rs', r.L.map((p, i) => h('li', { class: i ? '' : 'top' }, h('span.ct', p.c), h('h2', p.t.split(' ').map((w, j) => [j ? ' ' : '', p.hit.has(j) ? h('mark', w) : w])), h('span.n', egp(p.p))))) : h('p.no', q.trim() ? 'مش عندنا، ومش هنعرض عليك حاجة ملهاش علاقة.' : `${pl(P.length, ['منتج', 'منتجين', 'منتجات'])} مستنيينك.`))];
});
