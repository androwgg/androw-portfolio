// Shared helpers for the demo systems. No dependencies.
// Every piece of data reaches the page as text nodes (h() never sets innerHTML),
// so names or notes typed by a visitor can never run as code.

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const SVG_NS = 'http://www.w3.org/2000/svg';
const BOOL_ATTRS = new Set(['disabled', 'checked', 'selected', 'required', 'hidden', 'readonly', 'multiple', 'open', 'autofocus']);

// h('button', {class: 'btn', onclick: fn}, 'text', childNode, [more])
export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  setAttrs(el, attrs);
  append(el, kids);
  return el;
}

function setAttrs(el, attrs) {
  if (!attrs) return;
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) {
      if (typeof v === 'function') el.addEventListener(k.slice(2), v);
    } else if ((k === 'href' || k === 'src' || k === 'action' || k === 'formaction') && !/^(#|https?:\/\/|\.{0,2}\/(?![\/\\])|[a-z0-9_-]+\.(html|svg|png)$)/i.test(String(v))) {
      continue;
    } else if (k === 'class') {
      el.className = Array.isArray(v) ? v.filter(Boolean).join(' ') : v;
    } else if (k === 'style' && typeof v === 'object') {
      for (const [sk, sv] of Object.entries(v)) {
        if (sk.startsWith('--')) el.style.setProperty(sk, sv);
        else el.style[sk] = sv;
      }
    } else if (k === 'value' && 'value' in el) {
      el.value = v;
    } else if (BOOL_ATTRS.has(k)) {
      if (v) el.setAttribute(k, '');
      if (k in el) el[k] = !!v;
    } else if (k === 'dataset') {
      for (const [dk, dv] of Object.entries(v)) el.dataset[dk] = dv;
    } else {
      el.setAttribute(k, v === true ? '' : String(v).replace(BIDI_OVERRIDES, ''));
    }
  }
}

const BIDI_OVERRIDES = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
// Characters that take no space on screen: a name made only of these would look blank.
const INVISIBLE = /[\u00AD\u034F\u115F\u1160\u17B4\u17B5\u180E\u200B-\u200D\u2060-\u2064\u2800\u3164\uFEFF\uFFA0]/g;
export const cleanText = (s) => String(s ?? '').replace(BIDI_OVERRIDES, '').replace(INVISIBLE, '');
// Text a person can actually see: at least `min` letters or digits that are not spaces.
export const visibleLen = (s) => cleanText(s).replace(/\s+/g, '').length;

function append(el, kids) {
  for (const kid of kids.flat(Infinity)) {
    if (kid === null || kid === undefined || kid === false || kid === true) continue;
    // Bidi embedding/override characters typed by a visitor must not flip the text around them.
    el.appendChild(kid instanceof Node ? kid : document.createTextNode(String(kid).replace(BIDI_OVERRIDES, '')));
  }
}

export function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }
export function mount(el, ...kids) { clear(el); append(el, kids); return el; }

// Icons and illustrations are fixed strings written in this codebase (never user data),
// parsed as SVG markup. Only call with constants.
const svgCache = new Map();
let ttPolicy = null;
try { if (window.trustedTypes && window.trustedTypes.createPolicy) ttPolicy = window.trustedTypes.createPolicy('svgconst', { createHTML: (x) => x }); } catch (e) { ttPolicy = null; }
export function svg(markup, cls) {
  let tpl = svgCache.get(markup);
  if (!tpl) {
    const doc = new DOMParser().parseFromString(ttPolicy ? ttPolicy.createHTML(markup) : markup, 'image/svg+xml');
    tpl = doc.documentElement;
    svgCache.set(markup, tpl);
  }
  const node = document.importNode(tpl, true);
  if (cls) node.setAttribute('class', cls);
  if (!node.hasAttribute('role') && !node.getAttribute('aria-label')) node.setAttribute('aria-hidden', 'true');
  node.setAttribute('focusable', 'false');
  return node;
}

