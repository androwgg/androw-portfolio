// The stage of a server page: what a person sees on one side, and under it the request and the answer the real server gave.
import { h, ic, ltr, num } from './kit.js';
import { lex } from './case.js';

const WHAT = { 200: 'تمام', 201: 'اتسجل', 400: 'بيانات غلط', 401: 'ممنوع', 404: 'مش موجود', 409: 'اترفض' };
const good = (s) => s && s < 400;
const paint = (src) => { const rows = [h('span.l')]; for (const [t, k] of lex(src)) t.split('\n').forEach((part, j) => { if (j) rows.push(h('span.l')); if (part) rows.at(-1).append(k ? h('i', { class: k }, part) : part); }); return rows; };
const text = (b) => b == null ? '' : typeof b === 'string' ? b : b.query ? b.query : JSON.stringify(b, null, 2);

/** n people at the same moment: the ones who got through light up */
export const race = (n, ok, yes, no) => h('div.ap-race', h('div.ap-dots', { 'aria-hidden': 'true', css: { '--n': Math.ceil(Math.sqrt(n * 2.2)) } }, Array.from({ length: n }, (_, i) => h('i', { class: (i * 7919) % n < ok ? 'y' : '', css: { '--i': i } }))), h('p', h('b', num(ok)), ' ', yes, n > ok ? [h('span.sep'), h('b', num(n - ok)), ' ', no] : null));
/** a small line under a scene: kind is ok, no or nothing */
export const say = (kind, ...t) => h('p.ap-say', { class: kind === 'no' ? 'not' : '' }, ic(kind === 'no' ? 'x' : 'check'), h('span', t));

/** calls: [{ t, d, method, path, head, body, n, status, res }]; scene(i, call) draws what people see */
export function calls(list, scene, o = {}) {
  let at = 0; const see = h('div.ap-see', { 'aria-live': 'polite' }), wire = h('div.ap-wire'), n = h('span.n');
  const steps = h('ol.cs-steps', list.map((x, i) => h('li', h('button', { type: 'button', onclick: () => go(i) }, h('b', num(i + 1)), h('span', h('strong', x.t), h('small', x.d))))));
  const pane = (title, chip, src) => h('section', h('header', h('h3', title), chip), h('pre', { dir: 'ltr', tabindex: 0, 'aria-label': title }, h('code', paint(src))));
  const go = (i) => {
    at = (i + list.length) % list.length; const x = list[at]; n.textContent = `${at + 1} من ${list.length}`; see.replaceChildren(scene(at, x));
    [...steps.children].forEach((li, j) => li.firstChild.setAttribute('aria-current', j === at ? 'step' : 'false'));
    const ask = [...(x.head || []), x.head?.length && x.body ? '' : null, x.body == null ? null : text(x.body)].filter((v) => v != null).join('\n');
    wire.replaceChildren(
      pane(x.n ? `${num(x.n)} طلب في نفس اللحظة` : o.ask || 'الطلب', ltr(x.cmd || `${x.method} ${x.path}`, 'ap-line'), ask || o.none || '// من غير محتوى'),
      pane(o.reply || 'رد السيرفر', x.status ? h('span.ap-st', { class: good(x.status) && !x.res?.errors ? 'y' : 'n' }, ltr(String(x.status)), ' ', x.res?.errors && good(x.status) ? 'اترفض' : WHAT[x.status] || '') : null, text(x.res)));
  };
  go(0);
  return h('section.cs-stage.wrap', { id: 'live', 'aria-label': o.label || 'طلبات حقيقية وردودها' }, steps, h('div.cs-view', h('div.ap', see, wire), h('div.cs-bar', h('div.cs-nav', h('button.btn', { type: 'button', onclick: () => go(at - 1) }, ic('back'), 'السابق'), n, h('button.btn.p', { type: 'button', onclick: () => go(at + 1) }, 'اللي بعده', ic('next'))), h('small.ap-real', o.real || 'الردود متسجلة من السيرفر وهو شغال، مش مكتوبة بالإيد.'))));
}
