import { h, ic, store, mount, demoBar, btn } from '../_kit/kit.js';
import { seed, ROLE, ASK, done, full, score, rank, rate, save } from './logic.js';
const st = store('hire-board', seed), d = () => st.d, up = () => { st.save(); go(); }; let go;
const V = ['لأ', 'شوية', 'كويس', 'ممتاز'];
go = mount(document.getElementById('app'), () => {
  const D = d(), i = D.i, p = D.P[i], ok = done(D, i), s = D.S[i] || {}, R = rank(D), B = (t, w) => ok ? h('span.op', t) : h('span.bk', { css: { '--w': w + 'em' }, role: 'img', 'aria-label': 'متغطي' });
  return [demoBar(() => { st.reset(); up(); }), h('main', { id: 'main' }, h('nav', { 'aria-label': 'المتقدمين' }, D.P.map((q, j) => h('button', { type: 'button', 'aria-pressed': String(j === i), 'data-k': 'p' + j, onclick: () => { D.i = j; up(); } }, h('b.n', j + 1), h('span', done(D, j) ? `${q.n} ${score(D.S[j])}%` : 'لسه متراجعش')))),
    h('article', { class: ok ? 'ok' : '' }, h('p.rl', `تقديم على: ${ROLE}`), h('h1', ok ? p.n : ['متقدم رقم ', h('span.n', i + 1)]), h('p.mt', 'الاسم ', B(p.n, 5), ' السن ', B(p.a, 2), ' السكن ', B(p.from, 4)), h('h2', 'العميل بيقول التكييف بيفصل بعد دقيقتين. تعمل إيه؟'), h('p.an', p.q), h('h2', 'قبل ما تفتح الوحدة؟'), h('p.an', p.w), h('h2', 'هتقول للعميل إيه؟'), h('p.an', p.t), h('p.mt', `خبرة ${p.y} سنين`.replace('2 سنين', 'سنتين').replace('12 سنين', '12 سنة'))),
    h('aside', h('h2', ok ? 'الدرجة اتسجلت' : 'الدرجة على الكلام اللي قدامك'), Object.entries(ASK).map(([k, [t, w]]) => h('fieldset', h('legend', t, h('small', `وزنها ${w}`)), h('div.rt', V.map((x, v) => h('button', { type: 'button', disabled: ok, 'aria-pressed': String(s[k] === v + 1), 'data-k': k + v, onclick: () => { rate(D, i, k, v + 1); up(); } }, x))))),
      ok ? h('p.sc', h('b.n', score(s) + '%')) : btn('سجّل وشيل الغطا', () => { save(D, i); up(); }, { c: 'p w', i: 'eye', k: 'sv', off: !full(D, i) }), ok && D.next !== undefined && !done(D, D.next) ? btn('اللي بعده', () => { D.i = D.next; up(); }, { c: 'p w', k: 'nx' }) : null,
      R.length > 1 ? [h('h2', 'الترتيب لحد دلوقتي'), h('ol', R.map((q) => h('li', h('span', q.n), h('i', { css: { '--w': q.s + '%' } }), h('b.n', q.s))))] : h('p.mut', 'الترتيب بيظهر بعد ما تراجع اتنين على الأقل.')))];
});
