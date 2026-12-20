import {
  $, h, mount, svg, icon, num, money, fmtDate, fmtTime, toDate, iso, addDays, today, daysBetween,
  latinDigits, normPhone, fmtPhone, fold, uid, sum, createStore, createRouter, toast, openDialog,
  confirmBox, field, setError, badge, empty, seg, demoBanner, nowHHMM, plural, cleanText, setTitle, matches,
} from './core.js';
import {
  STORE_KEY, VERSION, seed, validData, makeModel, DAY_NAMES, DAY_ORDER, isWorkDay, nextWorkDay, prevWorkDay,
  validDate, validTime, METHODS, TIERS, RET_REASONS, REJECT_REASONS, STATUS, CHQ, BUCKETS,
  orderGross, orderRet, orderNet, isDone, priceFor, nextRouteDates, HISTORY_DAYS, paidNow, paidOn, isCheque,
  bankDay, isBankDay, pack, unpack,
} from './model.js';
import { MARK, EMPTY, ROUTE_ART, I } from './art.js';

// ------------------------------------------------------------------ small helpers
const nw = (text) => h('span', { class: 'nw' }, text);
const tn = (text) => h('span', { class: 'tnum nw' }, text);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
// counted nouns: one and two have their own words, 3 to 10 take the plural, 11 and up take the single word
const counted = (one, two, many, single, zero) => (n) => {
  const k = Math.abs(Math.round(Number(n) || 0));
  return k >= 11 ? `${num(k)} ${single}` : plural(k, [one, two, many], zero);
};
const nStop = counted('محطة واحدة', 'محطتين', 'محطات', 'محطة', 'مفيش محطات');
const nOrder = counted('طلب واحد', 'طلبين', 'طلبات', 'طلب', 'مفيش طلبات');
const cnt = (n, one, two, many, single, zero) => { const k = Math.abs(Math.round(Number(n) || 0)); return k === 0 && zero ? zero : k === 1 ? one : k === 2 ? two : k <= 10 ? `${num(k)} ${many}` : `${num(k)} ${single}`; };
const nItem = counted('صنف واحد', 'صنفين', 'أصناف', 'صنف', 'مفيش أصناف');
const nShop = counted('محل واحد', 'محلين', 'محلات', 'محل', 'مفيش محلات');
const nDay = counted('يوم واحد', 'يومين', 'أيام', 'يوم', 'النهارده');
const nPack = counted('عبوة واحدة', 'عبوتين', 'عبوات', 'عبوة', 'مفيش عبوات');
const nPay = counted('دفعة واحدة', 'دفعتين', 'دفعات', 'دفعة', 'مفيش دفعات');
const nInv = counted('فاتورة واحدة', 'فاتورتين', 'فواتير', 'فاتورة', 'مفيش فواتير');
const nCheque = counted('شيك واحد', 'شيكين', 'شيكات', 'شيك', 'مفيش شيكات');
const nRep = counted('مندوب واحد', 'مندوبين', 'مناديب', 'مندوب', 'مفيش مناديب');
const nRoute = counted('خط واحد', 'خطين', 'خطوط', 'خط', 'مفيش خطوط');
const pctOf = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
const RANGE_MIN = () => iso(addDays(today(), -HISTORY_DAYS));
const RANGE_MAX = () => iso(addDays(today(), 21));
const okDate = (d) => validDate(d) && d >= RANGE_MIN() && d <= RANGE_MAX();
const readInt = (input) => { const raw = latinDigits(input.value).replace(/[,\s]/g, '').trim(); if (raw === '' || !/^\d+$/.test(raw)) return null; const n = Number(raw); return Number.isSafeInteger(n) ? n : null; };
// Same, but an empty box counts as 0 (fields that show a 0 placeholder).
const readInt0 = (input) => (latinDigits(input.value).replace(/[,\s]/g, '') === '' ? 0 : readInt(input));
const telLink = (p) => (p ? h('a', { class: 'tel', href: `tel:${p}`, dir: 'ltr' }, fmtPhone(p)) : null);
const termsText = (t) => (t > 0 ? `السداد خلال ${nDay(t)}` : 'كاش وقت التسليم');
const amt = (p) => p.amount;
// Limits shared with the stored-data validator (model.js), so a form never saves what a reload would refuse.
const MAX_PAY = 1e7; // one payment
const MAX_DAY_CASH = 1e8; // a rep's cash in one day (a day close)
const MAX_STOPS = 400; // shops on one route
const MAX_SHOPS = 3000;
const MAX_LINES = 80; // lines on one order
// An order's id is its number, so a link to an invoice keeps working after the sample data is put back.
const orderId = (no) => (db().orders.some((o) => o.id === 'o' + no) ? uid('o') : 'o' + no);
const orderHref = (o) => `#/order/${o.no}`;

// ------------------------------------------------------------------ store
const store = createStore(STORE_KEY, VERSION, seed, validData, { pack, unpack });
const db = () => store.data;
const M = makeModel(db);
const GHOST_SHOP = { id: '', code: '', name: 'محل غير معروف', owner: '', phone: '', route: '', address: '', tier: 'std', limit: 0, terms: 0, opening: 0, openingDate: '', notes: '' };
const GHOST_REP = { id: '', name: 'مندوب غير معروف', phone: '', plate: '', vehicle: '', color: '#888888' };
const GHOST_ITEM = { id: '', name: 'صنف غير معروف', unit: '', cat: '', price: 0, price2: 0 };
const shop = (id) => M.shopById(id) || GHOST_SHOP;
const rep = (id) => M.repById(id) || GHOST_REP;
const item = (id) => M.itemById(id) || GHOST_ITEM;
const route = (id) => M.routeById(id);
const routeLabel = (rt) => (rt ? `${rt.name}: ${rt.area}` : 'من غير خط');
const statusBadge = (st) => badge((STATUS[st] || ['غير معروف'])[0], (STATUS[st] || [0, 'neutral'])[1]);
const dayClosed = (repId, date) => !!M.closureOf(repId, date);
const boardDay = () => (isWorkDay(today()) ? today() : nextWorkDay(today()));
const daysText = (days) => DAY_ORDER.filter((x) => days.includes(x)).map((x) => DAY_NAMES[x]).join('، ');

// ------------------------------------------------------------------ shell
const NAV = [
  ['today', 'لوحة اليوم', I.board],
  ['orders', 'الطلبات والفواتير', I.orders],
  ['accounts', 'الحسابات والمديونيات', I.wallet],
  ['shops', 'المحلات', I.store],
  ['routes', 'المناديب والخطوط', I.route],
  ['items', 'الأصناف والأسعار', I.tag],
  ['reports', 'التقارير', I.chart],
];
const TABS = [['today', 'اليوم', I.board], ['orders', 'الطلبات', I.orders], ['accounts', 'الحسابات', I.wallet], ['shops', 'المحلات', I.store], ['more', 'المزيد', I.more]];
const app = $('#app');
const content = h('main', { id: 'main', class: 'content', tabindex: '-1' });
const titleEl = h('span', { class: 'top-title' });
const navLinks = {}; const tabLinks = {};
const brandNames = [];

function brand() {
  const nameEl = h('span', { class: 'brand-title' }, db().company.name);
  brandNames.push(nameEl);
  return h('a', { class: 'brand', href: '#/today' },
    h('span', { class: 'brand-mark' }, svg(MARK)),
    h('span', { class: 'brand-name' }, nameEl, h('span', { class: 'brand-sub' }, 'نظام التوزيع والتحصيل')));
}
function updateBrand() { for (const el of brandNames) el.textContent = db().company.name; }

function buildShell() {
  brandNames.length = 0;
  const side = h('aside', { class: 'side', 'aria-label': 'القائمة' },
    brand(),
    h('nav', { 'aria-label': 'أقسام النظام' }, h('ul', { class: 'nav' }, NAV.map(([k, l, ic]) => {
      navLinks[k] = h('a', { href: '#/' + k }, icon(ic), l);
      return h('li', null, navLinks[k]);
    }))),
    h('div', { class: 'side-foot' },
      h('span', null, 'دخلت باسم: مدير الحسابات'),
      h('a', { class: 'back-link', href: '../../' }, icon(I.exit, 'ic-sm flip'), 'رجوع للبورتفوليو')));
  const clock = h('span', { class: 'clock' }, fmtDate(today(), { day: true, year: true }));
  const top = h('header', { class: 'topbar' }, brand(), titleEl, h('div', { class: 'top-tools' }, clock,
    h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => orderDialog({}) }, icon(I.plus, 'ic-sm'), 'طلب جديد')));
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, TABS.map(([k, l, ic]) => (tabLinks[k] = h('a', { href: '#/' + k }, icon(ic), l))));
  mount(app, demoBanner(store, 'كل المحلات والأسماء والأرقام هنا وهمية، والبيانات بتتجدد كل يوم. أي تعديل بتعمله بيتحفظ في متصفحك بس.'),
    h('div', { class: 'bg', 'aria-hidden': 'true' }),
    h('div', { class: 'shell' }, side, h('div', { class: 'main' }, top, content)), tabbar);
}

function setActive(key, title) {
  const tabKey = own(tabLinks, key) ? key : 'more';
  for (const [k, a] of Object.entries(navLinks)) { if (k === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  for (const [k, a] of Object.entries(tabLinks)) { if (k === tabKey) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  titleEl.textContent = cleanText(title);
  setTitle(`${title} | ${db().company.name} (نسخة تجريبية)`);
}

// keeping keyboard focus across redraws (same approach as the other demo systems)
let focusMemo = null;
document.addEventListener('focusin', (e) => {
  if (!content.contains(e.target) || e.target === content) return;
  const el = e.target.closest('[data-k]');
  const fb = e.target.closest('[data-kf]');
  focusMemo = el || fb ? { k: el ? el.dataset.k : '', kf: fb ? fb.dataset.kf : '' } : null;
});
const shown = (el) => el.getClientRects().length > 0 && !el.disabled && (!el.checkVisibility || el.checkVisibility());
function byKey(k) { return [...content.querySelectorAll('[data-k]')].find((x) => x.dataset.k === k && shown(x)) || null; }
function restoreFocus() {
  if (!focusMemo) return false;
  const { k, kf } = focusMemo;
  let el = k ? byKey(k) : null;
  if (!el && k.includes('|')) {
    const pre = k.slice(0, k.lastIndexOf('|') + 1);
    const same = [...content.querySelectorAll('[data-k]')].filter((x) => x.dataset.k.startsWith(pre) && shown(x));
    el = same.find((x) => x.tagName === 'BUTTON') || same[0] || null;
  }
  if (!el && kf) for (const f of kf.split(' ')) { el = byKey(f); if (el) break; }
  if (!el) return false;
  el.focus({ preventScroll: true });
  return document.activeElement === el;
}
document.addEventListener('close', (e) => {
  if (!(e.target instanceof HTMLDialogElement)) return;
  setTimeout(() => {
    if (document.querySelector('dialog[open]')) return;
    const ae = document.activeElement;
    if (!ae || ae === document.body || !document.contains(ae)) { if (!restoreFocus()) content.focus({ preventScroll: true }); }
  }, 0);
}, true);

let lastRoute = '';
function page(key, title, ...kids) {
  setActive(key, title);
  const y = window.scrollY;
  const routeNow = location.hash;
  const same = routeNow === lastRoute;
  const ae = document.activeElement;
  const hadFocus = same && content.contains(ae) && ae !== content;
  mount(content, ...kids);
  if (!same) {
    lastRoute = routeNow; focusMemo = null;
    window.scrollTo(0, 0);
    if (!document.querySelector('dialog[open]') && (document.activeElement === document.body || !content.contains(document.activeElement))) content.focus({ preventScroll: true });
  } else {
    window.scrollTo(0, y);
    if (hadFocus && !restoreFocus()) content.focus({ preventScroll: true });
  }
}
function pageHead(title, sub, actions, kicker) {
  return h('div', { class: 'phead' }, h('div', null, kicker ? h('span', { class: 'kicker' }, kicker) : null, h('h1', null, title), sub ? h('p', null, sub) : null), actions ? h('div', { class: 'actions' }, actions) : null);
}
function kseg(name, options, value, onChange, label) {
  const box = seg(name, options, value, onChange, label);
  box.querySelectorAll('input').forEach((i) => { i.dataset.k = `seg|${name}|${i.value}`; });
  return box;
}
function formDialog({ title, size, body, okLabel, okIcon, onOk, extra = [], formClass = 'form cols' }) {
  const id = uid('fm');
  const form = h('form', { id, class: formClass, novalidate: true, onsubmit: (e) => e.preventDefault() }, body);
  return openDialog({ title, size, body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, ...extra, { label: okLabel, kind: 'primary', icon: okIcon, submit: true, form: id, onClick: onOk }] });
}
function stat(l, v, s, ic, tone) { return h('div', { class: ['stat', tone && 'stat-' + tone] }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), l), h('div', { class: 'v' }, v), h('div', { class: 's' }, s)); }
function progress(doneN, total, label) {
  const p = total ? Math.round((doneN / total) * 100) : 0;
  return h('div', { class: 'prog', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(doneN), 'aria-label': label },
    h('span', { style: { width: p + '%' } }));
}
// Long lists show 50 rows and a button for the next 50, so a screen with 160 shops stays short and quick to draw.
// The count starts again whenever the filters change.
const PAGE = 50;
const pagers = new Map();
function pager(name, filters) {
  const sig = JSON.stringify(filters);
  let pg = pagers.get(name);
  if (!pg || pg.sig !== sig) { pg = { sig, n: PAGE }; pagers.set(name, pg); }
  return pg;
}
function moreFoot(name, pg, list, noun, keyOf, rerender) {
  if (list.length <= pg.n) return null;
  const rest = list.length - pg.n;
  return h('div', { class: 'card-foot more-foot' },
    h('span', { class: 'more-note' }, `ظاهر ${num(pg.n)} من ${noun(list.length)}`),
    h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `more|${name}`, onclick: () => {
      const k = keyOf(list[pg.n]);
      pg.n += PAGE; rerender();
      // move focus to the first row that just appeared
      const el = byKey(k); if (el) el.focus();
    } }, icon(I.down, 'ic-sm'), `اعرض ${noun(Math.min(PAGE, rest))} كمان`));
}
const sectionHead = (id, title, extra) => h('div', { class: 'card-head' }, h('h2', { id }, title), extra || null);
const formErr = () => h('div', { class: 'form-err wide', role: 'alert', tabindex: '-1', hidden: true });
function showErr(el, msg) { el.textContent = msg; el.hidden = false; el.focus(); }

// A field's error clears as soon as the user edits it.
document.addEventListener('input', (e) => {
  const f = e.target.closest && e.target.closest('.field.has-err');
  if (!f) return;
  f.classList.remove('has-err');
  const er = f.querySelector('.err'); if (er) er.textContent = '';
  e.target.setAttribute('aria-invalid', 'false');
});

// ------------------------------------------------------------------ the board
function viewBoard(dParam) {
  const T = today();
  const date = dParam && okDate(dParam) ? dParam : boardDay();
  const isToday = date === T;
  const reps = db().reps;
  const active = reps.map((r) => ({ r, ...M.stopsFor(r.id, date) })).filter((x) => x.route || x.stops.some((s) => s.order));
  const allOrders = db().orders.filter((o) => o.date === date);
  const doneOrders = allOrders.filter((o) => o.st !== 'pending');
  const future = date > T;
  const sales = sum(allOrders.filter(isDone), orderNet);
  const dayPays = db().payments.filter((p) => p.date === date);
  // Cash still with the reps: only reps whose day is not closed yet. A closed day's cash is in the safe.
  const repDays = active.map((x) => ({ cash: M.cashIn(x.r.id, date), cl: M.closureOf(x.r.id, date) }));
  const cashOut = sum(repDays.filter((y) => !y.cl), (y) => y.cash);
  const handed = sum(repDays.filter((y) => y.cl), (y) => y.cl.handed);
  const transfers = sum(dayPays.filter((p) => p.method === 'transfer'), amt);
  const officeCash = sum(dayPays.filter((p) => p.method === 'cash' && !p.rep), amt);
  const cheques = sum(dayPays.filter(isCheque), amt);
  const closedN = repDays.filter((y) => y.cl).length;
  const left = allOrders.length - doneOrders.length;
  const prev = prevWorkDay(date); const next = nextWorkDay(date);

  let line;
  if (!isWorkDay(date)) line = 'الجمعة إجازة، مفيش خطوط.';
  else if (!active.length) line = 'مفيش خطوط شغالة في اليوم ده.';
  else if (!allOrders.length) line = `${nRep(active.length)} على الخط، ومفيش طلبات في اليوم ده.`;
  else if (future) line = `${nRep(active.length)} على الخط، وعدد الطلبات المسجّلة ${num(allOrders.length)}.`;
  else line = `${nRep(active.length)} على الخط، وعدد الطلبات ${num(allOrders.length)}، ${left ? `فاضل منها\u00a0${num(left)}` : 'وكلها اتسجلت'}.`;
  const note = !isWorkDay(T) && !dParam ? h('p', { class: 'note' }, 'النهارده الجمعة والشغل واقف، فاللوحة فاتحة على يوم السبت.') : null;

  const dateNav = h('div', { class: 'date-nav', role: 'group', 'aria-label': 'اختار اليوم' },
    okDate(prev) ? h('a', { class: 'btn btn-sm', href: `#/today/${prev}`, 'aria-label': `اليوم اللي قبله، ${fmtDate(prev, { day: true })}`, 'data-k': 'bd|prev' }, icon(I.back, 'ic-sm')) : null,
    h('span', { class: 'date-cur' }, isToday ? 'النهارده' : date === nextWorkDay(T) ? 'بكرة' : fmtDate(date, { day: true })),
    okDate(next) ? h('a', { class: 'btn btn-sm', href: `#/today/${next}`, 'aria-label': `اليوم اللي بعده، ${fmtDate(next, { day: true })}`, 'data-k': 'bd|next' }, icon(I.next, 'ic-sm')) : null,
    !isToday && isWorkDay(T) ? h('a', { class: 'btn btn-sm btn-ghost', href: `#/today/${T}`, 'data-k': 'bd|today' }, 'رجوع للنهارده') : null);

  const welcome = h('section', { class: 'card welcome' },
    h('div', null,
      h('span', { class: 'kicker' }, fmtDate(date, { day: true, year: true })),
      h('h1', null, isToday ? 'لوحة النهارده' : `لوحة ${DAY_NAMES[toDate(date).getDay()]}`),
      h('p', null, line), note,
      h('div', { class: 'actions' },
        h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'w|new', onclick: () => orderDialog({}) }, icon(I.plus), 'طلب جديد'),
        h('button', { class: 'btn', type: 'button', 'data-k': 'w|pay', onclick: () => paymentDialog({}) }, icon(I.cash), 'تسجيل دفعة'),
        dateNav)),
    svg(ROUTE_ART, 'w-art'));

  const tips = db().ui.tips ? h('section', { class: 'card tips', 'aria-labelledby': 'tips-h' },
    h('div', { class: 'tips-ic' }, icon(I.route)),
    h('div', null, h('h2', { id: 'tips-h' }, 'جرّب النظام في دقيقة'), h('ol', null,
      h('li', null, 'افتح خط سير أي مندوب ودوس «سلّم» على محطة، وجرّب ترجّع صنف.'),
      h('li', null, 'سجّل دفعة من ملف أي محل وشوف الرصيد وأعمار الديون بتتغير.'),
      h('li', null, 'آخر اليوم افتح «تقفيل اليوم» واكتب المبلغ اللي المندوب سلّمه.'))),
    h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { db().ui.tips = false; store.save(); } }, 'إخفاء')) : null;

  const invN = allOrders.filter(isDone).length;
  const extra = [handed ? `اتسلّم للخزنة ${money(handed)}` : '', officeCash ? `كاش في المكتب ${money(officeCash)}` : '', transfers ? `تحويلات ${money(transfers)}` : '', cheques ? `شيكات ${money(cheques)}` : ''].filter(Boolean);
  const visits = sum(active, (x) => x.stops.filter((st) => !st.order).length);
  const stats = h('div', { class: 'stats' },
    stat('الطلبات', h('span', null, tn(num(doneOrders.length)), h('small', null, ` من ${num(allOrders.length)}`)),
      !allOrders.length ? 'مفيش طلبات في اليوم ده' : future ? 'لسه مجاش ميعادها' : left ? `فاضل ${nOrder(left)}` : 'كل الطلبات اتسجلت', I.orders),
    future
      ? stat('قيمة الطلبات', tn(money(sum(allOrders, orderGross))), 'قبل التسليم والمرتجع', I.orders)
      : stat('مبيعات اليوم', tn(money(sales)), invN ? `صافي ${nInv(invN)} بعد المرتجع` : 'لسه مفيش فواتير', I.orders),
    future
      ? stat('زيارات تحصيل', tn(num(visits)), 'محلات على الخطوط عليها فلوس', I.cash)
      : stat('كاش مع المناديب', tn(money(cashOut)), extra.length ? extra.join('، ') : 'مفيش تحويلات أو شيكات', I.cash),
    future
      ? stat('تقفيل اليوم', 'يوم جاي', 'التقفيل بيتعمل آخر اليوم', I.lock)
      : stat('تقفيل اليوم', h('span', null, tn(num(closedN)), h('small', null, ` من ${num(active.length)}`)), !active.length ? 'مفيش خطوط' : closedN === active.length ? 'كل المناديب قفلوا' : `${nRep(active.length - closedN)} لسه ${active.length - closedN === 1 ? 'مقفلش' : 'مقفلوش'}`, I.lock));

  page('today', 'لوحة اليوم',
    welcome, tips, stats,
    active.length ? h('div', { class: 'reps' }, active.map((x) => repCard(x, date)))
      : h('div', { class: 'card' }, empty(EMPTY, isWorkDay(date) ? 'مفيش خطوط في اليوم ده' : 'الجمعة إجازة', 'اختار يوم تاني من الأسهم فوق.')));
}