// Build an icon from path data drawn on a 24x24 grid (stroke style).
export function icon(paths, cls = 'ic') {
  const s = document.createElementNS(SVG_NS, 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', cls);
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  for (const d of [].concat(paths)) {
    const p = document.createElementNS(SVG_NS, 'path');
    p.setAttribute('d', d);
    s.appendChild(p);
  }
  return s;
}

// ---------- formatting ----------
const NUM = new Intl.NumberFormat('en-US');
export const num = (n) => NUM.format(Math.round(Number(n) || 0));
export const money = (n, cur = 'ج.م') => `${num(n)} ${cur}`;
export const pct = (n) => `${Math.round(Number(n) || 0)}%`;

const AR_DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
export const dayName = (d) => AR_DAYS[toDate(d).getDay()];
export const monthName = (m) => AR_MONTHS[m];

export function toDate(d) { return d instanceof Date ? d : new Date(typeof d === 'string' && d.length === 10 ? d + 'T00:00:00' : d); }
export function iso(d) { // local date as YYYY-MM-DD
  const x = toDate(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}
export function addDays(d, n) { const x = toDate(d); const y = new Date(x.getFullYear(), x.getMonth(), x.getDate() + n, x.getHours(), x.getMinutes()); return y; }
export function today() { return iso(new Date()); }
export function daysBetween(a, b) { return Math.round((toDate(iso(b)) - toDate(iso(a))) / 86400000); }
export function fmtDate(d, opts = {}) {
  const x = toDate(d);
  const base = `${x.getDate()} ${AR_MONTHS[x.getMonth()]}`;
  const withYear = opts.year ? `${base} ${x.getFullYear()}` : base;
  return opts.day ? `${AR_DAYS[x.getDay()]} ${withYear}` : withYear;
}
export function fmtTime(hhmm) { // '14:30' -> '2:30 م'
  if (!hhmm) return '';
  const [H, M] = hhmm.split(':').map(Number);
  const ap = H < 12 ? 'ص' : 'م';
  const h12 = ((H + 11) % 12) + 1;
  return `${h12}:${String(M).padStart(2, '0')} ${ap}`;
}
export function nowHHMM() { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; }
export function relDay(d) {
  const n = daysBetween(today(), d);
  if (n === 0) return 'النهارده';
  if (n === 1) return 'بكرة';
  if (n === -1) return 'امبارح';
  if (n > 1 && n <= 10) return `بعد ${n} أيام`;
  if (n < -1 && n >= -10) return `من ${-n} أيام`;
  return fmtDate(d);
}

// Arabic-Indic and Persian digits to Latin, so search and numbers work either way.
export function latinDigits(s) {
  return String(s ?? '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
}
// Egyptian mobile: returns '01XXXXXXXXX' or null.
export function normPhone(s) {
  let p = latinDigits(s).replace(/[\s\-()]/g, '');
  if (p.startsWith('+20')) p = '0' + p.slice(3);
  else if (p.startsWith('0020')) p = '0' + p.slice(4);
  return /^01[0125][0-9]{8}$/.test(p) ? p : null;
}
export function fmtPhone(p) { return p && p.length === 11 ? `${p.slice(0, 4)} ${p.slice(4, 7)} ${p.slice(7)}` : (p || ''); }

// Search that ignores alef/yaa/taa-marbuta forms, tashkeel and digit style.
export function fold(s) {
  return latinDigits(String(s ?? '').toLowerCase())
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ').trim();
}
export const matches = (q, ...fields) => { const f = fold(q); return !f || fields.some((x) => fold(x).includes(f)); };

export const uid = (p = '') => {
  const b = new Uint8Array(8);
  crypto.getRandomValues(b);
  return p + Array.from(b, (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 12);
};
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const sum = (arr, fn = (x) => x) => arr.reduce((t, x) => t + (Number(fn(x)) || 0), 0);
// Arabic counted nouns: plural(3, ['دقيقة','دقيقتين','دقايق']) -> '3 دقايق'
export function plural(n, [one, two, many], zero) {
  const k = Math.abs(Math.round(Number(n) || 0));
  if (k === 0 && zero) return zero;
  if (k === 1) return one;
  if (k === 2) return two;
  if (k >= 3 && k <= 10) return `${num(k)} ${many}`;
  return `${num(k)} ${one}`;
}
export const initials = (name) => String(name || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join(' ');

// Seeded random so the demo data is the same every reset.
export function rng(seed = 7) {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

// ---------- storage ----------
// Data lives only in this browser's localStorage. If storage is blocked or full the app keeps
// working in memory and says so.
export function createStore(key, version, seed, validate = (d) => d && typeof d === 'object', opts = {}) {
  // opts.repair(d): fixes or drops single bad records in place before the checks, so one broken record
  //   never throws away everything else. opts.stale(d): true when an untouched copy should be seeded again
  //   (for example the sample data was made on another day).
  let data = null;
  let persistent = true;
  const listeners = new Set();
  const isValid = (d) => { try { return !!(d && typeof d === 'object' && !Array.isArray(d) && d.__v === version && (d.__rev === undefined || (Number.isSafeInteger(d.__rev) && d.__rev >= 0)) && (d.__seedRev === undefined || Number.isSafeInteger(d.__seedRev)) && validate(d)); } catch (e) { return false; } };
  const fresh = (rev = 1) => { const d = seed(); d.__v = version; d.__rev = rev; d.__seedRev = rev; return d; };
  const edited = (d) => (d.__rev || 0) !== (d.__seedRev === undefined ? 1 : d.__seedRev);
  function parse(raw) {
    const d = JSON.parse(raw);
    if (opts.repair && d && typeof d === 'object' && !Array.isArray(d) && d.__v === version) { try { opts.repair(d); } catch (e) { return null; } }
    return isValid(d) ? d : null;
  }
  function readStored() {
    try { const raw = localStorage.getItem(key); if (!raw) return null; return parse(raw); } catch (e) { return null; }
  }
  function canStore() { try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return true; } catch (e) { return false; } }
  function write() {
    if (!persistent && !canStore()) return false;
    try { localStorage.setItem(key, JSON.stringify(data)); persistent = true; return true; } catch (e) { persistent = false; return false; }
  }
  const notify = () => listeners.forEach((fn) => fn());
  data = readStored();
  if (data && !edited(data) && opts.stale) { let st = false; try { st = !!opts.stale(data); } catch (e) { st = true; } if (st) data = null; }
  if (!data) { data = fresh(); persistent = canStore(); write(); } else if (opts.repair) write(); // keep the repaired copy

  // Another tab saved: take its copy so the two tabs never overwrite each other.
  window.addEventListener('storage', (e) => {
    if (e.key !== key || !e.newValue) return;
    try { const d = parse(e.newValue); if (d) { data = d; notify(); } } catch (er) { /* ignore */ }
  });

  // If stored data passes the checks but still breaks the first screen, start over once.
  const bootUntil = Date.now() + 2500;
  window.addEventListener('error', () => {
    if (Date.now() > bootUntil) return;
    // Only when the first screen failed to draw; an error after a screen rendered keeps the data.
    const main = document.getElementById('main');
    if (main && main.childElementCount > 0) return;
    let tried = false;
    try { tried = sessionStorage.getItem(key + ':recovered') === '1'; sessionStorage.setItem(key + ':recovered', '1'); } catch (e) { tried = true; }
    if (tried) return;
    try { localStorage.removeItem(key); } catch (e) { /* ignore */ }
    location.reload();
  });
  setTimeout(() => { try { sessionStorage.removeItem(key + ':recovered'); } catch (e) { /* ignore */ } }, 5000);

  return {
    key,
    get data() { return data; },
    get persistent() { return persistent; },
    get edited() { return edited(data); },
    save() {
      const stored = readStored();
      if (stored && (stored.__rev || 0) > (data.__rev || 0)) {
        data = stored; notify();
        toast('البيانات اتغيرت من صفحة تانية مفتوحة، اتحدّثت الشاشة. اعمل التعديل تاني.', 'warn');
        return false;
      }
      // Never write something the loader would refuse later: that would wipe everything on the next visit.
      if (!isValid(data)) {
        data = stored || data;
        notify();
        toast('التعديل ده فيه قيمة مش مظبوطة، ماتحفظش. راجع البيانات وجرّب تاني.', 'bad');
        return false;
      }
      data.__rev = (data.__rev || 0) + 1;
      const ok = write(); notify();
      if (!ok) toast('المتصفح مش سامح بالحفظ، التعديلات هتفضل لحد ما تقفل الصفحة بس.', 'warn');
      // false only when the change was refused (another tab or a bad value); blocked storage keeps it in memory.
      return true;
    },
    reset() { const rev = (data && data.__rev) || 0; data = fresh(rev + 1); write(); notify(); },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}

// ---------- router ----------
export function createRouter(routes, fallback, opts = {}) {
  const has = (n) => Object.prototype.hasOwnProperty.call(routes, n) && typeof routes[n] === 'function';
  let current = null;
  function parse() {
    const raw = location.hash.replace(/^#\/?/, '');
    const [name, ...rest] = raw.split('/').map((x) => { try { return decodeURIComponent(x); } catch (e) { return x; } });
    return has(name) ? { name, params: rest } : { name: fallback, params: [] };
  }
  function run() {
    // In-page anchors such as the skip link (#main) are not routes: keep the current screen.
    if (current && location.hash && !location.hash.startsWith('#/')) { routes[current.name](...current.params); return; }
    current = parse();
    try {
      routes[current.name](...current.params);
    } catch (e) {
      // Stored data that passed the checks but still breaks a screen: say so and offer a clean start.
      const app = document.getElementById('app');
      if (app) {
        while (app.firstChild) app.removeChild(app.firstChild);
        app.appendChild(h('div', { class: 'card card-pad', style: { margin: '24px auto', maxWidth: '520px' } },
          h('h1', { style: { fontSize: '20px' } }, 'الشاشة دي مش راضية تفتح'),
          h('p', { class: 'muted', style: { margin: '8px 0 14px' } }, 'البيانات المحفوظة في المتصفح ده فيها حاجة غلط. تقدر ترجّع البيانات التجريبية الأصلية.'),
          h('button', { type: 'button', class: 'btn btn-primary', onclick: () => {
            // Only this system's own saved data; other demos on the same site keep theirs.
            try { if (opts.store && opts.store.reset) opts.store.reset(); else if (opts.storeKey) localStorage.removeItem(opts.storeKey); } catch (er) { /* ignore */ }
            location.hash = '#/'; location.reload();
          } }, 'رجّع البيانات الأصلية')));
      }
    }
  }
  window.addEventListener('hashchange', () => {
    if (location.hash && !location.hash.startsWith('#/')) return;
    document.querySelectorAll('dialog.dlg[open]').forEach((d) => d.close('nav'));
    run();
  });
  return {
    start: run,
    go(name, ...params) { const h = '#/' + [name, ...params].map(encodeURIComponent).join('/'); if (location.hash === h) run(); else location.hash = h; },
    refresh: () => run(),
    get current() { return current; },
  };
}

// The systems are only meant to open as their own page (or inside a page of the same site).
(function guardFrame() {
  let foreign = false;
  try { foreign = window.top !== window.self && window.top.location.origin !== location.origin; } catch (e) { foreign = true; }
  if (foreign) document.documentElement.hidden = true;
}());

// ---------- toast ----------
let toastHost;
export function toast(msg, tone = 'ok') {
  if (!toastHost) {
    toastHost = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' });
    document.body.appendChild(toastHost);
  }
  const t = h('div', { class: `toast toast-${tone}` }, msg);
  toastHost.appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 300); }, 3600);
}

// ---------- dialog ----------
// openDialog({title, body: Node|[Node], actions: [{label, kind, onClick, close}] , size})
// Returns {close}. Uses native <dialog> so focus is trapped and Esc closes it.
export function openDialog({ title, body, actions = [], size = 'md', onClose, labelledBy }) {
  const prevFocus = document.activeElement;
  const titleId = uid('dt');
  const dlg = h('dialog', { class: `dlg dlg-${size}`, 'aria-labelledby': titleId });
  const close = (val) => { if (dlg.open) dlg.close(val); };
  const head = h('header', { class: 'dlg-head' },
    h('h2', { id: titleId }, title),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'إغلاق', onclick: () => close('x') }, icon('M6 6l12 12M18 6L6 18')));
  const foot = actions.length ? h('footer', { class: 'dlg-foot' }, actions.map((a) => h('button', {
    type: a.submit ? 'submit' : 'button', class: `btn ${a.kind ? 'btn-' + a.kind : ''}`, form: a.form, onclick: a.onClick ? (e) => { const r = a.onClick(e); if (r !== false && a.close !== false) close('ok'); } : (a.close !== false ? () => close('x') : null),
  }, a.icon ? icon(a.icon) : null, a.label))) : null;
  dlg.append(head, h('div', { class: 'dlg-body' }, body), foot || '');
  dlg.addEventListener('close', () => { dlg.remove(); onClose && onClose(dlg.returnValue); if (prevFocus && prevFocus.focus && document.contains(prevFocus)) prevFocus.focus(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close('x'); });
  document.body.appendChild(dlg);
  dlg.showModal();
  const first = dlg.querySelector('[autofocus], .dlg-body input:not([type=hidden]):not([type=checkbox]), .dlg-body select, .dlg-body textarea') || dlg.querySelector('.dlg-head .icon-btn');
  if (first) first.focus();
  return { close, el: dlg };
}

export function confirmBox(title, text, { ok = 'تأكيد', danger = false } = {}) {
  return new Promise((resolve) => {
    let done = false;
    openDialog({
      title, size: 'sm', body: h('p', { class: 'muted' }, text),
      actions: [
        { label: 'رجوع', kind: 'ghost' },
        { label: ok, kind: danger ? 'danger' : 'primary', onClick: () => { done = true; } },
      ],
      onClose: () => resolve(done),
    });
  });
}

// ---------- forms ----------
// field({label, name, type, value, required, options, hint, attrs})
export function field(o) {
  const id = uid('f');
  const hintId = o.hint ? id + 'h' : null;
  const errId = id + 'e';
  let input;
  const common = { id, name: o.name, required: o.required, 'aria-describedby': [hintId, errId].filter(Boolean).join(' '), ...o.attrs };
  if (o.type === 'select') {
    input = h('select', common, (o.options || []).map((op) => {
      const [v, l] = Array.isArray(op) ? op : [op, op];
      return h('option', { value: v, selected: String(v) === String(o.value ?? '') }, l);
    }));
  } else if (o.type === 'textarea') {
    input = h('textarea', { ...common, rows: o.rows || 3, dir: 'auto' });
    input.value = o.value ?? '';
  } else {
    input = h('input', { type: o.type || 'text', dir: o.dir || (['tel', 'email', 'number', 'time', 'date'].includes(o.type) ? 'ltr' : 'auto'), ...common });
    if (o.value !== undefined && o.value !== null) input.value = o.value;
  }
  const wrap = h('div', { class: ['field', o.wide && 'wide', o.class] },
    h('label', { for: id }, o.label, o.required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null),
    input,
    o.hint ? h('small', { id: hintId, class: 'hint' }, o.hint) : null,
    h('small', { id: errId, class: 'err', 'aria-live': 'polite' }));
  wrap.input = input;
  return wrap;
}
export function setError(fieldEl, msg) {
  const err = fieldEl.querySelector('.err');
  err.textContent = msg || '';
  fieldEl.input.setAttribute('aria-invalid', msg ? 'true' : 'false');
  fieldEl.classList.toggle('has-err', !!msg);
}
// Reads a form into an object, trimming strings and capping their length.
export function readForm(form, max = 400) {
  const out = {};
  for (const el of form.elements) {
    if (!el.name) continue;
    if (el.type === 'checkbox') out[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) out[el.name] = el.value; }
    else out[el.name] = cleanText(el.value).trim().slice(0, max);
  }
  return out;
}

// ---------- small UI pieces ----------
export function badge(text, tone = 'neutral') { return h('span', { class: `badge b-${tone}` }, text); }
export function empty(art, title, text, action) {
  return h('div', { class: 'empty' }, art ? svg(art, 'empty-art') : null, h('h3', null, title), text ? h('p', { class: 'muted' }, text) : null, action || null);
}
export function seg(name, options, value, onChange, label) {
  // Segmented control built from radio buttons (keyboard: arrows move between options).
  const box = h('div', { class: 'seg', role: 'radiogroup', 'aria-label': label });
  for (const [v, l, count] of options) {
    const id = uid('s');
    box.append(
      h('input', { type: 'radio', name, id, value: v, checked: String(v) === String(value), onchange: () => onChange(v) }),
      h('label', { for: id }, l, count !== undefined ? h('span', { class: 'seg-n' }, num(count)) : null));
  }
  return box;
}

// Demo strip that stays on top of every screen.
export function demoBanner(store, text) {
  return h('div', { class: 'demo', role: 'note' },
    h('span', null, h('b', null, 'نسخة تجريبية: '), text || 'كل الأسماء والأرقام هنا وهمية، وأي تعديل بتعمله بيتحفظ في متصفحك بس.'),
    h('button', {
      type: 'button', class: 'linkish', onclick: async () => {
        if (await confirmBox('ترجيع البيانات التجريبية', 'هيتمسح أي تعديل عملته ويرجع النظام زي ما كان أول مرة.', { ok: 'رجّع البيانات', danger: true })) {
          store.reset(); toast('رجعت البيانات التجريبية');
        }
      },
    }, 'رجّع البيانات الأصلية'));
}

// Simple bar chart drawn as SVG from numbers (labels are text nodes, safe for any data).
export function barChart(items, { height = 160, unit = '', ariaLabel = '', max } = {}) {
  const w = Math.max(items.length * 36, 240);
  const top = max || Math.max(1, ...items.map((i) => i.value));
  const s = document.createElementNS(SVG_NS, 'svg');
  s.setAttribute('viewBox', `0 0 ${w} ${height + 28}`);
  s.setAttribute('class', 'chart');
  s.setAttribute('role', 'img');
  s.setAttribute('aria-label', ariaLabel || items.map((i) => `${i.label}: ${num(i.value)}${unit}`).join('، '));
  s.setAttribute('preserveAspectRatio', 'none');
  const bw = w / items.length;
  items.forEach((it, i) => {
    const bh = Math.max(it.value > 0 ? 3 : 0, (it.value / top) * height);
    const r = document.createElementNS(SVG_NS, 'rect');
    r.setAttribute('x', String(w - (i + 1) * bw + bw * 0.2));
    r.setAttribute('y', String(height - bh));
    r.setAttribute('width', String(bw * 0.6));
    r.setAttribute('height', String(bh));
    r.setAttribute('rx', '3');
    r.setAttribute('class', it.hi ? 'bar bar-hi' : 'bar');
    const t = document.createElementNS(SVG_NS, 'title');
    t.textContent = `${it.label}: ${num(it.value)}${unit}`;
    r.appendChild(t);
    const lb = document.createElementNS(SVG_NS, 'text');
    lb.setAttribute('x', String(w - (i + 1) * bw + bw / 2));
    lb.setAttribute('y', String(height + 20));
    lb.setAttribute('text-anchor', 'middle');
    lb.setAttribute('class', 'bar-l');
    lb.textContent = it.short || it.label;
    s.append(r, lb);
  });
  return s;
}

export function debounce(fn, ms = 160) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }

// Copy text, with a fallback when the clipboard API is blocked.
export async function copyText(text) {
  text = cleanText(text);
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {
    const ta = h('textarea', { style: { position: 'fixed', opacity: '0' } }); ta.value = text; document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (er) { ok = false; } ta.remove(); return ok;
  }
}
