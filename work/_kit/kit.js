// Shared helpers for the demos in this folder. DOM is built with h(): no innerHTML anywhere.
const SVG = 'http://www.w3.org/2000/svg';
const add = (el, kids) => { for (const k of kids.flat(Infinity)) if (k !== null && k !== undefined && k !== false && k !== true) el.append(k.nodeType ? k : String(k)); return el; };
export function h(tag, props, ...kids) {
  let cls; [tag, ...cls] = tag.split('.');
  const el = document.createElement(tag || 'div');
  if (cls.length) el.className = cls.join(' ');
  if (props && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = (el.className + ' ' + v).trim();
    else if (k === 'css') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'value') queueMicrotask(() => { el.value = v; }), (el.value = v);
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  return add(el, kids);
}
export function s(tag, props, ...kids) {
  const el = document.createElementNS(SVG, tag);
  if (props && (props.nodeType || typeof props !== 'object' || Array.isArray(props))) { kids.unshift(props); props = null; }
  for (const [k, v] of Object.entries(props || {})) if (typeof v === 'function') el.addEventListener(k.slice(2), v); else if (k === 'css') for (const [p, x] of Object.entries(v)) el.style.setProperty(p, x); else if (v !== null && v !== undefined && v !== false) el.setAttribute(k, v);
  return add(el, kids);
}
const I = {
  send: 'M20 4 3 11l7 3 3 7z', check: 'M5 12.5l4.5 4.5L19 7.5', checks: 'M2.5 12.5 7 17l9-9.5M12 15.5l1.5 1.5L22 7.5', x: 'M6 6l12 12M18 6 6 18', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
  bot: 'M5 9h14v10H5zM12 9V5M9 13.5v1.5M15 13.5v1.5M3 13v3M21 13v3', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.6-6 8-6s8 2 8 6', users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18.5 14.8c2.2.8 3.5 2.5 3.5 5.2',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2', cal: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4', phone: 'M5 4h4l1.5 5-2.5 1.5a12 12 0 0 0 5.5 5.5L15 13.5l5 1.5v4c0 1-1 1.5-2 1.5C10.5 20 4 13.5 3.5 6c0-1 .5-2 1.5-2z',
  box: 'M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5zM3.5 7.5 12 12l8.5-4.5M12 12v9', truck: 'M2 6h12v11H2zM14 10h4.5L22 13.5V17h-8M6.5 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.5 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  cash: 'M2.5 6h19v12h-19zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 9.5v5M18 9.5v5', card: 'M3 5.5h18v13H3zM3 10h18M7 15h4', alert: 'M12 4 2.5 20h19zM12 10v4.5M12 17.3v.2', search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 21 21', cart: 'M3 4h2.5l2.2 11h10.5L20.5 7H6.2M9 20.3a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6zM17 20.3a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6z',
  edit: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', trash: 'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5', file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6', down: 'M12 4v11M7 10.5l5 5 5-5M4 20h16', up: 'M12 16V5M7 9.5l5-5 5 5M4 20h16', back: 'M9 6l6 6-6 6', next: 'M15 6l-6 6 6 6', reset: 'M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5',
  home: 'M4 11 12 4l8 7v9h-5.5v-6h-5v6H4z', wrench: 'M20 6.5a5 5 0 0 1-6.5 6L7 19a2.1 2.1 0 0 1-3-3l6.5-6.5a5 5 0 0 1 6-6.5L13.5 6l.5 4 4 .5z', key: 'M8 16a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12.5 11.5H21v4M17 11.5V15', vote: 'M4 13h16v7H4zM8 13V4h8v9M10 8l1.5 1.5L14.5 6.5', chat: 'M4 5h16v11H11l-4.5 4v-4H4z', shield: 'M12 3l8 3v6c0 5-3.5 8-8 9.5C7.5 20 4 17 4 12V6zM8.5 12l2.5 2.5 4.5-5',
  sun: 'M12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M5 5l1.7 1.7M17.3 17.3 19 19M19 5l-1.7 1.7M6.7 17.3 5 19', moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z', food: 'M6 3v7a2 2 0 0 0 4 0V3M8 12v9M17 3c-2 1.5-2.5 4-2.5 7H17v11', heart: 'M12 20S4 15 4 9.2A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 8 2.2C20 15 12 20 12 20z', star: 'M12 3.5l2.6 5.5 6 .8-4.4 4.2 1.1 6L12 17l-5.3 3 1.1-6L3.4 9.8l6-.8z', cup: 'M5 9h12v6a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5zM17 10.5h1.5a2.3 2.3 0 0 1 0 4.6H17M8 3v3M11 3v3M14 3v3',
  bolt: 'M13 2 5 13.5h6L10 22l9-12h-6.5z', chart: 'M4 20h16M7 16v-5M12 16V6M17 16v-8', list: 'M8 6h12M8 12h12M8 18h12M4 6h.1M4 12h.1M4 18h.1', copy: 'M8 8h12v12H8zM4 16V4h12', filter: 'M4 5h16l-6 7.5V19l-4 1.5v-8z', link: 'M10 14a4 4 0 0 0 6 .5l3-3a4.2 4.2 0 0 0-6-6l-1.5 1.5M14 10a4 4 0 0 0-6-.5l-3 3a4.2 4.2 0 0 0 6 6l1.5-1.5', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', camera: 'M4 8h4l1.5-2.5h5L16 8h4v11H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', print: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z', ruler: 'M3 16 16 3l5 5L8 21zM7 12l2 2M10 9l2 2M13 6l2 2', swap: 'M4 8h14l-3.5-3.5M20 16H6l3.5 3.5', leaf: 'M5 19C4 10 10 4 20 4c0 10-5 16-13 14M5 21c1-5 4-9 9-11', factory: 'M3 20V10l6 3.5V10l6 3.5V4h5v16z',
  pause: 'M8 5v14M16 5v14', db: 'M12 8.5c4.4 0 8-1.2 8-2.8S16.4 3 12 3 4 4.200 4 5.700s3.600 2.800 8 2.800zM4 5.700v12.500C4 19.800 7.600 21 12 21s8-1.200 8-2.800V5.700M4 12c0 1.600 3.600 2.800 8 2.800s8-1.200 8-2.800', eye: 'M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', cube: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9', drop: 'M12 3s6.500 7 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3z', volume: 'M4 9.500h4L13 5v14l-5-4.500H4zM16.500 9a4.500 4.500 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', play: 'M7 4.500v15l12-7.500z', stop: 'M6 6h12v12H6z', map: 'M3 6l6-2.500 6 2.500 6-2.500v14.500L15 20.500 9 18l-6 2.500zM9 3.500V18M15 6v14.500', rotate: 'M20 12a8 8 0 1 1-2.500-5.800M20 4v4.500h-4.500', code: 'M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16', wifi: 'M2.500 9.500a14 14 0 0 1 19 0M5.800 13a9 9 0 0 1 12.400 0M9 16.400a4.300 4.300 0 0 1 6 0M12 19.800v.1'
};
export const ic = (name, cls) => s('svg', { viewBox: '0 0 24 24', class: 'ic' + (cls ? ' ' + cls : ''), 'aria-hidden': 'true' }, s('path', { d: I[name] || I.check }));

