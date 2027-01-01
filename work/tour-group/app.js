import { h, store, mount, demoBar, btn, toast, modal, pl } from '../_kit/kit.js';
import { seed, STOPS, missing, tap, hint, ready, leave, message } from './logic.js';
const st = store('tour-group', seed), d = () => st.d, up = () => { st.save(); go(); }; let go;
const info = (p) => modal(p.n, (close) => [h('p', `أوضة ${p.room} في الفندق، لغته ${({ IT: 'إيطالي', DE: 'ألماني', FR: 'فرنساوي', JP: 'ياباني', ES: 'إسباني' })[p.lang]}.`), p.note ? h('p', h('b', p.note)) : null, btn('ركب', () => { p.on = true; close(); up(); }, { c: 'p' })]);
go = mount(document.getElementById('app'), () => {
  const D = d(), M = missing(D), N = hint(D), ok = ready(D);
  const seat = (p) => h('button.st', { type: 'button', class: (p.on ? 'on' : '') + (p.note ? ' nt' : ''), 'aria-pressed': String(p.on), 'aria-label': `${p.n}، ${p.on ? 'ركب' : 'لسه'}`, 'data-k': 's' + p.i, onclick: () => { tap(D, p.i); up(); } }, h('b', p.n), h('small', p.room));
  return [demoBar(() => { st.reset(); up(); }), h('main', { id: 'main' }, h('section.hd', h('p.wh', STOPS[D.stop][0]), h('h1', { 'aria-live': 'polite' }, ok ? 'كلهم ركبوا' : `ناقص ${pl(M.length, ['واحد', 'اتنين', 'أشخاص'])}`.replace('واحد واحد', 'واحد')), h('p.tm', D.left >= 0 ? [h('b.n', D.left), ' دقيقة ونتحرك'] : [h('b.n', -D.left), ' دقيقة تأخير']), h('label', h('span.vh', 'الوقت الباقي'), h('input', { type: 'range', min: -30, max: STOPS[D.stop][1], value: D.left, 'data-k': 'lf', oninput: (e) => { D.left = +e.target.value; up(); } })),
      ok ? btn('اتحركنا على المحطة الجاية', () => { leave(D); up(); }, { c: 'p', i: 'truck', k: 'lv' }) : btn('ابعت للناقصين', () => toast(message(D)), { c: 'p', i: 'send', k: 'ms' }),
      M.length ? h('ul.ms', M.slice(0, 6).map((p) => h('li', h('button', { type: 'button', 'data-k': 'm' + p.i, onclick: () => info(p) }, p.n), h('span', N.includes(p) ? `اللي معاه ركب، يبقى قريب` : 'هو واللي معاه لسه')))) : null, M.length > 6 ? h('p', `و${M.length - 6} كمان على الأتوبيس.`) : null, D.log.length ? h('p.lg', D.log.slice(-3).map((l) => `${l.t}: ${l.n} ركبوا`).join('، ')) : null),
    h('section.bs', { 'aria-label': 'الأتوبيس من فوق' }, h('div.bus', h('div.fr', h('span', 'السواق'), h('span', 'انت')), h('div.ss', D.P.map((p, i) => [seat(p), i % 4 === 1 ? h('i') : null])), h('div.bk'))))];
});