function repCard(x, date) {
  const { r, route: rt, stops } = x;
  const os = stops.filter((s) => s.order).map((s) => s.order);
  const doneN = os.filter((o) => o.st !== 'pending').length;
  const counts = Object.keys(STATUS).map((k) => [k, os.filter((o) => o.st === k).length]).filter(([, n]) => n);
  const nextStop = stops.find((s) => s.order && s.order.st === 'pending');
  const closure = M.closureOf(r.id, date);
  const cash = M.cashIn(r.id, date);
  const base = `#/run/${r.id}/${date}`;
  let closeLine;
  if (closure) {
    const diff = closure.handed - closure.expected;
    closeLine = h('span', { class: 'close-line' }, icon(I.lock, 'ic-sm'), 'اليوم اتقفل', diff ? badge(diff < 0 ? `عجز ${money(-diff)}` : `زيادة ${money(diff)}`, diff < 0 ? 'bad' : 'warn') : badge('مظبوط', 'ok'));
  } else closeLine = h('span', { class: 'close-line muted' }, icon(I.unlock, 'ic-sm'), date <= today() ? 'لسه مقفلش اليوم' : 'يوم جاي');
  return h('section', { class: 'card rep-card', 'aria-labelledby': 'rh-' + r.id, 'data-kf': `rep|${r.id}` },
    h('div', { class: 'rep-head' },
      h('span', { class: 'avatar', style: { '--c': r.color } }, r.name.trim().charAt(0)),
      h('div', { class: 'grow' },
        h('h2', { id: 'rh-' + r.id }, r.name),
        h('span', { class: 'sub' }, rt ? routeLabel(rt) : 'مفيش خط في اليوم ده'),
        h('span', { class: 'sub' }, r.vehicle, ' · ', h('span', { class: 'plate' }, r.plate))),
      badge(os.length ? `${num(doneN)} من ${num(os.length)}` : 'مفيش طلبات', doneN === os.length && os.length ? 'ok' : 'acc')),
    h('div', { class: 'rep-body' },
      progress(doneN, os.length, `تقدم ${r.name}: ${num(doneN)} من ${num(os.length)}`),
      counts.length ? h('ul', { class: 'mini-counts' }, counts.map(([k, n]) => h('li', null, h('span', { class: 'dot st-' + k }), `${STATUS[k][0]} ${num(n)}`))) : null,
      h('dl', { class: 'rep-facts' },
        h('div', null, h('dt', null, 'المحطة الجاية'), h('dd', null, nextStop ? shop(nextStop.shop).name : (os.length ? 'خلّص كل الطلبات' : 'مفيش'))),
        date > today()
          ? h('div', null, h('dt', null, 'قيمة الطلبات'), h('dd', null, tn(money(sum(os, orderGross)))))
          : closure
          ? h('div', null, h('dt', null, 'اتسلّم للخزنة'), h('dd', null, tn(money(closure.handed))))
          : h('div', null, h('dt', null, 'كاش معاه'), h('dd', null, tn(money(cash))))),
      closeLine),
    h('div', { class: 'rep-acts' },
      h('a', { class: 'btn btn-primary btn-sm', href: base + '/stops', 'data-k': `rep|${r.id}|run` }, icon(I.route, 'ic-sm'), 'خط السير'),
      h('a', { class: 'btn btn-sm', href: base + '/load', 'data-k': `rep|${r.id}|load` }, icon(I.truck, 'ic-sm'), 'ورقة التحميل'),
      date <= today() ? h('a', { class: 'btn btn-sm', href: base + '/close', 'data-k': `rep|${r.id}|close` }, icon(I.lock, 'ic-sm'), 'تقفيل اليوم') : null));
}

// ------------------------------------------------------------------ a rep's day (phone friendly)
const RUN_TABS = [['stops', 'المحطات', I.route], ['load', 'التحميل', I.truck], ['collect', 'التحصيل', I.cash], ['close', 'التقفيل', I.lock]];
function viewRun(repId, date, tab = 'stops') {
  const r = M.repById(repId);
  if (!r || !okDate(date) || !RUN_TABS.some(([k]) => k === tab)) return notFound();
  const { route: rt, stops } = M.stopsFor(repId, date);
  const os = stops.filter((s) => s.order).map((s) => s.order);
  const doneN = os.filter((o) => o.st !== 'pending').length;
  const closure = M.closureOf(repId, date);
  const tabs = h('nav', { class: 'run-tabs', 'aria-label': 'أجزاء يوم المندوب' }, RUN_TABS.map(([k, l, ic]) => {
    if (k === 'close' && date > today()) return null;
    return h('a', { href: `#/run/${repId}/${date}/${k}`, 'aria-current': k === tab ? 'page' : null, 'data-k': `rt|${k}` }, icon(ic, 'ic-sm'), l);
  }));
  const head = h('section', { class: ['card run-head', tab === 'load' && 'no-print'] },
    h('div', { class: 'run-top' },
      h('a', { class: 'btn btn-ghost btn-sm', href: `#/today/${date}` }, icon(I.back, 'ic-sm'), 'اللوحة'),
      h('span', { class: 'kicker' }, fmtDate(date, { day: true, year: true }))),
    h('div', { class: 'rep-head' },
      h('span', { class: 'avatar', style: { '--c': r.color } }, r.name.trim().charAt(0)),
      h('div', { class: 'grow' },
        h('h1', null, r.name),
        h('span', { class: 'sub' }, rt ? `${routeLabel(rt)} · ` : '', r.vehicle, ' ', h('span', { class: 'plate' }, r.plate))),
      closure ? badge('اليوم اتقفل', 'info') : null),
    os.length ? h('div', { class: 'run-prog' }, progress(doneN, os.length, `${num(doneN)} من ${num(os.length)}`), h('span', { class: 'sub' }, `خلص ${num(doneN)} من ${num(os.length)}`)) : null,
    tabs);
  let body;
  if (tab === 'stops') body = runStops(r, date, stops, closure);
  else if (tab === 'load') body = runLoad(r, date, os, rt);
  else if (tab === 'collect') body = runCollect(r, date, stops, closure);
  else body = runClose(r, date, os, closure);
  page('today', `خط سير ${r.name}`, head, body);
}

function runStops(r, date, stops, closure) {
  if (!stops.length) return h('div', { class: 'card' }, empty(EMPTY, 'مفيش محطات', 'مفيش طلبات أو تحصيل على خط المندوب ده في اليوم ده.'));
  let n = 0;
  return h('ol', { class: 'stops', 'aria-label': 'محطات اليوم بالترتيب' }, stops.map((s) => stopCard(s, ++n, r, date, closure)));
}

function stopCard(s, n, r, date, closure) {
  const sh = shop(s.shop);
  const o = s.order;
  const bal = M.balance(sh.id);
  const chq = M.pendingCheques(sh.id);
  const ag = M.aging(sh.id);
  const locked = !!closure;
  const T = today();
  const k = `st|${sh.id}|`;
  const acts = [];
  const meta = [];
  if (o) {
    meta.push(h('span', null, `طلب ${o.no} · ${nItem(o.lines.length)} · `, tn(money(orderGross(o)))));
    if (o.st === 'pending') {
      if (!locked && date <= T) {
        acts.push(h('button', { class: 'btn btn-primary', type: 'button', 'data-k': k + 'deliver', onclick: () => deliverDialog(o) }, icon(I.check, 'ic-sm'), 'سلّم'));
        acts.push(h('button', { class: 'btn', type: 'button', 'data-k': k + 'reject', onclick: () => failDialog(o, 'rejected') }, icon(I.ban, 'ic-sm'), 'مرفوض'));
        acts.push(h('button', { class: 'btn', type: 'button', 'data-k': k + 'closed', onclick: () => failDialog(o, 'closed') }, icon(I.door, 'ic-sm'), 'مقفول'));
      } else if (date > T) acts.push(h('button', { class: 'btn', type: 'button', 'data-k': k + 'edit', onclick: () => orderDialog({ order: o }) }, icon(I.edit, 'ic-sm'), 'عدّل الطلب'));
    } else {
      const parts = [statusBadge(o.st), h('span', null, 'الساعة ', nw(fmtTime(o.at)))];
      if (isDone(o)) {
        parts.push(h('span', null, 'استلم: ', o.rcv));
        const ret = orderRet(o);
        if (ret) parts.push(h('span', null, 'مرتجع ', tn(money(ret))));
      } else if (o.why) parts.push(h('span', null, o.why));
      meta.push(h('span', { class: 'stop-done' }, parts));
      const paid = db().payments.filter((p) => p.order === o.id);
      if (paid.length) meta.push(h('span', { class: 'stop-paid' }, icon(I.cash, 'ic-sm'), 'اتحصّل ', tn(money(sum(paid, (p) => p.amount))), ` ${paid.map((p) => METHODS[p.method]).join(' و')}`));
      if (!locked && date === T) acts.push(h('button', { class: 'btn btn-ghost', type: 'button', 'data-k': k + 'undo', onclick: () => undoStop(o) }, icon(I.undo, 'ic-sm'), 'تراجع'));
    }
  } else meta.push(h('span', { class: 'sub' }, 'زيارة تحصيل بس، مفيش طلب'));
  if (!locked && date === T && bal > 0) acts.push(h('button', { class: 'btn', type: 'button', 'data-k': k + 'pay', onclick: () => paymentDialog({ shopId: sh.id, repId: r.id, orderId: o && isDone(o) ? o.id : '' }) }, icon(I.cash, 'ic-sm'), 'تحصيل'));
  if (o) acts.push(h('a', { class: 'btn btn-ghost', href: orderHref(o), 'data-k': k + 'inv' }, icon(I.file, 'ic-sm'), o.st === 'pending' ? 'تفاصيل الطلب' : 'الفاتورة'));
  if (sh.phone) acts.push(h('a', { class: 'btn btn-ghost', href: `tel:${sh.phone}`, 'data-k': k + 'call', 'aria-label': `اتصل بـ ${sh.name}، ${fmtPhone(sh.phone)}` }, icon(I.phone, 'ic-sm'), 'اتصل'));
  const st = o ? o.st : 'visit';
  return h('li', { class: `stop is-${st}` },
    h('span', { class: 'stop-n', 'aria-hidden': 'true' }, num(n)),
    h('div', { class: 'stop-main' },
      h('div', { class: 'stop-top' },
        h('h2', { class: 'stop-h' }, h('a', { class: 'stop-name', href: `#/shop/${sh.id}`, 'data-k': k + 'name' }, h('span', { class: 'sr' }, `محطة ${num(n)}: `), sh.name)),
        o ? statusBadge(o.st) : badge('تحصيل', 'neutral')),
      h('div', { class: 'stop-addr' }, h('span', null, sh.address), h('span', null, sh.owner), sh.phone ? h('span', { class: 'num' }, fmtPhone(sh.phone)) : null),
      h('div', { class: 'stop-meta' }, meta),
      h('div', { class: 'stop-bal' },
        bal > 0 ? h('span', null, 'عليه ', h('b', { class: 'tnum nw' }, money(bal))) : h('span', { class: 'muted' }, bal < 0 ? `له رصيد ${money(-bal)}` : 'مفيش عليه فلوس'),
        chq > 0 ? badge(`منه شيكات تحت التحصيل ${money(chq)}`, 'info') : null,
        ag.overdue > 0 ? badge(`متأخر ${money(ag.overdue)}`, 'bad') : null,
        bal > sh.limit ? badge('فوق حد الائتمان', 'warn') : null),
      acts.length ? h('div', { class: 'stop-acts' }, acts) : null));
}

function runLoad(r, date, os, rt) {
  const map = new Map();
  for (const o of os) for (const l of o.lines) {
    const m = map.get(l.item) || { load: 0, out: 0, back: 0 };
    m.load += l.qty;
    if (isDone(o)) { m.out += l.qty - l.ret; m.back += l.ret; } else if (o.st !== 'pending') m.back += l.qty;
    map.set(l.item, m);
  }
  const rows = [...map.entries()].map(([id, m]) => ({ it: item(id), ...m })).sort((a, b) => a.it.cat.localeCompare(b.it.cat, 'ar') || a.it.name.localeCompare(b.it.name, 'ar'));
  const tot = { load: sum(rows, (x) => x.load), out: sum(rows, (x) => x.out), back: sum(rows, (x) => x.back) };
  const value = sum(os, orderGross);
  if (!rows.length) return h('div', { class: 'card' }, empty(EMPTY, 'مفيش حاجة تتحمل', 'مفيش طلبات للمندوب ده في اليوم ده.'));
  return h('section', { class: 'card tbl-wrap load-sheet', 'aria-labelledby': 'ld-h' },
    h('div', { class: 'card-head' },
      h('div', null, h('h2', { id: 'ld-h' }, 'ورقة تحميل العربية'), h('p', { class: 'sub' }, `${rt ? routeLabel(rt) + ' · ' : ''}${nOrder(os.length)} · ${nItem(rows.length)} · قيمة البضاعة ${money(value)}`)),
      h('button', { class: 'btn btn-sm no-print', type: 'button', onclick: () => window.print() }, icon(I.print, 'ic-sm'), 'اطبع')),
    h('p', { class: 'print-only print-title' }, `${db().company.name} · ورقة تحميل ${r.name} · ${fmtDate(date, { day: true, year: true })} · ${r.plate}`),
    h('table', { class: 'tbl tbl-stack tbl-load' },
      h('thead', null, h('tr', null, ['الصنف', 'العبوة', 'اتحمل', 'اتسلم', 'راجع المخزن'].map((t, i) => h('th', { scope: 'col', class: i > 1 ? 't-end' : null }, t)), h('th', { scope: 'col', class: 'print-only chk-col' }, 'مراجعة'))),
      h('tbody', null, rows.map((x) => h('tr', null,
        h('td', { class: 't-main' }, x.it.name),
        h('td', { 'data-l': 'العبوة', class: 'muted l-unit' }, x.it.unit),
        h('td', { 'data-l': 'اتحمل', class: 't-end l-load' }, h('b', { class: 'tnum' }, num(x.load))),
        h('td', { 'data-l': 'اتسلم', class: 't-end tnum l-out' }, num(x.out)),
        h('td', { 'data-l': 'راجع', class: 't-end tnum l-back' }, x.back ? h('b', { class: 'warn-text' }, num(x.back)) : '0'),
        h('td', { class: 'print-only chk-col' })))),
      h('tfoot', null, h('tr', null,
        h('td', { class: 't-main' }, 'الإجمالي'), h('td', { class: 'muted l-unit' }, nItem(rows.length)),
        h('td', { class: 't-end l-load', 'data-l': 'اتحمل' }, h('b', { class: 'tnum' }, nPack(tot.load))),
        h('td', { class: 't-end l-out', 'data-l': 'اتسلم' }, h('b', { class: 'tnum' }, num(tot.out))),
        h('td', { class: 't-end l-back', 'data-l': 'راجع' }, h('b', { class: 'tnum' }, num(tot.back))),
        h('td', { class: 'print-only chk-col' })))),
    h('p', { class: 'sub card-foot' }, '«راجع المخزن» = المرتجع من المحلات + طلبات المحلات اللي رفضت أو كانت مقفولة. الطلبات اللي لسه متسلمتش محسوبة في «اتحمل» بس.'),
    h('div', { class: 'print-only sign-row' },
      h('span', null, 'توقيع أمين المخزن عند التحميل: ____________'),
      h('span', null, 'توقيع المندوب: ____________'),
      h('span', null, 'توقيع أمين المخزن عند الرجوع: ____________')));
}

