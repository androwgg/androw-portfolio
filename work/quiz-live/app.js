import { h, s, ic, store, mount, toast, btn, demoBar, duoTabs, num, pl } from '../_kit/kit.js';
import { Q, TIME, ME, MATES, seed, begin, second, answer, reveal, next, table, hardest } from './logic.js';
const st = store('quiz', seed); let go, view = 'a', timer = null; const up = () => { st.save(); go(); };
const run = () => { clearInterval(timer); timer = setInterval(() => { second(st.d); if (st.d.st !== 'ask') clearInterval(timer); up(); }, 1000); };
const start = () => { begin(st.d); run(); up(); }, on = () => { next(st.d); if (st.d.st === 'ask') run(); up(); }, cut = () => { clearInterval(timer); reveal(st.d); up(); }, zero = () => { clearInterval(timer); st.reset(); up(); };
const MARK = ['M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M20 4l-2 2M6 18l-2 2', 'M12 23V10M12 10C10 4 5 4 2 7c4-1 7 0 10 3zM12 10c2-6 7-6 10-3-4-1-7 0-10 3zM12 10C9 9 5 12 5 16c2-3 4-5 7-6zM12 10c3-1 7 2 7 6-2-3-4-5-7-6z', 'M2 12c5-7 12-7 16 0-4 7-11 7-16 0zM18 12l5-5v10zM7 11h.1', 'M2 16h20l-4 6H6zM12 16V2l8 11h-8M10 5v8H5z'], NAME = ['الشمس', 'النخلة', 'السمكة', 'المركب'];
const mark = (i) => s('svg', { viewBox: '0 0 24 24', class: 'mk', 'aria-hidden': 'true' }, s('path', { d: MARK[i] }));
const FOLK = [ME, ...MATES.map((m) => m[0])];
function screen() {
  const d = st.d, q = Q[d.i], show = d.st === 'show';
  if (d.st === 'lobby') return h('div.lobby', h('p', 'ادخل من موبايلك بالكود'), h('strong', { dir: 'ltr' }, '4 1 7 2'), h('ul.folk', FOLK.map((n) => h('li', n))), btn('ابدأ السباق', start, { c: 'p xl', i: 'bolt', k: 'go' }));
  if (d.st === 'end') { const t = table(d), x = hardest(d); return h('div.fin', h('h2', 'مين كسب؟'), h('ol.pod', [1, 0, 2].map((i) => h('li', { class: 'p' + (i + 1) }, h('b', t[i].n), h('span.n', num(t[i].p)), h('i', num(i + 1))))), h('ol.rest', { start: 4 }, t.slice(3).map((x, i) => h('li', h('span', `${i + 4}. ${x.n}`), h('b.n', num(x.p))))), x ? h('div.again', ic('alert'), h('p', h('b', 'محتاج يتشرح تاني: '), `"${x.q.q}" ${pl(x.n, ['طالب', 'طالبين', 'طلاب'])} من ${FOLK.length} غلطوا فيه.`)) : null, btn('سباق جديد', zero, { c: 'p', i: 'reset', k: 'new' })); }
  const per = q.o.map((_, i) => d.ans.filter((a) => a.pick === i).length);
  return h('div.ask', h('header', h('span', `سؤال ${d.i + 1} من ${Q.length}`), h('span.n', `جاوب ${d.ans.length} من ${FOLK.length}`)), h('h2', q.q), show ? h('p.why', { role: 'status' }, q.why) : h('div.clock', { role: 'timer', 'aria-label': `فاضل ${d.left} ثانية` }, h('i', { css: { '--w': d.left / TIME * 100 + '%' }, class: d.left < 6 ? 'hot' : '' }), h('b.n', num(d.left))),
    h('ul.opts', q.o.map((o, i) => h('li', { class: `c${i}${show ? i === q.a ? ' yes' : ' no' : ''}` }, mark(i), h('span', o), show ? h('b.n', i === q.a ? ic('check') : null, num(per[i])) : null))),
    show ? h('div.sb', h('ol.top', table(d).slice(0, 3).map((x, i) => h('li', h('span', `${i + 1}. ${x.n}`), h('b.n', num(x.p))))), btn(d.i + 1 < Q.length ? 'السؤال اللي بعده' : 'مين كسب؟', on, { c: 'p', k: 'nx' })) : h('div.sb', h('p', 'جاوب من الموبايل. كل ما كنت أسرع، النقط أكتر.'), btn('كفاية، اعرض الإجابة', cut, { k: 'cut' })));
}
function phone() {
  const d = st.d, q = Q[d.i], a = d.ans.find((x) => x.n === ME), pos = table(d).findIndex((x) => x.n === ME) + 1;
  const body = d.st === 'lobby' ? h('div.msg', h('b', 'دخلت!'), h('p', 'استنى المدرس يبدأ.'), btn('ابدأ إنت', start, { c: 'p', k: 'go2' })) : d.st === 'end' ? h('div.msg', h('b.n', 'مركز ' + pos), h('p.n', num(d.sc[ME]) + ' نقطة'))
    : d.st === 'show' ? h('div.msg', { class: a?.pts ? 'yes' : 'no' }, ic(a?.pts ? 'check' : 'x'), h('b', a ? a.pts ? 'صح!' : 'مش دي' : 'الوقت خلص'), h('p.n', a?.pts ? `+${num(a.pts)} نقطة` : 'الإجابة: ' + q.o[q.a]), h('p.n', `إنت في مركز ${pos}`), btn(d.i + 1 < Q.length ? 'اللي بعده' : 'النتيجة', on, { k: 'nx2' }))
      : d.mine !== null ? h('div.msg', { class: 'w c' + d.mine }, mark(d.mine), h('b', 'وصلت'), h('p', 'استنى الباقي يجاوب.')) : h('div.pads', q.o.map((o, i) => h('button', { type: 'button', class: 'c' + i, 'data-k': 'a' + i, 'aria-label': `${NAME[i]}: ${o}`, onclick: () => { answer(d, i); if (d.ans.length === FOLK.length) cut(); else up(); } }, mark(i), h('span', o))));
  return h('div.pb', h('div.phone', h('div.scr', h('header.ph', h('b', ME), h('span.n', num(d.sc[ME]) + ' نقطة')), h('div.body', body))), h('p.cap', 'ده موبايلك. الخمسة التانيين زمايل وهميين.'));
}
if (st.d.st === 'ask') run();
go = mount(document.getElementById('app'), () => [demoBar(() => { zero(); toast('رجعنا للبداية'); }), h('main.wrap', { id: 'main' }, h('header.head', h('h1', 'الحصة تبقى سباق'), h('p', 'السؤال على شاشة الفصل، والإجابة من موبايل كل طالب، والمدرس يعرف إيه اللي متفهمش.')), duoTabs('العرض', [['a', 'شاشة الفصل'], ['b', 'موبايل الطالب']], view, (v) => { view = v; go(); }), h('div.duo', { 'data-v': view }, h('section.pa.wall', { 'aria-label': 'شاشة الفصل' }, screen()), phone()), h('p.foot', 'النقط: 500 للإجابة الصح، ولحد 500 زيادة على السرعة.'))]);
