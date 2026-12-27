import { h, ic, store, mount, demoBar, num, egp, pl, toast, btn, seg, modal, t12, digits } from '../_kit/kit.js';
import * as L from './logic.js';
const st = store('center', L.seed); let go; const up = () => { st.save(); go(); }, D = () => st.d; let code = '', last = null;
const ways = [['cash', 'دفع'], ['later', 'على الحساب'], ['free', 'معفي']]; let pay = 'cash';
const LAD = ['طالب', 'طالبين', 'طلاب'];
function enter(c) { const r = L.enter(D(), digits(c).trim(), pay); if (r.er) { last = { er: r.er }; toast(r.er, true); } else { last = r; code = ''; pay = 'cash'; } up(); }
const press = (x) => { code = x === 'x' ? code.slice(0, -1) : (code + x).slice(0, 4); go(); };
function door(d) {
  const g = L.group(d, d.now), t = L.teacher(d, g.t), l = L.inside(d, g.id), off = L.absent(d, g.id), b = L.bill(d, g.id), shut = d.closed.some((c) => c.g === g.id);
  return h('div.door', h('section.gate', { 'aria-label': 'تسجيل الدخول' },
    h('label.now', h('span', 'الحصة اللي على الباب'), h('select', { 'data-k': 'now', onchange: (e) => { d.now = +e.target.value; last = null; up(); } }, d.groups.filter((x) => x.d === d.day).map((x) => h('option', { value: x.id, selected: x.id === d.now }, `${x.n}، ${t12(x.at)}`)))),
    h('p.tn', `${t.n}، ${L.ROOMS[g.r]}، الحصة ${egp(t.price)}`),
    shut ? h('p.shut', ic('lock'), 'الحصة اتقفلت واتحاسب عليها') : h('form.cd', { onsubmit: (e) => { e.preventDefault(); if (code) enter(code); } }, h('label.vh', { for: 'code' }, 'كود الطالب'), h('input', { id: 'code', inputmode: 'numeric', dir: 'ltr', autocomplete: 'off', placeholder: '102', value: code, 'data-k': 'code', oninput: (e) => { code = digits(e.target.value).replace(/\D/g, '').slice(0, 4); e.target.value = code; } }),
      seg('الدفع', ways, pay, (v) => { pay = v; go(); }, 'pay'), h('div.pad', { dir: 'ltr' }, [1, 2, 3, 4, 5, 6, 7, 8, 9, 'x', 0].map((x) => h('button', { type: 'button', 'data-k': 'n' + x, 'aria-label': x === 'x' ? 'امسح رقم' : String(x), onclick: () => press(x) }, x === 'x' ? ic('next') : String(x))), h('button.ok2', { type: 'submit', 'data-k': 'in' }, 'دخّل'))),
    h('p.say', { role: 'status', class: last?.er ? 'er' : last ? 'yes' : '' }, last?.er || (last ? `${last.s.n} دخل${last.guest ? '، حضور تعويض' : ''}${last.s.owes ? `. عليه ${egp(last.s.owes)}` : ''}` : 'اكتب الكود أو دوس على الاسم من اللي لسه مجاش.'))),
  h('section.in', h('div.row.between', h('h2', `جوه ${num(l.length)} من ${num(g.cap)}`), h('b.cash', egp(b.cash))), h('ol.seats', Array.from({ length: g.cap }, (_, i) => { const x = l[i], s = x && L.student(d, x.s); return h('li', { class: x ? (x.paid < x.price ? 'ow' : x.price ? 'pd' : 'fr') : '' }, x ? [h('b', s.n), h('small', x.paid < x.price ? 'على الحساب' : x.price ? egp(x.paid) : 'معفي'), shut ? null : h('button', { type: 'button', 'aria-label': `شيل ${s.n}`, 'data-k': 'rm' + x.s, onclick: () => { L.leave(d, x.s); last = null; up(); } }, ic('x'))] : h('span.vh', 'مكان فاضي')); })),
    shut ? null : btn('اقفل الحصة وحاسب المدرس', () => closing(d, g, b), { c: 'p', k: 'close', i: 'lock' })),
  h('section.off', h('h2', off.length ? `لسه مجاش ${pl(off.length, LAD)}` : 'كله حضر'), h('ul', off.map((s) => h('li', h('button.nm', { type: 'button', disabled: shut, 'data-k': 's' + s.code, onclick: () => enter(String(s.code)) }, h('span.n', num(s.code)), h('b', s.n), s.owes ? h('small', `عليه ${egp(s.owes)}`) : null))))));
}
function closing(d, g, b) {
  if (!b.n) return toast('مفيش حد دخل الحصة دي', true); const t = L.teacher(d, g.t);
  modal('حساب الحصة', (close) => h('div.bl', h('p', `${g.n} مع ${t.n}`), h('dl', [['حضروا', pl(b.n, LAD) + (b.free ? `، منهم ${num(b.free)} معفي` : '')], ['إجمالي الحصة', egp(b.due)], [`نصيب المدرس ${num(t.share)}%`, egp(b.cut)], ['نصيب السنتر', egp(b.centre)], ['الكاش اللي في الدرج', egp(b.cash)], ['يفضل بعد حساب المدرس', egp(b.drawer)]].map(([a, v]) => h('div', h('dt', a), h('dd', v)))), b.drawer < 0 ? h('p.er', 'الكاش مش مكفي نصيب المدرس، عشان فيه طلاب على الحساب.') : null, btn('اقفل الحصة', () => { L.close(d, g.id); last = null; close(); toast(`${t.n} ليه ${egp(b.cut)}`); up(); }, { c: 'p' })));
}
function week(d) {
  const S = 600, E = 1320, y = (m) => (m - S) / (E - S) * 100;
  return h('section.wk', h('div.row.between', seg('اليوم', L.DAYS.map((n, i) => [i, n, d.groups.filter((g) => g.d === i).length || null]), d.day, (v) => { d.day = v; const f = d.groups.find((g) => g.d === v); if (f) d.now = f.id; last = null; up(); }, 'dy'), btn('مجموعة', () => form(d), { c: 'p', i: 'plus', k: 'ng' })),
    h('div.rooms', L.ROOMS.map((r, i) => h('div.rm', h('h3', r), h('div.tl', [10, 12, 14, 16, 18, 20, 22].map((x) => h('i', { css: { top: y(x * 60) + '%' } }, t12(`${x}:00`).replace(':00', ''))), d.groups.filter((g) => g.d === d.day && g.r === i).map((g) => h('div.bk', { class: 't' + g.t, css: { top: y(L.mins(g.at)) + '%', height: g.len / (E - S) * 100 + '%' } }, h('b', g.n), h('small', `${t12(g.at)}، ${L.teacher(d, g.t).n}`))))))));
}
function form(d) {
  const x = { n: '', t: 1, d: d.day, at: '14:00', len: 120, r: 2, cap: 12 }, msg = h('div.ms', { role: 'status' });
  const f = (l, el) => h('label.field', h('span', l), el), sel = (k, o) => h('select', { onchange: (e) => { x[k] = +e.target.value; say(); } }, o.map(([v, n]) => h('option', { value: v, selected: v === x[k] }, n)));
  const at = h('input', { type: 'time', value: x.at, step: 1800, onchange: (e) => { x.at = e.target.value || '14:00'; say(); } });
  const say = () => { const c = L.clash(d, x), fr = c && L.firstFree(d, x); msg.className = 'ms ' + (c ? 'er' : 'yes'); msg.replaceChildren(c || 'المعاد والقاعة فاضيين', ...(fr ? [btn(`أقرب معاد فاضي ${t12(fr)}`, () => { x.at = fr; at.value = fr; say(); })] : [])); };
  modal('مجموعة جديدة', (close) => h('div.fm', f('اسم المجموعة', h('input', { type: 'text', maxlength: 30, oninput: (e) => { x.n = e.target.value; } })), f('المدرس', sel('t', d.teachers.map((t) => [t.id, `${t.n}، ${t.sub}`]))), h('div.two', f('اليوم', sel('d', L.DAYS.map((n, i) => [i, n]))), f('القاعة', sel('r', L.ROOMS.map((n, i) => [i, n]))), f('الساعة', at), f('المدة', sel('len', [[60, 'ساعة'], [90, 'ساعة ونص'], [120, 'ساعتين']]))), msg, btn('ضيف المجموعة', () => { const r = L.addGroup(d, x); if (r.er) return toast(r.er, true); d.day = x.d; close(); toast('اتضافت للجدول'); up(); }, { c: 'p' }))); say();
}
function money(d) {
  const owe = d.students.filter((s) => s.owes).sort((a, b) => b.owes - a.owes), cut = d.closed.reduce((a, c) => a + c.cut, 0), cen = d.closed.reduce((a, c) => a + c.centre, 0);
  return h('div.mo', h('section', h('h2', 'الحصص اللي اتقفلت'), d.closed.length ? h('div.tw', { tabindex: 0, role: 'region', 'aria-label': 'الحصص المقفولة' }, h('table', h('thead', h('tr', ['المجموعة', 'حضور', 'الإجمالي', 'المدرس', 'السنتر'].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', d.closed.map((c) => h('tr', h('td', L.group(d, c.g).n), h('td', num(c.n)), h('td', egp(c.due)), h('td', egp(c.cut)), h('td', egp(c.centre))))), h('tfoot', h('tr', h('th', { scope: 'row' }, 'المجموع'), h('td', num(d.closed.reduce((a, c) => a + c.n, 0))), h('td', egp(cut + cen)), h('td', egp(cut)), h('td', egp(cen)))))) : h('p.mut', 'لسه مفيش حصة اتقفلت. اقفل حصة من الباب وهتلاقي حسابها هنا.')),
    h('section', h('h2', owe.length ? `فلوس برّه ${egp(owe.reduce((a, s) => a + s.owes, 0))}` : 'محدش عليه حاجة'), h('ul.ow', owe.map((s) => h('li', h('div', h('b', s.n), h('small', L.group(d, s.g).n)), h('b', egp(s.owes)), btn('دفع', () => { const v = L.settle(d, s); toast(`${s.n} دفع ${egp(v)}`); up(); }, { k: 'o' + s.code })))), d.late ? h('p.mut', `اتحصّل من القديم ${egp(d.late)}`) : null));
}
go = mount(document.getElementById('app'), () => { const d = D(); return [demoBar(() => { st.reset(); code = ''; last = null; up(); toast('رجعنا للبيانات الأصلية'); }), h('header.top', h('div.wrap', h('h1', { }, 'سنتر النور'), seg('الصفحة', [['door', 'الباب'], ['week', 'الجدول'], ['money', 'الحساب']], d.tab, (v) => { d.tab = v; up(); }, 'tab'))), h('main.wrap', { id: 'main' }, d.tab === 'door' ? door(d) : d.tab === 'week' ? week(d) : money(d))]; });