function runCollect(r, date, stops, closure) {
  const shopIds = [...new Set(stops.map((s) => s.shop))];
  const pays = M.repPayments(r.id, date);
  const rows = shopIds.map((sid) => ({ sh: shop(sid), bal: M.balance(sid), chq: M.pendingCheques(sid), ag: M.aging(sid), got: sum(pays.filter((p) => p.shop === sid), (p) => p.amount) }))
    .filter((x) => x.bal > 0 || x.got > 0);
  const due = sum(rows, (x) => Math.max(0, x.ag.overdue));
  const owed = sum(rows, (x) => Math.max(0, x.bal));
  const got = sum(pays, (p) => p.amount);
  const gotChq = sum(pays.filter(isCheque), amt);
  const canPay = !closure && date === today();
  return h('div', { class: 'stack' },
    h('div', { class: 'stats stats-3' },
      stat('اتحصّل في اليوم ده', tn(money(got)), gotChq ? `${nPay(pays.length)}، منها شيكات ${money(gotChq)}` : nPay(pays.length), I.cash),
      stat('متأخر عن ميعاد السداد', tn(money(due)), 'على محلات الخط ده', I.alert),
      stat('إجمالي اللي على محلات الخط', tn(money(owed)), nShop(rows.filter((x) => x.bal > 0).length), I.wallet)),
    h('section', { class: 'card', 'aria-labelledby': 'col-h' },
      sectionHead('col-h', 'المطلوب تحصيله على الخط', h('span', { class: 'sub' }, 'مترتب بالمتأخر الأول')),
      rows.length ? h('ul', { class: 'list' }, rows.sort((a, b) => b.ag.overdue - a.ag.overdue || b.bal - a.bal).map((x) => h('li', null,
        h('div', { class: 'grow' },
          h('a', { class: 'row-link', href: `#/shop/${x.sh.id}` }, x.sh.name),
          h('div', { class: 'sub' }, 'عليه ', tn(money(x.bal)), x.chq ? h('span', null, ' · منه شيكات ', tn(money(x.chq))) : null, x.ag.overdue ? h('span', null, ' · متأخر ', tn(money(x.ag.overdue))) : null, x.got ? h('span', null, date === today() ? ' · اتحصّل النهارده ' : ' · اتحصّل في اليوم ده ', tn(money(x.got))) : null)),
        canPay && x.bal > 0 ? h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `col|${x.sh.id}`, onclick: () => paymentDialog({ shopId: x.sh.id, repId: r.id }) }, icon(I.cash, 'ic-sm'), 'تحصيل') : null)))
        : empty(null, 'مفيش تحصيل', 'محدش على الخط ده عليه فلوس.')),
    pays.length ? h('section', { class: 'card', 'aria-labelledby': 'pl-h' },
      sectionHead('pl-h', 'الدفعات اللي اتسجلت'),
      h('ul', { class: 'list' }, pays.sort((a, b) => a.at.localeCompare(b.at)).map((p) => h('li', null,
        h('span', { class: 'tnum sub' }, fmtTime(p.at)),
        h('span', { class: 'grow' }, shop(p.shop).name),
        badge(METHODS[p.method], p.method === 'cash' ? 'acc' : 'neutral'),
        h('b', { class: 'tnum nw' }, money(p.amount)))))) : null);
}

function runClose(r, date, os, closure) {
  if (date > today()) return h('div', { class: 'card' }, empty(EMPTY, 'اليوم ده لسه مجاش', 'التقفيل بيتعمل آخر اليوم بعد ما المندوب يرجع.'));
  const pays = M.repPayments(r.id, date);
  const cashPays = pays.filter((p) => p.method === 'cash').sort((a, b) => a.at.localeCompare(b.at));
  const nonCash = pays.filter((p) => p.method !== 'cash');
  const expected = sum(cashPays, (p) => p.amount);
  const pending = os.filter((o) => o.st === 'pending');
  const cashList = h('section', { class: 'card', 'aria-labelledby': 'cl-h' },
    sectionHead('cl-h', 'الكاش اللي المفروض يسلّمه', h('b', { class: 'tnum' }, money(expected))),
    cashPays.length ? h('ul', { class: 'list' }, cashPays.map((p) => h('li', null, h('span', { class: 'tnum sub' }, fmtTime(p.at)), h('span', { class: 'grow' }, shop(p.shop).name), h('b', { class: 'tnum nw' }, money(p.amount)))))
      : empty(null, 'مفيش كاش', 'المندوب ماحصّلش كاش في اليوم ده.'),
    nonCash.length ? h('p', { class: 'sub card-foot' }, `مش محسوب في الكاش: ${nPay(nonCash.length)} بتحويل أو شيك بإجمالي ${money(sum(nonCash, (p) => p.amount))}.`) : null);

  if (closure) {
    const diff = closure.handed - closure.expected;
    const now = expected !== closure.expected;
    return h('div', { class: 'grid g-side' },
      h('section', { class: 'card card-pad close-done', 'aria-labelledby': 'cd-h' },
        h('h2', { id: 'cd-h', class: 'h-sm' }, 'اليوم اتقفل الساعة ', nw(fmtTime(closure.at))),
        h('dl', { class: 'recon' },
          h('div', null, h('dt', null, 'المفروض يسلّم'), h('dd', null, tn(money(closure.expected)))),
          h('div', null, h('dt', null, 'سلّم فعلا'), h('dd', null, tn(money(closure.handed)))),
          h('div', { class: diff < 0 ? 'is-bad' : diff > 0 ? 'is-warn' : 'is-ok' }, h('dt', null, 'الفرق'), h('dd', null, diff === 0 ? 'مظبوط' : diff < 0 ? h('span', null, 'عجز ', tn(money(-diff))) : h('span', null, 'زيادة ', tn(money(diff)))))),
        closure.note ? h('p', { class: 'sub' }, 'ملاحظة: ', closure.note) : null,
        closure.moved ? h('p', { class: 'sub' }, `اتأجل ${nOrder(closure.moved)} للزيارة الجاية.`) : null,
        now ? h('p', { class: 'note' }, `الكاش المسجّل دلوقتي ${money(expected)}، مختلف عن وقت التقفيل.`) : null,
        h('button', { class: 'btn top-gap', type: 'button', 'data-k': `cl|${r.id}|reopen`, onclick: () => reopenDay(r, date) }, icon(I.unlock, 'ic-sm'), 'افتح اليوم تاني')),
      cashList);
  }

  const fHand = field({ label: 'المبلغ اللي المندوب سلّمه (جنيه)', name: 'handed', type: 'text', required: true, attrs: { inputmode: 'numeric', autocomplete: 'off', maxlength: 12 }, dir: 'ltr', hint: 'اعدّ الكاش اللي اتسلّم للخزنة واكتبه هنا.' });
  const fNote = field({ label: 'ملاحظة', name: 'note', type: 'textarea', rows: 2, attrs: { maxlength: 200 }, hint: 'مطلوبة لو فيه عجز أو زيادة.' });
  const diffOut = h('output', { class: 'diff-out', 'aria-live': 'polite' }, 'اكتب المبلغ عشان يظهر الفرق');
  let moveBox = null; let moveCb = null;
  if (pending.length) {
    moveCb = h('input', { type: 'checkbox', id: uid('mv'), name: 'move' });
    moveBox = h('div', { class: 'field wide' },
      h('p', { class: 'note' }, `لسه فيه ${nOrder(pending.length)} متسلمتش. سجّل حالتها من «المحطات»، أو أجّلها للزيارة الجاية.`),
      h('label', { class: 'chk', for: moveCb.id }, moveCb, `أجّل ${pending.length === 1 ? 'الطلب' : pending.length === 2 ? 'الطلبين' : `الـ ${nOrder(pending.length)}`} لزيارة الخط الجاية`));
  }
  const upd = () => {
    const v = readInt(fHand.input);
    diffOut.className = 'diff-out';
    if (v === null) { diffOut.textContent = 'اكتب المبلغ عشان يظهر الفرق'; return; }
    const d = v - expected;
    diffOut.classList.add(d < 0 ? 'is-bad' : d > 0 ? 'is-warn' : 'is-ok');
    diffOut.textContent = d === 0 ? 'مظبوط، مفيش فرق' : d < 0 ? `عجز ${money(-d)}` : `زيادة ${money(d)}`;
  };
  fHand.input.addEventListener('input', upd);
  const problem = formErr();
  const form = h('form', { class: 'form', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    problem.hidden = true;
    const v = readInt(fHand.input);
    setError(fHand, v === null || v > 1e8 ? 'اكتب المبلغ بالجنيه، أرقام بس من غير كسور' : '');
    if (v === null || v > 1e8) { fHand.input.focus(); return; }
    const note = cleanText(fNote.input.value).trim().slice(0, 200);
    const nowExpected = M.cashIn(r.id, date);
    setError(fNote, v !== nowExpected && note.length < 3 ? 'اكتب سبب العجز أو الزيادة' : '');
    if (v !== nowExpected && note.length < 3) { fNote.input.focus(); return; }
    const pend = M.ordersFor(r.id, date).filter((o) => o.st === 'pending');
    if (pend.length && !(moveCb && moveCb.checked)) { showErr(problem, `لسه فيه ${nOrder(pend.length)} متسلمتش. سجّل حالتها أو علّم على «أجّل» الأول.`); return; }
    if (dayClosed(r.id, date)) { toast('اليوم ده اتقفل من شاشة تانية', 'warn'); router.refresh(); return; }
    if (nowExpected > MAX_DAY_CASH) { showErr(problem, `كاش ${r.name} في اليوم ده ${money(nowExpected)}، وده أكبر من اللي النظام يقبله في يوم واحد (${money(MAX_DAY_CASH)}). راجع الدفعات المسجّلة الأول.`); return; }
    let moved = 0;
    for (const o of pend) { if (moveOrderNext(o)) moved++; }
    db().closures.push({ id: uid('c'), rep: r.id, date, expected: nowExpected, handed: v, at: nowHHMM(), note, moved });
    if (!store.save()) return;
    const d = v - nowExpected;
    toast(d === 0 ? `اتقفل يوم ${r.name}، الحساب مظبوط` : d < 0 ? `اتقفل يوم ${r.name} وفيه عجز ${money(-d)}` : `اتقفل يوم ${r.name} وفيه زيادة ${money(d)}`, d < 0 ? 'warn' : 'ok');
  } },
  h('dl', { class: 'recon' }, h('div', null, h('dt', null, 'المفروض يسلّم كاش'), h('dd', null, tn(money(expected))))),
  fHand, diffOut, fNote, moveBox, problem,
  h('button', { class: 'btn btn-primary', type: 'submit', 'data-k': `cl|${r.id}|save` }, icon(I.lock, 'ic-sm'), 'اقفل اليوم'));
  return h('div', { class: 'grid g-side' },
    h('section', { class: 'card card-pad', 'aria-labelledby': 'cf-h' }, h('h2', { id: 'cf-h', class: 'h-sm' }, 'تقفيل يوم ', r.name), form),
    cashList);
}

// Move a pending order to the route's next visit that has no order for the shop yet.
function moveOrderNext(o) {
  const rt = route(o.route);
  if (!rt) return false;
  const dates = nextRouteDates(rt, iso(addDays(o.date, 1)), 8);
  const free = dates.find((d) => !db().orders.some((x) => x.shop === o.shop && x.date === d) && !dayClosed(rt.rep, d));
  if (!free) return false;
  o.date = free; o.rep = rt.rep;
  return true;
}

async function reopenDay(r, date) {
  const what = date === today()
    ? 'وتقدر تعدّل التسليمات والتحصيل وتقفل من جديد.'
    : 'وتقدر تسجّل دفعة كاش ناقصة على المندوب بتاريخ اليوم ده من «تسجيل دفعة»، وبعدين تقفل من جديد.';
  const ok = await confirmBox('فتح اليوم تاني', `هيتشال تقفيل يوم ${r.name} ${fmtDate(date, { day: true })}، ${what} الطلبات اللي اتأجلت هتفضل في ميعادها الجديد.`, { ok: 'افتح اليوم' });
  if (!ok) return;
  const i = db().closures.findIndex((x) => x.rep === r.id && x.date === date);
  if (i < 0) return;
  db().closures.splice(i, 1); if (store.save()) toast('اليوم اتفتح تاني');
}

// ------------------------------------------------------------------ delivery
function deliverDialog(o) {
  const sh = shop(o.shop);
  if (o.st !== 'pending') { toast('الطلب ده اتسجلت حالته خلاص', 'warn'); return; }
  if (o.date > today()) { toast('مينفعش تسلّم طلب ميعاده لسه مجاش', 'warn'); return; }
  if (dayClosed(o.rep, o.date)) { toast('يوم المندوب اتقفل، افتحه الأول من «التقفيل»', 'warn'); return; }
  const balBefore = M.balance(sh.id);
  const rows = o.lines.map((l) => {
    const it = item(l.item);
    const fRet = field({ label: 'رجع كام', name: 'ret', type: 'text', value: '', attrs: { inputmode: 'numeric', autocomplete: 'off', maxlength: 5, placeholder: '0', 'aria-label': `الكمية اللي رجعت من ${it.name}` }, dir: 'ltr' });
    const fWhy = field({ label: 'سبب المرتجع', name: 'reason', type: 'select', options: [['', 'اختار السبب'], ...RET_REASONS] });
    fWhy.hidden = true;
    const row = h('li', { class: 'dl-line' },
      h('div', { class: 'dl-item' }, h('b', null, it.name), h('span', { class: 'sub' }, `${num(l.qty)} × ${it.unit} · `, tn(money(l.qty * l.price)))),
      fRet, fWhy);
    fRet.input.addEventListener('input', () => { const v = readInt(fRet.input); fWhy.hidden = !(v > 0); upd(); });
    return { l, it, fRet, fWhy, row };
  });
  const fRcv = field({ label: 'اسم اللي استلم', name: 'rcv', required: true, attrs: { maxlength: 60, autocomplete: 'off', placeholder: 'مثلا صاحب المحل أو العامل' } });
  const fAt = field({ label: 'الساعة', name: 'at', type: 'time', value: nowHHMM(), required: true });
  const fPaid = field({ label: 'اتحصّل وقت التسليم (جنيه)', name: 'paid', type: 'text', value: '', attrs: { inputmode: 'numeric', autocomplete: 'off', maxlength: 10, placeholder: '0' }, dir: 'ltr' });
  const fMethod = field({ label: 'طريقة الدفع', name: 'method', type: 'select', options: [['cash', 'كاش'], ['transfer', 'تحويل']], value: 'cash' });
  const sumOut = h('output', { class: 'dl-sum', 'aria-live': 'polite' });
  const problem = formErr();
  const retVal = () => sum(rows, (x) => { const v = readInt(x.fRet.input); return v && v <= x.l.qty ? v * x.l.price : 0; });
  function upd() {
    const net = orderGross(o) - retVal();
    const paid = readInt(fPaid.input) || 0;
    mount(sumOut,
      h('span', null, 'صافي الفاتورة ', h('b', { class: 'tnum' }, money(net))),
      h('span', null, 'الرصيد قبلها ', h('b', { class: 'tnum' }, money(balBefore))),
      h('span', null, 'بعد التسليم والدفع ', h('b', { class: 'tnum' }, money(balBefore + net - paid))));
  }
  fPaid.input.addEventListener('input', upd);
  upd();
  formDialog({
    title: `تسليم طلب ${sh.name}`, size: 'lg', formClass: 'form cols',
    body: [
      h('p', { class: 'muted wide' }, `طلب رقم ${o.no} · ${nItem(o.lines.length)} · إجمالي `, tn(money(orderGross(o))), '. لو المحل رجّع حاجة اكتب الكمية واختار السبب.'),
      h('ul', { class: 'dl-lines wide', 'aria-label': 'أصناف الطلب' }, rows.map((x) => x.row)),
      fRcv, fAt, fPaid, fMethod, h('div', { class: 'wide' }, sumOut), problem,
    ],
    okLabel: 'سجّل التسليم', okIcon: I.check,
    onOk: () => {
      problem.hidden = true;
      let bad = null;
      for (const x of rows) {
        const v = readInt0(x.fRet.input);
        const e1 = v === null ? 'اكتب رقم صحيح (سيبه فاضي لو مفيش مرتجع)' : v > x.l.qty ? `أقصى مرتجع ${num(x.l.qty)}` : '';
        setError(x.fRet, e1);
        const e2 = !e1 && v > 0 && !RET_REASONS.includes(x.fWhy.input.value) ? 'اختار سبب المرتجع' : '';
        setError(x.fWhy, e2);
        if (!bad && (e1 || e2)) bad = e1 ? x.fRet.input : x.fWhy.input;
      }
      const rcv = cleanText(fRcv.input.value).trim();
      setError(fRcv, rcv.length < 2 ? 'اكتب اسم اللي استلم البضاعة' : '');
      if (!bad && rcv.length < 2) bad = fRcv.input;
      setError(fAt, validTime(fAt.input.value) ? '' : 'اختار الساعة');
      if (!bad && !validTime(fAt.input.value)) bad = fAt.input;
      const paid = readInt0(fPaid.input);
      setError(fPaid, paid === null ? 'اكتب المبلغ بالجنيه أرقام بس (سيبه فاضي لو مدفعش)' : '');
      if (!bad && paid === null) bad = fPaid.input;
      if (bad) { bad.focus(); return false; }
      const rets = rows.map((x) => readInt0(x.fRet.input));
      if (rows.every((x, i) => rets[i] === x.l.qty)) { showErr(problem, 'المحل رجّع الطلب كله. سجّله «مرفوض» بدل التسليم.'); return false; }
      const net = orderGross(o) - sum(rows, (x, i) => rets[i] * x.l.price);
      const maxPay = Math.max(0, M.balance(sh.id) + net);
      if (paid > maxPay) { setError(fPaid, `أكبر من كل اللي على المحل (${money(maxPay)})`); fPaid.input.focus(); return false; }
      if (paid > MAX_PAY) { setError(fPaid, `أقصى دفعة واحدة ${money(MAX_PAY)}`); fPaid.input.focus(); return false; }
      if (paid > 0 && fMethod.input.value !== 'transfer' && M.cashIn(o.rep, o.date) + paid > MAX_DAY_CASH) { setError(fPaid, `كده كاش المندوب في اليوم ده هيعدّي ${money(MAX_DAY_CASH)}. سجّلها تحويل أو على المكتب.`); fPaid.input.focus(); return false; }
      if (o.st !== 'pending' || dayClosed(o.rep, o.date)) { toast('الطلب اتغير من شاشة تانية', 'warn'); return true; }
      rows.forEach((x, i) => { x.l.ret = rets[i]; x.l.reason = rets[i] > 0 ? x.fWhy.input.value : ''; });
      o.st = rets.some((v) => v > 0) ? 'partial' : 'delivered';
      o.at = fAt.input.value; o.rcv = rcv.slice(0, 60); o.why = '';
      const method = fMethod.input.value === 'transfer' ? 'transfer' : 'cash';
      // the payment belongs to the order's day, so it lands in that day's cash count
      if (paid > 0) db().payments.push({ id: uid('p'), shop: sh.id, date: o.date, at: o.at, amount: paid, method, rep: method === 'cash' ? o.rep : '', order: o.id, ref: '', chq: null, note: '' });
      if (!store.save()) return true;
      toast(o.st === 'partial' ? `اتسلم ${sh.name} جزئي ومرتجع ${money(orderRet(o))}` : `اتسلم طلب ${sh.name}`);
      return true;
    },
  });
}