// numbers, money and Arabic counting
export const num = (n, d = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d });
export const egp = (n) => num(Math.round(n)) + ' ج.م';
/** pl(3, ['طلب','طلبين','طلبات']) -> "3 طلبات", 1 -> "طلب واحد", 2 -> "طلبين", 11+ -> "11 طلب" */
export const pl = (n, [one, two, few], fem) => n === 0 ? 'مفيش ' + few : n === 1 ? one + (fem ? ' واحدة' : ' واحد') : n === 2 ? two : (n % 100 >= 3 && n % 100 <= 10) ? `${num(n)} ${few}` : `${num(n)} ${one}`;
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const day = (off = 0, base = new Date()) => { const d = new Date(base); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + off); return d; };
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const dname = (d) => DAYS[new Date(d).getDay()];
export const dshort = (d) => { d = new Date(d); return `${d.getDate()} ${MON[d.getMonth()]}`; };
export const dlong = (d) => `${dname(d)} ${dshort(d)}`;
export const t12 = (hm) => { let [a, b] = hm.split(':').map(Number); const p = a >= 12 ? 'م' : 'ص'; a = a % 12 || 12; return `${a}:${String(b).padStart(2, '0')} ${p}`; };
export const ltr = (t, cls) => h('bdi', { dir: 'ltr', class: cls }, t);

