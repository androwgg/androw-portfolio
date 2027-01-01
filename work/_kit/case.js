// A page that walks through a real program that cannot run on a static site: real screens, one rule to try by hand, the code and its tests.
import { h, ic, ltr, num, pl, demoBar } from './kit.js';

const WORDS = new Set(('and as assert async await break case catch class const continue def default del do elif else enum export extends except extern false False final finally fn for from fun func function global go if impl implements import in instanceof interface is lambda let loop match mut namespace new nil None not null or override package pass private protected pub public raise readonly record return self sealed static struct super switch this throw throws true True try type typeof use using val var virtual void when where while with yield').split(' '));
const LEX = /("""[\s\S]*?"""|\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|((?:\/\/|#(?![0-9a-fA-F]{3,8}\b|\[|\{))[^\n]*)|([A-Za-z_][\w]*)|(\d[\d._]*)/g;
/** [[text, kind]] where kind is c (comment), s (string), k (keyword), n (number) or nothing */
export function lex(src) {
  const out = []; let at = 0;
  for (const m of src.matchAll(LEX)) {
    const kind = m[1] || m[3] ? 'c' : m[2] ? 's' : m[5] ? 'n' : WORDS.has(m[4]) ? 'k' : ''; if (!kind) continue;
    if (m.index > at) out.push([src.slice(at, m.index), '']); out.push([m[0], kind]); at = m.index + m[0].length;
  }
  if (at < src.length) out.push([src.slice(at), '']);
  return out;
}
const pick = (label, list, set) => { // one row of tabs that can be walked with the arrow keys
  const row = h('div.cs-tabs', { role: 'tablist', 'aria-label': label }, list.map(([id, text], i) => h('button', { type: 'button', role: 'tab', id: 'tab-' + id, 'aria-controls': 'pan-' + id.split('-')[0], onclick: () => go(i), onkeydown: (e) => { const d = { ArrowLeft: 1, ArrowRight: -1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); go((i + d + list.length) % list.length, true); } } }, text)));
  const go = (i, focus) => { [...row.children].forEach((b, j) => { b.setAttribute('aria-selected', String(i === j)); b.tabIndex = i === j ? 0 : -1; }); const b = row.children[i]; if (focus) b.focus(); if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: 'instant' }); set(i); };
  return [row, go];
};
function stage(steps, base) {
  let at = 0, phone = matchMedia('(max-width:700px)').matches;
  const img = h('img', { alt: '', decoding: 'async' }), box = h('button.cs-scr', { type: 'button', onclick: () => go(at + 1) }, img), frame = h('div.cs-frame', box), n = h('span.n'), big = h('a.btn', { target: '_blank', rel: 'noopener' }, ic('search'), 'بالحجم الكامل');
  const list = h('ol.cs-steps', steps.map((x, i) => h('li', h('button', { type: 'button', onclick: () => go(i) }, h('b', num(i + 1)), h('span', h('strong', x.t), h('small', x.d))))));
  const ways = h('div.seg', { role: 'group', 'aria-label': 'حجم الشاشة' }, [[false, 'كمبيوتر'], [true, 'موبايل']].map(([v, t]) => h('button', { type: 'button', onclick: () => { phone = v; go(at); } }, t)));
  const src = (x, m) => `${base}${x.img}-${m && !x.wide ? 'm' : 'd'}.webp`;
  const go = (i) => {
    at = (i + steps.length) % steps.length; const x = steps[at], m = phone && !x.wide;
    img.src = big.href = src(x, phone); img.alt = `${x.t}. ${x.d}`; [img.width, img.height] = m ? [780, 1440] : x.size || [1920, 1200];
    frame.classList.toggle('ph', m); frame.classList.toggle('pg', !!x.wide); box.setAttribute('aria-label', 'الشاشة اللي بعدها'); n.textContent = `${at + 1} من ${steps.length}`;
    [...ways.children].forEach((b, j) => b.setAttribute('aria-pressed', String(!!j === phone)));
    [...list.children].forEach((li, j) => li.firstChild.setAttribute('aria-current', j === at ? 'step' : 'false'));
    new Image().src = src(steps[(at + 1) % steps.length], phone);
  };
  go(0);
  return h('section.cs-stage.wrap', { 'aria-label': 'جولة في الشاشات' }, list, h('div.cs-view', frame, h('div.cs-bar', h('div.cs-nav', h('button.btn', { type: 'button', onclick: () => go(at - 1) }, ic('back'), 'السابقة'), n, h('button.btn.p', { type: 'button', onclick: () => go(at + 1) }, 'اللي بعدها', ic('next'))), ways, big)));
}
function code(files) {
  const why = h('p.cs-why'), pre = h('pre', { tabindex: 0, dir: 'ltr', id: 'pan-code', role: 'tabpanel' }), copy = h('button.btn', { type: 'button', onclick: async () => { try { await navigator.clipboard.writeText(files[at].t); copy.lastChild.textContent = 'اتنسخ'; } catch { copy.lastChild.textContent = 'حدّد الكود وانسخه'; } setTimeout(() => { copy.lastChild.textContent = 'انسخ'; }, 1800); } }, ic('copy'), h('span', 'انسخ')); let at = 0;
  const [row, go] = pick('ملفات الكود', files.map((x, i) => ['code-' + i, ltr(x.f.split('/').pop())]), (i) => {
    at = i; const x = files[i], rows = [h('span.l')]; why.replaceChildren(ltr(x.f, 'cs-path'), x.why);
    for (const [t, k] of lex(x.t.trimEnd())) t.split('\n').forEach((part, j) => { if (j) rows.push(h('span.l')); if (part) rows.at(-1).append(k ? h('i', { class: k }, part) : part); });
    pre.replaceChildren(h('code', rows)); pre.scrollTo(0, 0); pre.setAttribute('aria-label', x.f);
  });
  go(0);
  return h('div.cs-code', h('div.cs-codebar', row, copy), why, pre);
}
/** p: { icon, kicker, t, d, facts, shots, steps, rule, files, tests, testRun, get, note } */
export function casePage(root, p) {
  const rule = h('div.cs-try');
  const sec = (id, t, d, ...kids) => h('section.cs-sec', { id }, h('div.wrap', h('header', h('h2', t), d ? h('p', d) : null), ...kids));
  root.replaceChildren(demoBar(null, p.bar), h('main', { id: 'main' },
    h('header.cs-top', h('div.wrap', h('div.cs-id', p.icon, h('span', p.kicker)), h('h1', p.t), h('p.cs-lead', p.d), h('ul.cs-facts', p.facts.map(([b, t]) => h('li', h('b', b), ' ', t))), h('div.row', p.get?.zip ? h('a.btn.p', { href: p.get.zip, download: '' }, ic('down'), p.get.label || 'حمّل الموديول') : null, h('a.btn', { href: '#try' }, p.rule.cta || 'جرّبه هنا')))),
    stage(p.steps, p.shots || 'shots/'),
    sec('try', p.rule.t, p.rule.d, rule),
    sec('code', p.codeT || 'الكود نفسه', p.codeD || 'الملفات دي من الموديول زي ما هي، مش أمثلة معمولة للصفحة.', code(p.files)),
    sec('tests', pl(p.tests.length, ['اختبار', 'اختبارين', 'اختبارات']), p.testRun, h('ol.cs-tests', p.tests.map(([id, t]) => h('li', ic('check'), h('div', h('p', t), ltr(id, 'cs-path')))))),
    p.get ? sec('get', p.get.t || 'تركيبه عندك', p.get.d, h('ol.cs-do', p.get.steps.map((x) => h('li', Array.isArray(x) ? [h('p', x[0]), h('pre', { tabindex: 0, dir: 'ltr' }, x[1])] : h('p', x)))), h('div.row', p.get.zip ? h('a.btn.p', { href: p.get.zip, download: '' }, ic('down'), p.get.label || 'حمّل الموديول') : null, h('a.btn', { href: p.get.repo, rel: 'noopener' }, ic('link'), 'الكود كله على GitHub'))) : null,
    h('section.cs-note', h('div.wrap', h('h2', 'بصراحة'), p.note.map((x) => h('p', x))))));
  p.rule.view(rule);
}
/** - 3 + */
export const step = (label, v, lo, hi, set, by = 1) => h('div.cs-step', { role: 'group', 'aria-label': label }, h('button', { type: 'button', 'aria-label': 'نقّص ' + label, 'data-k': label + '-', disabled: v <= lo, onclick: () => set(Math.max(lo, v - by)) }, ic('minus')), h('span.n', { role: 'status' }, num(v)), h('button', { type: 'button', 'aria-label': 'زوّد ' + label, 'data-k': label + '+', disabled: v >= hi, onclick: () => set(Math.min(hi, v + by)) }, ic('plus')));
/** a labelled slider with its value beside the label */
export const slide = (label, v, lo, hi, by, set, show = num) => h('label.field', h('span.row.between', label, h('b.n', show(v))), h('input', { type: 'range', min: lo, max: hi, step: by, value: v, 'data-k': label, 'aria-valuetext': show(v), oninput: (e) => set(Number(e.target.value)) }));