function failDialog(o, kind) {
  const sh = shop(o.shop);
  if (o.st !== 'pending' || o.date > today() || dayClosed(o.rep, o.date)) { toast('مينفعش تغيّر حالة الطلب ده دلوقتي', 'warn'); return; }
  const rt = route(o.route);
  const nextD = rt ? nextRouteDates(rt, iso(addDays(o.date, 1)), 8).find((d) => !db().orders.some((x) => x.shop === o.shop && x.date === d)) : null;
  const fWhy = kind === 'rejected'
    ? field({ label: 'سبب الرفض', name: 'why', type: 'select', required: true, options: [['', 'اختار السبب'], ...REJECT_REASONS] })
    : field({ label: 'ملاحظة', name: 'why', attrs: { maxlength: 120, placeholder: 'مثلا مقفول للصلاة أو مسافر' } });
  const fAt = field({ label: 'الساعة', name: 'at', type: 'time', value: nowHHMM(), required: true });
  const again = h('input', { type: 'checkbox', id: uid('ag'), checked: kind === 'closed' && !!nextD });
  formDialog({
    title: kind === 'rejected' ? `${sh.name} رفض الطلب` : `${sh.name} كان مقفول`,
    body: [h('p', { class: 'muted wide' }, `طلب رقم ${o.no} بقيمة `, tn(money(orderGross(o))), '. مش هيتسجل على حساب المحل، والبضاعة ترجع المخزن.'),
      fWhy, fAt,
      nextD ? h('label', { class: 'chk wide', for: again.id }, again, `اعمل نفس الطلب في زيارة الخط الجاية (${fmtDate(nextD, { day: true })})`) : null],
    okLabel: kind === 'rejected' ? 'سجّل الرفض' : 'سجّل إنه مقفول', okIcon: kind === 'rejected' ? I.ban : I.door,
    onOk: () => {
      const why = kind === 'rejected' ? fWhy.input.value : cleanText(fWhy.input.value).trim().slice(0, 120);
      if (kind === 'rejected' && !REJECT_REASONS.includes(why)) { setError(fWhy, 'اختار سبب الرفض'); fWhy.input.focus(); return false; }
      if (!validTime(fAt.input.value)) { setError(fAt, 'اختار الساعة'); fAt.input.focus(); return false; }
      if (o.st !== 'pending') { toast('الطلب اتغير من شاشة تانية', 'warn'); return true; }
      o.st = kind; o.at = fAt.input.value; o.why = why || (kind === 'closed' ? 'المحل كان مقفول' : ''); o.rcv = '';
      if (nextD && again.checked && !db().orders.some((x) => x.shop === o.shop && x.date === nextD)) {
        const no = db().nextNo++;
        db().orders.push({ id: orderId(no), no, shop: o.shop, route: o.route, rep: rt.rep, date: nextD, lines: o.lines.map((l) => ({ item: l.item, qty: l.qty, price: l.price, ret: 0, reason: '' })), st: 'pending', at: '', rcv: '', why: '', note: `بدل طلب ${o.no}`, created: today(), over: '' });
      }
      if (!store.save()) return true;
      toast(kind === 'rejected' ? 'اتسجل الرفض' : 'اتسجل إن المحل كان مقفول');
      return true;
    },
  });
}

async function undoStop(o) {
  const linked = db().payments.filter((p) => p.order === o.id);
  const txt = linked.length ? `هيرجع الطلب «لسه» وهتتمسح ${nPay(linked.length)} اتسجلت معاه بإجمالي ${money(sum(linked, (p) => p.amount))}.` : 'هيرجع الطلب «لسه» وتقدر تسجّل حالته من جديد.';
  if (!(await confirmBox('تراجع عن حالة الطلب', txt, { ok: 'تراجع' }))) return;
  if (o.st === 'pending' || dayClosed(o.rep, o.date) || o.date !== today()) { toast('مينفعش التراجع دلوقتي', 'warn'); return; }
  db().payments = db().payments.filter((p) => p.order !== o.id);
  o.st = 'pending'; o.at = ''; o.rcv = ''; o.why = '';
  for (const l of o.lines) { l.ret = 0; l.reason = ''; }
  if (store.save()) toast('رجع الطلب «لسه»');
}

// ------------------------------------------------------------------ payments
function paymentDialog({ shopId = '', repId = '', orderId = '' }) {
  const T = today();
  const fShop = field({ label: 'المحل', name: 'shop', type: 'select', required: true, options: [] });
  fillShopSelect(fShop.input, shopId);
  const fAmount = field({ label: 'المبلغ (جنيه)', name: 'amount', type: 'text', required: true, attrs: { inputmode: 'numeric', autocomplete: 'off', maxlength: 10 }, dir: 'ltr' });
  const fMethod = field({ label: 'طريقة الدفع', name: 'method', type: 'select', options: Object.entries(METHODS), value: 'cash' });
  const fRep = field({ label: 'مين استلم الفلوس', name: 'rep', type: 'select', options: [['', 'المكتب (الخزنة)'], ...db().reps.map((r) => [r.id, r.name])], value: repId });
  // Payments can be dated as far back as the sample history (and the oldest day close) goes.
  const payMin = RANGE_MIN();
  const fDate = field({ label: 'تاريخ الدفع', name: 'date', type: 'date', value: T, required: true, attrs: { max: T, min: payMin } });
  const fNo = field({ label: 'رقم الشيك', name: 'no', required: true, attrs: { inputmode: 'numeric', maxlength: 12, autocomplete: 'off' }, dir: 'ltr' });
  const fBank = field({ label: 'البنك', name: 'bank', required: true, attrs: { maxlength: 60 } });
  const fDue = field({ label: 'ميعاد صرف الشيك', name: 'due', type: 'date', required: true, attrs: { min: T, max: iso(addDays(T, 180)) }, hint: 'البنوك بتصرف الشيكات من الأحد للخميس.' });
  // A cheque dated on a Friday or Saturday clears on the next bank day; say so as soon as the date is picked.
  const dueNote = h('p', { class: 'note wide', 'aria-live': 'polite', hidden: true });
  const syncDue = () => {
    const v = fDue.input.value;
    const show = fMethod.input.value === 'cheque' && validDate(v) && !isBankDay(v);
    dueNote.hidden = !show;
    dueNote.textContent = show ? `${DAY_NAMES[toDate(v).getDay()]} إجازة بنوك، فالشيك هيتسجل إنه يستحق يوم ${fmtDate(bankDay(v), { day: true })}.` : '';
  };
  fDue.input.addEventListener('change', syncDue);
  fDue.input.addEventListener('input', syncDue);
  const fRef = field({ label: 'رقم التحويل (لو موجود)', name: 'ref', attrs: { maxlength: 30, autocomplete: 'off' }, dir: 'ltr' });
  const fNote = field({ label: 'ملاحظة', name: 'note', attrs: { maxlength: 200 }, wide: true });
  const info = h('div', { class: 'pay-info wide', 'aria-live': 'polite' });
  const problem = formErr();
  const chqBox = [fNo, fBank, fDue];
  function sync() {
    const m = fMethod.input.value;
    for (const f of chqBox) f.hidden = m !== 'cheque';
    syncDue();
    fRef.hidden = m !== 'transfer';
    const sid = fShop.input.value;
    if (!sid) { mount(info, h('span', { class: 'muted' }, 'اختار المحل عشان يظهر رصيده.')); return; }
    const bal = M.balance(sid); const ag = M.aging(sid); const chq = M.pendingCheques(sid);
    const v = readInt(fAmount.input) || 0;
    mount(info,
      h('span', null, 'عليه دلوقتي ', h('b', { class: 'tnum' }, money(bal))),
      chq ? h('span', null, 'منه شيكات تحت التحصيل ', h('b', { class: 'tnum' }, money(chq))) : null,
      ag.overdue ? h('span', null, 'منه متأخر ', h('b', { class: 'tnum' }, money(ag.overdue))) : null,
      v ? h('span', null, m === 'cheque' ? 'بعد ما الشيك يتصرف ' : 'بعد الدفعة ', h('b', { class: 'tnum' }, money(bal - v))) : null,
      m === 'cheque' ? h('span', { class: 'sub' }, 'الشيك بيتخصم من الحساب يوم ما يتصرف، ولحد كده بيفضل ظاهر تحت التحصيل.') : null,
      v > bal ? h('span', { class: 'warn-text' }, `الدفعة أكبر من المديونية، هيبقى للمحل رصيد ${money(v - Math.max(bal, 0))}`) : null);
  }
  for (const f of [fShop, fAmount, fMethod]) f.input.addEventListener(f === fAmount ? 'input' : 'change', sync);
  // a cheque cannot fall due before the day it was received
  fDate.input.addEventListener('change', () => { if (validDate(fDate.input.value)) fDue.input.min = fDate.input.value; });
  sync();
  formDialog({
    title: 'تسجيل دفعة', body: [fShop, fAmount, fMethod, fRep, fDate, fRef, fNo, fBank, fDue, dueNote, fNote, info, problem], okLabel: 'سجّل الدفعة', okIcon: I.check,
    onOk: () => {
      problem.hidden = true;
      const sid = fShop.input.value; const sh = M.shopById(sid);
      setError(fShop, sh ? '' : 'اختار المحل');
      const amount = readInt(fAmount.input);
      setError(fAmount, amount === null || amount < 1 || amount > MAX_PAY ? `اكتب مبلغ صحيح بالجنيه، من 1 لـ ${num(MAX_PAY)}` : '');
      const method = own(METHODS, fMethod.input.value) ? fMethod.input.value : 'cash';
      const date = fDate.input.value;
      setError(fDate, !validDate(date) || date > T || date < payMin ? `اختار تاريخ من ${fmtDate(payMin)} لحد النهارده` : '');
      const rp = fRep.input.value && M.repById(fRep.input.value) ? fRep.input.value : '';
      let chq = null;
      if (method === 'cheque') {
        const no = latinDigits(fNo.input.value).trim(); const bank = cleanText(fBank.input.value).trim(); const due = fDue.input.value;
        setError(fNo, /^\d{4,12}$/.test(no) ? '' : 'رقم الشيك من 4 لـ 12 رقم');
        setError(fBank, bank.length >= 2 ? '' : 'اكتب اسم البنك');
        setError(fDue, validDate(due) && due >= date && due <= iso(addDays(T, 180)) ? '' : 'اختار ميعاد صرف من تاريخ الدفع لحد 6 شهور');
        chq = { no, bank: bank.slice(0, 60), due: validDate(due) ? bankDay(due) : due, st: 'pending', on: '' };
      }
      const bad = [fShop, fAmount, fDate, fNo, fBank, fDue].find((f) => !f.hidden && f.classList.contains('has-err'));
      if (bad) { bad.input.focus(); return false; }
      // cash with a rep has to land in one of that rep's working days, or no day close would ever count it
      if (rp && method === 'cash' && validDate(date) && (!isWorkDay(date) || !M.routeOf(rp, date))) { setError(fDate, `${rep(rp).name} مكانش على خط ${isWorkDay(date) ? 'في اليوم ده' : 'يوم الجمعة'}. اختار يوم من أيام خطه، أو سجّل الدفعة على المكتب.`); fDate.input.focus(); return false; }
      if (rp && method === 'cash' && dayClosed(rp, date)) { showErr(problem, `يوم ${rep(rp).name} ${fmtDate(date, { day: true })} اتقفل. افتحه الأول أو سجّل الدفعة على المكتب.`); return false; }
      if (rp && method === 'cash' && M.cashIn(rp, date) + amount > MAX_DAY_CASH) { showErr(problem, `كده كاش ${rep(rp).name} في اليوم ده هيعدّي ${money(MAX_DAY_CASH)}، وده أكبر من اللي النظام يقبله في يوم واحد. سجّل الدفعة على المكتب.`); return false; }
      db().payments.push({
        id: uid('p'), shop: sid, date, at: date === T ? nowHHMM() : '12:00', amount, method, rep: rp,
        order: orderId && db().orders.some((o) => o.id === orderId && o.shop === sid) ? orderId : '',
        ref: method === 'transfer' ? latinDigits(fRef.input.value).replace(/[^\w-]/g, '').slice(0, 30) : '', chq,
        note: cleanText(fNote.input.value).trim().slice(0, 200),
      });
      if (!store.save()) return true;
      toast(method === 'cheque' ? `اتسجل شيك ${money(amount)} من ${sh.name} تحت التحصيل${chq.due !== fDue.input.value ? `، ويستحق ${fmtDate(chq.due, { day: true })}` : ''}` : `اتسجلت دفعة ${money(amount)} من ${sh.name}`);
      return true;
    },
  });
}
// A select of shops grouped by route.
function fillShopSelect(sel, value) {
  sel.append(h('option', { value: '' }, 'اختار المحل'));
  for (const rt of db().routes) {
    const g = h('optgroup', { label: `${routeLabel(rt)} (${rep(rt.rep).name})` });
    for (const sid of rt.stops) { const s = M.shopById(sid); if (s) g.append(h('option', { value: s.id, selected: s.id === value }, s.name)); }
    sel.append(g);
  }
  sel.value = value || '';
}

async function chequeSet(p, st) {
  const sh = shop(p.shop);
  const ok = await confirmBox(st === 'cleared' ? 'الشيك اتصرف' : 'الشيك اترفض',
    st === 'cleared' ? `شيك رقم ${p.chq.no} من ${sh.name} بمبلغ ${money(p.amount)} هيتسجل إنه اتصرف، والمبلغ هيتخصم من حساب المحل النهارده.` : `شيك رقم ${p.chq.no} من ${sh.name} بمبلغ ${money(p.amount)} هيتسجل إنه اترفض، والمبلغ هيفضل على حساب المحل لحد ما يدفعه.`,
    { ok: st === 'cleared' ? 'اتصرف' : 'اترفض', danger: st === 'bounced' });
  if (!ok || p.chq.st !== 'pending') return;
  p.chq.st = st; p.chq.on = today();
  if (store.save()) toast(st === 'cleared' ? `اتصرف الشيك واتخصم ${money(p.amount)} من حساب ${sh.name}` : `الشيك اترفض، و${money(p.amount)} لسه على ${sh.name}`, st === 'cleared' ? 'ok' : 'warn');
}

// ------------------------------------------------------------------ orders
function orderDialog({ shopId = '', order = null }) {
  const T = today();
  const editing = !!order;
  if (editing && order.st !== 'pending') { toast('الطلب اتسلم أو اتقفل، مينفعش يتعدل', 'warn'); return; }
  const fShop = field({ label: 'المحل', name: 'shop', type: 'select', required: true, options: [] });
  fillShopSelect(fShop.input, editing ? order.shop : shopId);
  if (editing) fShop.input.disabled = true;
  const fDate = field({ label: 'يوم التسليم', name: 'date', type: 'select', required: true, options: [], hint: 'أيام زيارة خط المحل الجاية' });
  const fNote = field({ label: 'ملاحظة على الطلب', name: 'note', attrs: { maxlength: 200 }, wide: true, value: editing ? order.note : '' });
  const linesBox = h('ul', { class: 'ol-lines', 'aria-label': 'أصناف الطلب' });
  const linesErr = h('small', { class: 'err', 'aria-live': 'polite' });
  const totalOut = h('output', { class: 'ol-total', 'aria-live': 'polite' });
  const creditBox = h('div', { class: 'credit wide', 'aria-live': 'polite' });
  const overCb = h('input', { type: 'checkbox', id: uid('ov') });
  const fOver = field({ label: 'سبب الموافقة', name: 'over', attrs: { maxlength: 160, placeholder: 'مثلا المدير وافق والمحل هيدفع الخميس' } });
  const overBox = h('div', { class: 'over-box wide', hidden: true }, h('label', { class: 'chk', for: overCb.id }, overCb, 'المدير وافق يعدّي الحد للطلب ده'), fOver);
  const problem = formErr();
  const lines = [];
  const itemsSorted = [...db().items].sort((a, b) => a.cat.localeCompare(b.cat, 'ar') || a.name.localeCompare(b.name, 'ar'));
  const curShop = () => M.shopById(fShop.input.value);

  function addLine(itemId = '', qty = '') {
    const sel = h('select', { 'aria-label': 'الصنف', class: 'ol-item' }, h('option', { value: '' }, 'اختار الصنف'));
    let cat = '';
    let grp = null;
    for (const it of itemsSorted) { if (it.cat !== cat) { cat = it.cat; grp = h('optgroup', { label: cat }); sel.append(grp); } grp.append(h('option', { value: it.id }, it.name)); }
    sel.value = itemId;
    const q = h('input', { type: 'text', inputmode: 'numeric', 'aria-label': 'الكمية', class: 'ol-qty', dir: 'ltr', maxlength: 4, autocomplete: 'off', value: qty === '' ? '' : String(qty) });
    const price = h('span', { class: 'ol-price sub' });
    const rm = h('button', { type: 'button', class: 'icon-btn ol-rm', 'aria-label': 'شيل الصنف', onclick: () => { const i = lines.indexOf(L); if (i >= 0) lines.splice(i, 1); li.remove(); if (!lines.length) addLine(); upd(); } }, icon(I.trash, 'ic-sm'));
    const li = h('li', { class: 'ol-line' }, sel, q, price, rm);
    const L = { sel, q, price, li };
    sel.addEventListener('change', upd); q.addEventListener('input', upd);
    lines.push(L); linesBox.append(li);
    return L;
  }
  const lineTotal = () => {
    const sh = curShop();
    return sum(lines, (L) => { const it = M.itemById(L.sel.value); const v = readInt(L.q); return it && v ? v * priceFor(it, sh) : 0; });
  };
  function fillDates() {
    const sh = curShop(); const rt = sh ? route(sh.route) : null;
    const sel = fDate.input;
    while (sel.firstChild) sel.removeChild(sel.firstChild);
    if (!rt) { sel.append(h('option', { value: '' }, 'اختار المحل الأول')); return; }
    const opts = nextRouteDates(rt, T, 5).filter((d) => !dayClosed(rt.rep, d));
    if (editing && !opts.includes(order.date)) opts.unshift(order.date);
    for (const d of opts) {
      const taken = db().orders.some((o) => o.shop === sh.id && o.date === d && (!editing || o.id !== order.id));
      sel.append(h('option', { value: d, disabled: taken }, `${d === T ? 'النهارده، ' : d === nextWorkDay(T) ? 'بكرة، ' : ''}${fmtDate(d, { day: true })}${taken ? ' (فيه طلب)' : ''}`));
    }
    const first = [...sel.options].find((x) => !x.disabled);
    sel.value = editing ? order.date : (first ? first.value : '');
  }
  function upd() {
    const sh = curShop();
    for (const L of lines) {
      const it = M.itemById(L.sel.value);
      const v = readInt(L.q);
      if (!it) mount(L.price);
      else mount(L.price, v ? h('b', { class: 'tnum nw' }, money(v * priceFor(it, sh))) : null, h('span', { class: 'block nw' }, `${money(priceFor(it, sh))} لل${it.unit.split(' ')[0]}`));
    }
    const total = lineTotal();
    mount(totalOut, 'إجمالي الطلب ', h('b', { class: 'tnum' }, money(total)));
    if (!sh) { mount(creditBox); overBox.hidden = true; return; }
    const c = M.creditCheck(sh.id, total, editing ? order.id : undefined);
    const ag = M.aging(sh.id);
    mount(creditBox,
      h('div', { class: 'credit-head' }, h('b', null, 'حد الائتمان'), c.over ? badge('الطلب ده هيعدّي الحد', 'bad') : badge('في الحد', 'ok')),
      h('dl', { class: 'credit-grid' },
        h('div', null, h('dt', null, 'الحد'), h('dd', null, tn(money(c.limit)))),
        h('div', null, h('dt', null, 'الرصيد دلوقتي'), h('dd', null, tn(money(c.bal)))),
        h('div', null, h('dt', null, 'طلبات لسه متسلمتش'), h('dd', null, tn(money(c.pend)))),
        h('div', null, h('dt', null, 'بعد الطلب ده'), h('dd', { class: c.over ? 'bad-text' : null }, tn(money(c.exposure))))),
      c.chq ? h('p', { class: 'sub' }, 'الرصيد فيه ', h('b', { class: 'tnum' }, money(c.chq)), ' شيكات لسه متصرفتش، ومش بتتخصم من الحد غير لما تتصرف.') : null,
      ag.b3 > 0 ? h('p', { class: 'warn-text' }, `المحل عليه ${money(ag.b3)} من أكتر من 60 يوم.`) : null,
      sh.tier === 'vip' ? h('p', { class: 'sub' }, 'المحل ده من كبار العملاء، الأسعار بسعر كبار العملاء.') : null);
    overBox.hidden = !c.over;
  }
  fShop.input.addEventListener('change', () => { fillDates(); upd(); });
  if (editing) order.lines.forEach((l) => addLine(l.item, l.qty)); else addLine();
  fillDates(); upd();
  const addBtn = h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { const L = addLine(); upd(); L.sel.focus(); } }, icon(I.plus, 'ic-sm'), 'أضف صنف');
  const extra = editing ? [{ label: 'الغي الطلب', kind: 'ghost', close: false, onClick: () => { cancelOrder(order); return false; } }] : [];
  const dlg = formDialog({
    title: editing ? `تعديل طلب ${order.no}` : 'طلب جديد', size: 'lg', extra,
    body: [fShop, fDate,
      h('div', { class: 'field wide' }, h('span', { class: 'field-title' }, 'الأصناف والكميات'), h('div', { class: 'ol-head sub', 'aria-hidden': 'true' }, h('span', null, 'الصنف'), h('span', null, 'الكمية'), h('span', null, 'السعر')), linesBox, linesErr, h('div', { class: 'ol-foot' }, addBtn, totalOut)),
      fNote, creditBox, overBox, problem],
    okLabel: editing ? 'احفظ التعديل' : 'سجّل الطلب', okIcon: I.check,
    onOk: () => {
      problem.hidden = true; linesErr.textContent = '';
      const sh = curShop();
      setError(fShop, sh ? '' : 'اختار المحل');
      if (!sh) { fShop.input.focus(); return false; }
      const date = fDate.input.value;
      const rt = route(sh.route);
      const okD = validDate(date) && date >= T && rt && (rt.days.includes(toDate(date).getDay()) || (editing && date === order.date));
      setError(fDate, okD ? '' : 'اختار يوم من أيام زيارة الخط');
      if (!okD) { fDate.input.focus(); return false; }
      const seen = new Map(); let badLine = null;
      for (const L of lines) {
        const it = M.itemById(L.sel.value); const v = readInt(L.q);
        L.li.classList.remove('has-err'); L.q.removeAttribute('aria-invalid');
        if (!it && (L.q.value.trim() === '')) continue; // empty row
        if (!it) { badLine = badLine || [L.sel, 'اختار الصنف في كل سطر أو شيل السطر الفاضي']; L.li.classList.add('has-err'); continue; }
        if (v === null || v < 1 || v > 999) { badLine = badLine || [L.q, `الكمية لازم تكون رقم من 1 لـ 999 (${it.name})`]; L.li.classList.add('has-err'); L.q.setAttribute('aria-invalid', 'true'); continue; }
        seen.set(it.id, (seen.get(it.id) || 0) + v);
      }
      if (badLine) { linesErr.textContent = badLine[1]; badLine[0].focus(); return false; }
      if (!seen.size) { linesErr.textContent = 'أضف صنف واحد على الأقل'; lines[0].sel.focus(); return false; }
      if (seen.size > MAX_LINES) { linesErr.textContent = `أقصى عدد أصناف في الطلب ${num(MAX_LINES)}`; return false; }
      for (const [, q] of seen) if (q > 999) { linesErr.textContent = 'نفس الصنف متكرر والكمية عدّت 999'; return false; }
      const newLines = [...seen.entries()].map(([id, q]) => ({ item: id, qty: q, price: editing && order.lines.find((l) => l.item === id) ? order.lines.find((l) => l.item === id).price : priceFor(M.itemById(id), sh), ret: 0, reason: '' }));
      const total = sum(newLines, (l) => l.qty * l.price);
      const c = M.creditCheck(sh.id, total, editing ? order.id : undefined);
      let over = '';
      if (c.over) {
        const reason = cleanText(fOver.input.value).trim();
        if (!overCb.checked) { showErr(problem, `مينفعش: الطلب ده يوصّل حساب المحل لـ ${money(c.exposure)} والحد ${money(c.limit)}. حصّل من المحل الأول، أو قلّل الطلب، أو علّم على موافقة المدير.`); return false; }
        if (reason.length < 3) { setError(fOver, 'اكتب سبب موافقة المدير'); fOver.input.focus(); return false; }
        setError(fOver, '');
        over = reason.slice(0, 160);
      }
      if (db().orders.some((o) => o.shop === sh.id && o.date === date && (!editing || o.id !== order.id))) { showErr(problem, 'فيه طلب تاني للمحل ده في نفس اليوم، عدّله بدل ما تعمل طلب جديد.'); return false; }
      if (dayClosed(rt.rep, date)) { showErr(problem, 'يوم المندوب ده اتقفل، اختار يوم تاني.'); return false; }
      const note = cleanText(fNote.input.value).trim().slice(0, 200);
      if (editing) {
        if (order.st !== 'pending') { toast('الطلب اتغير من شاشة تانية', 'warn'); return true; }
        Object.assign(order, { date, lines: newLines, note, over, rep: rt.rep, route: rt.id });
      } else {
        const no = db().nextNo++;
        db().orders.push({ id: orderId(no), no, shop: sh.id, route: rt.id, rep: rt.rep, date, lines: newLines, st: 'pending', at: '', rcv: '', why: '', note, created: T, over });
      }
      if (!store.save()) return true;
      toast(editing ? 'اتحفظ تعديل الطلب' : `اتسجل طلب ${sh.name} ليوم ${fmtDate(date, { day: true })}`);
      return true;
    },
  });
  if (!editing && !shopId) fShop.input.focus();
  return dlg;
}

