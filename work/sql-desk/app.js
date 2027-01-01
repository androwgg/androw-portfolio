import { h, s, ic, mount, demoBar, num, btn, toast } from '../_kit/kit.js';
import { open, dbBtn } from '../_kit/db.js';
import { build, parse, toSql, heard, read, fmt, ASK, MEAS } from './logic.js';
const db = await open('sql-desk', build, 1); let go, text = ASK[0], spec, sql, res, err, line, open2 = false, mine = false;
const runSql = () => { try { res = read(db.q, sql); err = null; } catch (e) { err = /readonly/.test(e.message) ? 'هنا قراية بس: أي تعديل أو مسح مرفوض.' : 'الاستعلام فيه غلطة: ' + e.message; } };
const ask = (t) => { text = t; spec = parse(t); const q = toSql(spec); sql = q.sql; line = q.line; mine = false; runSql(); };
ask(text);
const unit = () => mine ? '' : ' ' + MEAS[spec.m][2];
function chart() {
  const r = res.rows, mx = Math.max(...r.map((x) => +x[1] || 0), 1);
  if (line) { const W = 900, H = 260, X = (i) => 20 + i * (W - 40) / Math.max(1, r.length - 1), Y = (v) => H - 34 - v / mx * (H - 70), P = r.map((x, i) => `${X(i).toFixed(1)} ${Y(x[1]).toFixed(1)}`); return s('svg', { class: 'ln', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `الرقم يوم بيوم، الأعلى ${num(mx)}` }, s('path', { d: `M${X(0)} ${H - 34}L${P.join('L')}L${X(r.length - 1)} ${H - 34}z`, class: 'ar' }), s('path', { d: 'M' + P.join('L'), class: 'st' }), r.map((x, i) => [s('circle', { cx: X(i), cy: Y(x[1]), r: 4.5 }, s('title', `${x[0]}: ${num(x[1])}`)), i % Math.ceil(r.length / 7) === 0 ? s('text', { x: X(i), y: H - 8, 'text-anchor': 'middle' }, x[0].slice(8) + '/' + +x[0].slice(5, 7)) : null, x[1] === mx ? s('text', { x: X(i), y: Y(x[1]) - 14, 'text-anchor': 'middle', class: 'b' }, num(x[1])) : null])); }
  return h('ol.bars', r.slice(0, 24).map((x, i) => h('li', h('span', fmt(x[0]) + (!mine && spec.by === 'hour' ? ':00' : '')), h('i', { css: { '--w': Math.max(0.01, (+x[1] || 0) / mx) } }), h('b', fmt(x[1]) + unit()))));
}
const view = () => {
  const one = res?.rows.length === 1 && res.rows[0].length === 1, two = res?.cols.length === 2 && typeof res.rows[0]?.[1] === 'number';
  return [demoBar(async () => { await db.reset(); ask(ASK[0]); go(); }, 'محل وفروع وهميين، والداتا بيز في متصفحك بس.'), h('main', { id: 'main' },
    h('section.q', h('h1', 'عايز تعرف إيه؟'), h('form', { onsubmit: (e) => { e.preventDefault(); const t = e.target.elements.q.value.trim(); if (!t) return toast('اكتب سؤال الأول', true); ask(t); go(); } }, h('label.vh', { for: 'q' }, 'سؤالك'), h('input', { id: 'q', name: 'q', value: text, 'data-k': 'q', autocomplete: 'off', enterkeyhint: 'search' }), h('button.btn.p', { type: 'submit', 'data-k': 'go' }, 'اسأل')),
      h('ul.ex', { 'aria-label': 'أسئلة جاهزة' }, ASK.map((a, i) => h('li', h('button', { type: 'button', 'aria-pressed': String(a === text && !mine), 'data-k': 'e' + i, onclick: () => { ask(a); go(); } }, a))))),
    h('section.a', { 'aria-live': 'polite' }, mine ? null : h('p.hd', h('span', 'فهمت كده:'), heard(spec).map((x) => h('b', x))),
      err ? h('p.er', ic('alert'), err) : !res.rows.length || res.rows[0][res.cols.length - 1] === null ? h('p.er', 'مفيش بيع بالمواصفات دي.') : one ? h('p.big', fmt(res.rows[0][0]), h('small', unit())) : two ? chart() : h('div.scrollx', h('table', h('thead', h('tr', res.cols.map((c) => h('th', h('bdi', c))))), h('tbody', res.rows.slice(0, 100).map((r) => h('tr', r.map((v) => h('td', fmt(v)))))))),
      err ? null : h('p.mut.sm', `${num(res.rows.length)} سطر في ${res.ms < 0.1 ? 'أقل من 0.1' : num(res.ms, 1)} مللي ثانية، من ${num(db.q.raw.exec('select count(*) from lines')[0].values[0][0])} بند بيع`)),
    h('section.sq', h('div.row.between', h('button.tg', { type: 'button', 'aria-expanded': String(open2), 'data-k': 'tg', onclick: () => { open2 = !open2; go(); } }, ic('code'), open2 ? 'اخفي الاستعلام' : 'شوف الاستعلام وعدّله'), dbBtn(db)),
      open2 ? [h('textarea', { dir: 'ltr', value: sql, spellcheck: 'false', 'data-k': 'sq', 'aria-label': 'استعلام SQL', oninput: (e) => { sql = e.target.value; } }), btn('شغّل الاستعلام', () => { mine = true; line = false; runSql(); go(); }, { c: 'p', i: 'play', k: 'rn' })] : null))];
};
go = mount(document.getElementById('app'), view);
