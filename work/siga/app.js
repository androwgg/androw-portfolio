import { h, s, store, mount, demoBar, num, btn, seg } from '../_kit/kit.js';
import { NEXT, winner, moves, think, move, fresh, seed } from './logic.js';
const st = store('siga', seed); let go, pick = null, wait = 0; const up = () => { st.save(); go(); }, X = (i) => 26 + (i % 3) * 74, Y = (i) => 26 + (i / 3 | 0) * 74;
function reply() { clearTimeout(wait); const d = st.d; if (d.over || d.turn !== 2) return; wait = setTimeout(() => { const m = think(d.b, 2, d.lv, d.past); if (m && d.turn === 2 && !d.over) { move(d, m); up(); } }, 520); }
function tap(i) { const d = st.d; if (d.over || d.turn !== 1) return; if (d.b[i] === 1) { pick = pick === i ? null : i; return go(); } if (pick !== null && !d.b[i] && NEXT[pick].includes(i)) { move(d, [pick, i]); pick = null; up(); reply(); } }
const restart = () => { clearTimeout(wait); fresh(st.d); pick = null; up(); };
go = mount(document.getElementById('app'), () => {
  const d = st.d, w = winner(d.b), can = pick === null ? [] : NEXT[pick].filter((j) => !d.b[j]), free = new Set(moves(d.b, 1).map((m) => m[0]));
  return [demoBar(() => { st.reset(); pick = null; clearTimeout(wait); up(); }, 'لعبة حقيقية ضد الكمبيوتر، والنتيجة محفوظة عندك.'), h('main.wrap', { id: 'main' }, h('section.tx', h('h1', { 'aria-live': 'polite' }, d.over === 1 ? 'كسبت!' : d.over === 2 ? 'الكمبيوتر كسب' : d.turn === 1 ? pick === null ? 'دورك، اختار زلطة' : 'حرّكها على خط' : 'بيفكر'), h('p', 'رصّ التلاتة بتوعك في صف واحد، في أي مكان غير الصف اللي بدأت منه.'),
    h('div.sc', h('span', h('i.p1'), 'انت ', h('b', num(d.w))), h('span', h('i.p2'), 'هو ', h('b', num(d.l)))), seg('المستوى', [[1, 'سهل'], [3, 'وسط'], [7, 'صعب']], d.lv, (v) => { d.lv = v; restart(); }, 'lv'), btn(d.over ? 'العب تاني' : 'من الأول', restart, { c: d.over ? 'p' : '', k: 'new', i: 'reset' })),
    h('div.bd', s('svg', { viewBox: '0 0 200 200', 'aria-hidden': 'true' }, w ? s('path', { d: `M${X(w.line[0])} ${Y(w.line[0])}L${X(w.line[2])} ${Y(w.line[2])}`, class: 'wn' }) : null),
      d.b.map((v, i) => h('button', { type: 'button', class: (v ? 'p' + v : 'no') + (pick === i ? ' sel' : '') + (can.includes(i) ? ' can' : '') + (d.last?.[1] === i ? ' new' : ''), css: { '--x': X(i) / 2 + '%', '--y': Y(i) / 2 + '%' }, 'data-k': 'c' + i, 'aria-label': `صف ${(i / 3 | 0) + 1} خانة ${i % 3 + 1}، ${v === 1 ? 'زلطتك' : v === 2 ? 'زلطة الكمبيوتر' : can.includes(i) ? 'تقدر تنقل هنا' : 'فاضية'}`, 'aria-pressed': v === 1 ? String(pick === i) : null, disabled: v === 2 || (!v && !can.includes(i)) || (v === 1 && (d.over || d.turn !== 1 || !free.has(i))), onclick: () => tap(i) }, h('i')))))];
});
reply();