async function cancelOrder(o) {
  if (!(await confirmBox('إلغاء الطلب', `طلب رقم ${o.no} لـ ${shop(o.shop).name} هيتمسح. ده مش بيأثر على الحساب لأنه لسه متسلمش.`, { ok: 'الغي الطلب', danger: true }))) return;
  if (o.st !== 'pending') { toast('الطلب اتغير، مينفعش يتلغي', 'warn'); return; }
  db().orders = db().orders.filter((x) => x.id !== o.id);
  document.querySelectorAll('dialog.dlg[open]').forEach((d) => d.close('x'));
  if (store.save()) toast('الطلب اتلغى');
  if (router.current && router.current.name === 'order') router.go('orders');
}

let oFilter = { q: '', st: 'all', range: 'today', rep: 'all' };
function viewOrders() {
  const T = today();
  const ranges = { today: [T, T], next: [iso(addDays(T, 1)), RANGE_MAX()], week: [iso(addDays(T, -6)), T], month: [iso(addDays(T, -29)), T] };
  const [from, to] = ranges[oFilter.range] || ranges.today;
  let list = db().orders.filter((o) => o.date >= from && o.date <= to);
  if (oFilter.rep !== 'all') list = list.filter((o) => o.rep === oFilter.rep);
  const counts = Object.fromEntries(Object.keys(STATUS).map((k) => [k, list.filter((o) => o.st === k).length]));
  if (oFilter.st !== 'all') list = list.filter((o) => o.st === oFilter.st);
  if (oFilter.q) list = list.filter((o) => { const s = shop(o.shop); return [s.name, s.owner, s.code, String(o.no)].some((x) => fold(x).includes(fold(oFilter.q))); });
  list.sort((a, b) => b.date.localeCompare(a.date) || b.no - a.no);
  const pg = pager('orders', oFilter);
  const shownList = list.slice(0, pg.n);
  const search = h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', 'aria-label': 'دوّر برقم الطلب أو اسم المحل', placeholder: 'رقم الطلب أو اسم المحل', value: oFilter.q, 'data-k': 'of|q', oninput: (e) => { oFilter.q = cleanText(e.target.value).slice(0, 60); clearTimeout(viewOrders.t); viewOrders.t = setTimeout(viewOrders, 180); } }));
  const repSel = h('select', { 'aria-label': 'المندوب', class: 'sel-sm', 'data-k': 'of|rep', onchange: (e) => { oFilter.rep = e.target.value; viewOrders(); } }, h('option', { value: 'all' }, 'كل المناديب'), db().reps.map((r) => h('option', { value: r.id, selected: oFilter.rep === r.id }, r.name)));
  page('orders', 'الطلبات والفواتير',
    pageHead('الطلبات والفواتير', 'كل طلب بيبقى فاتورة على حساب المحل لما يتسلم. المرفوض والمقفول مش بيتحسبوا.', [h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'of|new', onclick: () => orderDialog({}) }, icon(I.plus), 'طلب جديد')]),
    h('div', { class: 'toolbar' }, kseg('orng', [['today', 'النهارده'], ['next', 'الجاية'], ['week', 'آخر 7 أيام'], ['month', 'آخر 30 يوم']], oFilter.range, (v) => { oFilter.range = v; viewOrders(); }, 'الفترة'), repSel),
    h('div', { class: 'toolbar' }, search, kseg('ost', [['all', 'الكل'], ...Object.entries(STATUS).map(([k, [l]]) => [k, l, counts[k]])], oFilter.st, (v) => { oFilter.st = v; viewOrders(); }, 'الحالة')),
    h('section', { class: 'card tbl-wrap', 'aria-label': 'قائمة الطلبات' },
      shownList.length ? h('table', { class: 'tbl tbl-stack tbl-orders' },
        h('thead', null, h('tr', null, ['الطلب', 'المحل', 'اليوم', 'المندوب', 'الحالة', 'القيمة'].map((t, i) => h('th', { scope: 'col', class: i === 5 ? 't-end' : null }, t)))),
        h('tbody', null, shownList.map((o) => h('tr', null,
          h('td', { class: 't-main' }, h('a', { class: 'row-link', href: orderHref(o), 'data-k': `ol|${o.id}` }, h('span', { class: 'tnum' }, `#${o.no}`), h('span', { class: 'm-only' }, ' · ', shop(o.shop).name))),
          h('td', { 'data-l': 'المحل', class: 'm-hide' }, shop(o.shop).name),
          h('td', { 'data-l': 'اليوم', class: 'o-date' }, nw(fmtDate(o.date, { day: true }))),
          h('td', { 'data-l': 'المندوب', class: 'm-hide' }, rep(o.rep).name),
          h('td', { 'data-l': 'الحالة', class: 'o-st' }, statusBadge(o.st)),
          h('td', { 'data-l': 'القيمة', class: 't-end o-net' }, h('span', null, h('b', { class: 'tnum nw' }, money(isDone(o) ? orderNet(o) : o.st === 'pending' ? orderGross(o) : 0)), o.st === 'pending' ? h('span', { class: 'sub' }, ' متوقع') : null)))))) : empty(EMPTY, 'مفيش طلبات', 'غيّر الفترة أو الفلتر، أو اعمل طلب جديد.'),
      moreFoot('orders', pg, list, nOrder, (o) => `ol|${o.id}`, viewOrders)));
}

// #/order/24109 opens order number 24109. Links copied before this change carried the internal id, so that still works.
function viewOrder(ref) {
  const key = String(ref || '');
  const o = /^\d{1,9}$/.test(key) ? db().orders.find((x) => x.no === Number(key)) : db().orders.find((x) => x.id === key);
  if (!o) return notFound();
  const sh = shop(o.shop); const r = rep(o.rep); const c = db().company;
  const pays = db().payments.filter((p) => p.order === o.id);
  const done = isDone(o);
  // Balance block printed on the invoice: what the shop owed before it, the invoice, what was paid with it, and after.
  let balBlock = null;
  if (done) {
    const rows = M.ledger(sh.id);
    const i = rows.findIndex((x) => x.kind === 'inv' && x.ref === o);
    const prevBal = i > 0 ? rows[i - 1].balance : 0;
    const paidWith = sum(pays.filter(paidNow), amt);
    balBlock = h('dl', { class: 'sheet-tot sheet-bal' },
      h('div', null, h('dt', null, 'الرصيد السابق'), h('dd', null, tn(money(prevBal)))),
      h('div', null, h('dt', null, 'صافي الفاتورة'), h('dd', null, tn(money(orderNet(o))))),
      h('div', null, h('dt', null, 'المدفوع مع الفاتورة'), h('dd', null, tn(money(paidWith)))),
      h('div', { class: 'grand' }, h('dt', null, 'الرصيد بعد الفاتورة'), h('dd', null, tn(money(prevBal + orderNet(o) - paidWith)))));
  }
  const acts = [h('a', { class: 'btn btn-ghost btn-sm', href: `#/shop/${sh.id}` }, icon(I.back, 'ic-sm'), 'ملف المحل')];
  if (o.st === 'pending') {
    acts.push(h('button', { class: 'btn btn-sm', type: 'button', 'data-k': 'ov|edit', onclick: () => orderDialog({ order: o }) }, icon(I.edit, 'ic-sm'), 'عدّل'));
    if (o.date <= today() && !dayClosed(o.rep, o.date)) acts.push(h('button', { class: 'btn btn-primary btn-sm', type: 'button', 'data-k': 'ov|deliver', onclick: () => deliverDialog(o) }, icon(I.check, 'ic-sm'), 'سلّم'));
  }
  acts.push(h('button', { class: 'btn btn-sm', type: 'button', onclick: () => window.print() }, icon(I.print, 'ic-sm'), 'اطبع'));
  page('orders', `${done ? 'فاتورة' : 'طلب'} رقم ${o.no}`,
    h('div', { class: 'toolbar no-print' }, acts),
    h('article', { class: 'sheet', 'aria-label': done ? 'الفاتورة' : 'الطلب' },
      h('header', { class: 'sheet-head' },
        h('div', null, h('span', { class: 'brand-mark sm' }, svg(MARK)), h('b', null, c.name), h('p', { class: 'sub' }, c.address), h('p', { class: 'sub' }, h('span', { class: 'num' }, c.phone))),
        h('div', { class: 'sheet-id' }, h('h1', null, done ? 'فاتورة بيع' : 'طلب توريد'), h('p', null, 'رقم ', h('b', { class: 'tnum' }, String(o.no))), statusBadge(o.st))),
      h('div', { class: 'sheet-meta' },
        h('div', null, h('span', { class: 'sub' }, 'العميل'), h('b', null, sh.name), h('span', { class: 'sub' }, `${sh.code} · ${sh.address}`)),
        h('div', null, h('span', { class: 'sub' }, 'يوم التسليم'), h('b', null, fmtDate(o.date, { day: true, year: true })), h('span', { class: 'sub' }, `${r.name} · ${route(o.route) ? route(o.route).name : ''}`)),
        done ? h('div', null, h('span', { class: 'sub' }, 'الاستلام'), h('b', null, o.rcv), h('span', { class: 'sub' }, 'الساعة ', fmtTime(o.at))) : null,
        !done && o.st !== 'pending' ? h('div', null, h('span', { class: 'sub' }, STATUS[o.st][0]), h('b', null, o.why || ''), h('span', { class: 'sub' }, 'الساعة ', fmtTime(o.at))) : null),
      h('table', { class: 'tbl tbl-stack sheet-tbl' },
        h('thead', null, h('tr', null, ['الصنف', 'الكمية', 'السعر', done ? 'مرتجع' : null, 'الإجمالي'].filter(Boolean).map((t, i) => h('th', { scope: 'col', class: i > 0 ? 't-end' : null }, t)))),
        h('tbody', null, o.lines.map((l) => { const it = item(l.item); return h('tr', null,
          h('td', { class: 't-main' }, it.name, h('span', { class: 'sub block' }, it.unit)),
          h('td', { class: 't-end tnum', 'data-l': 'الكمية' }, num(l.qty)),
          h('td', { class: 't-end tnum', 'data-l': 'السعر' }, money(l.price)),
          done ? h('td', { class: 't-end', 'data-l': 'مرتجع' }, l.ret ? h('span', null, h('b', { class: 'tnum' }, num(l.ret)), h('span', { class: 'sub block' }, l.reason)) : '0') : null,
          h('td', { class: 't-end', 'data-l': 'الإجمالي' }, h('b', { class: 'tnum nw' }, money((l.qty - (done ? l.ret : 0)) * l.price)))); })),
      ),
      h('dl', { class: 'sheet-tot' },
        h('div', null, h('dt', null, 'إجمالي الطلب'), h('dd', null, tn(money(orderGross(o))))),
        done && orderRet(o) ? h('div', null, h('dt', null, 'المرتجع'), h('dd', null, tn(money(orderRet(o))))) : null,
        done ? h('div', { class: 'grand' }, h('dt', null, 'صافي الفاتورة'), h('dd', null, tn(money(orderNet(o))))) : null,
        pays.length && !done ? h('div', null, h('dt', null, 'اتدفع وقت التسليم'), h('dd', null, tn(money(sum(pays, (p) => p.amount))))) : null),
      balBlock,
      o.note ? h('p', { class: 'sub' }, 'ملاحظة: ', o.note) : null,
      o.over ? h('p', { class: 'warn-text' }, 'اتعدّى حد الائتمان بموافقة: ', o.over) : null,
      h('footer', { class: 'sheet-foot' }, h('span', null, 'نموذج من نظام تجريبي، البيانات وهمية'), h('span', null, 'توقيع المستلم: ____________'))));
}

