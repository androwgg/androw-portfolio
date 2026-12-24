import { h, ic, store, mount, toast, btn, demoBar, num, pl, t12 } from '../_kit/kit.js';
import { SHIFT, GOAL, WHY, tick, stop, start, figures, reasons, seed } from './logic.js';
const st = store('line', seed); let go, auto = null, table = false; const up = () => { st.save(); go(); }, MIN = ['دقيقة', 'دقيقتين', 'دقايق'], pc = (x) => Math.round(x * 100) + '%';
const at = (t) => { const m = 480 + t; return t12(`${Math.floor(m / 60)}:${m % 60}`); };
const quiet = () => { clearInterval(auto); auto = null; };
const run = () => { if (auto) quiet(); else auto = setInterval(() => { tick(st.d); if (st.d.t >= SHIFT) quiet(); up(); }, 700); go(); };
function board() {
  const d = st.d, f = figures(d), over = d.t >= SHIFT, state = over ? 'end' : d.stop ? 'stop' : 'run', late = f.diff < 0;
  return h('section.board', { class: state, 'aria-label': 'لوحة الخط' },
    h('header', h('div.lamp', { role: 'status' }, h('i', { 'aria-hidden': 'true' }), h('strong', over ? 'الوردية خلصت' : d.stop ? 'الخط واقف' : 'الخط شغال'), d.stop ? h('span', `${WHY[d.stop.why]}، بقاله ${pl(d.t - d.stop.from, MIN, 1)}`) : null), h('div.meta', h('span', 'خط 3، تعبئة كرتون'), h('b.n', at(d.t)))),
    h('div.main', h('div.count', h('small', 'اتعبّى النهارده'), h('strong.n', num(f.made)), h('p.n', `من ${num(f.goal)} كرتونة`), h('div.track', { role: 'img', 'aria-label': `اتعمل ${num(f.made)} والمفروض ${num(f.due)}` }, h('i', { css: { '--w': Math.min(100, f.made / f.goal * 100) + '%' } }), h('em', { css: { '--at': Math.min(100, f.due / f.goal * 100) + '%' } }, 'المفروض دلوقتي'))),
      h('div.gap', { class: late ? 'late' : 'fine' }, h('small', late ? 'متأخرين' : 'سابقين'), h('strong.n', num(Math.abs(f.diff))), h('p', over ? `الوردية قفلت على ${num(f.made)}` : `بالمعدل ده هنقفل على ${num(f.end)}`))),
    h('div.low', hours(d), h('div.why', h('h2', 'الخط وقف ليه؟'), h('p.dt', `${pl(f.down, MIN, 1)} ضايعة، يعني حوالي ${num(f.down * GOAL)} كرتونة`), h('ul', reasons(d).slice(0, 4).map((r, i, l) => h('li', h('span', WHY[r.why]), h('span.rb', { 'aria-hidden': 'true' }, h('i', { css: { '--w': r.min / l[0].min * 100 + '%' } })), h('b.n', num(r.min) + ' د'), h('small.n', pl(r.n, ['مرة', 'مرتين', 'مرات'], 1))))))),
    h('dl.oee', [['وقت التشغيل', f.avail, 'الخط شغال قد إيه من الوردية'], ['السرعة', f.speed, 'قصاد أقصى سرعة للمكنة'], ['الجودة', f.good, `${pl(f.bad, ['كرتونة', 'كرتونتين', 'كرتونات'], 1)} مرفوضة`], ['الكفاءة الكلية', f.oee, 'التلاتة مضروبين في بعض']].map(([t, v, s]) => h('div', h('dt', t), h('dd.n', pc(v)), h('small', s)))));
}
function hours(d) {
  const H = Array.from({ length: 8 }, (_, i) => d.hours[i] || null), max = 300, goal = GOAL * 60;
  return h('div.hrs', h('div.row.between', h('h2', 'كل ساعة عملت كام'), h('button.lnk', { type: 'button', 'data-k': 'tb', onclick: () => { table = !table; go(); } }, table ? 'اعرض الأعمدة' : 'اعرض جدول')),
    table ? h('table', h('thead', h('tr', h('th', 'الساعة'), h('th', 'اتعبّى'), h('th', 'مرفوض'), h('th', 'الفرق عن الخطة'))), h('tbody', H.map((x, i) => x ? h('tr', h('td.n', at(i * 60)), h('td.n', num(x.made)), h('td.n', num(x.bad)), h('td.n', num(x.made - Math.min(goal, (d.t - i * 60) * GOAL)))) : null)))
      : h('div.plot', { css: { '--goal': goal / max * 100 + '%' } }, h('span.gl', 'الخطة ' + num(goal)), H.map((x, i) => { const live = i === Math.floor(d.t / 60), low = x && !live && x.made < goal; return h('div.col', { tabindex: x ? 0 : null, role: 'img', 'aria-label': x ? `${at(i * 60)}: ${num(x.made)} من ${num(goal)}` : `${at(i * 60)}: لسه` }, h('span.tip.n', x ? `${num(x.made)} كرتونة، ${num(x.bad)} مرفوض` : 'لسه'), h('i', { class: live ? 'live' : low ? 'low' : '', css: { '--v': (x ? x.made : 0) / max * 100 + '%' } }), h('b.n', String((8 + i - 1) % 12 + 1))); })),
    table ? null : h('ul.key', h('li.a', 'حققت الخطة'), h('li.b', 'أقل من الخطة'), h('li.c', 'الساعة دي')));
}
function panel() {
  const d = st.d, over = d.t >= SHIFT;
  return h('section.panel', { 'aria-label': 'لوحة المشغّل' }, h('div', h('h2', 'لوحة المشغّل'), h('p.mut.sm', d.stop ? 'لما الخط يرجع، دوس مرة واحدة.' : 'الخط وقف؟ اختار السبب، والشاشة كلها تعرف.')),
    d.stop ? h('div.keys', h('button.big.go', { type: 'button', 'data-k': 'st', onclick: () => { const s = start(d); toast(`رجع يشتغل بعد ${pl(s.to - s.from, MIN, 1)}`); up(); } }, ic('bolt'), 'الخط رجع')) : h('div.keys', Object.entries(WHY).map(([k, t]) => h('button.big', { type: 'button', disabled: over, 'data-k': 'w' + k, onclick: () => { stop(d, k); toast('اتسجل: ' + t); up(); } }, t))),
    h('div.sim', h('p.sm', h('b', 'للتجربة: '), 'حرّك الوقت وشوف الأرقام.'), h('div.row', btn(auto ? 'وقّف الوقت' : 'شغّل الوقت', run, { i: auto ? 'x' : 'clock', k: 'au', off: over }), btn('عدّي 10 دقايق', () => { tick(d, 10); up(); }, { k: 't10', off: over }))));
}
go = mount(document.getElementById('app'), () => [h('div.haz', { 'aria-hidden': 'true' }), demoBar(() => { quiet(); st.reset(); up(); toast('رجعنا للبيانات الأصلية'); }), h('main.wrap', { id: 'main' }, h('h1', 'الخط ماشي ولا واقف؟ بصّة على الحيطة تكفي'), board(), panel(), h('p.foot', 'العدّ في النسخة الحقيقية بييجي من حساس على السير أو من المشغّل. الأرقام هنا وهمية.'))]);
