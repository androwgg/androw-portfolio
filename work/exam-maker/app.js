import { h, ic, store, mount, demoBar, num, pl, toast, btn, seg } from '../_kit/kit.js';
import * as L from './logic.js';
const st = store('exam', L.seed); let go; const up = () => { st.save(); go(); }, V = ['أ', 'ب', 'ج', 'د'];
const Q = ['سؤال', 'سؤالين', 'أسئلة'];
const fresh = (d) => { if (d.papers.length || d.cur.a.length) { d.papers = []; d.cur = { n: '', a: [] }; toast('الأسئلة اتغيرت، فالورق المتصحح اتشال'); } };
function paper(d, qs, vs) {
  const ver = vs[d.at];
  return h('article.pp', { 'aria-label': 'ورقة نموذج ' + V[d.at] }, h('header', h('div', h('b', d.title || 'امتحان'), h('span', `${pl(qs.length, Q)}، درجة لكل سؤال`)), h('div.vr', h('small', 'نموذج'), h('strong', V[d.at]))), h('p.nm', 'الاسم: ', h('i'), ' الفصل: ', h('i.s')),
    h('ol', ver.map((x) => h('li', h('p', qs[x.i].q), h('ol.op', { class: Math.max(...qs[x.i].o.map((o) => o.length)) > 24 ? 'long' : '' }, x.o.map((j, p) => h('li', h('b', L.AB[p]), h('span', qs[x.i].o[j]))))))));
}
function bubbles(d, qs, ver, ans, set, k) {
  return h('ol.bb', ver.map((x, i) => h('li', h('span.n', num(i + 1)), h('div', { role: 'group', 'aria-label': 'سؤال ' + (i + 1) }, x.o.map((_, p) => h('button', { type: 'button', class: k ? (p === k[i] ? 'key' : ans[i] === p ? 'no' : '') : '', 'aria-pressed': String(ans[i] === p), disabled: !set, 'data-k': `b${i}-${p}`, onclick: () => set(i, p) }, L.AB[p]))))));
}
function mark(d, qs, vs) {
  const ver = vs[d.at], k = L.key(qs, ver), c = d.cur, n = ver.filter((_, i) => c.a[i] === 0 || c.a[i] > 0).length, hard = L.hard(d, qs);
  const save = () => { if (!c.n.trim()) return toast('اكتب اسم الطالب', true); if (n < ver.length && !c.sure) { c.sure = true; st.save(); return toast(`فاضل ${pl(ver.length - n, Q)} من غير إجابة. لو الطالب سايبهم، دوس تاني.`, true); } fin(); };
  const fin = () => { d.papers.unshift({ n: c.n.trim(), v: d.at, a: ver.map((_, i) => c.a[i] ?? -1) }); toast(`${c.n.trim()}: ${num(L.score(qs, ver, d.papers[0].a))} من ${num(ver.length)}`); d.cur = { n: '', a: [] }; up(); };
  return h('div.mk', h('section', h('h2', 'علّم اللي الطالب علّمه، نموذج ' + V[d.at]), h('label.field', h('span', 'اسم الطالب'), h('input', { type: 'text', maxlength: 30, value: c.n, 'data-k': 'st', oninput: (e) => { c.n = e.target.value; st.save(); } })), bubbles(d, qs, ver, c.a, (i, p) => { c.a[i] = c.a[i] === p ? undefined : p; c.sure = false; up(); }), btn('صحّح واحفظ', save, { c: 'p', k: 'sv', i: 'check' })),
    h('section', h('h2', d.papers.length ? `اتصحح ${pl(d.papers.length, ['ورقة', 'ورقتين', 'ورقات'], 1)}` : 'لسه مفيش ورق متصحح'), h('ul.rs', d.papers.map((p, i) => h('li', h('b', p.n), h('span', 'نموذج ' + V[p.v]), h('strong', `${num(L.score(qs, vs[p.v] || [], p.a))} / ${num(qs.length)}`), h('button.icb', { type: 'button', 'aria-label': 'امسح ورقة ' + p.n, 'data-k': 'x' + i, onclick: () => { d.papers.splice(i, 1); up(); } }, ic('trash'))))),
      hard.length ? [h('h2.h2b', 'أكتر سؤال وقعوا فيه'), h('ol.hd2', hard.slice(0, 3).map((x) => h('li', h('span', qs[x.i].q), h('b', `${num(x.n)} من ${num(d.papers.length)}`), h('i', { css: { width: x.n / d.papers.length * 100 + '%' } })))), h('p.mut', 'السؤال بيتحسب مرة واحدة مهما كان مكانه في كل نموذج.')] : null));
}
go = mount(document.getElementById('app'), () => {
  const d = st.d, { qs, er } = L.parse(d.text), vs = L.versions(d, qs); d.at = Math.min(d.at, d.n - 1); const c = [0, 0, 0, 0, 0]; if (qs.length) L.key(qs, vs[d.at]).forEach((x) => c[x]++);
  const near = d.at && qs.length ? L.same(qs, vs[0], vs[d.at]) : 0;
  return [demoBar(() => { st.reset(); up(); toast('رجعنا للامتحان الأصلي'); }, 'الأسئلة بتفضل على جهازك، ومفيش حاجة بتتبعت.'), h('main.wrap', { id: 'main' }, h('header.tp', h('h1', 'امتحان واحد، ونماذج مختلفة'), h('div.row', seg('عدد النماذج', [[2, '2'], [3, '3'], [4, '4']], d.n, (v) => { const cut = d.papers.some((p) => p.v >= v); d.n = v; if (cut) d.papers = d.papers.filter((p) => p.v < v); up(); }, 'n'), btn('لخبط تاني', () => { fresh(d); d.seed = (d.seed * 7 + 3) % 9973; up(); }, { i: 'reset', k: 'mx' }), btn('اطبع النموذج', () => { d.tab = 'paper'; up(); setTimeout(() => print(), 80); }, { c: 'p', i: 'print', k: 'pr', off: !qs.length }))),
    h('div.gr', h('section.src', h('label.field', h('span', 'عنوان الامتحان'), h('input', { type: 'text', maxlength: 50, value: d.title, 'data-k': 'ti', oninput: (e) => { d.title = e.target.value; up(); } })), h('label.field', h('span', 'الأسئلة، سطر فاضي بين كل سؤال و * قدام الصح'), h('textarea', { spellcheck: 'false', value: d.text, 'data-k': 'tx', 'data-scroll': 'tx', oninput: (e) => { fresh(d); d.text = e.target.value; up(); } })),
      h('div', { role: 'status' }, er.length ? h('ul.er', er.slice(0, 4).map((x) => h('li', ic('alert'), x))) : h('p.yes', ic('check'), `${pl(qs.length, Q)} جاهزين`))),
    h('section.out', h('div.tabs2', seg('النموذج', V.slice(0, d.n).map((x, i) => [i, x]), d.at, (v) => { d.at = v; d.cur = { n: d.cur.n, a: [] }; up(); }, 'v'), seg('العرض', [['paper', 'الورقة'], ['key', 'المفتاح'], ['mark', 'التصحيح']], d.tab, (v) => { d.tab = v; up(); }, 't')),
      !qs.length ? h('p.mut', 'اكتب سؤال واحد على الأقل والورقة هتظهر هنا.') : d.tab === 'paper' ? paper(d, qs, vs) : d.tab === 'key' ? h('div.ky', h('h2', 'مفتاح نموذج ' + V[d.at]), bubbles(d, qs, vs[d.at], [], null, L.key(qs, vs[d.at])), h('p', 'الصح متوزع: ', c.map((x, i) => x ? `${L.AB[i]} ${num(x)}` : null).filter(Boolean).join('، ')), h('p.mut', d.at ? near ? `${pl(near, Q)} في نفس المكان وبنفس الحرف زي نموذج أ.` : 'مفيش سؤال في نفس مكانه وبنفس الحرف زي نموذج أ.' : 'نموذج أ هو ترتيبك الأصلي.')) : mark(d, qs, vs))))];
});