// ------------------------------------------------------------------ accounts
let aFilter = { q: '', sort: 'amount', only: 'all', rep: 'all' };
function viewAccounts() {
  const rows = db().shops.map((s) => ({ s, bal: M.balance(s.id), chq: M.pendingCheques(s.id), ag: M.aging(s.id), rt: route(s.route) }));
  const owing = rows.filter((x) => x.bal > 0);
  const tot = { b0: 0, b1: 0, b2: 0, b3: 0 };
  for (const x of owing) for (const b of BUCKETS) tot[b.key] += x.ag[b.key];
  const total = sum(owing, (x) => x.bal);
  const overdue = sum(owing, (x) => x.ag.overdue);
  const overLimit = rows.filter((x) => x.bal > x.s.limit);
  const cheques = db().payments.filter((p) => p.method === 'cheque' && p.chq.st === 'pending').sort((a, b) => a.chq.due.localeCompare(b.chq.due));
  let list = owing;
  if (aFilter.rep !== 'all') list = list.filter((x) => x.rt && x.rt.rep === aFilter.rep);
  if (aFilter.only === 'over') list = list.filter((x) => x.bal > x.s.limit);
  if (aFilter.only === 'old') list = list.filter((x) => x.ag.b3 > 0);
  if (aFilter.only === 'late') list = list.filter((x) => x.ag.overdue > 0);
  if (aFilter.q) list = list.filter((x) => [x.s.name, x.s.owner, x.s.code].some((f) => fold(f).includes(fold(aFilter.q))));
  list.sort(aFilter.sort === 'old' ? (a, b) => b.ag.oldest - a.ag.oldest || b.bal - a.bal : (a, b) => b.bal - a.bal);
  const pg = pager('accounts', aFilter);
  const shownList = list.slice(0, pg.n);
  const search = h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', 'aria-label': 'دوّر على محل', placeholder: 'اسم المحل أو صاحبه', value: aFilter.q, 'data-k': 'af|q', oninput: (e) => { aFilter.q = cleanText(e.target.value).slice(0, 60); clearTimeout(viewAccounts.t); viewAccounts.t = setTimeout(viewAccounts, 180); } }));
  const repSel = h('select', { 'aria-label': 'المندوب', class: 'sel-sm', 'data-k': 'af|rep', onchange: (e) => { aFilter.rep = e.target.value; viewAccounts(); } }, h('option', { value: 'all' }, 'كل المناديب'), db().reps.map((r) => h('option', { value: r.id, selected: aFilter.rep === r.id }, r.name)));

  page('accounts', 'الحسابات والمديونيات',
    pageHead('الحسابات والمديونيات', 'مين عليه فلوس، من إمتى، وقرّب ولا عدّى حد الائتمان. الدفعات بتتخصم من أقدم مديونية الأول، والشيك بيفضل محسوب على المحل لحد ما يتصرف.', [
      h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'ac|pay', onclick: () => paymentDialog({}) }, icon(I.cash), 'تسجيل دفعة')]),
    h('div', { class: 'stats' },
      stat('إجمالي المديونيات', tn(money(total)), owing.length ? `على ${nShop(owing.length)}` : 'مفيش محلات عليها فلوس', I.wallet),
      stat('متأخر عن ميعاد السداد', tn(money(overdue)), `${pctOf(overdue, total)}% من الإجمالي`, I.alert, overdue ? 'hot' : null),
      stat('محلات فوق حد الائتمان', tn(num(overLimit.length)), overLimit.length ? 'الطلبات الجديدة محتاجة موافقة' : 'كله في الحد', I.ban),
      stat('شيكات تحت التحصيل', tn(money(sum(cheques, (p) => p.amount))), cheques.length ? `${nCheque(cheques.length)} لسه محسوبة على المحلات` : 'مفيش شيكات مستنية', I.cheque)),
    h('section', { class: 'card card-pad aging-card', 'aria-labelledby': 'ag-h' },
      h('div', { class: 'aging-top' }, h('h2', { id: 'ag-h', class: 'h-sm' }, 'أعمار الديون'), h('span', { class: 'sub' }, 'عمر كل مبلغ من يوم الفاتورة')),
      agingBar(tot, total),
      h('ul', { class: 'aging-legend' }, BUCKETS.map((b, i) => h('li', null, h('span', { class: `sw ag-${i}` }), h('span', { class: 'grow' }, b.label), h('b', { class: 'tnum nw' }, money(tot[b.key])), h('span', { class: 'sub pct' }, `${pctOf(tot[b.key], total)}%`))))),
    h('div', { class: 'toolbar top-gap' }, search, repSel,
      kseg('asort', [['amount', 'الأكبر مبلغ'], ['old', 'الأقدم']], aFilter.sort, (v) => { aFilter.sort = v; viewAccounts(); }, 'الترتيب')),
    h('div', { class: 'toolbar' }, kseg('aonly', [['all', 'كل اللي عليهم'], ['late', 'متأخرين'], ['old', 'أكتر من 60 يوم'], ['over', 'فوق الحد']], aFilter.only, (v) => { aFilter.only = v; viewAccounts(); }, 'فلتر')),
    h('section', { class: 'card tbl-wrap', 'aria-label': 'مين عليه فلوس' },
      list.length ? h('table', { class: 'tbl tbl-stack tbl-owe' },
        h('thead', null, h('tr', null, ['المحل', 'الرصيد', 'أقدم مديونية', ...BUCKETS.map((b) => b.short), 'الحد'].map((t, i) => h('th', { scope: 'col', class: [i > 0 && 't-end', i > 2 && i < 7 && 'ag-col'] }, t)))),
        h('tbody', null, shownList.map((x) => h('tr', null,
          h('td', { class: 't-main' }, h('a', { class: 'row-link', href: `#/shop/${x.s.id}`, 'data-k': `aw|${x.s.id}` }, x.s.name), h('span', { class: 'sub block' }, x.rt ? `${x.rt.name} · ${rep(x.rt.rep).name}` : ''), miniAging(x.ag)),
          h('td', { class: 't-end o-bal', 'data-l': 'الرصيد' }, h('b', { class: 'tnum nw' }, money(x.bal)), x.chq ? h('span', { class: 'sub block nw' }, 'منه شيكات ', tn(money(x.chq))) : null, x.bal > x.s.limit ? h('span', { class: 'block' }, badge('فوق الحد', 'warn')) : null),
          h('td', { class: 't-end o-old', 'data-l': 'أقدم مديونية' }, h('span', { class: x.ag.oldest > 60 ? 'bad-text' : x.ag.oldest > x.s.terms ? 'warn-text' : null }, h('span', { class: 'm-only' }, 'أقدم دين '), nDay(x.ag.oldest))),
          ...BUCKETS.map((b) => h('td', { class: 't-end tnum nw m-hide ag-col', 'data-l': b.label }, x.ag[b.key] ? money(x.ag[b.key]) : h('span', { class: 'faint' }, '0'))),
          h('td', { class: 't-end tnum nw m-hide', 'data-l': 'الحد' }, money(x.s.limit)))))) : empty(EMPTY, 'مفيش محلات', 'مفيش محلات عليها فلوس بالفلتر ده.'),
      moreFoot('accounts', pg, list, nShop, (x) => `aw|${x.s.id}`, viewAccounts)),
    h('section', { class: 'card top-gap', 'aria-labelledby': 'cq-h' },
      sectionHead('cq-h', 'شيكات تحت التحصيل', h('span', { class: 'sub' }, 'مترتبة بميعاد الصرف')),
      cheques.length ? h('ul', { class: 'list' }, cheques.map((p) => chequeRow(p, true))) : empty(null, 'مفيش شيكات', 'مفيش شيكات مستنية الصرف.')));
}

// One cheque waiting to clear, with its clear and bounce buttons (enabled from its due day).
function chequeRow(p, withShop) {
  const left = daysBetween(today(), p.chq.due);
  const when = left < 0 ? `فات ميعاده من ${nDay(-left)}` : left === 0 ? 'يستحق النهارده' : left === 1 ? 'بكرة' : `بعد ${nDay(left)}`;
  // Each fact is its own piece, so on a narrow screen they wrap as whole pieces with no stray separators.
  return h('li', { class: 'cq-row' },
    h('div', { class: 'grow cq-main' },
      withShop ? h('a', { class: 'row-link', href: `#/shop/${p.shop}` }, shop(p.shop).name) : h('b', null, `شيك ${p.chq.no}`),
      h('div', { class: 'sub cq-facts' },
        withShop ? h('span', null, `شيك ${p.chq.no}`) : null,
        h('span', null, p.chq.bank),
        h('span', null, `اتسلم ${fmtDate(p.date)}`),
        h('span', null, `يستحق ${fmtDate(p.chq.due, { day: true })}`),
        badge(when, left <= 0 ? 'warn' : 'neutral'))),
    h('b', { class: 'tnum nw cq-amt' }, money(p.amount)),
    h('div', { class: 'row-acts' },
      h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `cq|${p.id}|ok`, disabled: left > 0, title: left > 0 ? 'لسه ميعاده مجاش' : null, onclick: () => chequeSet(p, 'cleared') }, 'اتصرف'),
      h('button', { class: 'btn btn-sm btn-ghost', type: 'button', 'data-k': `cq|${p.id}|bad`, disabled: left > 0, title: left > 0 ? 'لسه ميعاده مجاش' : null, onclick: () => chequeSet(p, 'bounced') }, 'اترفض')));
}

function miniAging(ag) {
  const t = ag.b0 + ag.b1 + ag.b2 + ag.b3;
  if (!t) return null;
  return h('span', { class: 'mini-ag', 'aria-hidden': 'true' }, BUCKETS.map((b, i) => (ag[b.key] > 0 ? h('span', { class: `ag-${i}`, style: { width: (ag[b.key] / t) * 100 + '%' } }) : null)));
}
function agingBar(tot, total) {
  const wrap = h('div', { class: 'aging-bar', role: 'img', 'aria-label': BUCKETS.map((b) => `${b.label}: ${money(tot[b.key])}`).join('، ') });
  BUCKETS.forEach((b, i) => {
    const p = total > 0 ? (tot[b.key] / total) * 100 : 0;
    if (p <= 0) return;
    wrap.append(h('span', { class: `ag-${i}`, style: { width: p + '%' }, title: `${b.label}: ${money(tot[b.key])}` }));
  });
  if (!total) wrap.append(h('span', { class: 'ag-none', style: { width: '100%' } }));
  return wrap;
}

// ------------------------------------------------------------------ shop file + statement
const LEDGER_LABEL = {
  open: () => 'رصيد سابق مرحّل',
  inv: (x) => `فاتورة رقم ${x.ref.no}`,
  ret: (x) => `مرتجع من فاتورة ${x.ref.no}`,
  pay: (x) => `دفعة ${METHODS[x.ref.method]}${x.ref.rep ? `، استلمها ${rep(x.ref.rep).name}` : ''}`,
  chq: (x) => `شيك رقم ${x.ref.chq.no} اتصرف (اتسلم ${fmtDate(x.ref.date)})`,
  chqWait: (x) => `شيك رقم ${x.ref.chq.no} بمبلغ ${money(x.ref.amount)} تحت التحصيل، يستحق ${fmtDate(x.ref.chq.due, { day: true })}. لسه متخصمش من الحساب.`,
  chqBad: (x) => `شيك رقم ${x.ref.chq.no} بمبلغ ${money(x.ref.amount)} اترفض ${fmtDate(x.ref.chq.on)}، ومتخصمش من الحساب.`,
};
let ledgerAll = false;

// Back to wherever the person came from inside the system; a page opened from a link goes to a fixed page.
const navTrail = [location.hash];
window.addEventListener('hashchange', () => {
  if (navTrail.length > 1 && navTrail[navTrail.length - 2] === location.hash) navTrail.pop();
  else navTrail.push(location.hash);
  if (navTrail.length > 50) navTrail.splice(0, navTrail.length - 50);
});
function backBtn(fallback) {
  return h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'data-k': 'nav|back', onclick: () => { if (navTrail.length > 1) history.back(); else location.hash = fallback; } }, icon(I.back, 'ic-sm'), 'رجوع');
}

function viewShop(id) {
  const s = M.shopById(id);
  if (!s) return notFound();
  const rt = route(s.route);
  const bal = M.balance(s.id); const ag = M.aging(s.id);
  const chqs = M.pendingChequesOf(s.id).slice().sort((a, b) => a.chq.due.localeCompare(b.chq.due));
  const chq = sum(chqs, amt);
  const rows = M.ledger(s.id);
  const pend = M.pendingOf(s.id);
  const room = s.limit - bal - sum(pend, orderGross);
  const shownRows = ledgerAll ? rows : rows.slice(-25);
  const pctUsed = s.limit ? Math.min(100, Math.round((Math.max(0, bal) / s.limit) * 100)) : 100;
  page('shops', s.name,
    h('div', { class: 'toolbar' }, backBtn('#/accounts')),
    h('section', { class: 'card shop-head' },
      h('div', { class: 'shop-id' },
        h('span', { class: 'kicker' }, s.code, ' · ', TIERS[s.tier]),
        h('h1', null, s.name),
        h('p', { class: 'facts' },
          h('span', null, 'صاحب المحل: ', h('b', null, s.owner)), telLink(s.phone),
          h('span', null, s.address),
          h('span', null, rt ? `${routeLabel(rt)} · ${rep(rt.rep).name} · ${daysText(rt.days)}` : ''))),
      h('div', { class: 'shop-bal' },
        h('span', { class: 'sub' }, bal >= 0 ? 'عليه' : 'له رصيد'),
        h('b', { class: ['big tnum', bal > s.limit && 'bad-text'] }, money(Math.abs(bal))),
        chq ? h('span', { class: 'sub' }, 'منه شيكات تحت التحصيل ', h('b', { class: 'tnum nw ink' }, money(chq)), '، بتتخصم لما تتصرف') : null,
        progress(pctUsed, 100, `مستخدم ${pctUsed}% من حد الائتمان`),
        h('span', { class: 'sub bal-facts' }, nw(`الحد ${money(s.limit)}`), nw(`المتاح ${money(Math.max(0, room))}`), nw(termsText(s.terms)))),
      h('div', { class: 'shop-acts' },
        h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'sh|pay', onclick: () => paymentDialog({ shopId: s.id }) }, icon(I.cash), 'تسجيل دفعة'),
        h('button', { class: 'btn', type: 'button', 'data-k': 'sh|order', onclick: () => orderDialog({ shopId: s.id }) }, icon(I.plus), 'طلب جديد'),
        h('a', { class: 'btn', href: `#/statement/${s.id}/60`, 'data-k': 'sh|st' }, icon(I.print), 'كشف حساب'),
        h('button', { class: 'btn btn-ghost', type: 'button', 'data-k': 'sh|edit', onclick: () => shopDialog(s) }, icon(I.edit), 'تعديل'))),
    h('div', { class: 'aging-tiles' }, BUCKETS.map((b, i) => h('div', { class: ['aging-tile', ag[b.key] > 0 && i === 3 && 'is-bad'] }, h('span', { class: `sw ag-${i}` }), h('span', { class: 'sub' }, b.label), h('b', { class: 'tnum' }, money(ag[b.key]))))),
    ag.overdue > 0 ? h('p', { class: 'note top-gap' }, `المتأخر عن ميعاد السداد (${termsText(s.terms)}): `, h('b', { class: 'tnum' }, money(ag.overdue)), '.') : null,
    chqs.length ? h('section', { class: 'card top-gap', 'aria-labelledby': 'sc-h' },
      sectionHead('sc-h', 'شيكات تحت التحصيل', h('span', { class: 'sub' }, `${nCheque(chqs.length)} بإجمالي ${money(chq)}`)),
      h('ul', { class: 'list' }, chqs.map((p) => chequeRow(p, false)))) : null,
    pend.length ? h('section', { class: 'card top-gap', 'aria-labelledby': 'pd-h' },
      sectionHead('pd-h', 'طلبات لسه متسلمتش'),
      h('ul', { class: 'list' }, pend.map((o) => h('li', null,
        h('a', { class: 'row-link grow', href: orderHref(o) }, `طلب ${o.no} · ${fmtDate(o.date, { day: true })}`),
        h('b', { class: 'tnum nw' }, money(orderGross(o))))))) : null,
    h('section', { class: 'card tbl-wrap top-gap', 'aria-labelledby': 'lg-h' },
      sectionHead('lg-h', 'حركة الحساب', h('span', { class: 'sub' }, rows.length > shownRows.length ? `آخر ${cnt(shownRows.length, 'حركة واحدة', 'حركتين', 'حركات', 'حركة')} من ${num(rows.length)}` : cnt(rows.length, 'حركة واحدة', 'حركتين', 'حركات', 'حركة'))),
      rows.length ? ledgerTable(shownRows) : empty(null, 'مفيش حركة', 'لسه مفيش فواتير أو دفعات على المحل ده.'),
      rows.length > 25 ? h('div', { class: 'card-foot' }, h('button', { class: 'btn btn-sm btn-ghost', type: 'button', 'data-k': 'sh|all', onclick: () => { ledgerAll = !ledgerAll; viewShop(id); } }, ledgerAll ? 'اعرض آخر 25 بس' : 'اعرض كل الحركة')) : null));
}

function ledgerTable(rows, opening) {
  const memo = (x) => x.kind === 'chqWait' || x.kind === 'chqBad';
  return h('table', { class: 'tbl tbl-stack tbl-ledger' },
    h('thead', null, h('tr', null, ['التاريخ', 'البيان', 'مدين (عليه)', 'دائن (له)', 'الرصيد'].map((t, i) => h('th', { scope: 'col', class: i > 1 ? 't-end' : null }, t)))),
    h('tbody', null,
      opening !== undefined ? h('tr', { class: 'open-row' }, h('td', { class: 't-main l-date' }, 'قبل الفترة'), h('td', { class: 'l-desc', 'data-l': 'البيان' }, 'رصيد ما قبل الفترة'), h('td', { class: 't-end l-dr is-empty' }), h('td', { class: 't-end l-cr is-empty' }), h('td', { class: 't-end l-bal', 'data-l': 'الرصيد' }, h('b', { class: 'tnum nw' }, money(opening)))) : null,
      rows.map((x) => h('tr', { class: ['lg-' + x.kind, memo(x) && 'lg-memo'] },
        h('td', { class: 't-main l-date' }, nw(fmtDate(x.date, { year: true }))),
        h('td', { class: 'l-desc', 'data-l': 'البيان' }, x.kind === 'inv' || x.kind === 'ret' ? h('a', { class: 'row-link', href: orderHref(x.ref) }, LEDGER_LABEL[x.kind](x)) : LEDGER_LABEL[x.kind](x)),
        h('td', { class: ['t-end tnum nw l-dr', !x.debit && 'is-empty'], 'data-l': 'مدين' }, x.debit ? money(x.debit) : null),
        h('td', { class: ['t-end tnum nw l-cr', !x.credit && 'is-empty'], 'data-l': 'دائن' }, x.credit ? money(x.credit) : null),
        h('td', { class: 't-end l-bal', 'data-l': 'الرصيد' }, h('b', { class: 'tnum nw' }, money(x.balance)))))));
}

function viewStatement(id, rangeP = '60') {
  const s = M.shopById(id);
  if (!s || !['30', '60', 'all'].includes(rangeP)) return notFound();
  const T = today();
  const from = rangeP === 'all' ? '' : iso(addDays(T, -(Number(rangeP) - 1)));
  const all = M.ledger(s.id);
  const before = from ? all.filter((x) => x.date < from) : [];
  const rows = from ? all.filter((x) => x.date >= from) : all;
  const opening = before.length ? before[before.length - 1].balance : 0;
  const closing = all.length ? all[all.length - 1].balance : 0;
  const ag = M.aging(s.id); const c = db().company; const rt = route(s.route);
  const chq = M.pendingCheques(s.id);
  // The row "before the period" adds nothing when it is 0 and the period starts with the opening balance.
  const showOpening = from && !(opening === 0 && rows.length && rows[0].kind === 'open');
  page('shops', `كشف حساب ${s.name}`,
    h('div', { class: 'toolbar no-print' },
      h('a', { class: 'btn btn-ghost btn-sm', href: `#/shop/${s.id}` }, icon(I.back, 'ic-sm'), 'ملف المحل'),
      h('nav', { class: 'seg-links', 'aria-label': 'فترة الكشف' }, [['30', 'آخر 30 يوم'], ['60', 'آخر 60 يوم'], ['all', 'من الأول']].map(([k, l]) => h('a', { href: `#/statement/${s.id}/${k}`, 'aria-current': k === rangeP ? 'page' : null }, l))),
      h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => window.print() }, icon(I.print, 'ic-sm'), 'اطبع الكشف')),
    h('article', { class: 'sheet', 'aria-label': 'كشف الحساب' },
      h('header', { class: 'sheet-head' },
        h('div', null, h('span', { class: 'brand-mark sm' }, svg(MARK)), h('b', null, c.name), h('p', { class: 'sub' }, c.address), h('p', { class: 'sub' }, h('span', { class: 'num' }, c.phone))),
        h('div', { class: 'sheet-id' }, h('h1', null, 'كشف حساب عميل'), h('p', null, from ? `من ${fmtDate(from, { year: true })} لحد ${fmtDate(T, { year: true })}` : `لحد ${fmtDate(T, { year: true })}`))),
      h('div', { class: 'sheet-meta' },
        h('div', null, h('span', { class: 'sub' }, 'العميل'), h('b', null, s.name), h('span', { class: 'sub' }, `${s.code} · ${s.owner}`)),
        h('div', null, h('span', { class: 'sub' }, 'الخط'), h('b', null, rt ? routeLabel(rt) : ''), h('span', { class: 'sub' }, `حد الائتمان ${money(s.limit)}`)),
        h('div', null, h('span', { class: 'sub' }, 'الرصيد لحد النهارده'), h('b', { class: 'tnum' }, money(closing)), h('span', { class: 'sub' }, closing > 0 ? 'مستحق على العميل' : closing < 0 ? 'رصيد للعميل' : 'مفيش مستحقات'))),
      rows.length || before.length ? ledgerTable(rows, showOpening ? opening : undefined) : empty(null, 'مفيش حركة', 'مفيش حركة في الفترة دي.'),
      h('dl', { class: 'sheet-tot' },
        showOpening ? h('div', null, h('dt', null, 'رصيد ما قبل الفترة'), h('dd', null, tn(money(opening)))) : null,
        h('div', null, h('dt', null, 'إجمالي المدين في الفترة'), h('dd', null, tn(money(sum(rows, (x) => x.debit))))),
        h('div', null, h('dt', null, 'إجمالي الدائن في الفترة'), h('dd', null, tn(money(sum(rows, (x) => x.credit))))),
        h('div', { class: 'grand' }, h('dt', null, 'الرصيد الختامي'), h('dd', null, tn(money(closing)))),
        chq ? h('div', null, h('dt', null, 'منه شيكات تحت التحصيل'), h('dd', null, tn(money(chq)))) : null),
      h('div', { class: 'sheet-aging' }, h('b', null, 'أعمار الرصيد: '), BUCKETS.map((b) => h('span', null, `${b.label}: `, tn(money(ag[b.key]))))),
      h('footer', { class: 'sheet-foot' }, h('span', null, 'نموذج من نظام تجريبي، البيانات وهمية'), h('span', null, 'توقيع العميل: ____________'))));
}