// state: one JSON object per demo in this browser only
export function store(key, seed) {
  const K = 'androw-demo:' + key; let data = null;
  try { data = JSON.parse(localStorage.getItem(K)); } catch { /* private mode or broken data: start fresh */ }
  const fresh = () => structuredClone(seed());
  if (!data || data.v !== fresh().v) data = fresh();
  const st = { d: data, save() { try { localStorage.setItem(K, JSON.stringify(st.d)); } catch { /* storage full or blocked */ } }, reset() { try { localStorage.removeItem(K); } catch { /* same */ } st.d = fresh(); } };
  return st;
}

/** Swap old for next but leave one node, `keep`, attached: a slider or colour picker stops working the moment it leaves the page. */
function around(old, next, keep, twin) {
  while (twin !== next) {
    const a = keep.parentNode, b = twin.parentNode; if (a === old !== (b === next)) return false;
    keep = a; twin = b;
  }
  return true;
}
function patch(old, next, keep, twin) {
  if (!around(old, next, keep, twin)) return false;
  for (let a = keep, b = twin, own = true; ; own = false) {
    for (const x of [...a.attributes]) if (!b.hasAttribute(x.name)) a.removeAttribute(x.name);
    for (const x of [...b.attributes]) if (!(own && x.name === 'value') && a.getAttribute(x.name) !== x.value) a.setAttribute(x.name, x.value);
    const pa = a.parentNode, pb = b.parentNode, before = [], after = []; let seen = false;
    for (const x of [...pb.childNodes]) if (x === b) seen = true; else (seen ? after : before).push(x);
    for (const x of [...pa.childNodes]) if (x !== a) x.remove();
    a.before(...before); a.after(...after);
    if (pa === old) return true;
    a = pa; b = pb;
  }
}
// render the whole view, then put focus, caret and inner scroll positions back
export function mount(root, view) {
  let queued = false, held = null;
  const drop = () => { if (held) { held = null; go(); } };
  root.addEventListener('pointerdown', (e) => { held = e.target.matches?.('input[type=range],input[type=color]') ? e.target : null; });
  root.addEventListener('change', (e) => { if (e.target === held) drop(); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (held?.type === 'range') drop(); });
  const paint = () => {
    queued = false;
    const a = document.activeElement, fk = a && root.contains(a) ? a.getAttribute('data-k') : null; let sel = null;
    if (fk) try { sel = [a.selectionStart, a.selectionEnd]; } catch { /* not a text field */ }
    const sc = {}; root.querySelectorAll('[data-scroll]').forEach((x) => { sc[x.dataset.scroll] = [x.scrollTop, x.scrollLeft, x.scrollHeight - x.scrollTop - x.clientHeight < 30]; });
    const kids = [view()].flat(Infinity).filter(Boolean), hk = held?.isConnected ? held.getAttribute('data-k') : null; let kept = false;
    if (hk) { const next = h('div', kids), twin = next.querySelector(`[data-k="${CSS.escape(hk)}"]`); kept = !!twin && patch(root, next, held, twin); if (!kept) kids.splice(0, kids.length, ...next.childNodes); }
    if (!kept) root.replaceChildren(...kids);
    root.querySelectorAll('[data-scroll]').forEach((x) => { const p = sc[x.dataset.scroll]; if (x.dataset.stick !== undefined && (!p || p[2])) x.scrollTop = x.scrollHeight; else if (p) { x.scrollTop = p[0]; x.scrollLeft = p[1]; } });
    if (fk && !kept) { const n = root.querySelector(`[data-k="${CSS.escape(fk)}"]`); if (n) { n.focus({ preventScroll: true }); if (sel && sel[0] !== null) try { n.setSelectionRange(...sel); } catch { /* same */ } } }
  };
  const go = () => { if (!queued) { queued = true; queueMicrotask(paint); } };
  paint(); return go;
}

