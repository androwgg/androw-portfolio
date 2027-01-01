import { h, ic, store, mount, demoBar, field, seg, t12 } from '../_kit/kit.js';
import { seed, say, week, DAYS } from './logic.js';
const st = store('wa-bubble', seed), d = () => st.d, up = () => { st.save(); go(); }; let go, open = true;
const clock = (m) => t12(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`), hour = (k, l) => field(l, h('select', { value: d()[k], 'data-k': k, onchange: (e) => { d()[k] = +e.target.value; up(); } }, Array.from({ length: 24 }, (_, i) => h('option', { value: i }, clock(i * 60)))));
go = mount(document.getElementById('app'), () => {
  const w = say(d(), d().day, d().min), dark = d().min < 360 || d().min >= 1110;
  return [demoBar(() => { st.reset(); up(); }, 'المحل وهمي، والزرار مش بيفتح واتساب حقيقي.'), h('main', { id: 'main' },
    h('section.pv', { class: dark ? 'nt' : '', 'aria-label': 'شكل الزرار على الموقع' }, h('div.bro', h('i'), h('i'), h('i'), h('span', { dir: 'ltr' }, 'your-shop.example')),
      h('div.site', h('p.logo', 'مشتل الريحان'), h('h1', 'زرع يعيش معاك'), h('p', 'صبّار وريحان وظل، متأقلمين على جو البيت.'), h('div.pots', ['a', 'b', 'c', 'd'].map((c) => h('span', { class: c })))),
      h('div.fl', { class: d().side }, open ? h('div.say', { role: 'status' }, h('b', w.t), h('small', h('i', { class: w.open ? 'on' : '' }), w.s)) : null, h('button.bub', { type: 'button', 'aria-expanded': String(open), 'aria-label': 'زرار واتساب', 'data-k': 'bub', onclick: () => { open = !open; go(); } }, ic('chat'))),
      h('p.now', `${DAYS[d().day]}، ${clock(d().min)}`)),
    h('section.ct', h('h2', 'حرّك الوقت وشوف الزرار هيقول إيه'), h('label.tm', h('span.vh', 'الساعة'), h('input', { type: 'range', min: 0, max: 1425, step: 15, value: d().min, 'data-k': 'min', oninput: (e) => { d().min = +e.target.value; up(); } })),
      h('div.wk', { role: 'group', 'aria-label': 'الأسبوع' }, week(d()).map((r, i) => h('button', { type: 'button', 'aria-pressed': String(i === d().day), 'data-k': 'd' + i, onclick: () => { d().day = i; up(); } }, h('span', DAYS[i]), h('span.hs', { 'aria-hidden': 'true' }, r.map((o) => h('i', { class: o ? 'o' : '' })))))),
      h('div.two', hour('from', 'بنفتح'), hour('to', 'بنقفل')), h('fieldset', h('legend', 'يوم الإجازة'), DAYS.map((x, i) => h('label.chk', h('input', { type: 'checkbox', checked: d().off.includes(i), 'data-k': 'o' + i, onchange: () => { d().off = d().off.includes(i) ? d().off.filter((q) => q !== i) : [...d().off, i]; up(); } }), x))),
      field('الكلام وانت فاتح', h('input', { value: d().open, maxlength: 60, 'data-k': 'open', oninput: (e) => { d().open = e.target.value; up(); } })), field('الكلام وانت قافل', h('input', { value: d().shut, maxlength: 60, 'data-k': 'shut', oninput: (e) => { d().shut = e.target.value; up(); } })),
      seg('مكان الزرار', [['right', 'يمين'], ['left', 'شمال']], d().side, (v) => { d().side = v; up(); })))];
});