// ------------------------------------------------------------------ shops list + form
let sFilter = { q: '', rt: 'all' };
function viewShops() {
  let list = db().shops.map((s) => ({ s, bal: M.balance(s.id), ag: M.aging(s.id), rt: route(s.route) }));
  if (sFilter.rt !== 'all') list = list.filter((x) => x.s.route === sFilter.rt);
  if (sFilter.q) list = list.filter((x) => [x.s.name, x.s.owner, x.s.code, x.s.phone, x.s.address].some((f) => fold(f).includes(fold(sFilter.q))));
  list.sort((a, b) => (a.rt ? db().routes.indexOf(a.rt) : 99) - (b.rt ? db().routes.indexOf(b.rt) : 99) || (a.rt ? a.rt.stops.indexOf(a.s.id) - a.rt.stops.indexOf(b.s.id) : 0));
  const search = h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', 'aria-label': 'دوّر على محل', placeholder: 'اسم المحل أو صاحبه أو التليفون', value: sFilter.q, 'data-k': 'sf|q', oninput: (e) => { sFilter.q = cleanText(e.target.value).slice(0, 60); clearTimeout(viewShops.t); viewShops.t = setTimeout(viewShops, 180); } }));
  const pg = pager('shops', sFilter);
  const shownList = list.slice(0, pg.n);
  const rtSel = h('select', { 'aria-label': 'الخط', class: 'sel-sm', 'data-k': 'sf|rt', onchange: (e) => { sFilter.rt = e.target.value; viewShops(); } }, h('option', { value: 'all' }, 'كل الخطوط'), db().routes.map((r) => h('option', { value: r.id, selected: sFilter.rt === r.id }, routeLabel(r))));
  page('shops', 'المحلات',
    pageHead('المحلات', `${nShop(db().shops.length)} على ${nRoute(db().routes.length)}. كل محل ليه حد ائتمان ومدة سداد.`, [h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'sf|new', onclick: () => shopDialog(null) }, icon(I.plus), 'محل جديد')]),
    h('div', { class: 'toolbar' }, search, rtSel),
    h('section', { class: 'card tbl-wrap', 'aria-label': 'قائمة المحلات' },
      list.length ? h('table', { class: 'tbl tbl-stack tbl-shops tbl-grid' },
        h('thead', null, h('tr', null, ['المحل', 'الخط', 'التليفون', 'الرصيد', 'الحد', 'الحالة'].map((t, i) => h('th', { scope: 'col', class: i === 3 || i === 4 ? 't-end' : null }, t)))),
        h('tbody', null, shownList.map((x) => {
          const state = x.bal > x.s.limit ? badge('فوق الحد', 'warn') : x.ag.b3 > 0 ? badge('أكتر من 60 يوم', 'bad') : x.ag.overdue > 0 ? badge('متأخر', 'bad') : badge('منتظم', 'ok');
          return h('tr', null,
            h('td', { class: 't-main' }, h('a', { class: 'row-link', href: `#/shop/${x.s.id}`, 'data-k': `sl|${x.s.id}` }, x.s.name), h('span', { class: 'sub block' }, `${x.s.code} · ${x.s.owner}`)),
            h('td', { 'data-l': 'الخط', class: 's-rt' }, x.rt ? x.rt.name : ''),
            h('td', { 'data-l': 'التليفون', class: 's-ph' }, telLink(x.s.phone)),
            h('td', { class: 't-end s-bal', 'data-l': 'الرصيد' }, h('b', { class: 'tnum nw' }, money(x.bal))),
            h('td', { class: 't-end tnum nw s-lim', 'data-l': 'الحد' }, money(x.s.limit)),
            h('td', { 'data-l': 'الحالة', class: 's-st' }, state));
        }))) : empty(EMPTY, 'مفيش محلات', 'مفيش محل بالاسم ده. جرّب كلمة تانية.'),
      moreFoot('shops', pg, list, nShop, (x) => `sl|${x.s.id}`, viewShops)));
}

function shopDialog(s) {
  const editing = !!s;
  const fName = field({ label: 'اسم المحل', name: 'name', required: true, value: s ? s.name : '', attrs: { maxlength: 60 } });
  const fOwner = field({ label: 'صاحب المحل', name: 'owner', required: true, value: s ? s.owner : '', attrs: { maxlength: 60 } });
  const fPhone = field({ label: 'الموبايل', name: 'phone', type: 'tel', required: true, value: s ? s.phone : '', attrs: { inputmode: 'tel', maxlength: 16, placeholder: '01xxxxxxxxx' } });
  const fRoute = field({ label: 'الخط', name: 'route', type: 'select', required: true, options: db().routes.map((r) => [r.id, `${routeLabel(r)} (${rep(r.rep).name})`]), value: s ? s.route : db().routes[0].id });
  const fAddr = field({ label: 'العنوان', name: 'address', required: true, value: s ? s.address : '', attrs: { maxlength: 90 }, wide: true });
  const fTier = field({ label: 'شريحة السعر', name: 'tier', type: 'select', options: Object.entries(TIERS), value: s ? s.tier : 'std' });
  const fLimit = field({ label: 'حد الائتمان (جنيه)', name: 'limit', type: 'text', required: true, value: s ? String(s.limit) : '15000', attrs: { inputmode: 'numeric', maxlength: 9 }, dir: 'ltr', hint: 'أقصى مديونية مسموحة قبل ما الطلبات توقف', wide: true });
  const fTerms = field({ label: 'مدة السداد', name: 'terms', type: 'select', options: [[0, 'كاش وقت التسليم'], [7, '7 أيام'], [15, '15 يوم'], [30, '30 يوم'], [45, '45 يوم']], value: s ? String(s.terms) : '15' });
  const T = today(); const openMin = iso(addDays(T, -365));
  const fOpen = editing ? null : field({ label: 'رصيد سابق عليه (جنيه)', name: 'opening', type: 'text', value: '', attrs: { inputmode: 'numeric', maxlength: 9, placeholder: '0' }, dir: 'ltr', hint: 'لو المحل جاي ومعاه مديونية من دفاتر قديمة' });
  const fOpenDate = editing ? null : field({ label: 'تاريخ الرصيد السابق', name: 'openingDate', type: 'date', value: T, attrs: { max: T, min: openMin }, hint: 'من إمتى المبلغ ده عليه، عشان أعمار الديون تطلع صح' });
  formDialog({
    title: editing ? `تعديل ${s.name}` : 'محل جديد', body: [fName, fOwner, fPhone, fRoute, fAddr, fTier, fTerms, fLimit, fOpen, fOpenDate], okLabel: editing ? 'احفظ' : 'ضيف المحل', okIcon: I.check,
    onOk: () => {
      const name = cleanText(fName.input.value).trim(); const owner = cleanText(fOwner.input.value).trim(); const addr = cleanText(fAddr.input.value).trim();
      const phone = normPhone(fPhone.input.value);
      const limit = readInt(fLimit.input); const opening = fOpen ? readInt0(fOpen.input) : 0;
      const openingDate = fOpenDate ? fOpenDate.input.value : '';
      const dup = db().shops.some((x) => x.id !== (s && s.id) && fold(x.name) === fold(name));
      setError(fName, name.length < 2 ? 'اكتب اسم المحل' : dup ? 'فيه محل بنفس الاسم' : '');
      setError(fOwner, owner.length < 2 ? 'اكتب اسم صاحب المحل' : '');
      setError(fPhone, phone ? '' : 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015');
      setError(fAddr, addr.length < 3 ? 'اكتب العنوان' : '');
      setError(fLimit, limit === null || limit > 5e6 ? 'اكتب الحد بالجنيه، رقم من 0 لـ 5,000,000' : '');
      if (fOpen) setError(fOpen, opening === null || opening > 5e6 ? 'اكتب رقم صحيح من غير كسور (سيبه فاضي لو مفيش)' : '');
      if (fOpenDate) setError(fOpenDate, opening > 0 && !(validDate(openingDate) && openingDate <= T && openingDate >= openMin) ? 'اختار تاريخ من آخر سنة، مش بعد النهارده' : '');
      const bad = [fName, fOwner, fPhone, fAddr, fLimit, fOpen, fOpenDate].find((f) => f && f.classList.contains('has-err'));
      if (bad) { bad.input.focus(); return false; }
      const rt = route(fRoute.input.value) || db().routes[0];
      if ((!editing || s.route !== rt.id) && rt.stops.length >= MAX_STOPS) { setError(fRoute, `${rt.name} عليه ${num(MAX_STOPS)} محل، وده أقصى عدد. اختار خط تاني.`); fRoute.input.focus(); return false; }
      if (!editing && db().shops.length >= MAX_SHOPS) { setError(fName, `النظام التجريبي بيشيل لحد ${num(MAX_SHOPS)} محل بس.`); fName.input.focus(); return false; }
      const tier = own(TIERS, fTier.input.value) ? fTier.input.value : 'std';
      const terms = [0, 7, 15, 30, 45].includes(Number(fTerms.input.value)) ? Number(fTerms.input.value) : 15;
      if (editing) {
        if (s.route !== rt.id) {
          const old = route(s.route); if (old) old.stops = old.stops.filter((x) => x !== s.id);
          rt.stops.push(s.id);
          // pending orders follow the shop to its new route's next visit
          for (const o of db().orders.filter((x) => x.shop === s.id && x.st === 'pending')) { o.route = rt.id; o.rep = rt.rep; if (!rt.days.includes(toDate(o.date).getDay())) { o.date = iso(addDays(today(), -1)); moveOrderNext(o) || (o.date = nextRouteDates(rt, today(), 1)[0]); } }
        }
        Object.assign(s, { name: name.slice(0, 60), owner: owner.slice(0, 60), phone, address: addr.slice(0, 90), route: rt.id, tier, limit, terms });
      } else {
        const n = db().shops.length + 1;
        let id = 's' + n; while (db().shops.some((x) => x.id === id)) id = 's' + Math.floor(Math.random() * 1e6);
        let code = 'C-' + (100 + n); while (db().shops.some((x) => x.code === code)) code = 'C-' + (100 + Math.floor(Math.random() * 9000));
        db().shops.push({ id, code, name: name.slice(0, 60), owner: owner.slice(0, 60), phone, route: rt.id, address: addr.slice(0, 90), tier, limit, terms, opening, openingDate: opening > 0 ? openingDate : '', size: 's', habit: 'good', notes: '', created: today() });
        rt.stops.push(id);
      }
      if (store.save()) toast(editing ? 'اتحفظت بيانات المحل' : `اتضاف ${name} على ${rt.name}`);
      return true;
    },
  });
}

// ------------------------------------------------------------------ reps and routes
// Route cards start folded (except the first) so eight routes of about 20 shops do not make one endless page.
// A search opens the routes that have a matching shop and shows only those shops.
let rQuery = '';
const routesOpen = new Set();
let routesSeen = false;
function viewRoutes() {
  if (!routesSeen) { routesSeen = true; if (db().routes[0]) routesOpen.add(db().routes[0].id); }
  const q = rQuery;
  const cards = db().routes.map((rt) => {
    const hits = q ? rt.stops.map((sid, i) => ({ sid, i })).filter(({ sid }) => { const s = shop(sid); return matches(q, s.name, s.owner, s.code); }) : null;
    return hits && !hits.length ? null : routeCard(rt, hits);
  }).filter(Boolean);
  const nHits = q ? sum(cards, (c) => c.hits) : 0;
  const search = h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', 'aria-label': 'دوّر على محل في الخطوط', placeholder: 'اسم المحل أو صاحبه أو الكود', value: q, 'data-k': 'rf|q', oninput: (e) => { rQuery = cleanText(e.target.value).slice(0, 60); clearTimeout(viewRoutes.t); viewRoutes.t = setTimeout(viewRoutes, 180); } }));
  page('routes', 'المناديب والخطوط',
    pageHead('المناديب والخطوط', 'كل مندوب ليه خطين بيلفّهم بالتبادل طول الأسبوع، وكل خط محلاته مترتبة بترتيب الزيارة. الجمعة\u00a0إجازة.'),
    h('div', { class: 'reps-grid' }, db().reps.map((r) => {
      const rts = db().routes.filter((x) => x.rep === r.id);
      return h('section', { class: 'card card-pad rep-mini', 'aria-labelledby': 'rm-' + r.id },
        h('div', { class: 'rep-head' },
          h('span', { class: 'avatar', style: { '--c': r.color } }, r.name.trim().charAt(0)),
          h('div', { class: 'grow' }, h('h2', { id: 'rm-' + r.id }, r.name), h('span', { class: 'sub' }, telLink(r.phone))),
          h('button', { class: 'icon-btn', type: 'button', 'aria-label': `تعديل بيانات ${r.name}`, 'data-k': `rp|${r.id}`, onclick: () => repDialog(r) }, icon(I.edit, 'ic-sm'))),
        h('p', { class: 'sub' }, icon(I.truck, 'ic-sm inline'), ` ${r.vehicle} · `, h('span', { class: 'plate' }, r.plate)),
        h('p', { class: 'sub rm-routes' }, rts.length ? rts.map((x) => h('span', { class: 'rm-route' }, `${x.name} `, nw(`(${daysText(x.days)})`))) : 'مفيش خطوط'));
    })),
    h('div', { class: 'toolbar' }, search, q ? h('span', { class: 'sub', role: 'status' }, nHits ? `${nShop(nHits)} على ${nRoute(cards.length)}` : '') : null),
    cards.length ? h('div', { class: 'routes' }, cards.map((c) => c.el))
      : h('div', { class: 'card' }, empty(EMPTY, 'مفيش محل بالاسم ده', 'جرّب كلمة تانية، أو امسح البحث عشان تشوف كل الخطوط.')));
}

function routeCard(rt, hits) {
  const repSel = h('select', { class: 'sel-sm', 'aria-label': `مندوب ${rt.name}`, 'data-k': `rr|${rt.id}`, onchange: (e) => reassignRoute(rt, e.target.value, e.target) }, db().reps.map((r) => h('option', { value: r.id, selected: r.id === rt.rep }, r.name)));
  const open = !!hits || routesOpen.has(rt.id);
  const listId = 'rs-' + rt.id;
  const toggle = hits || !rt.stops.length ? null : h('button', {
    class: 'btn btn-ghost route-toggle', type: 'button', 'aria-expanded': open ? 'true' : 'false', 'aria-controls': listId, 'data-k': `rtg|${rt.id}`,
    onclick: () => { if (routesOpen.has(rt.id)) routesOpen.delete(rt.id); else routesOpen.add(rt.id); viewRoutes(); },
  }, icon(open ? I.up : I.down, 'ic-sm'), open ? 'اخفي ترتيب المحلات' : 'اعرض ترتيب المحلات');
  const entries = hits || rt.stops.map((sid, i) => ({ sid, i }));
  const el = h('section', { class: ['card route-card', !open && 'is-folded'], 'aria-labelledby': 'rc-' + rt.id },
    h('div', { class: 'card-head' },
      h('div', null, h('h2', { id: 'rc-' + rt.id }, routeLabel(rt)), h('span', { class: 'sub' }, `${daysText(rt.days)} · ${nShop(rt.stops.length)}`)),
      repSel),
    toggle,
    !rt.stops.length ? empty(null, 'مفيش محلات', 'ضيف محل للخط ده من صفحة المحلات.')
      : open ? h(hits ? 'ul' : 'ol', { class: 'route-stops', id: listId, 'aria-label': hits ? `المحلات اللي لقيتها على ${rt.name}` : `ترتيب محلات ${rt.name}` }, entries.map(({ sid, i }) => {
        const s = shop(sid);
        return h('li', null,
          h('span', { class: 'stop-n sm', 'aria-hidden': 'true' }, num(i + 1)),
          h('a', { class: 'row-link grow', href: `#/shop/${sid}`, 'data-k': `rl|${sid}` }, h('span', { class: 'sr' }, `محطة ${num(i + 1)}: `), s.name),
          h('div', { class: 'order-btns' },
            h('button', { class: 'icon-btn sm', type: 'button', disabled: i === 0, 'aria-label': `قدّم ${s.name} محطة`, 'data-k': `mv|${sid}|up`, onclick: () => moveStop(rt, i, -1) }, icon(I.up, 'ic-sm')),
            h('button', { class: 'icon-btn sm', type: 'button', disabled: i === rt.stops.length - 1, 'aria-label': `أخّر ${s.name} محطة`, 'data-k': `mv|${sid}|down`, onclick: () => moveStop(rt, i, 1) }, icon(I.down, 'ic-sm'))));
      })) : h('div', { id: listId, hidden: true }));
  return { el, hits: hits ? hits.length : 0 };
}
function moveStop(rt, i, d) {
  const j = i + d;
  if (j < 0 || j >= rt.stops.length) return;
  [rt.stops[i], rt.stops[j]] = [rt.stops[j], rt.stops[i]];
  if (store.save()) toast(`${shop(rt.stops[j]).name} بقى محطة ${num(j + 1)}`);
}
function reassignRoute(rt, repId, sel) {
  const r = M.repById(repId);
  if (!r || repId === rt.rep) return;
  const clash = db().routes.find((x) => x.id !== rt.id && x.rep === repId && x.days.some((d) => rt.days.includes(d)));
  if (clash) { sel.value = rt.rep; toast(`${r.name} عنده ${clash.name} في نفس الأيام. بدّل الخطين بين المناديب بدل كده.`, 'warn'); return; }
  const pend = db().orders.filter((o) => o.route === rt.id && o.st === 'pending');
  if (pend.some((o) => dayClosed(repId, o.date))) { sel.value = rt.rep; toast('فيه طلبات في يوم المندوب ده مقفول', 'warn'); return; }
  rt.rep = repId;
  for (const o of pend) o.rep = repId;
  if (store.save()) toast(`${rt.name} بقى مع ${r.name}${pend.length ? `، ومعاه ${nOrder(pend.length)} لسه` : ''}`);
}
function repDialog(r) {
  const fName = field({ label: 'اسم المندوب', name: 'name', required: true, value: r.name, attrs: { maxlength: 60 } });
  const fPhone = field({ label: 'الموبايل', name: 'phone', type: 'tel', required: true, value: r.phone, attrs: { inputmode: 'tel', maxlength: 16 } });
  const fVeh = field({ label: 'العربية', name: 'vehicle', required: true, value: r.vehicle, attrs: { maxlength: 40 } });
  const fPlate = field({ label: 'رقم اللوحة', name: 'plate', required: true, value: r.plate, attrs: { maxlength: 20 } });
  formDialog({
    title: `بيانات ${r.name}`, body: [fName, fPhone, fVeh, fPlate], okLabel: 'احفظ', okIcon: I.check,
    onOk: () => {
      const name = cleanText(fName.input.value).trim(); const phone = normPhone(fPhone.input.value);
      const veh = cleanText(fVeh.input.value).trim(); const plate = cleanText(latinDigits(fPlate.input.value)).trim();
      setError(fName, name.length < 2 ? 'اكتب اسم المندوب' : '');
      setError(fPhone, phone ? '' : 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015');
      setError(fVeh, veh.length < 2 ? 'اكتب نوع العربية' : '');
      setError(fPlate, plate.length < 3 ? 'اكتب رقم اللوحة' : '');
      const bad = [fName, fPhone, fVeh, fPlate].find((f) => f.classList.contains('has-err'));
      if (bad) { bad.input.focus(); return false; }
      Object.assign(r, { name: name.slice(0, 60), phone, vehicle: veh.slice(0, 40), plate: plate.slice(0, 20) });
      if (store.save()) toast('اتحفظت بيانات المندوب'); return true;
    },
  });
}

// ------------------------------------------------------------------ items and prices
function viewItems() {
  const cats = [...new Set(db().items.map((x) => x.cat))];
  page('items', 'الأصناف والأسعار',
    pageHead('الأصناف والأسعار', 'سعرين لكل صنف: السعر العادي وسعر كبار العملاء. تغيير السعر بيتطبق على الطلبات الجديدة بس، والفواتير القديمة بتفضل بسعرها.'),
    cats.map((cat, ci) => h('section', { class: 'card tbl-wrap top-gap-sm', 'aria-labelledby': 'ic-' + ci },
      sectionHead('ic-' + ci, cat, h('span', { class: 'sub' }, nItem(db().items.filter((x) => x.cat === cat).length))),
      h('table', { class: 'tbl tbl-stack tbl-items tbl-grid' },
        h('thead', null, h('tr', null, ['الصنف', 'العبوة', 'السعر العادي', 'كبار العملاء'].map((t, i) => h('th', { scope: 'col', class: i > 1 ? 't-end' : null }, t)), h('th', { scope: 'col' }, h('span', { class: 'sr' }, 'تعديل')))),
        h('tbody', null, db().items.filter((x) => x.cat === cat).map((it) => h('tr', null,
          h('td', { class: 't-main' }, it.name),
          h('td', { 'data-l': 'العبوة', class: 'muted i-unit' }, it.unit),
          h('td', { class: 't-end tnum nw i-p1', 'data-l': 'عادي' }, money(it.price)),
          h('td', { class: 't-end tnum nw i-p2', 'data-l': 'كبار العملاء' }, money(it.price2)),
          h('td', { class: 't-act' }, h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `it|${it.id}`, 'aria-label': `تعديل سعر ${it.name}`, onclick: () => itemDialog(it) }, icon(I.edit, 'ic-sm'), h('span', { class: 'btn-l' }, 'تعديل'))))))))));
}
function itemDialog(it) {
  const fP = field({ label: 'السعر العادي (جنيه)', name: 'price', type: 'text', required: true, value: String(it.price), attrs: { inputmode: 'numeric', maxlength: 6 }, dir: 'ltr' });
  const fP2 = field({ label: 'سعر كبار العملاء (جنيه)', name: 'price2', type: 'text', required: true, value: String(it.price2), attrs: { inputmode: 'numeric', maxlength: 6 }, dir: 'ltr', hint: 'لازم يكون أقل من أو يساوي السعر العادي' });
  formDialog({
    title: `سعر ${it.name}`, body: [h('p', { class: 'muted wide' }, it.unit), fP, fP2], okLabel: 'احفظ السعر', okIcon: I.check,
    onOk: () => {
      const p = readInt(fP.input); const p2 = readInt(fP2.input);
      setError(fP, p === null || p < 1 || p > 1e5 ? 'اكتب سعر من 1 لـ 100,000 جنيه' : '');
      setError(fP2, p2 === null || p2 < 1 || p2 > 1e5 ? 'اكتب سعر من 1 لـ 100,000 جنيه' : (p !== null && p2 > p ? 'سعر كبار العملاء أكبر من السعر العادي' : ''));
      const bad = [fP, fP2].find((f) => f.classList.contains('has-err'));
      if (bad) { bad.input.focus(); return false; }
      Object.assign(it, { price: p, price2: p2 });
      if (store.save()) toast(`اتحفظ سعر ${it.name}`); return true;
    },
  });
}