export function toast(msg, bad) {
  let w = document.getElementById('toasts'); if (!w) { w = h('div.toasts', { id: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.append(w); }
  const t = h('div.toast', { class: bad ? 'bad' : '' }, ic(bad ? 'alert' : 'check'), h('span', msg)); w.append(t); setTimeout(() => t.remove(), 3600); while (w.children.length > 3) w.firstChild.remove();
}
/** modal(title, (close) => content) */
export function modal(title, body, cls) {
  const back = document.activeElement, key = back?.getAttribute?.('data-k');
  const d = h('dialog.dlg', { class: cls, 'aria-label': title }); const close = () => d.close();
  d.append(h('div.dlg-h', h('h2', title), h('button.icb', { type: 'button', 'aria-label': 'إغلاق', onclick: close }, ic('x'))), h('div.dlg-b', body(close)));
  d.addEventListener('close', () => { d.remove(); const b = (key && document.querySelector(`[data-k="${CSS.escape(key)}"]`)) || back; if (b?.isConnected) b.focus({ preventScroll: true }); });
  d.addEventListener('click', (e) => { if (e.target === d) close(); });
  document.body.append(d); d.showModal(); return close;
}
let uid = 0;
/** labelled field: field('الاسم', input, hint) */
export function field(label, input, hint) { const id = input.id || 'f' + (++uid); input.id = id; const hid = hint ? id + 'h' : null; if (hid) input.setAttribute('aria-describedby', hid); return h('div.field', h('label', { for: id }, label), input, hint ? h('small', { id: hid }, hint) : null); }
export const btn = (label, onclick, o = {}) => h('button.btn', { type: 'button', onclick, class: o.c, disabled: o.off, 'data-k': o.k, 'aria-label': o.aria, title: o.title }, o.i ? ic(o.i) : null, label ? h('span', label) : null);
export const seg = (label, opts, val, set, k = 'seg') => h('div.seg', { role: 'group', 'aria-label': label }, opts.map(([v, t, n]) => h('button', { type: 'button', 'aria-pressed': String(v === val), 'data-k': k + v, onclick: () => set(v) }, t, n !== undefined && n !== null ? h('b', num(n)) : null)));
export const badge = (t, c) => h('span.badge', { class: c }, t);
export function demoBar(onreset, note) {
  return h('div.demo', h('p', h('b', 'نسخة تجريبية: '), note || 'كل الأسماء والأرقام وهمية، وأي تعديل بيتحفظ في متصفحك بس.'), h('span.demo-a', onreset ? h('button', { type: 'button', 'data-k': 'reset', onclick: onreset }, 'رجّع البيانات الأصلية') : null, h('a', { href: '../../#work' }, 'كل الأعمال')));
}
/** Two linked views. Side by side on wide screens, a switch on phones. */
export const duoTabs = (label, opts, val, set) => h('div.duo-tabs', seg(label, opts, val, set, 'duo'));
/** keep Western digits: turns ٠-٩ and ۰-۹ into 0-9 */
export const digits = (t) => String(t).replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 0x6f0);
/** Egyptian mobile in any common spelling -> 01xxxxxxxxx, or null */
export function mobile(t) { let d = digits(t || '').replace(/\D/g, ''); if (d.startsWith('0020')) d = d.slice(4); else if (d.startsWith('20') && d.length === 12) d = d.slice(2); if (d.length === 10 && d[0] === '1') d = '0' + d; return /^01[0125]\d{8}$/.test(d) ? d : null; }
/** loose Arabic matching */
export const norm = (t) => digits(t || '').toLowerCase().replace(/[\u064b-\u0652\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
/** bottom tabs inside a phone: [[id, label, icon, count]] */
export const tabbar = (label, opts, val, set) => h('nav.tabbar', { 'aria-label': label }, opts.map(([v, t, i, n]) => h('button', { type: 'button', 'aria-current': v === val ? 'page' : null, 'data-k': 'tab' + v, onclick: () => set(v) }, h('span.ti', ic(i), n ? h('b', num(n)) : null), h('span', t))));