// ------------------------------------------------------------------ reports (from the recorded data only)
let rRange = '30';
function viewReports() {
  const T = today();
  const from = rRange === 'month' ? `${T.slice(0, 8)}01` : iso(addDays(T, -(Number(rRange) - 1)));
  const inR = (d) => d >= from && d <= T;
  const ords = db().orders.filter((o) => inR(o.date));
  const done = ords.filter(isDone);
  // Collection = money that is really in: cash and transfers on their day, cheques on the day they cleared.
  const pays = db().payments.filter((p) => paidNow(p) && inR(paidOn(p)));
  const chqWait = db().payments.filter((p) => isCheque(p) && p.chq.st === 'pending' && inR(p.date));
  const sales = sum(done, orderNet); const gross = sum(done, orderGross); const ret = sum(done, orderRet);
  const coll = sum(pays, (p) => p.amount);
  const collChq = sum(pays.filter(isCheque), amt);
  const closures = db().closures.filter((c) => inR(c.date));
  // A rep is credited with the cash the rep took and with what a shop paid with one of the rep's orders (a transfer at
  // delivery), so a rep whose customers pay by transfer is not shown as collecting less.
  const orderRep = new Map(db().orders.map((o) => [o.id, o.rep]));
  const payRep = (p) => p.rep || (p.order && orderRep.get(p.order)) || '';
  const byRep = db().reps.map((r) => {
    const d = done.filter((o) => o.rep === r.id);
    const p = pays.filter((x) => payRep(x) === r.id);
    const cl = closures.filter((c) => c.rep === r.id);
    return { r, inv: d.length, gross: sum(d, orderGross), ret: sum(d, orderRet), net: sum(d, orderNet), coll: sum(p, (x) => x.amount), short: sum(cl, (c) => Math.min(0, c.handed - c.expected)), failed: ords.filter((o) => o.rep === r.id && (o.st === 'rejected' || o.st === 'closed')).length };
  });
  const officePays = pays.filter((p) => !payRep(p));
  const office = sum(officePays, (p) => p.amount);
  const officeKinds = [officePays.some((p) => p.method === 'cash') && 'كاش', officePays.some((p) => p.method === 'transfer') && 'تحويلات', officePays.some(isCheque) && 'شيكات اتصرفت'].filter(Boolean);
  const officeLabel = `المكتب (${officeKinds.join(' و')})`;
  const byRoute = db().routes.map((rt) => {
    const o = ords.filter((x) => x.route === rt.id && x.st !== 'pending');
    const d = o.filter(isDone);
    return { rt, done: o.length, net: sum(d, orderNet), failed: o.length - d.length };
  });
  const reasons = RET_REASONS.map((rs) => ({ rs, v: sum(done, (o) => sum(o.lines.filter((l) => l.reason === rs), (l) => l.ret * l.price)) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const debtors = db().shops.map((s) => ({ s, bal: M.balance(s.id), ag: M.aging(s.id) })).filter((x) => x.bal > 0).sort((a, b) => b.bal - a.bal).slice(0, 8);
  const days = []; for (let k = 13; k >= 0; k--) { const d = iso(addDays(T, -k)); if (isWorkDay(d)) days.push(d); }
  const series = days.map((d) => ({ d, s: sum(db().orders.filter((o) => o.date === d && isDone(o)), orderNet), c: sum(db().payments.filter((p) => paidNow(p) && paidOn(p) === d), amt) }));
  const maxRet = Math.max(1, ...reasons.map((x) => x.v));

  page('reports', 'التقارير',
    pageHead('التقارير', 'كل الأرقام هنا محسوبة من الفواتير والدفعات المسجّلة في النظام.', [kseg('rr', [['7', 'آخر 7 أيام'], ['30', 'آخر 30 يوم'], ['month', 'الشهر ده']], rRange, (v) => { rRange = v; viewReports(); }, 'الفترة')]),
    h('div', { class: 'stats' },
      stat('صافي المبيعات', tn(money(sales)), nInv(done.length), I.orders),
      stat('التحصيل', tn(money(coll)), [`${pctOf(coll, sales)}% من المبيعات`, collChq ? `منه شيكات اتصرفت ${money(collChq)}` : '', chqWait.length ? `وشيكات لسه متصرفتش ${money(sum(chqWait, amt))} مش محسوبة` : ''].filter(Boolean).join('، '), I.cash),
      stat('المرتجع', tn(money(ret)), `${pctOf(ret, gross)}% من إجمالي الفواتير`, I.undo),
      stat('طلبات مرفوضة أو مقفولة', tn(num(ords.filter((o) => o.st === 'rejected' || o.st === 'closed').length)), (() => { const n = ords.filter((o) => o.st !== 'pending').length; return n ? `من ${nOrder(n)} اتسجلت حالتها` : 'لسه مفيش طلبات اتسجلت'; })(), I.ban)),
    h('section', { class: 'card', 'aria-labelledby': 'ch-h' },
      sectionHead('ch-h', 'المبيعات والتحصيل في آخر أسبوعين', h('ul', { class: 'legend' }, h('li', null, h('span', { class: 'lg lg-s' }), 'صافي المبيعات'), h('li', null, h('span', { class: 'lg lg-c' }), 'التحصيل'))),
      h('div', { class: 'card-pad' }, dualChart(series)),
      h('details', { class: 'tbl-details' }, h('summary', null, 'اعرض الأرقام في جدول'),
        h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['اليوم', 'صافي المبيعات', 'التحصيل'].map((t, i) => h('th', { scope: 'col', class: i ? 't-end' : null }, t)))),
          h('tbody', null, series.map((x) => h('tr', null, h('td', null, fmtDate(x.d, { day: true })), h('td', { class: 't-end tnum' }, money(x.s)), h('td', { class: 't-end tnum' }, money(x.c)))))))),
    h('section', { class: 'card tbl-wrap top-gap', 'aria-labelledby': 'br-h' },
      sectionHead('br-h', 'حسب المندوب'),
      h('table', { class: 'tbl tbl-stack tbl-rep' },
        h('thead', null, h('tr', null, ['المندوب', 'فواتير', 'صافي المبيعات', 'مرتجع', 'التحصيل', 'نسبة التحصيل', 'عجز الخزنة'].map((t, i) => h('th', { scope: 'col', class: i ? 't-end' : null }, t)))),
        h('tbody', null, byRep.map((x) => h('tr', null,
          h('td', { class: 't-main' }, h('span', { class: 'who' }, h('span', { class: 'dot', style: { color: x.r.color } }), x.r.name)),
          h('td', { class: 't-end tnum', 'data-l': 'فواتير' }, num(x.inv)),
          h('td', { class: 't-end', 'data-l': 'صافي المبيعات' }, h('b', { class: 'tnum nw' }, money(x.net))),
          h('td', { class: 't-end tnum nw', 'data-l': 'مرتجع' }, money(x.ret)),
          h('td', { class: 't-end tnum nw', 'data-l': 'التحصيل' }, money(x.coll)),
          h('td', { class: 't-end tnum', 'data-l': 'نسبة التحصيل' }, `${pctOf(x.coll, x.net)}%`),
          h('td', { class: 't-end tnum nw', 'data-l': 'عجز الخزنة' }, x.short ? h('span', { class: 'bad-text' }, money(-x.short)) : '0'))),
          office ? h('tr', null, h('td', { class: 't-main' }, officeLabel), h('td', { class: 't-end is-empty', 'data-l': 'فواتير' }), h('td', { class: 't-end is-empty', 'data-l': 'صافي المبيعات' }), h('td', { class: 't-end is-empty', 'data-l': 'مرتجع' }), h('td', { class: 't-end tnum nw', 'data-l': 'التحصيل' }, money(office)), h('td', { class: 't-end is-empty', 'data-l': 'نسبة التحصيل' }), h('td', { class: 't-end is-empty', 'data-l': 'عجز الخزنة' })) : null)),
        h('p', { class: 'sub card-foot' }, 'تحصيل المندوب = الكاش اللي استلمه، والتحويلات اللي اتدفعت وقت تسليم طلباته. الباقي محسوب على المكتب.'),
        chqWait.length ? h('p', { class: 'sub card-foot' }, chqWait.length === 1 ? `شيك واحد بمبلغ ${money(chqWait[0].amount)} اتسلم في الفترة ولسه متصرفش، مش داخل في التحصيل لحد ما يتصرف.` : `${nCheque(chqWait.length)} بإجمالي ${money(sum(chqWait, amt))} اتسلموا في الفترة ولسه متصرفوش، مش داخلين في التحصيل لحد ما يتصرفوا.`) : null),
    h('div', { class: 'grid g2 g2-wide top-gap' },
      h('section', { class: 'card tbl-wrap', 'aria-labelledby': 'rt-h' },
        sectionHead('rt-h', 'حسب الخط'),
        h('table', { class: 'tbl tbl-stack' },
          h('thead', null, h('tr', null, ['الخط', 'طلبات اتسجلت', 'صافي المبيعات', 'رفض أو مقفول'].map((t, i) => h('th', { scope: 'col', class: i ? 't-end' : null }, t)))),
          h('tbody', null, byRoute.map((x) => h('tr', null,
            h('td', { class: 't-main' }, h('span', { class: 'nw' }, x.rt.name), h('span', { class: 'sub block' }, x.rt.area)),
            h('td', { class: 't-end tnum', 'data-l': 'طلبات اتسجلت' }, num(x.done)),
            h('td', { class: 't-end', 'data-l': 'صافي المبيعات' }, h('b', { class: 'tnum nw' }, money(x.net))),
            h('td', { class: 't-end tnum', 'data-l': 'رفض أو مقفول' }, num(x.failed))))))),
      h('div', { class: 'stack' },
        h('section', { class: 'card', 'aria-labelledby': 'td-h' },
          sectionHead('td-h', 'أكبر المديونيات دلوقتي', h('a', { class: 'sub', href: '#/accounts' }, 'كل الحسابات')),
          debtors.length ? h('ol', { class: 'list' }, debtors.map((x) => h('li', null,
            h('a', { class: 'row-link grow', href: `#/shop/${x.s.id}` }, x.s.name, h('span', { class: 'sub block' }, `أقدم مديونية ${nDay(x.ag.oldest)}`)),
            h('b', { class: 'tnum nw' }, money(x.bal))))) : empty(null, 'مفيش مديونيات', '')),
        h('section', { class: 'card', 'aria-labelledby': 'rs-h' },
          sectionHead('rs-h', 'أسباب المرتجع في الفترة'),
          reasons.length ? h('ul', { class: 'list bars' }, reasons.map((x) => h('li', null,
            h('span', { class: 'grow' }, x.rs, h('span', { class: 'hbar', 'aria-hidden': 'true' }, h('span', { style: { width: Math.max(2, (x.v / maxRet) * 100) + '%' } }))),
            h('b', { class: 'tnum nw' }, money(x.v))))) : empty(null, 'مفيش مرتجع', 'مفيش مرتجع في الفترة دي.')))));
}

function dualChart(series) {
  const NS = 'http://www.w3.org/2000/svg';
  const W = 960; const H = 190;
  const top = Math.max(1, ...series.map((x) => Math.max(x.s, x.c)));
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', `0 0 ${W} ${H + 30}`); s.setAttribute('class', 'chart dual'); s.setAttribute('role', 'img');
  s.setAttribute('aria-label', 'المبيعات والتحصيل لكل يوم، والأرقام في الجدول تحت');
  const bw = W / Math.max(1, series.length);
  series.forEach((x, i) => {
    const cx = W - (i + 0.5) * bw; // right to left
    [[x.s, 'bar-s', -1], [x.c, 'bar-c', 1]].forEach(([v, cls, side]) => {
      const bh = v > 0 ? Math.max(3, (v / top) * H) : 0;
      const r = document.createElementNS(NS, 'rect');
      const w = Math.min(22, bw * 0.28);
      r.setAttribute('x', String(cx + (side < 0 ? 1 : -1) * 1 + (side < 0 ? 0 : -w)));
      r.setAttribute('y', String(H - bh)); r.setAttribute('width', String(w)); r.setAttribute('height', String(bh)); r.setAttribute('rx', '3');
      r.setAttribute('class', cls);
      const t = document.createElementNS(NS, 'title'); t.textContent = `${fmtDate(x.d, { day: true })}: ${cls === 'bar-s' ? 'مبيعات' : 'تحصيل'} ${money(v)}`;
      r.appendChild(t); s.appendChild(r);
    });
    const lb = document.createElementNS(NS, 'text');
    lb.setAttribute('x', String(cx)); lb.setAttribute('y', String(H + 24)); lb.setAttribute('text-anchor', 'middle'); lb.setAttribute('class', 'bar-l');
    lb.textContent = String(toDate(x.d).getDate());
    s.appendChild(lb);
  });
  const base = document.createElementNS(NS, 'line');
  base.setAttribute('x1', '0'); base.setAttribute('x2', String(W)); base.setAttribute('y1', String(H)); base.setAttribute('y2', String(H)); base.setAttribute('class', 'axis');
  s.appendChild(base);
  return s;
}

// ------------------------------------------------------------------ more (phone menu)
function viewMore() {
  page('more', 'المزيد',
    pageHead('كل الأقسام'),
    h('nav', { class: 'card more-list', 'aria-label': 'كل الأقسام' }, h('ul', null,
      NAV.map(([k, l, ic]) => h('li', null, h('a', { href: '#/' + k }, h('span', { class: 'tile-ic' }, icon(ic)), h('span', { class: 'grow' }, l), icon(I.next, 'ic-sm muted')))),
      h('li', null, h('a', { href: '../../' }, h('span', { class: 'tile-ic' }, icon(I.exit, 'ic flip')), h('span', { class: 'grow' }, 'رجوع للبورتفوليو'), icon(I.next, 'ic-sm muted'))))));
}

function notFound() {
  page('today', 'مش موجود', h('div', { class: 'card' }, empty(EMPTY, 'الصفحة دي مش موجودة', 'ممكن تكون البيانات اترجعت للأصل أو اتجددت. ارجع للوحة اليوم.', h('a', { class: 'btn btn-primary', href: '#/today' }, 'لوحة اليوم'))));
}

// ------------------------------------------------------------------ start
const router = createRouter({
  today: viewBoard, run: viewRun, orders: viewOrders, order: viewOrder, accounts: viewAccounts, shop: viewShop,
  statement: viewStatement, shops: viewShops, routes: viewRoutes, items: viewItems, reports: viewReports, more: viewMore,
}, 'today');
buildShell();
store.onChange(() => { updateBrand(); router.refresh(); });
router.start();
