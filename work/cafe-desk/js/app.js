import {
  $, $$, h, mount, svg, icon, num, money, fmtDate, fmtTime, toDate, iso, addDays, dayName,
  latinDigits, normPhone, fmtPhone, matches, uid, sum, rng, plural, createStore, createRouter, toast, openDialog,
  confirmBox, field, setError, badge, empty, seg, demoBanner, debounce, cleanText, barChart as coreBar,
} from './core.js?v=20261220z';
import { I, MARK, CUP, PASS } from './art.js?v=20261220z';
import {
  OPT_GROUPS, GROUP_KEYS, normalizeOpts, unitPrice, optsText, billCalc, discNeedsMgr, splitEqual, splitByWeights, itemWeights,
  unassigned, bizDay, resTs, bizHour, toMin, resConflicts, kdsState, lineState, voidRule, payState, cashClose, lineTotal,
} from './rules.js?v=20261220z';

// ------------------------------------------------------------------ reference data
// Every name, phone number and record here is invented for the demo.
// Lookup tables have no prototype, so a key read from storage such as "__proto__" finds nothing.
const STORE_KEY = 'sonbola-cafe-demo';
const VERSION = 2;
const BIZ = 'سنبلة';
const BIZ_SUB = 'مطعم وكافيه';
const BIZ_AREA = 'حي الجامعة';
const MIN = 60000;
const HOUR = 3600000;
const TS_MAX = 4e12;
const table = (o) => Object.freeze(Object.assign(Object.create(null), o));
const has = (o, k) => typeof k === 'string' && o !== null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const isTime = (t) => typeof t === 'string' && Number.isFinite(toMin(t));
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toDate(s).getTime());
const okTs = (n) => Number.isFinite(n) && n > 0 && n < TS_MAX;
const int = (v, lo = 0, hi = 1e7) => { const n = Math.round(Number(latinDigits(v))); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
const str = (x) => typeof x === 'string';
const fin = (x) => typeof x === 'number' && Number.isFinite(x);
// Invisible characters (zero width, fillers, variation selectors) never count as a name.
const INVIS = /[\u00AD\u034F\u115F\u1160\u17B4\u17B5\u180E\u200B-\u200D\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0]/g;
const clip = (s, n) => cleanText(s).replace(INVIS, '').replace(/\s+/g, ' ').trim().slice(0, n);
// A name must hold at least one real letter or digit, not only spaces, dots or invisible marks.
const realText = (s, min = 2) => typeof s === 'string' && s.length >= min && /[\p{L}\p{N}]/u.test(s);
// Whole numbers typed by staff: decimals, signs and text are refused with a clear message, never rounded.
function wholeErr(raw, lo, hi) {
  const s = latinDigits(String(raw ?? '')).trim();
  if (s === '') return 'اكتب الرقم';
  if (/^-/.test(s)) return 'الرقم مينفعش يبقى بالسالب';
  if (/^\d*[.,\u066B]\d*$/.test(s)) return 'اكتب رقم صحيح من غير كسور';
  if (!/^\d{1,9}$/.test(s)) return 'اكتب أرقام بس';
  const n = Number(s);
  return n < lo || n > hi ? `اكتب رقم من ${num(lo)} لـ ${num(hi)}` : '';
}
const wholeOf = (raw) => Number(latinDigits(String(raw ?? '')).trim());
// Checks a number field, shows the message under it and returns the number or null.
function wholeField(f, lo, hi) { const e = wholeErr(f.input.value, lo, hi); setError(f, e); return e ? null : wholeOf(f.input.value); }

// Floor plan: positions are the table centres on a 1000 x 640 drawing. Tables 1-10 inside, 11-14 on the terrace.
const TABLES = [
  { id: 't1', no: 1, seats: 2, zone: 'in', x: 905, y: 200 },
  { id: 't2', no: 2, seats: 2, zone: 'in', x: 780, y: 200 },
  { id: 't3', no: 3, seats: 4, zone: 'in', x: 640, y: 200 },
  { id: 't4', no: 4, seats: 4, zone: 'in', x: 455, y: 200 },
  { id: 't5', no: 5, seats: 4, zone: 'in', x: 893, y: 360 },
  { id: 't6', no: 6, seats: 6, zone: 'in', x: 700, y: 360 },
  { id: 't7', no: 7, seats: 4, zone: 'in', x: 470, y: 360 },
  { id: 't8', no: 8, seats: 2, zone: 'in', x: 905, y: 520 },
  { id: 't9', no: 9, seats: 4, zone: 'in', x: 768, y: 520 },
  { id: 't10', no: 10, seats: 6, zone: 'in', x: 545, y: 520 },
  { id: 't11', no: 11, seats: 4, zone: 'out', x: 150, y: 125, round: true },
  { id: 't12', no: 12, seats: 2, zone: 'out', x: 150, y: 268, round: true },
  { id: 't13', no: 13, seats: 4, zone: 'out', x: 150, y: 405, round: true },
  { id: 't14', no: 14, seats: 6, zone: 'out', x: 150, y: 548 },
];
const TABLE = table(Object.fromEntries(TABLES.map((t) => [t.id, t])));
const ZONES = table({ in: 'الصالة جوه', out: 'التراس' });

const STATIONS = table({ kitchen: 'المطبخ', bar: 'البار' });
const TYPES = table({ dine: 'صالة', take: 'تيك أواي', deliv: 'دليفري' });
const PAYM = table({ cash: 'كاش', card: 'كارت', insta: 'إنستاباي' });
const PAY_KEYS = ['cash', 'card', 'insta'];
const ROLES = table({ mgr: 'إدارة الوردية', waiter: 'ويتر', cash: 'كاشير' });
const RES_ST = table({ booked: 'محجوز', arrived: 'وصل', noshow: 'ماجاش', cancel: 'اتلغى' });
const VOID_REASONS = ['العميل غيّر رأيه', 'اتطلب غلط', 'اتأخر والعميل لغاه', 'الصنف وقع أو باظ', 'خلص من المطبخ'];
const DISC_REASONS = ['عميل دايم', 'تعويض عن تأخير', 'خصم موظفين', 'عيد ميلاد العميل', 'عرض النهارده'];
const AREAS = ['حي الجامعة', 'وسط البلد', 'المنطقة الجديدة', 'حي المحطة', 'الكورنيش', 'الحي السكني'];
const KEEP_OPTIONS = [7, 14, 30, 60, 90];

const CATS0 = [
  { id: 'coffee', name: 'قهوة', st: 'bar' },
  { id: 'hot', name: 'مشروبات ساخنة', st: 'bar' },
  { id: 'juice', name: 'عصاير وسموذي', st: 'bar' },
  { id: 'bfast', name: 'فطار', st: 'kitchen' },
  { id: 'sand', name: 'ساندوتشات', st: 'kitchen' },
  { id: 'main', name: 'أطباق رئيسية', st: 'kitchen' },
  { id: 'sweet', name: 'حلو', st: 'kitchen' },
];
// [id, category, name, price in EGP, option groups]
const ITEMS0 = [
  ['i1', 'coffee', 'إسبريسو', 55, ['cup']],
  ['i2', 'coffee', 'قهوة تركي', 50, ['cup', 'sugar']],
  ['i3', 'coffee', 'أمريكانو', 65, ['size', 'sugar']],
  ['i4', 'coffee', 'كابتشينو', 85, ['size', 'milk', 'sugar', 'xdrink']],
  ['i5', 'coffee', 'لاتيه', 90, ['size', 'milk', 'sugar', 'xdrink']],
  ['i6', 'coffee', 'فلات وايت', 95, ['milk', 'sugar']],
  ['i7', 'coffee', 'موكا', 105, ['size', 'milk', 'xdrink']],
  ['i8', 'coffee', 'سبانيش لاتيه', 110, ['size', 'milk', 'xdrink']],
  ['i9', 'coffee', 'آيس لاتيه', 100, ['size', 'milk', 'sugar', 'xdrink']],
  ['i10', 'coffee', 'كراميل ماكياتو', 110, ['size', 'milk', 'xdrink']],
  ['i11', 'hot', 'شاي', 30, ['sugar']],
  ['i12', 'hot', 'شاي بالنعناع', 35, ['sugar']],
  ['i13', 'hot', 'شاي أخضر', 40, ['sugar']],
  ['i14', 'hot', 'ينسون', 35, ['sugar']],
  ['i15', 'hot', 'هوت شوكليت', 85, ['size', 'milk', 'xdrink']],
  ['i16', 'hot', 'سحلب بالمكسرات', 75, ['size']],
  ['i17', 'juice', 'برتقال فريش', 70, ['size', 'sugar']],
  ['i18', 'juice', 'مانجا فريش', 85, ['size', 'sugar']],
  ['i19', 'juice', 'فراولة باللبن', 80, ['size', 'sugar']],
  ['i20', 'juice', 'ليمون نعناع', 60, ['size', 'sugar']],
  ['i21', 'juice', 'سموذي توت', 110, ['size']],
  ['i22', 'juice', 'سموذي مانجا وباشن', 115, ['size']],
  ['i23', 'juice', 'ميلك شيك شوكولاتة', 105, ['size', 'xdrink']],
  ['i24', 'bfast', 'طبق فول وطعمية', 85, ['xfood']],
  ['i25', 'bfast', 'أومليت بالخضار', 95, ['xfood']],
  ['i26', 'bfast', 'شكشوكة', 110, ['xfood']],
  ['i27', 'bfast', 'فطار مصري كامل', 165, ['xfood']],
  ['i28', 'bfast', 'بانكيك بالعسل', 120, ['xsweet']],
  ['i29', 'bfast', 'كرواسون جبنة', 75, ['xfood']],
  ['i30', 'bfast', 'فطار سنبلة', 185, ['xfood']],
  ['i31', 'sand', 'كلوب ساندوتش', 165, ['xfood']],
  ['i32', 'sand', 'بانيني فراخ مشوية', 175, ['xfood']],
  ['i33', 'sand', 'تونة بالخضار', 145, ['xfood']],
  ['i34', 'sand', 'حلومي مشوي', 150, ['xfood']],
  ['i35', 'sand', 'برجر لحمة', 210, ['done', 'xfood']],
  ['i36', 'sand', 'شاورما فراخ', 155, ['xfood']],
  ['i37', 'main', 'فراخ جريل بالخضار', 260, ['xfood']],
  ['i38', 'main', 'باستا ألفريدو', 230, ['xfood']],
  ['i39', 'main', 'باستا أرابياتا', 195, ['xfood']],
  ['i40', 'main', 'بيف ستروجانوف', 340, ['xfood']],
  ['i41', 'main', 'سالمون مشوي', 380, []],
  ['i42', 'main', 'سلطة سيزر بالفراخ', 190, []],
  ['i43', 'main', 'ريزوتو مشروم', 220, ['xfood']],
  ['i44', 'main', 'ستيك لحمة', 375, ['done', 'xfood']],
  ['i45', 'sweet', 'تشيز كيك', 120, ['xsweet']],
  ['i46', 'sweet', 'براونيز', 95, ['xsweet']],
  ['i47', 'sweet', 'كنافة بالنوتيلا', 130, ['xsweet']],
  ['i48', 'sweet', 'أم علي', 90, ['xsweet']],
  ['i49', 'sweet', 'وافل', 115, ['xsweet']],
  ['i50', 'sweet', 'كريب نوتيلا', 110, ['xsweet']],
];

const STAFF0 = [
  { id: 's1', name: 'هشام وديع', role: 'mgr' },
  { id: 's2', name: 'رانيا سمير', role: 'mgr' },
  { id: 's3', name: 'كريم فاروق', role: 'waiter' },
  { id: 's4', name: 'مينا عاطف', role: 'waiter' },
  { id: 's5', name: 'ندى سامح', role: 'waiter' },
  { id: 's6', name: 'يوسف حمدي', role: 'waiter' },
  { id: 's7', name: 'سلمى رشاد', role: 'waiter' },
  { id: 's8', name: 'عمر ناجي', role: 'cash' },
];
const GUEST_NAMES = ['منة خالد', 'أحمد عادل', 'مريم جرجس', 'محمود سعيد', 'سارة نبيل', 'بيتر فايز', 'هبة رمضان', 'عمرو لطفي', 'ياسمين حسن', 'كيرلس منير', 'نورهان عزت', 'طارق سليمان', 'دينا فهمي', 'شريف بدوي', 'رنا يوسف', 'مارك عياد'];

// ------------------------------------------------------------------ seed
// The seed only depends on the moment it was made (at), so the finished bills of the history can be
// rebuilt from that moment on every load instead of being kept in storage (see pack/unpack below).
function seed(at = Date.now()) {
  const r = rng(73);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const now = at;
  const tday = bizDay(now);
  const settings = { serviceOn: true, serviceRate: 12, vatRate: 14, deliveryFee: 25, float: 1000, keepDays: 30 };
  const cats = CATS0.map((c) => ({ ...c }));
  const items = ITEMS0.map(([id, cat, name, price, opts]) => ({ id, cat, name, price, opts: opts.slice(), st: CATS0.find((c) => c.id === cat).st, soldOut: null, active: true }));
  items.find((i) => i.id === 'i41').soldOut = tday;
  items.find((i) => i.id === 'i47').soldOut = tday;
  const itemOf = (id) => items.find((i) => i.id === id);
  const staff = STAFF0.map((s) => ({ ...s, active: true }));
  const waiters = ['s3', 's4', 's5', 's6', 's7'];
  const orders = [];
  const tickets = [];
  const reservations = [];
  const closes = [];
  let no = 4101;
  let tk = 901;
  let lid = 1;
  let hid = 1;

  const randOpts = (it) => {
    const sel = {};
    for (const k of it.opts) {
      const g = OPT_GROUPS[k];
      if (g.type === 'one') sel[k] = r() < 0.6 ? g.def : pick(g.opts)[0];
      else sel[k] = r() < 0.16 ? [pick(g.opts)[0]] : [];
    }
    return normalizeOpts(it.opts, sel);
  };
  // Kitchen notes that make sense for the item they are written on.
  const notesFor = (it) => {
    const noSugar = it.opts.includes('sugar') ? [] : ['من غير سكر خالص'];
    if (it.cat === 'juice' || it.id === 'i9') return ['التلج قليل', 'من غير تلج', ...noSugar];
    if (it.cat === 'coffee' || it.cat === 'hot') return ['سخن جدا', ...noSugar];
    if (it.cat === 'sweet' || it.id === 'i28') return ['الصوص على جنب', 'سخن شوية'];
    if (it.cat === 'bfast') return ['الخبز محمص', 'من غير شطة'];
    if (it.cat === 'sand') return ['من غير بصل', 'الصوص على جنب', 'الخبز محمص'];
    return ['الصوص على جنب', 'من غير بصل'];
  };
  const mkLine = (it, at, ticket, qty) => {
    const opts = randOpts(it);
    return { id: 'l' + (lid++), item: it.id, name: it.name, cat: it.cat, st: it.st, unit: unitPrice(it.price, it.opts, opts), qty: qty || (r() < 0.18 ? 2 : 1), opts, okeys: it.opts.slice(), note: r() < 0.08 ? pick(notesFor(it)) : '', ticket, at, void: null };
  };
  // Which part of the menu people order depends on the hour.
  const MIX = {
    am: { coffee: 3, hot: 2, juice: 2, bfast: 4, sand: 1, main: 0.3, sweet: 0.6 },
    pm: { coffee: 2, hot: 1, juice: 2, bfast: 0.4, sand: 2.5, main: 3, sweet: 1.5 },
    ev: { coffee: 2.5, hot: 2, juice: 2, bfast: 0.2, sand: 2, main: 3, sweet: 2.5 },
  };
  const pickItem = (hour) => {
    const mix = hour < 12 ? MIX.am : hour < 18 ? MIX.pm : MIX.ev;
    const tot = Object.values(mix).reduce((a, b) => a + b, 0);
    let x = r() * tot;
    let cat = 'coffee';
    for (const [k, v] of Object.entries(mix)) { x -= v; if (x <= 0) { cat = k; break; } }
    return pick(items.filter((i) => i.cat === cat));
  };
  const payM = () => { const x = r(); return x < 0.55 ? 'cash' : x < 0.82 ? 'card' : 'insta'; };
  const settingsCalc = { serviceOn: settings.serviceOn, serviceRate: settings.serviceRate, vatRate: settings.vatRate, deliveryFee: settings.deliveryFee };
  const ctxOf = (o) => ({ type: o.type, disc: o.disc, ...settingsCalc });
  const HOUR_W = [[7, 1], [8, 2], [9, 3], [10, 3], [11, 3], [12, 4], [13, 5], [14, 6], [15, 5], [16, 4], [17, 4], [18, 5], [19, 7], [20, 8], [21, 8], [22, 7], [23, 5], [24, 3], [25, 1]];
  const pickHour = () => { const tot = HOUR_W.reduce((a, x) => a + x[1], 0); let x = r() * tot; for (const [hr, w] of HOUR_W) { x -= w; if (x <= 0) return hr; } return 20; };
  const dineTable = (g) => pick(TABLES.filter((t) => t.seats >= g)).id;

  // A finished, paid order (history and earlier today).
  function paidOrder(opened, closed, type) {
    const hour = bizHour(opened);
    const g = type === 'dine' ? 1 + Math.floor(r() * 5) : 1;
    const o = { id: 'h' + (hid++), no: no++, type, tables: type === 'dine' ? [dineTable(g)] : [], guests: g, waiter: type === 'dine' ? pick(waiters) : r() < 0.7 ? 's8' : pick(waiters), opened, status: 'paid', lines: [], disc: null, split: null, pays: [], closed, cust: null, res: null, into: null, calc: { ...settingsCalc } };
    if (type === 'deliv') o.cust = { name: pick(GUEST_NAMES), phone: '0100000' + String(1000 + Math.floor(r() * 8999)).slice(-4), area: pick(AREAS), addr: `عمارة ${2 + Math.floor(r() * 40)}، الدور ${1 + Math.floor(r() * 7)}` };
    if (type === 'take' && r() < 0.5) o.cust = { name: pick(GUEST_NAMES), phone: '', area: '', addr: '' };
    const n = type === 'dine' ? Math.min(8, g + 1 + Math.floor(r() * 3)) : 1 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) o.lines.push(mkLine(pickItem(hour), opened + 2 * MIN, 'old'));
    if (r() < 0.06) {
      const l = pick(o.lines);
      const prepared = r() < 0.35;
      l.void = { reason: pick(VOID_REASONS.slice(0, 4)), at: opened + 12 * MIN, mgr: prepared ? pick(['s1', 's2']) : null, prepared, by: o.waiter };
    }
    if (r() < 0.07) {
      const d = pick([{ kind: 'pct', v: 10, reason: 'عميل دايم' }, { kind: 'amt', v: 50, reason: 'تعويض عن تأخير' }, { kind: 'pct', v: 15, reason: 'خصم موظفين' }, { kind: 'pct', v: 25, reason: 'عيد ميلاد العميل' }]);
      const b0 = billCalc(o.lines, ctxOf({ ...o, disc: null }));
      o.disc = { ...d, mgr: discNeedsMgr(d, b0.sub) ? pick(['s1', 's2']) : null, by: o.waiter };
    }
    const b = billCalc(o.lines, ctxOf(o));
    const T = b.total / 100;
    if (type === 'dine' && g >= 2 && r() < 0.14 && T > 0) {
      const k = Math.min(g, 2 + Math.floor(r() * 3));
      if (r() < 0.5) {
        o.split = { mode: 'equal', n: k, assign: {} };
        splitEqual(T, k).forEach((a, i) => { if (a > 0) o.pays.push({ a, m: payM(), at: closed, part: i }); });
      } else {
        const units = unitsOf(o);
        const assign = {};
        units.forEach((u, i) => { assign[u.key] = i % k; });
        o.split = { mode: 'items', n: k, assign };
        splitByWeights(T, itemWeights(units, assign, k)).forEach((a, i) => { if (a > 0) o.pays.push({ a, m: payM(), at: closed, part: i }); });
      }
    } else if (T > 0) o.pays.push({ a: T, m: payM(), at: closed, part: -1 });
    else o.status = 'void';
    orders.push(o);
    return o;
  }
  const typeOf = () => { const x = r(); return x < 0.7 ? 'dine' : x < 0.88 ? 'take' : 'deliv'; };
  const durOf = (type) => (type === 'dine' ? 30 + Math.floor(r() * 70) : type === 'take' ? 6 + Math.floor(r() * 10) : 25 + Math.floor(r() * 25)) * MIN;

  // 14 working days of history.
  for (let d = 14; d >= 1; d--) {
    const day = iso(addDays(toDate(tday), -d));
    const wd = toDate(day).getDay();
    const n = 30 + Math.floor(r() * 12) + (wd === 4 || wd === 5 ? 10 : 0);
    let cash = 0;
    for (let j = 0; j < n; j++) {
      const hr = pickHour();
      const opened = resTs(day, `${pad(hr % 24)}:${pad(Math.floor(r() * 12) * 5)}`);
      const type = typeOf();
      const o = paidOrder(opened, opened + durOf(type), type);
      cash += sum(o.pays.filter((p) => p.m === 'cash'), (p) => p.a);
    }
    const diff = r() < 0.7 ? 0 : pick([-40, -15, 10, 20, -5]);
    const lastClose = resTs(day, '02:15');
    closes.push({ day, float: settings.float, cash, counted: settings.float + cash + diff, at: lastClose, note: diff < 0 ? 'فرق فكة' : diff > 0 ? 'بقشيش اتحط في الدرج غلط' : '', by: pick(['s1', 's2']) });
  }

  // Earlier today: always a few hours of finished bills so the screens look like a running service.
  const dayStart = Math.min(resTs(tday, '07:00'), now - 3 * HOUR);
  const span = Math.max(HOUR, now - 45 * MIN - dayStart);
  const nToday = Math.max(9, Math.min(40, Math.round((span / HOUR) * 3.4)));
  for (let j = 0; j < nToday; j++) {
    const opened = Math.round((dayStart + 10 * MIN + (span * j) / nToday + r() * 10 * MIN) / MIN) * MIN;
    const type = typeOf();
    paidOrder(opened, Math.max(opened + 5 * MIN, Math.min(opened + durOf(type), now - (8 + Math.floor(r() * 20)) * MIN)), type);
  }

  // Live service right now.
  const ago = (m) => now - Math.round(m * MIN);
  function liveOrder(spec) {
    const o = { id: uid('o'), no: no++, type: spec.type || 'dine', tables: spec.tables || [], guests: spec.g || 1, waiter: spec.w, opened: ago(spec.ago), status: spec.status || 'open', lines: [], disc: spec.disc || null, split: null, pays: [], closed: null, cust: spec.cust || null, res: null, into: null };
    let first = true;
    for (const s of spec.sends) {
      const at = ago(s.age);
      const lines = s.items.map(([iid, q]) => mkLine(itemOf(iid), at - MIN, null, q));
      for (const st of ['kitchen', 'bar']) {
        const mine = lines.filter((l) => l.st === st);
        if (!mine.length) continue;
        const how = st === 'kitchen' ? s.k : s.b;
        const t = { id: uid('k'), no: tk++, order: o.id, st, kind: first ? 'new' : 'add', at, lines: mine.map((l) => l.id), ready: {}, bumped: null };
        const prep = (st === 'bar' ? 4 : 11) * MIN + Math.floor(r() * 4) * MIN;
        if (how === 'bump') { t.bumped = Math.min(at + prep, now - MIN); mine.forEach((l) => { t.ready[l.id] = t.bumped; }); }
        if (how === 'some') t.ready[mine[0].id] = Math.min(at + prep, now - MIN);
        mine.forEach((l) => { l.ticket = t.id; });
        tickets.push(t);
      }
      first = false;
      o.lines.push(...lines);
    }
    for (const [iid, q] of spec.drafts || []) o.lines.push(mkLine(itemOf(iid), ago(1), null, q));
    orders.push(o);
    return o;
  }
  liveOrder({ tables: ['t2'], g: 2, ago: 9, w: 's5', sends: [{ age: 7, items: [['i4', 1], ['i28', 1]], k: 'open', b: 'open' }], drafts: [['i17', 1]] });
  const o3 = liveOrder({ tables: ['t3'], g: 4, ago: 25, w: 's3', sends: [{ age: 22, items: [['i9', 2], ['i11', 1], ['i26', 1], ['i30', 1], ['i24', 1]], k: 'some', b: 'bump' }] });
  liveOrder({ tables: ['t4', 't7'], g: 7, ago: 63, w: 's4', sends: [{ age: 58, items: [['i37', 2], ['i38', 1], ['i44', 1], ['i42', 1], ['i20', 3], ['i18', 2]], k: 'bump', b: 'bump' }, { age: 5, items: [['i45', 2], ['i46', 1], ['i3', 2]], k: 'open', b: 'open' }] });
  liveOrder({ tables: ['t6'], g: 6, ago: 48, w: 's6', sends: [{ age: 44, items: [['i40', 1], ['i43', 1], ['i39', 2], ['i32', 1], ['i17', 2], ['i21', 1], ['i12', 2]], k: 'bump', b: 'bump' }, { age: 14, items: [['i35', 1], ['i23', 1]], k: 'open', b: 'open' }] });
  const o9 = liveOrder({ tables: ['t9'], g: 3, ago: 34, w: 's7', sends: [{ age: 31, items: [['i37', 1], ['i38', 1], ['i42', 1], ['i20', 2], ['i12', 1]], k: 'some', b: 'bump' }] });
  const v = o9.lines.find((l) => l.item === 'i12');
  if (v) v.void = { reason: 'العميل غيّر رأيه', at: ago(20), mgr: null, prepared: false, by: 's7' };
  liveOrder({ tables: ['t10'], g: 5, ago: 79, w: 's3', status: 'bill', disc: { kind: 'pct', v: 10, reason: 'عميل دايم', mgr: null, by: 's3' }, sends: [{ age: 75, items: [['i37', 2], ['i41', 1], ['i31', 1], ['i19', 2], ['i5', 2]], k: 'bump', b: 'bump' }, { age: 38, items: [['i49', 1], ['i48', 2], ['i2', 2]], k: 'bump', b: 'bump' }] });
  const o11 = liveOrder({ tables: ['t11'], g: 4, ago: 96, w: 's7', status: 'bill', sends: [{ age: 90, items: [['i27', 2], ['i29', 2], ['i4', 2], ['i11', 2]], k: 'bump', b: 'bump' }] });
  const b11 = billCalc(o11.lines, ctxOf(o11));
  o11.split = { mode: 'equal', n: 2, assign: {} };
  o11.calc = { ...settingsCalc };
  o11.pays.push({ a: splitEqual(b11.total / 100, 2)[0], m: 'card', at: ago(4), part: 0 });
  liveOrder({ tables: ['t13'], g: 2, ago: 17, w: 's5', sends: [{ age: 14, items: [['i7', 1], ['i13', 1], ['i31', 1]], k: 'open', b: 'bump' }] });
  liveOrder({ type: 'take', g: 1, ago: 6, w: 's8', cust: { name: 'منة خالد', phone: '', area: '', addr: '' }, sends: [{ age: 5, items: [['i5', 2], ['i29', 1]], k: 'some', b: 'open' }] });
  liveOrder({ type: 'deliv', g: 1, ago: 21, w: 's8', cust: { name: 'أحمد عادل', phone: '01000000431', area: 'حي الجامعة', addr: 'عمارة 12، الدور 3، شقة 6' }, sends: [{ age: 19, items: [['i40', 1], ['i37', 1], ['i32', 1], ['i17', 1]], k: 'open', b: 'bump' }] });

  // Reservations: past days, earlier today, the next two hours, tonight and the next days.
  let rn = 0;
  const guest = () => GUEST_NAMES[(rn++ * 5 + 3) % GUEST_NAMES.length];
  const phone = () => '0100000' + String(2000 + rn * 37).slice(-4);
  const addRes = (o) => {
    const rec = { id: uid('r'), name: guest(), phone: phone(), guests: 2, note: '', status: 'booked', created: now - 2 * 86400000, order: null, ...o };
    if (resConflicts(reservations, rec).length) return null;
    reservations.push(rec);
    return rec;
  };
  const q15 = (ms) => Math.ceil(ms / (15 * MIN)) * 15 * MIN;
  const resAt = (ms, o) => addRes({ date: bizDay(ms), time: hhmm(ms), ...o });
  for (let d = 14; d >= 1; d--) {
    const day = iso(addDays(toDate(tday), -d));
    for (let j = 0; j < 2 + Math.floor(r() * 2); j++) {
      const t = pick(TABLES);
      const x = r();
      addRes({ date: day, time: pick(['13:00', '14:30', '19:00', '20:00', '21:00', '22:00']), table: t.id, guests: Math.max(1, t.seats - Math.floor(r() * 2)), status: x < 0.8 ? 'arrived' : x < 0.95 ? 'noshow' : 'cancel', created: resTs(day, '10:00') - 86400000 });
    }
  }
  const r3 = resAt(q15(ago(27)) - 15 * MIN, { table: 't3', guests: 4, status: 'arrived', note: 'جنب الشباك لو ينفع' });
  if (r3) { r3.order = o3.id; o3.res = r3.id; }
  resAt(q15(ago(190)), { table: 't12', guests: 2, status: 'noshow' });
  resAt(q15(now + 50 * MIN), { table: 't8', guests: 2, note: 'أول مرة ييجوا' });
  resAt(q15(now + 105 * MIN), { table: 't14', guests: 6, note: 'عيد ميلاد، هيجيبوا التورتة معاهم' });
  const evening = [['19:30', 't1', 2, ''], ['20:00', 't6', 6, 'عشا شغل، محتاجين فاتورة باسم الشركة'], ['21:00', 't12', 2, ''], ['22:30', 't5', 4, 'كرسي أطفال']];
  let extra = 3;
  for (const [t, tb, g, note] of evening) {
    let ts = resTs(tday, t);
    if (ts < now + 150 * MIN) ts = q15(now + (extra++) * HOUR);
    resAt(ts, { table: tb, guests: g, note });
  }
  for (let d = 1; d <= 6; d++) {
    const day = iso(addDays(toDate(tday), d));
    for (let j = 0; j < 2 + Math.floor(r() * 3); j++) {
      const t = pick(TABLES);
      addRes({ date: day, time: pick(['13:00', '14:30', '19:00', '20:00', '20:30', '21:30', '22:00']), table: t.id, guests: Math.max(1, t.seats - Math.floor(r() * 2)), note: r() < 0.25 ? pick(['ترابيزة في التراس', 'كرسي أطفال', 'عيد جواز']) : '', created: now - Math.floor(r() * 3) * 86400000 });
    }
  }
  return { settings, cats, items, staff, orders, tickets, reservations, closes, nextNo: no, nextTk: tk, seedAt: now, seedDay: tday, touched: false, erased: [] };
}

// Every unit of every line that counts on the bill, as something one guest can take.
function unitsOf(o) {
  const out = [];
  for (const l of o.lines) {
    if (l.void || !l.ticket) continue;
    for (let k = 0; k < l.qty; k++) out.push({ key: `${l.id}:${k}`, price: l.unit, line: l });
  }
  return out;
}

// ------------------------------------------------------------------ stored data checks
// One check per kind of record. On load a broken record is dropped on its own (repair); on save the
// same checks are strict, so the app can never write something the next load would reject.
const isInt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
const RES_FROM = -400;
const RES_TO = 800;
const okResDate = (s) => { if (!isDate(s)) return false; const n = Math.round((toDate(s) - toDate(iso(new Date()))) / 86400000); return n >= RES_FROM && n <= RES_TO; };
const okId = (x) => !!(x && typeof x === 'object' && str(x.id) && x.id.length > 0 && x.id.length < 40);
const okCat = (c) => okId(c) && str(c.name) && c.name.length <= 60 && has(STATIONS, c.st);
const okItem = (i) => okId(i) && str(i.name) && i.name.length <= 80 && str(i.cat) && isInt(i.price, 0, 100000) && has(STATIONS, i.st) && Array.isArray(i.opts) && i.opts.every((k) => has(OPT_GROUPS, k)) && (i.soldOut === null || isDate(i.soldOut)) && typeof i.active === 'boolean';
const okStaff = (x) => okId(x) && str(x.name) && x.name.length <= 80 && has(ROLES, x.role) && typeof x.active === 'boolean';
const okLine = (l) => okId(l) && str(l.item) && str(l.name) && str(l.cat) && has(STATIONS, l.st) && isInt(l.unit, 0, 1000000) && isInt(l.qty, 1, 99)
  && l.opts && typeof l.opts === 'object' && Array.isArray(l.okeys) && str(l.note) && (l.ticket === null || str(l.ticket)) && okTs(l.at)
  && (l.void === null || (l.void && typeof l.void === 'object' && str(l.void.reason) && okTs(l.void.at) && typeof l.void.prepared === 'boolean'));
const okCust = (c) => c === null || (c && typeof c === 'object' && str(c.name) && str(c.phone) && str(c.area) && str(c.addr));
const O_ST = ['open', 'bill', 'paid', 'void', 'merged'];
const okDisc = (d) => d === null || (d && typeof d === 'object' && str(d.reason) && ((d.kind === 'pct' && isInt(d.v, 0, 100)) || (d.kind === 'amt' && isInt(d.v, 0, 10000000))));
const okOrder = (o) => okId(o) && isInt(o.no, 0, 1e9) && has(TYPES, o.type) && Array.isArray(o.tables) && o.tables.every((t) => has(TABLE, t)) && isInt(o.guests, 1, 40)
  && str(o.waiter) && okTs(o.opened) && O_ST.includes(o.status) && Array.isArray(o.lines) && o.lines.length <= 2000 && o.lines.every(okLine) && Array.isArray(o.pays)
  && o.pays.every((p) => p && isInt(p.a, 0, 1e9) && has(PAYM, p.m) && okTs(p.at) && Number.isInteger(p.part) && p.part >= -1 && p.part < 20)
  && okDisc(o.disc)
  && (o.split === null || (o.split && typeof o.split === 'object' && ['equal', 'items'].includes(o.split.mode) && isInt(o.split.n, 1, 20) && o.split.assign && typeof o.split.assign === 'object'))
  && (o.closed === null || okTs(o.closed)) && okCust(o.cust)
  && (o.calc === undefined || o.calc === null || (o.calc && typeof o.calc.serviceOn === 'boolean' && isInt(o.calc.serviceRate, 0, 100) && isInt(o.calc.vatRate, 0, 100) && isInt(o.calc.deliveryFee, 0, 10000)));
const okTicket = (t) => okId(t) && str(t.order) && has(STATIONS, t.st) && ['new', 'add'].includes(t.kind) && okTs(t.at) && Array.isArray(t.lines) && t.lines.every(str) && t.ready && typeof t.ready === 'object' && (t.bumped === null || okTs(t.bumped)) && isInt(t.no, 0, 1e9);
const okRes = (x) => okId(x) && str(x.name) && x.name.length <= 80 && str(x.phone) && isInt(x.guests, 1, 40) && okResDate(x.date) && isTime(x.time) && has(TABLE, x.table) && has(RES_ST, x.status) && str(x.note);
const okClose = (c) => !!(c && typeof c === 'object' && isDate(c.day) && isInt(c.float, 0, 1e9) && isInt(c.cash, 0, 1e9) && isInt(c.counted, 0, 1e9) && okTs(c.at) && str(c.note));
const RECORDS = [['cats', okCat], ['items', okItem], ['staff', okStaff], ['orders', okOrder], ['tickets', okTicket], ['reservations', okRes], ['closes', okClose]];
function okSettings(s) {
  return !!(s && typeof s === 'object' && typeof s.serviceOn === 'boolean' && isInt(s.serviceRate, 0, 100) && isInt(s.vatRate, 0, 100) && isInt(s.deliveryFee, 0, 10000) && isInt(s.float, 0, 1e7) && isInt(s.keepDays, 1, 3650));
}
function validate(d) {
  if (!RECORDS.every(([k, ok]) => Array.isArray(d[k]) && d[k].every(ok))) return false;
  if (!okSettings(d.settings)) return false;
  if (!isInt(d.nextNo, 0, 1e9) || !isInt(d.nextTk, 0, 1e9)) return false;
  if (!okTs(d.seedAt) || !isDate(d.seedDay) || typeof d.touched !== 'boolean') return false;
  if (!Array.isArray(d.erased) || d.erased.length > 20000 || !d.erased.every((x) => str(x) && x.length < 40)) return false;
  // duplicate ids would make two records answer to one click
  const seen = new Set();
  for (const o of d.orders) { if (seen.has(o.id)) return false; seen.add(o.id); }
  return true;
}
// Drops single broken records (and anything that pointed at a dropped order) instead of throwing the whole store away.
function repair(d) {
  if (!d || typeof d !== 'object') return;
  for (const [k, ok] of RECORDS) if (Array.isArray(d[k])) d[k] = d[k].filter((x) => { try { return ok(x); } catch (e) { return false; } });
  if (Array.isArray(d.orders)) {
    const seen = new Set();
    d.orders = d.orders.filter((o) => (seen.has(o.id) ? false : (seen.add(o.id), true)));
  }
  if (Array.isArray(d.erased)) d.erased = d.erased.filter((x) => str(x) && x.length < 40).slice(-20000);
}

// ---------- storage size: the finished bills of the sample history are rebuilt from seedAt on load,
// so only what the visitor can change (live orders, new bills, menu, settings, reservations) is stored.
const isBase = (o) => !!o && str(o.id) && /^h\d{1,6}$/.test(o.id);
let baseCache = null;
function baseOrders(at) {
  if (!baseCache || baseCache.at !== at) baseCache = { at, json: JSON.stringify(seed(at).orders.filter(isBase)) };
  return JSON.parse(baseCache.json);
}
// Privacy rules applied to any order list: erased customers and phone numbers older than keepDays.
function anonymize(o) { o.cust = { name: 'اسم اتمسح', phone: '', area: o.cust ? o.cust.area : '', addr: '' }; }
function purgeData(d) {
  const keep = int(d.settings && d.settings.keepDays, 7, 365);
  const cut = iso(addDays(toDate(bizDay(Date.now())), -keep));
  const erased = new Set(Array.isArray(d.erased) ? d.erased : []);
  let n = 0;
  for (const x of d.reservations) if (x.date < cut && x.phone) { x.phone = ''; x.name = 'اسم اتمسح'; n++; }
  for (const o of d.orders) {
    if (!o.cust) continue;
    if (erased.has(o.id) && (o.cust.phone || o.cust.addr || o.cust.name !== 'اسم اتمسح')) { anonymize(o); n++; } else if (bizDay(o.opened) < cut && (o.cust.phone || o.cust.addr)) { anonymize(o); n++; }
  }
  return n;
}
function pack(d) { return { ...d, orders: d.orders.filter((o) => !isBase(o)) }; }
function unpack(st) {
  if (!st || typeof st !== 'object' || !okTs(st.seedAt) || !Array.isArray(st.orders) || !Array.isArray(st.reservations) || !st.settings) return st;
  const d = { ...st, orders: [...baseOrders(st.seedAt), ...st.orders.filter((o) => !isBase(o))] };
  try { purgeData(d); } catch (e) { /* the checks after this will decide */ }
  return d;
}

const store = createStore(STORE_KEY, VERSION, seed, validate, { pack, unpack, repair });
// The sample is made relative to the moment it was seeded. A visitor who has not changed anything gets a
// fresh sample when they come back on another working day or more than 30 minutes later, so the screens
// always show a service that is running now. Once they edit something their data is kept, and the banner
// says which day it is from.
const MIN0 = 60000;
if (!store.data.touched && (store.data.seedDay !== bizDay(Date.now()) || Date.now() - store.data.seedAt > 30 * MIN0 || store.data.seedAt > Date.now() + MIN0)) store.reset();
// Every change made by the visitor goes through here, so the data is marked as theirs.
function save() { store.data.touched = true; return store.save(); }
const D = () => store.data;
const S = () => D().settings;

// ------------------------------------------------------------------ domain helpers
const ONE = table({ 'دقيقة': 'دقيقة واحدة', 'صنف': 'صنف واحد', 'طلب': 'طلب واحد', 'حساب': 'حساب واحد', 'تذكرة': 'تذكرة واحدة', 'حجز': 'حجز واحد', 'فرد': 'فرد واحد', 'ترابيزة': 'ترابيزة واحدة' });
const pl = (n, forms, zero) => (Math.round(Number(n) || 0) === 1 && has(ONE, forms[0]) ? ONE[forms[0]] : plural(n, forms, zero));
const cnt = (n, one, two, many, single, zero) => { const k = Math.abs(Math.round(Number(n) || 0)); return k === 0 && zero ? zero : k === 1 ? one : k === 2 ? two : k <= 10 ? `${num(k)} ${many}` : `${num(k)} ${single}`; };
const MINS = ['دقيقة', 'دقيقتين', 'دقايق'];
// "تذكرة" after a written number: 3 to 10 take the plural, everything else the singular.
const tkWord = (n) => (n >= 3 && n <= 10 ? 'تذاكر' : 'تذكرة');
const lateTk = (n) => `${pl(n, ['تذكرة', 'تذكرتين', 'تذاكر'])} ${n === 2 ? 'متأخرين' : 'متأخرة'}`;
const minsAgo = (ts, now = Date.now()) => Math.max(0, Math.floor((now - ts) / MIN));
const minsTxt = (m) => (m < 1 ? 'لسه حالا' : m < 60 ? pl(m, MINS) : `${num(Math.floor(m / 60))} س ${m % 60 ? `${num(m % 60)} د` : ''}`.trim());
const NUM2 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const moneyP = (p) => `${NUM2.format(p / 100)} ج.م`;
const roundTxt = (p) => (p === 0 ? 'مفيش' : `${p > 0 ? 'زيادة' : 'ناقص'} ${moneyP(Math.abs(p))}`);
const staffOf = (id) => D().staff.find((s) => s.id === id);
const staffName = (id) => { const s = staffOf(id); return s ? s.name : 'موظف اتشال'; };
const catOf = (id) => D().cats.find((c) => c.id === id);
const catName = (id) => { const c = catOf(id); return c ? c.name : 'قسم اتمسح'; };
const itemOf = (id) => D().items.find((i) => i.id === id);
const orderOf = (id) => D().orders.find((o) => o.id === id);
const ticketOf = (id) => (id ? D().tickets.find((t) => t.id === id) : undefined);
const today = () => bizDay(Date.now());
const isSoldOut = (it) => it.soldOut === today();
// What the waiter is charged when nothing is changed in the options (a size group defaults to medium).
const defPrice = (it) => unitPrice(it.price, it.opts, normalizeOpts(it.opts, {}));
const isLive = (o) => o.status === 'open' || o.status === 'bill';
const liveOrders = () => D().orders.filter(isLive);
const orderAt = (tid) => liveOrders().find((o) => o.tables.includes(tid));
// A bill that has money on it keeps the service and VAT rates it was opened with, so changing the settings
// later never changes an old receipt or a split that is half paid.
const calcNow = () => ({ serviceOn: !!S().serviceOn, serviceRate: S().serviceRate, vatRate: S().vatRate, deliveryFee: S().deliveryFee });
const ctxOf = (o) => { const c = o.calc || S(); return { type: o.type, disc: o.disc, serviceOn: !!c.serviceOn, serviceRate: c.serviceRate, vatRate: c.vatRate, deliveryFee: c.deliveryFee }; };
const billLines = (o) => o.lines.filter((l) => l.ticket);
const billOf = (o) => billCalc(billLines(o), ctxOf(o));
const paidP = (o) => payState(billOf(o).total, o.pays);
const locked = (o) => o.pays.length > 0 || !isLive(o);
const drafts = (o) => o.lines.filter((l) => !l.ticket && !l.void);
const tableNos = (o) => o.tables.map((t) => (has(TABLE, t) ? TABLE[t].no : '?'));
function orderLabel(o) {
  if (o.type === 'dine') return `ترابيزة ${tableNos(o).join(' + ')}`;
  return `${TYPES[o.type]} ${noTxt(o.no)}`;
}
const noTxt = (n) => String(int(n, 0, 1e9));
const custLine = (o) => (o.cust && o.cust.name ? o.cust.name : '');
const isMgr = (id) => { const s = staffOf(id); return !!(s && s.role === 'mgr'); };
const mgrs = () => D().staff.filter((s) => s.role === 'mgr' && s.active);
// Waiters serve tables; the cashier only takes takeaway and delivery (unless no waiter is on).
const servers = (kind = 'any') => {
  const act = D().staff.filter((s) => s.active && s.role !== 'mgr');
  if (kind !== 'dine') return act.length ? act : mgrs();
  const w = act.filter((s) => s.role === 'waiter');
  return w.length ? w : act.length ? act : mgrs();
};
function pickWaiter(id, kind) {
  const list = servers(kind);
  if (list.some((s) => s.id === id)) return id;
  const any = list[0] || D().staff.find((s) => s.active) || D().staff[0];
  return any ? any.id : '';
}
const resOfTable = (tid) => D().reservations.filter((x) => x.table === tid && x.status === 'booked');
// A table counts as reserved from 2 hours before its booking until 30 minutes after it.
function nextRes(tid, now = Date.now()) {
  return resOfTable(tid).map((x) => ({ x, ts: resTs(x.date, x.time) })).filter((y) => y.ts > now - 30 * MIN && y.ts < now + 120 * MIN).sort((a, b) => a.ts - b.ts)[0] || null;
}
function tableState(t, now = Date.now()) {
  const o = orderAt(t.id);
  const nr = nextRes(t.id, now);
  if (o) return { kind: o.status === 'bill' ? 'bill' : 'busy', o, nr };
  if (nr) return { kind: 'res', o: null, nr };
  return { kind: 'free', o: null, nr: null };
}
const T_STATE = table({ free: 'فاضية', busy: 'مشغولة', bill: 'طالبة الحساب', res: 'محجوزة' });
function relWhen(ms) {
  const n = Math.round((toDate(bizDay(ms)) - toDate(today())) / 86400000);
  const t = fmtTime(hhmm(ms));
  if (n === 0) return `النهارده ${t}`;
  if (n === 1) return `بكرة ${t}`;
  if (n === -1) return `امبارح ${t}`;
  return `${dayName(bizDay(ms))} ${fmtDate(bizDay(ms))}، ${t}`;
}
const fmtHour = (hr) => { const x = hr % 24; return `${((x + 11) % 12) + 1}${x < 12 ? 'ص' : 'م'}`; };
const dayLabel = (d) => (d === today() ? 'النهارده' : d === iso(addDays(toDate(today()), -1)) ? 'امبارح' : d === iso(addDays(toDate(today()), 1)) ? 'بكرة' : `${dayName(d)} ${fmtDate(d)}`);

// Privacy: phone numbers and addresses of old reservations and delivery orders are erased after keepDays.
function purgeOld() { return purgeData(D()); }

// ------------------------------------------------------------------ shell
const app = $('#app');
const NAV = [
  ['today', 'لوحة اليوم', 'اليوم', I.today],
  ['floor', 'الصالة', 'الصالة', I.floor],
  ['kds', 'شاشة المطبخ', 'المطبخ', I.kds],
  ['res', 'الحجوزات', 'الحجوزات', I.res],
  ['menu', 'المنيو', 'المنيو', I.menu],
  ['reports', 'التقارير وتقفيل اليوم', 'التقارير', I.reports],
  ['settings', 'الإعدادات والبيانات', 'الإعدادات', I.gear],
];
const TABS = ['today', 'floor', 'kds', 'res', 'menu', 'reports'];
const NAV_OF = table({ order: 'floor', bill: 'floor' });
let main;
let topTitle;
let clockEl;
const ui = { cat: 'coffee', mq: '', kst: 'all', resDay: null, rep: 'today', menuCat: 'all', menuQ: '', pay: Object.create(null), guest: Object.create(null), lastRoute: '' };

function shell(route) {
  const navRoute = has(NAV_OF, route) ? NAV_OF[route] : route;
  const late = activeTickets().filter((t) => kdsState(minsAgo(t.at)) === 'late').length;
  const navLinks = (list, cls) => list.map(([k, l, s, ic]) => h('a', { href: `#/${k}`, class: cls, 'aria-current': k === navRoute ? 'page' : null }, icon(ic), cls === 'tab' ? s : l,
    k === 'kds' && late && cls !== 'tab' ? h('span', { class: 'nav-n', 'aria-label': lateTk(late) }, num(late)) : null));
  const brand = (cls) => h('a', { class: ['brand', cls], href: '#/today' }, h('span', { class: 'brand-mark' }, svg(MARK)), h('span', { class: 'brand-name' }, BIZ, h('span', { class: 'brand-sub' }, BIZ_SUB)));
  main = h('main', { id: 'main', class: 'content', tabindex: '-1' });
  topTitle = h('span', { class: 'top-title' });
  clockEl = h('span', { class: 'clock num' });
  paintClock();
  mount(app,
    demoBanner(store, `كل الأسماء والأرقام هنا وهمية، وأي تعديل بيتحفظ في متصفحك بس.${D().seedDay !== today() ? ` البيانات اللي قدامك من يوم ${fmtDate(D().seedDay)} ومعاها تعديلاتك، فالأوقات والتذاكر قديمة. لو عايز يوم شغال النهارده دوس على رجّع البيانات الأصلية.` : ''}`),
    h('div', { class: 'shell' },
      h('aside', { class: 'side', 'aria-label': 'القايمة' },
        brand(),
        h('nav', { class: 'nav', 'aria-label': 'أقسام النظام' }, navLinks(NAV)),
        h('div', { class: 'side-foot' }, h('span', null, `${BIZ}، ${BIZ_AREA}`), h('span', null, 'نسخة تجريبية، البيانات في المتصفح ده بس'))),
      h('div', { class: 'main' },
        h('header', { class: 'topbar' }, brand(), topTitle,
          h('div', { class: 'top-tools' }, clockEl,
            h('a', { class: 'icon-btn gear-btn', href: '#/settings', 'aria-label': 'الإعدادات والبيانات' }, icon(I.gear)),
            h('button', { type: 'button', class: 'btn btn-primary btn-sm', onclick: () => newOrderDialog() }, icon(I.plus, 'ic-sm'), 'طلب جديد'))),
        main)),
    h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, navLinks(NAV.filter((n) => TABS.includes(n[0])), 'tab')));
}
function paintClock() { if (clockEl) clockEl.textContent = fmtTime(hhmm(Date.now())); }

function page(route, title, kicker, actions, ...body) {
  const old = D().seedDay !== today() ? D().seedDay : '';
  if (!main || !document.contains(main) || app.dataset.route !== route || app.dataset.old !== old) { shell(route); app.dataset.route = route; app.dataset.old = old; }
  document.title = cleanText(`${title} | ${BIZ} (نسخة تجريبية)`);
  topTitle.textContent = cleanText(title);
  mount(main, h('div', { class: 'phead' }, h('div', null, kicker ? h('span', { class: 'kicker' }, kicker) : null, h('h1', null, title)), actions ? h('div', { class: 'actions' }, actions) : null), ...body);
}
function stat(ic, l, v, s, tone) { return h('div', { class: ['stat', tone && `stat-${tone}`] }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), l), h('div', { class: 'v' }, v), s ? h('div', { class: 's' }, s) : null); }
const since = (ts, fmt = 'long') => h('span', { class: 'since', dataset: { since: String(ts), fmt } }, fmtSince(ts, fmt));
function fmtSince(ts, fmt) { const m = minsAgo(ts); return fmt === 'short' ? `${num(m)} د` : minsTxt(m); }
const cardHead = (id, title, extra) => h('div', { class: 'card-head' }, h('h2', { id }, title), extra || null);
const KDS_L = table({ ok: 'في الوقت', warn: 'عدّى 10 دقايق', late: 'متأخر' });

// ------------------------------------------------------------------ kitchen tickets
function activeTickets() {
  return D().tickets.filter((t) => {
    if (t.bumped) return false;
    const o = orderOf(t.order);
    if (!o || o.status === 'void') return false;
    return t.lines.some((id) => { const l = o.lines.find((x) => x.id === id); return l && !l.void; });
  }).sort((a, b) => a.at - b.at);
}
const tkLines = (t) => { const o = orderOf(t.order); return o ? t.lines.map((id) => o.lines.find((l) => l.id === id)).filter(Boolean) : []; };

// ------------------------------------------------------------------ screen: today
function viewToday() {
  const now = Date.now();
  const d = today();
  const live = liveOrders();
  const dine = live.filter((o) => o.type === 'dine');
  const used = new Set(dine.flatMap((o) => o.tables));
  const seated = sum(dine, (o) => o.guests);
  const pays = D().orders.flatMap((o) => o.pays.filter((p) => okTs(p.at) && bizDay(p.at) === d));
  const collected = sum(pays, (p) => p.a);
  const closedToday = D().orders.filter((o) => o.status === 'paid' && o.closed && bizDay(o.closed) === d);
  const byM = PAY_KEYS.map((k) => [k, sum(pays.filter((p) => p.m === k), (p) => p.a)]);
  const openLeft = sum(live, (o) => paidP(o).left) / 100;
  const tks = activeTickets();
  const oldest = tks[0];
  const lateN = tks.filter((t) => kdsState(minsAgo(t.at)) === 'late').length;
  const waiting = live.filter((o) => o.status === 'bill' || o.pays.length).sort((a, b) => a.opened - b.opened);
  const soldOut = D().items.filter(isSoldOut);
  const upcoming = D().reservations.filter((x) => x.date === d && x.status === 'booked' && resTs(x.date, x.time) > now - 30 * MIN).sort((a, b) => resTs(a.date, a.time) - resTs(b.date, b.time));

  // collected money per hour of the working day so far
  const phone = window.matchMedia('(max-width: 640px)').matches;
  const nowH = bizHour(now);
  const first = phone ? Math.max(7, Math.min(nowH, 25) - 5) : 7;
  const last = phone ? Math.max(first + 5, Math.min(nowH, 25)) : Math.max(first + 11, Math.min(nowH + 3, 25));
  const hours = [];
  for (let hr = first; hr <= last; hr++) hours.push({ label: fmtHour(hr), short: fmtHour(hr), value: sum(pays.filter((p) => bizHour(p.at) === hr), (p) => p.a), hi: hr === bizHour(now) });
  const bestHr = hours.reduce((a, b) => (b.value > a.value ? b : a), hours[0]);

  const stats = h('div', { class: 'stats' },
    stat(I.floor, 'ترابيزات مفتوحة', h('span', null, num(used.size), h('small', null, ` من ${num(TABLES.length)}`)), `${pl(seated, ['فرد', 'فردين', 'أفراد'], 'مفيش حد')} قاعدين دلوقتي`),
    stat(I.kds, 'في المطبخ والبار', h('span', null, num(tks.length), h('small', null, ` ${tkWord(tks.length)}`)), oldest ? h('span', null, 'أقدم تذكرة من ', since(oldest.at), lateN ? h('b', { class: 'neg' }, `، ${lateTk(lateN)}`) : null) : 'مفيش حاجة مستنية', lateN ? 'late' : null),
    stat(I.bell, 'مستنيين الحساب', num(waiting.length), waiting.length ? `عليهم ${money(sum(waiting, (o) => paidP(o).left) / 100)}` : 'مفيش ترابيزة طالبة الحساب'),
    stat(I.money, 'اتحصّل النهارده', money(collected), `${pl(closedToday.length, ['حساب', 'حسابين', 'حسابات'], 'مفيش حسابات')} اتقفلت`, 'acc'));

  const chart = barChartSafe(hours, `اللي اتحصّل كل ساعة النهارده: ${hours.map((x) => `${x.label} ${money(x.value)}`).join('، ')}`);
  const chartCard = h('section', { class: 'card', 'aria-labelledby': 'hr-h' },
    cardHead('hr-h', 'المبيعات بالساعة', h('span', { class: 'muted' }, bestHr && bestHr.value ? `أعلى ساعة ${bestHr.label}: ${money(bestHr.value)}` : 'لسه بدري')),
    h('div', { class: 'card-pad chart-wrap' }, chart));

  const tot = Math.max(1, collected);
  const splitCard = h('section', { class: 'card', 'aria-labelledby': 'pm-h' },
    cardHead('pm-h', 'الفلوس دخلت إزاي', h('a', { href: '#/reports', class: 'btn btn-sm btn-ghost' }, 'التقارير')),
    h('div', { class: 'paysplit' },
      h('div', { class: 'big-num' }, h('span', { class: 'kick' }, 'اتحصّل لحد دلوقتي'), h('b', { class: 'num' }, money(collected))),
      h('div', { class: 'stack-bar', role: 'img', 'aria-label': byM.map(([k, v]) => `${PAYM[k]} ${money(v)}`).join('، ') }, byM.map(([k, v]) => h('i', { class: `pm-${k}`, style: { width: `${(v / tot) * 100}%` } }))),
      h('ul', { class: 'pm-list' }, byM.map(([k, v]) => h('li', null, h('span', { class: `sw pm-${k}`, 'aria-hidden': 'true' }), h('span', { class: 'grow' }, PAYM[k]), h('b', { class: 'num' }, money(v)), h('span', { class: 'muted num pctv' }, `${Math.round((v / tot) * 100)}%`)))),
      h('p', { class: 'notice' }, 'لسه على الطلبات المفتوحة: ', h('b', { class: 'num' }, money(openLeft)))));

  const waitCard = h('section', { class: 'card', 'aria-labelledby': 'wb-h' },
    cardHead('wb-h', 'مستنيين الحساب', h('a', { href: '#/floor', class: 'btn btn-sm btn-ghost' }, 'الصالة')),
    waiting.length ? h('ul', { class: 'list' }, waiting.map((o) => {
      const ps = paidP(o);
      return h('li', null, h('span', { class: 'tno' }, o.type === 'dine' ? tableNos(o).join('+') : TYPES[o.type].slice(0, 2)),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, orderLabel(o)), h('div', { class: 'sub' }, `${staffName(o.waiter)}، من `, since(o.opened)), ps.paid ? h('div', { class: 'sub pos' }, `اتدفع ${money(ps.paid / 100)} منه`) : null),
        h('a', { class: 'btn btn-sm', href: `#/bill/${o.id}`, 'data-fk': `wb-${o.id}`, 'aria-label': `حساب ${orderLabel(o)}، فاضل ${money(ps.left / 100)}` }, money(ps.left / 100)));
    })) : empty(null, 'مفيش حد مستني الحساب', 'أي ترابيزة تطلب الحساب هتظهر هنا.'));

  const kCard = h('section', { class: 'card', 'aria-labelledby': 'kd-h' },
    cardHead('kd-h', 'أقدم التذاكر في المطبخ والبار', h('a', { href: '#/kds', class: 'btn btn-sm btn-ghost' }, 'شاشة المطبخ')),
    tks.length ? h('ul', { class: 'list' }, tks.slice(0, 5).map((t) => {
      const o = orderOf(t.order);
      const st = kdsState(minsAgo(t.at));
      const ls = tkLines(t).filter((l) => !l.void);
      return h('li', { class: 'tk-row', dataset: { tk: '1' } }, h('span', { class: `k-st k-${t.st}` }, STATIONS[t.st]),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, `${orderLabel(o)}${t.kind === 'add' ? '، إضافة' : ''}`), h('div', { class: 'sub ellip' }, ls.map((l) => `${num(l.qty)} ${l.name}`).join('، '))),
        h('span', { class: `age age-${st}`, dataset: { since: String(t.at), fmt: 'age' } }, ageTxt(t.at)));
    })) : empty(PASS, 'المطبخ فاضي', 'التذاكر الجديدة هتظهر هنا أول ما الويتر يبعت الطلب.'));

  const resCard = h('section', { class: 'card', 'aria-labelledby': 'rs-h' },
    cardHead('rs-h', 'حجوزات النهارده الجاية', h('a', { href: '#/res', class: 'btn btn-sm btn-ghost' }, 'الحجوزات')),
    upcoming.length ? h('ul', { class: 'list' }, upcoming.slice(0, 5).map((x) => {
      const ts = resTs(x.date, x.time);
      const soon = ts - now < 2 * HOUR;
      return h('li', null, h('span', { class: 'nowrap num' }, fmtTime(x.time)),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, x.name), h('div', { class: 'sub' }, `ترابيزة ${TABLE[x.table].no}، ${pl(x.guests, ['فرد', 'فردين', 'أفراد'])}`)),
        ts < now ? badge('فات ميعاده', 'bad') : soon ? badge('قرب', 'info') : null);
    })) : empty(null, 'مفيش حجوزات جاية النهارده', null));

  const zoneRows = Object.keys(ZONES).map((z) => {
    const ts = TABLES.filter((t) => t.zone === z);
    const n = ts.filter((t) => used.has(t.id)).length;
    return h('div', { class: 'lane-row' }, h('span', null, ZONES[z]), h('span', { class: 'lane-bar', role: 'presentation' }, h('i', { style: { width: `${(n / ts.length) * 100}%` } })), h('span', { class: 'num' }, `${num(n)} من ${num(ts.length)}`));
  });
  const floorCard = h('section', { class: 'card', 'aria-labelledby': 'fl-h' },
    cardHead('fl-h', 'الصالة دلوقتي', h('a', { href: '#/floor', class: 'btn btn-sm btn-ghost' }, 'خريطة الصالة')),
    h('div', { class: 'lane' }, zoneRows,
      h('div', { class: 'eta-meta' }, Object.keys(T_STATE).map((k) => h('span', { class: `chip st-${k}` }, h('span', { class: 'dot', 'aria-hidden': 'true' }), `${T_STATE[k]}: `, h('b', null, num(TABLES.filter((t) => tableState(t, now).kind === k).length))))),
      h('div', { class: 'eta-meta' }, h('span', { class: 'chip' }, 'تيك أواي مفتوح: ', h('b', null, num(live.filter((o) => o.type === 'take').length))), h('span', { class: 'chip' }, 'دليفري مفتوح: ', h('b', null, num(live.filter((o) => o.type === 'deliv').length))))));

  const soldCard = h('section', { class: 'card', 'aria-labelledby': 'so-h' },
    cardHead('so-h', 'خلص النهارده', h('a', { href: '#/menu', class: 'btn btn-sm btn-ghost' }, 'المنيو')),
    soldOut.length ? h('div', { class: 'card-pad chips' }, soldOut.map((it) => h('span', { class: 'chip chip-out' }, icon(I.x, 'ic-sm'), it.name, h('span', { class: 'muted' }, ` ${catName(it.cat)}`))),
      h('p', { class: 'mini' }, 'الأصناف دي مقفولة في شاشة الطلب لحد بكرة الصبح، أو لحد ما ترجّعها من المنيو.'))
      : h('p', { class: 'card-pad muted' }, 'كل أصناف المنيو متاحة النهارده.'));

  page('today', 'لوحة اليوم', `${dayName(d)} ${fmtDate(d, { year: true })}، ${BIZ} ${BIZ_SUB}`,
    [h('button', { type: 'button', class: 'btn', onclick: () => resDialog(null, { date: d }) }, icon(I.res), 'حجز جديد'),
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => newOrderDialog() }, icon(I.plus), 'طلب جديد')],
    stats,
    h('div', { class: 'grid g-side-l mb' }, chartCard, splitCard),
    h('div', { class: 'grid g3 mb' }, waitCard, kCard, resCard),
    h('div', { class: 'grid g2' }, floorCard, soldCard));
}
function ageTxt(ts) { const m = minsAgo(ts); return `${num(m)} د، ${KDS_L[kdsState(m)]}`; }
// core barChart, with crisp labels on wide screens and its own scroll box on phones
function barChartSafe(items, label) {
  const holder = h('div', { class: 'chart-box' });
  const c = coreBar(items, { height: 150, ariaLabel: label });
  c.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  c.classList.add('chart-u');
  if (items.length > 8) c.classList.add('many');
  holder.appendChild(c);
  return holder;
}
// HTML bars for a handful of days, so the labels stay crisp on wide cards.
function hBars(items, label) {
  const max = Math.max(1, ...items.map((x) => x.value));
  return h('div', { class: 'hbars', role: 'img', 'aria-label': label }, items.map((x) => h('div', { class: ['hbar', x.hi && 'hi'], title: `${x.label}: ${money(x.value)}` },
    h('i', { style: { height: `${Math.max(x.value ? 3 : 0, (x.value / max) * 100)}%` } }), h('span', { class: 'num' }, x.short))));
}

// ------------------------------------------------------------------ screen: floor map
const SVG_NS = 'http://www.w3.org/2000/svg';
function sv(tag, attrs, ...kids) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) if (v !== null && v !== undefined && v !== false) el.setAttribute(k, String(v));
  for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) el.appendChild(k instanceof Node ? k : document.createTextNode(cleanText(String(k))));
  return el;
}
const tSize = (t) => (t.round ? { r: t.seats === 2 ? 44 : 50 } : t.seats === 2 ? { w: 104, h: 84 } : t.seats === 4 ? { w: 124, h: 96 } : { w: 184, h: 92 });
function tableInfo(t, st, now) {
  const seatsTxt = `${cnt(t.seats, 'كرسي واحد', 'كرسيين', 'كراسي', 'كرسي')}`;
  if (st.kind === 'busy' || st.kind === 'bill') {
    const o = st.o;
    const b = billOf(o);
    const left = paidP(o).left;
    const mins = minsAgo(o.opened, now);
    const merged = o.tables.length > 1 ? `مع ${o.tables.filter((x) => x !== t.id).map((x) => TABLE[x].no).join(' و ')}` : '';
    return {
      detail: st.kind === 'bill' ? `${money(left / 100)}` : `${num(mins)} د، ${money(b.total / 100)}`,
      long: `${st.kind === 'bill' ? 'طالبة الحساب' : 'مشغولة'} من ${minsTxt(mins)}، ${pl(o.guests, ['فرد', 'فردين', 'أفراد'])}، الحساب ${money(b.total / 100)}${o.pays.length ? `، فاضل ${money(left / 100)}` : ''}${merged ? `، ${merged}` : ''}`,
      merged, extra: st.nr ? `محجوزة ${fmtTime(st.nr.x.time)}` : '',
    };
  }
  if (st.kind === 'res') return { detail: fmtTime(st.nr.x.time), long: `محجوزة الساعة ${fmtTime(st.nr.x.time)} باسم ${st.nr.x.name}، ${pl(st.nr.x.guests, ['فرد', 'فردين', 'أفراد'])}`, merged: '', extra: '' };
  return { detail: seatsTxt, long: `فاضية، ${seatsTxt}`, merged: '', extra: '' };
}
function floorSvg(now) {
  const s = sv('svg', { viewBox: '0 0 1000 640', class: 'floor-svg', role: 'group', 'aria-label': 'خريطة الصالة والتراس' });
  s.append(
    sv('rect', { x: 10, y: 10, width: 980, height: 620, rx: 20, class: 'fl-wall' }),
    sv('rect', { x: 296, y: 22, width: 682, height: 596, rx: 14, class: 'fl-zone' }),
    sv('rect', { x: 22, y: 22, width: 260, height: 596, rx: 14, class: 'fl-zone fl-terrace' }),
    sv('rect', { x: 650, y: 38, width: 310, height: 46, rx: 10, class: 'fl-bar' }),
    sv('text', { x: 805, y: 67, class: 'fl-lbl', 'text-anchor': 'middle' }, 'البار'),
    ...[680, 734, 788, 842, 896, 950].map((x) => sv('circle', { cx: x, cy: 104, r: 8, class: 'fl-stool' })),
    sv('path', { d: 'M318 618h84', class: 'fl-door' }),
    sv('text', { x: 360, y: 606, class: 'fl-lbl sm', 'text-anchor': 'middle' }, 'المدخل'),
    sv('text', { x: 152, y: 38, class: 'fl-lbl sm', 'text-anchor': 'middle' }, 'التراس'),
    sv('text', { x: 470, y: 76, class: 'fl-lbl sm', 'text-anchor': 'middle' }, 'الصالة جوه'),
    ...[[44, 46], [260, 46], [44, 196], [260, 196], [44, 337], [260, 337], [44, 477], [260, 477], [44, 604], [260, 604]].map(([x, y]) => sv('circle', { cx: x, cy: y, r: 9, class: 'fl-plant' })));
  for (const t of TABLES) {
    const st = tableState(t, now);
    const info = tableInfo(t, st, now);
    const sz = tSize(t);
    const g = sv('g', { class: `ftable st-${st.kind}`, role: 'button', tabindex: '0', 'data-fk': `ft-${t.id}`, 'aria-label': `ترابيزة ${t.no}، ${ZONES[t.zone]}، ${info.long}` });
    const chairs = [];
    if (sz.r) {
      for (let k = 0; k < t.seats; k++) { const a = (-90 + (k * 360) / t.seats) * (Math.PI / 180); chairs.push(sv('circle', { cx: t.x + Math.cos(a) * (sz.r + 13), cy: t.y + Math.sin(a) * (sz.r + 13), r: 7, class: 'chair' })); }
      g.append(...chairs, sv('circle', { cx: t.x, cy: t.y, r: sz.r, class: 'tshape' }));
    } else {
      const top = Math.ceil(t.seats / 2);
      const bot = t.seats - top;
      for (let k = 0; k < top; k++) chairs.push(sv('rect', { x: t.x - sz.w / 2 + ((k + 1) * sz.w) / (top + 1) - 13, y: t.y - sz.h / 2 - 15, width: 26, height: 9, rx: 3, class: 'chair' }));
      for (let k = 0; k < bot; k++) chairs.push(sv('rect', { x: t.x - sz.w / 2 + ((k + 1) * sz.w) / (bot + 1) - 13, y: t.y + sz.h / 2 + 6, width: 26, height: 9, rx: 3, class: 'chair' }));
      g.append(...chairs, sv('rect', { x: t.x - sz.w / 2, y: t.y - sz.h / 2, width: sz.w, height: sz.h, rx: 14, class: 'tshape' }));
    }
    const up = info.merged ? 8 : 0;
    g.append(
      sv('text', { x: t.x, y: t.y - 14 - up, class: 't-no', 'text-anchor': 'middle' }, String(t.no)),
      sv('text', { x: t.x, y: t.y + 7 - up, class: 't-st', 'text-anchor': 'middle' }, T_STATE[st.kind]),
      sv('text', { x: t.x, y: t.y + 25 - up, class: 't-dt', 'text-anchor': 'middle' }, info.merged || info.detail));
    if (info.merged) g.append(sv('text', { x: t.x, y: t.y + 33, class: 't-dt', 'text-anchor': 'middle' }, info.detail));
    const act = () => tableClick(t);
    g.addEventListener('click', act);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    s.appendChild(g);
  }
  return s;
}
function tableClick(t) {
  const st = tableState(t);
  if (st.o) { router.go(st.kind === 'bill' ? 'bill' : 'order', st.o.id); return; }
  openTableDialog(t, st);
}

function viewFloor() {
  const now = Date.now();
  const states = TABLES.map((t) => ({ t, st: tableState(t, now) }));
  const count = (k) => states.filter((x) => x.st.kind === k).length;
  const live = liveOrders();
  const outside = live.filter((o) => o.type !== 'dine').sort((a, b) => a.opened - b.opened);
  const soon = D().reservations.filter((x) => x.status === 'booked').map((x) => ({ x, ts: resTs(x.date, x.time) })).filter((y) => y.ts > now - 30 * MIN && y.ts < now + 3 * HOUR).sort((a, b) => a.ts - b.ts);
  const legend = h('div', { class: 'legend-row', role: 'list', 'aria-label': 'حالة الترابيزات' },
    Object.keys(T_STATE).map((k) => h('span', { class: `chip st-${k}`, role: 'listitem' }, h('span', { class: 'dot', 'aria-hidden': 'true' }), T_STATE[k], h('b', null, ` ${num(count(k))}`))));
  const mapCard = h('section', { class: 'card floor-card', 'aria-labelledby': 'map-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'map-h' }, 'خريطة الصالة'), legend),
    h('div', { class: 'floor-map' }, floorSvg(now)),
    h('p', { class: 'mini card-foot' }, 'دوس على أي ترابيزة: الفاضية تفتحها، والمشغولة تروح لطلبها أو حسابها.'));
  const cards = h('section', { class: 'tcards', 'aria-label': 'الترابيزات كقايمة' }, states.map(({ t, st }) => {
    const info = tableInfo(t, st, now);
    return h('button', { type: 'button', class: `tcard st-${st.kind}`, 'data-fk': `tc-${t.id}`, onclick: () => tableClick(t) },
      h('span', { class: 'tc-no' }, noTxt(t.no)),
      h('span', { class: 'tc-b' }, h('b', null, T_STATE[st.kind]), h('span', { class: 'sub' }, info.merged ? `${info.merged}، ${info.detail}` : info.detail), info.extra ? h('span', { class: 'sub' }, info.extra) : null),
      h('span', { class: 'tc-z sub' }, ZONES[t.zone]));
  }));
  const outCard = h('section', { class: 'card', 'aria-labelledby': 'out-h' },
    cardHead('out-h', 'تيك أواي ودليفري مفتوحين', h('button', { type: 'button', class: 'btn btn-sm', onclick: () => newOrderDialog({ type: 'take' }) }, icon(I.plus, 'ic-sm'), 'جديد')),
    outside.length ? h('ul', { class: 'list' }, outside.map((o) => h('li', null,
      h('span', { class: 'tno' }, icon(o.type === 'take' ? I.bag : I.scooter)),
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, `${orderLabel(o)}${custLine(o) ? `، ${custLine(o)}` : ''}`), h('div', { class: 'sub' }, o.type === 'deliv' && o.cust ? `${o.cust.area}، ` : '', 'من ', since(o.opened))),
      h('a', { class: 'btn btn-sm', href: `#/order/${o.id}`, 'data-fk': `oo-${o.id}` }, 'افتح')))) : empty(null, 'مفيش طلبات برا الصالة', 'طلبات التيك أواي والدليفري المفتوحة بتظهر هنا.'));
  const resCard = h('section', { class: 'card', 'aria-labelledby': 'soon-h' },
    cardHead('soon-h', 'حجوزات الـ 3 ساعات الجايين', h('a', { href: '#/res', class: 'btn btn-sm btn-ghost' }, 'الكل')),
    soon.length ? h('ul', { class: 'list' }, soon.map(({ x, ts }) => {
      const busy = orderAt(x.table);
      return h('li', null, h('span', { class: 'nowrap num' }, fmtTime(x.time)),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, x.name), h('div', { class: 'sub' }, `ترابيزة ${TABLE[x.table].no}، ${pl(x.guests, ['فرد', 'فردين', 'أفراد'])}`)),
        ts < now ? badge('متأخرين', 'bad') : busy ? badge('الترابيزة لسه مشغولة', 'warn') : badge('جاهزة', 'ok'));
    })) : empty(null, 'مفيش حجوزات قريبة', null));
  page('floor', 'الصالة', `${num(count('busy') + count('bill'))} مشغولة من ${num(TABLES.length)}، ${pl(sum(live.filter((o) => o.type === 'dine'), (o) => o.guests), ['فرد', 'فردين', 'أفراد'], 'مفيش حد')} قاعدين`,
    [h('button', { type: 'button', class: 'btn', onclick: () => resDialog(null, { date: today() }) }, icon(I.res), 'حجز جديد'),
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => newOrderDialog({ type: 'take' }) }, icon(I.bag), 'تيك أواي أو دليفري')],
    h('div', { class: 'grid floor-grid' }, h('div', { class: 'floor-main' }, mapCard, cards), h('div', { class: 'floor-side' }, outCard, resCard)));
}

// ---------- opening a table
function newOrder(o) {
  const no = int(D().nextNo, 1, 1e9);
  D().nextNo = no + 1;
  const rec = { id: uid('o'), no, type: 'dine', tables: [], guests: 1, waiter: '', opened: Date.now(), status: 'open', lines: [], disc: null, split: null, pays: [], closed: null, cust: null, res: null, into: null, ...o };
  D().orders.push(rec);
  return rec;
}
function openTableDialog(t, st, preRes) {
  const nr = preRes ? { x: preRes, ts: resTs(preRes.date, preRes.time) } : st.nr;
  const guests = field({ label: 'عدد الأفراد', name: 'g', type: 'number', required: true, value: nr ? nr.x.guests : Math.min(t.seats, 2), attrs: { min: '1', max: '20', step: '1', inputmode: 'numeric' }, hint: `الترابيزة ${cnt(t.seats, 'كرسي واحد', 'كرسيين', 'كراسي', 'كرسي')}` });
  const waiter = field({ label: 'الويتر', name: 'w', type: 'select', options: servers('dine').map((s) => [s.id, s.name]) });
  const minsTo = nr ? Math.round((nr.ts - Date.now()) / MIN) : null;
  const note = nr ? h('p', { class: 'notice info' }, h('b', null, `محجوزة ${fmtTime(nr.x.time)}: `), `${nr.x.name}، ${pl(nr.x.guests, ['فرد', 'فردين', 'أفراد'])}`, nr.x.note ? `، ${nr.x.note}` : '', minsTo > 0 ? `. فاضل ${minsTxt(minsTo)} على الحجز.` : '.') : null;
  const go = (arrive) => {
    const g = wholeField(guests, 1, 20);
    if (g === null) { guests.input.focus(); return false; }
    if (g > t.seats + 2) { setError(guests, `الترابيزة دي ${cnt(t.seats, 'كرسي واحد', 'كرسيين', 'كراسي', 'كرسي')}، افتحها واعمل دمج مع ترابيزة جنبها`); guests.input.focus(); return false; }
    if (orderAt(t.id)) { toast('الترابيزة دي اتفتحت من شوية من جهاز تاني', 'warn'); return true; }
    if (arrive && nr && nr.x.table !== t.id && resConflicts(D().reservations, { ...nr.x, table: t.id }).length) { toast(`ترابيزة ${t.no} عليها حجز تاني في خلال ساعتين، اختار ترابيزة تانية`, 'warn'); return true; }
    const o = newOrder({ type: 'dine', tables: [t.id], guests: g, waiter: pickWaiter(waiter.input.value, 'dine') });
    if (arrive && nr) { nr.x.table = t.id; nr.x.status = 'arrived'; nr.x.order = o.id; o.res = nr.x.id; }
    save();
    toast(`ترابيزة ${t.no} اتفتحت`);
    setTimeout(() => router.go('order', o.id), 0);
    return true;
  };
  const canArrive = !!nr && (!!preRes || minsTo <= 45);
  const actions = [{ label: 'رجوع', kind: 'ghost' }];
  if (canArrive) actions.push({ label: 'الحجز وصل', kind: 'primary', onClick: () => go(true) });
  if (!preRes) actions.push({ label: canArrive ? 'افتحها لزباين تانيين' : 'افتح الترابيزة', kind: canArrive ? '' : 'primary', onClick: () => go(false) });
  openDialog({ title: `ترابيزة ${t.no}، ${ZONES[t.zone]}`, size: 'sm', body: h('div', { class: 'form' }, note, guests, waiter), actions });
}

// ---------- new order (table, takeaway or delivery)
function newOrderDialog(pre = {}) {
  let type = pre.type || 'dine';
  const box = h('div', { class: 'form cols' });
  const fid = uid('nof');
  let fields = {};
  function paint() {
    const free = TABLES.filter((t) => !orderAt(t.id));
    fields = {};
    if (type === 'dine') {
      fields.table = field({ label: 'الترابيزة', name: 't', type: 'select', required: true, options: free.length ? free.map((t) => { const nr = nextRes(t.id); return [t.id, `ترابيزة ${t.no}، ${cnt(t.seats, 'كرسي واحد', 'كرسيين', 'كراسي', 'كرسي')}، ${ZONES[t.zone]}${nr ? `، محجوزة ${fmtTime(nr.x.time)}` : ''}`]; }) : [['', 'مفيش ترابيزة فاضية']] });
      fields.g = field({ label: 'عدد الأفراد', name: 'g', type: 'number', required: true, value: 2, attrs: { min: '1', max: '20', step: '1', inputmode: 'numeric' } });
    } else {
      fields.name = field({ label: type === 'deliv' ? 'اسم العميل' : 'اسم العميل (للنداء)', name: 'n', required: type === 'deliv', attrs: { maxlength: '50', autocomplete: 'off' } });
      if (type === 'deliv') {
        fields.phone = field({ label: 'رقم الموبايل', name: 'p', type: 'tel', required: true, attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'off' }, hint: 'رقم مصري يبدأ بـ 01' });
        fields.area = field({ label: 'المنطقة', name: 'a', type: 'select', options: AREAS });
        fields.addr = field({ label: 'العنوان بالتفصيل', name: 'ad', required: true, attrs: { maxlength: '120', autocomplete: 'off' }, hint: 'رقم العمارة والدور والشقة' });
      }
    }
    fields.w = field({ label: type === 'dine' ? 'الويتر' : 'مين واخد الطلب', name: 'w', type: 'select', options: servers(type).map((s) => [s.id, s.name]), value: type === 'dine' ? '' : 's8' });
    const kids = Object.values(fields);
    if (type === 'deliv') {
      fields.consent = h('input', { type: 'checkbox', id: `${fid}-c` });
      fields.consentErr = h('small', { class: 'err', 'aria-live': 'polite' });
      kids.push(h('div', { class: 'wide' }, h('label', { class: 'check', for: `${fid}-c` }, fields.consent, 'العميل وافق إننا نحتفظ برقمه وعنوانه عشان الطلب ده بس'), fields.consentErr));
    }
    if (fields.addr) fields.addr.classList.add('wide');
    mount(box, kids);
  }
  const form = h('form', { class: 'form', id: fid, novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const w = pickWaiter(fields.w.input.value, type);
    if (type === 'dine') {
      const t = has(TABLE, fields.table.input.value) ? TABLE[fields.table.input.value] : null;
      const g = wholeField(fields.g, 1, 20);
      setError(fields.table, t ? '' : 'مفيش ترابيزة فاضية دلوقتي');
      if (g !== null && t && g > t.seats + 2) setError(fields.g, `الترابيزة دي ${cnt(t.seats, 'كرسي واحد', 'كرسيين', 'كراسي', 'كرسي')} بس`);
      if (!t || g === null || g > t.seats + 2) return;
      if (orderAt(t.id)) { setError(fields.table, 'الترابيزة دي اتفتحت من شوية من جهاز تاني'); return; }
      const o = newOrder({ type: 'dine', tables: [t.id], guests: g, waiter: w });
      save(); dlg.close('ok'); toast(`ترابيزة ${t.no} اتفتحت`); router.go('order', o.id);
      return;
    }
    const nm = clip(fields.name.input.value, 50);
    let bad = null;
    let cust = realText(nm, 1) ? { name: nm, phone: '', area: '', addr: '' } : null;
    if (type === 'take' && nm && !cust) { setError(fields.name, 'الاسم لازم يبقى فيه حروف، أو سيبه فاضي'); fields.name.input.focus(); return; }
    if (type === 'take') setError(fields.name, '');
    if (type === 'deliv') {
      const ph = normPhone(fields.phone.input.value);
      const ad = clip(fields.addr.input.value, 120);
      setError(fields.name, !realText(nm) ? 'اكتب اسم العميل' : ''); if (!realText(nm)) bad = bad || fields.name.input;
      setError(fields.phone, ph ? '' : 'اكتب رقم موبايل مصري، 11 رقم يبدأ بـ 01'); if (!ph) bad = bad || fields.phone.input;
      setError(fields.addr, !realText(ad, 4) ? 'اكتب العنوان عشان الطيار يوصل' : ''); if (!realText(ad, 4)) bad = bad || fields.addr.input;
      fields.consentErr.textContent = fields.consent.checked ? '' : 'لازم العميل يوافق الأول';
      if (!fields.consent.checked) bad = bad || fields.consent;
      cust = { name: nm, phone: ph || '', area: AREAS.includes(fields.area.input.value) ? fields.area.input.value : AREAS[0], addr: ad };
    }
    if (bad) { bad.focus(); return; }
    const o = newOrder({ type, tables: [], guests: 1, waiter: w, cust });
    save(); dlg.close('ok'); toast(`${orderLabel(o)} اتفتح`); router.go('order', o.id);
  } },
  seg(`${fid}-t`, Object.keys(TYPES).map((k) => [k, TYPES[k]]), type, (v) => { type = v; paint(); }, 'نوع الطلب'), box);
  paint();
  const dlg = openDialog({ title: 'طلب جديد', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'افتح الطلب', kind: 'primary', submit: true, form: fid, close: false }] });
}

// ------------------------------------------------------------------ screen: order (menu + check)
function missing(route, title, text) {
  page(route, title, null, null, h('section', { class: 'card' }, empty(CUP, title, text, h('a', { class: 'btn btn-primary', href: '#/floor' }, 'رجوع للصالة'))));
}
const qtyTxt = (l) => `${num(l.qty)} × ${l.name}`;
const lineOpts = (l) => optsText(l.okeys, l.opts);
const L_STATE = table({ draft: ['لسه ماتبعتش', 'neutral'], sent: ['بيتحضر', 'warn'], ready: ['جاهز', 'ok'], void: ['اتلغى', 'bad'] });

function viewOrder(id) {
  const o = orderOf(id);
  if (!o) { missing('order', 'الطلب ده مش موجود', 'يمكن اتمسح أو الرابط غلط.'); return; }
  if (o.status === 'merged') {
    const into = orderOf(o.into);
    page('order', `${orderLabel(o)} اتدمج`, null, null, h('section', { class: 'card card-pad' }, h('p', null, 'الطلب ده اتدمج مع طلب تاني.'), into ? h('a', { class: 'btn btn-primary', href: `#/order/${into.id}` }, `افتح ${orderLabel(into)}`) : null));
    return;
  }
  if (!isLive(o)) { viewBill(id); return; }
  const lk = locked(o);
  const q = ui.mq;
  const cats = D().cats;
  if (!cats.some((c) => c.id === ui.cat) && cats.length) ui.cat = cats[0].id;
  const list = D().items.filter((i) => i.active && (q ? matches(q, i.name, catName(i.cat)) : i.cat === ui.cat));
  const search = h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', placeholder: 'دوّر على صنف', 'aria-label': 'دوّر على صنف في المنيو', value: q, maxlength: '40', 'data-fk': 'mq', oninput: debounce((e) => { ui.mq = clip(e.target.value, 40); refreshKeepFocus(); }, 200) }));
  const menuCard = h('section', { class: 'card menu-card', 'aria-labelledby': 'mn-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'mn-h' }, 'المنيو'), search),
    h('div', { class: 'cat-tabs' }, seg('cat', cats.map((c) => [c.id, c.name]), q ? '' : ui.cat, (v) => { ui.cat = v; ui.mq = ''; refreshKeepFocus(); }, 'أقسام المنيو')),
    lk ? h('p', { class: 'notice warn mx' }, icon(I.lock, 'ic-sm'), ' اتدفع جزء من الحساب، فالطلب اتقفل للإضافة والإلغاء.') : null,
    list.length ? h('div', { class: 'mgrid' }, list.map((it) => {
      const out = isSoldOut(it);
      const dp = defPrice(it);
      return h('button', { type: 'button', class: ['mitem', out && 'is-out'], disabled: out || lk, 'data-fk': `mi-${it.id}`, 'aria-label': `${it.name}، ${money(dp)}${it.opts.includes('size') ? ' للوسط' : ''}${out ? '، خلص النهارده' : ''}${it.opts.length ? '، ليه اختيارات' : ''}`, onclick: () => (it.opts.length ? itemDialog(o, it) : addLine(o, it, {}, 1, '')) },
        h('span', { class: 'mi-n' }, it.name),
        h('span', { class: 'mi-f' }, h('b', { class: 'num' }, money(dp), it.opts.includes('size') ? h('small', { class: 'mi-sz' }, ' وسط') : null), out ? h('span', { class: 'badge b-bad' }, 'خلص النهارده') : it.opts.length ? h('span', { class: 'mi-o' }, 'اختيارات') : null));
    })) : empty(null, 'مفيش أصناف', q ? 'جرّب كلمة تانية.' : 'القسم ده فاضي.'));

  // the check
  const ds = drafts(o);
  const groups = [];
  const tks = D().tickets.filter((t) => t.order === o.id).sort((a, b) => a.at - b.at);
  for (const t of tks) groups.push({ t, lines: tkLines(t) });
  const b = billOf(o);
  const dRows = ds.map((l) => h('li', { class: 'cl draft' },
    h('div', { class: 'grow' }, h('div', null, l.name), lineOpts(l) ? h('div', { class: 'sub' }, lineOpts(l)) : null, l.note ? h('div', { class: 'sub note' }, `ملاحظة: ${l.note}`) : null),
    h('div', { class: 'qty', role: 'group', 'aria-label': `عدد ${l.name}` },
      h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': `قلل ${l.name}`, 'data-fk': `dm-${l.id}`, onclick: () => setQty(o, l, l.qty - 1) }, icon(I.minus)),
      h('span', { class: 'num', 'aria-live': 'polite' }, num(l.qty)),
      h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': `زوّد ${l.name}`, 'data-fk': `dp-${l.id}`, onclick: () => setQty(o, l, l.qty + 1) }, icon(I.plus))),
    h('b', { class: 'num cl-p' }, money(lineTotal(l)))));
  const sentBlocks = groups.map(({ t, lines }) => h('div', { class: 'tkgroup' },
    h('div', { class: 'tkg-h' }, h('span', { class: `k-st k-${t.st}` }, STATIONS[t.st]), h('span', null, `تذكرة ${noTxt(t.no)}`), t.kind === 'add' ? badge('إضافة', 'acc') : null, h('span', { class: 'sub' }, 'من ', since(t.at)), t.bumped ? badge('خلصت', 'ok') : null),
    h('ul', null, lines.map((l) => {
      const st = lineState(l, t);
      const rule = voidRule(l, t);
      return h('li', { class: ['cl', st === 'void' && 'is-void'] },
        h('div', { class: 'grow' }, h('div', null, qtyTxt(l)), lineOpts(l) ? h('div', { class: 'sub' }, lineOpts(l)) : null, l.note ? h('div', { class: 'sub note' }, `ملاحظة: ${l.note}`) : null,
          l.void ? h('div', { class: 'sub neg' }, `اتلغى: ${l.void.reason}${l.void.mgr ? `، بموافقة ${staffName(l.void.mgr)}` : ''}`) : null),
        badge(L_STATE[st][0], L_STATE[st][1]),
        h('b', { class: 'num cl-p' }, l.void ? h('s', null, money(l.unit * l.qty)) : money(lineTotal(l))),
        !lk && rule !== 'none' && rule !== 'remove' ? h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': `الغي ${l.name}`, 'data-fk': `vo-${l.id}`, onclick: () => voidDialog(o, l) }, icon(I.x)) : h('span', { class: 'icon-sp', 'aria-hidden': 'true' }));
    }))));
  const canCancel = !o.pays.length && !o.lines.some((l) => l.ticket && !l.void);
  const headInfo = h('div', { class: 'chk-info' },
    h('span', { class: 'chip' }, icon(I.users, 'ic-sm'), pl(o.guests, ['فرد', 'فردين', 'أفراد'])),
    h('span', { class: 'chip' }, staffName(o.waiter)),
    h('span', { class: 'chip' }, icon(I.clock, 'ic-sm'), since(o.opened)),
    o.status === 'bill' ? badge('طالبة الحساب', 'warn') : null,
    o.cust && o.cust.name ? h('span', { class: 'chip' }, o.cust.name, o.cust.phone ? h('span', { class: 'ltr num ph' }, fmtPhone(o.cust.phone)) : null) : null);
  const tools = h('div', { class: 'row-actions' },
    h('button', { type: 'button', class: 'btn btn-sm', onclick: () => editOrderDialog(o) }, icon(I.edit, 'ic-sm'), 'تعديل'),
    o.type === 'dine' ? h('button', { type: 'button', class: 'btn btn-sm', disabled: lk, onclick: () => moveDialog(o) }, icon(I.move, 'ic-sm'), 'نقل ترابيزة') : null,
    o.type === 'dine' ? h('button', { type: 'button', class: 'btn btn-sm', disabled: lk, onclick: () => mergeDialog(o) }, icon(I.merge, 'ic-sm'), 'دمج ترابيزات') : null,
    canCancel ? h('button', { type: 'button', class: 'btn btn-sm btn-ghost danger-txt', onclick: () => cancelOrder(o) }, icon(I.trash, 'ic-sm'), 'الغي الطلب') : null);
  const sendBtn = (cls) => h('button', { type: 'button', class: ['btn btn-primary', cls], disabled: !ds.length, 'data-fk': `send-${cls || 'main'}`, onclick: () => sendOrder(o) }, icon(I.fire), ds.length ? `ابعت للمطبخ (${pl(sum(ds, (l) => l.qty), ['صنف', 'صنفين', 'أصناف'])})` : 'مفيش حاجة جديدة تتبعت');
  const check = h('section', { class: 'card check', 'aria-labelledby': 'ck-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'ck-h' }, orderLabel(o)), h('span', { class: 'muted' }, `طلب ${noTxt(o.no)}`)),
    h('div', { class: 'chk-top' }, headInfo, tools),
    h('div', { class: 'chk-body' },
      ds.length ? h('div', { class: 'tkgroup is-draft' }, h('div', { class: 'tkg-h' }, h('b', null, 'لسه ماتبعتش'), h('span', { class: 'sub' }, 'تقدر تعدل العدد أو تشيل قبل ما تبعت')), h('ul', null, dRows)) : null,
      sentBlocks.length ? sentBlocks : (!ds.length ? empty(CUP, 'الطلب فاضي', 'اختار الأصناف من المنيو، وبعدين ابعتها للمطبخ.') : null)),
    h('div', { class: 'chk-foot' },
      h('div', { class: 'totals' },
        h('div', null, h('span', null, 'الأصناف اللي اتبعتت'), h('span', { class: 'num' }, moneyP(b.sub))),
        ds.length ? h('div', null, h('span', null, 'لسه ماتبعتتش'), h('span', { class: 'num muted' }, money(sum(ds, lineTotal)))) : null,
        h('div', { class: 'grand' }, h('span', null, o.type === 'dine' && ctxOf(o).serviceOn ? 'الحساب بالخدمة والضريبة' : 'الحساب بالضريبة'), h('span', { class: 'num' }, money(b.total / 100)))),
      h('div', { class: 'row-actions' }, sendBtn(), h('a', { class: 'btn', href: `#/bill/${o.id}` }, icon(I.money), 'الحساب'))));
  page('order', orderLabel(o), o.type === 'dine' ? o.tables.map((t) => ZONES[TABLE[t].zone]).filter((v, i, a) => a.indexOf(v) === i).join(' و') : TYPES[o.type],
    [h('a', { class: 'btn', href: '#/floor' }, icon(I.back, 'ic-sm'), 'الصالة')],
    h('div', { class: 'grid order-grid' }, menuCard, check),
    ds.length ? h('div', { class: 'sendbar' }, sendBtn('sb')) : null);
}

function itemDialog(o, it) {
  const fid = uid('itf');
  const sel = normalizeOpts(it.opts, {});
  let qty = 1;
  const priceEl = h('b', { class: 'num' });
  const qtyEl = h('span', { class: 'num', 'aria-live': 'polite' });
  const paint = () => { priceEl.textContent = money(unitPrice(it.price, it.opts, sel) * qty); qtyEl.textContent = num(qty); };
  const groups = it.opts.map((k) => {
    const g = OPT_GROUPS[k];
    return h('fieldset', { class: 'optset' }, h('legend', null, g.l),
      h('div', { class: 'optrow' }, g.opts.map(([v, l, p]) => {
        const id = uid('op');
        const inp = h('input', { type: g.type === 'one' ? 'radio' : 'checkbox', name: `${fid}-${k}`, id, value: v, checked: g.type === 'one' ? sel[k] === v : false, onchange: (e) => {
          if (g.type === 'one') sel[k] = v;
          else sel[k] = e.target.checked ? [...sel[k], v] : sel[k].filter((x) => x !== v);
          paint();
        } });
        return h('span', { class: 'opt-c' }, inp, h('label', { for: id }, l, p ? h('small', { class: 'num' }, ` +${num(p)}`) : null));
      })));
  });
  const note = field({ label: 'ملاحظة للمطبخ', name: 'note', type: 'textarea', rows: 2, attrs: { maxlength: '80' }, hint: 'مثلا: من غير بصل، أو التلج قليل' });
  const stepper = h('div', { class: 'qty big', role: 'group', 'aria-label': 'العدد' },
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'قلل العدد', onclick: () => { qty = Math.max(1, qty - 1); paint(); } }, icon(I.minus)), qtyEl,
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'زوّد العدد', onclick: () => { qty = Math.min(20, qty + 1); paint(); } }, icon(I.plus)));
  const form = h('form', { class: 'form', id: fid, novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    if (addLine(o, it, sel, qty, clip(note.input.value, 80))) dlg.close('ok');
  } }, groups, note, h('div', { class: 'opt-foot' }, h('span', null, 'العدد'), stepper, h('span', { class: 'grow' }), h('span', null, 'السعر: '), priceEl));
  paint();
  const dlg = openDialog({ title: `${it.name}، ${money(defPrice(it))}${it.opts.includes('size') ? ' للوسط' : ''}`, body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'ضيف للطلب', kind: 'primary', submit: true, form: fid, close: false }] });
}
function addLine(o, it, sel, qty, note) {
  if (!isLive(o) || locked(o)) { toast('الطلب ده اتقفل للإضافة', 'warn'); return false; }
  if (isSoldOut(it) || !it.active) { toast(`${it.name} خلص النهارده`, 'warn'); return false; }
  const opts = normalizeOpts(it.opts, sel);
  const key = JSON.stringify(opts);
  const same = o.lines.find((l) => !l.ticket && !l.void && l.item === it.id && JSON.stringify(normalizeOpts(l.okeys, l.opts)) === key && l.note === note);
  const n = int(qty, 1, 20);
  if (same) same.qty = Math.min(99, same.qty + n);
  else o.lines.push({ id: uid('l'), item: it.id, name: it.name, cat: it.cat, st: it.st, unit: unitPrice(it.price, it.opts, opts), qty: n, opts, okeys: it.opts.slice(), note, ticket: null, at: Date.now(), void: null });
  save();
  toast(`اتضاف ${n > 1 ? `${num(n)} ` : ''}${it.name}`);
  return true;
}
function setQty(o, l, q) {
  if (l.ticket || locked(o)) return;
  if (q < 1) o.lines = o.lines.filter((x) => x !== l);
  else l.qty = Math.min(99, q);
  save();
}
function sendOrder(o) {
  const ds = drafts(o);
  if (!ds.length || !isLive(o)) return;
  const kind = o.lines.some((l) => l.ticket) ? 'add' : 'new';
  const now = Date.now();
  const made = [];
  for (const st of Object.keys(STATIONS)) {
    const mine = ds.filter((l) => l.st === st);
    if (!mine.length) continue;
    const no = int(D().nextTk, 1, 1e9);
    D().nextTk = no + 1;
    const t = { id: uid('k'), no, order: o.id, st, kind, at: now, lines: mine.map((l) => l.id), ready: {}, bumped: null };
    mine.forEach((l) => { l.ticket = t.id; });
    D().tickets.push(t);
    made.push(`${STATIONS[st]} (تذكرة ${num(no)})`);
  }
  save();
  toast(`${kind === 'add' ? 'الإضافة اتبعتت' : 'الطلب اتبعت'}: ${made.join(' و')}`);
}
function voidDialog(o, l) {
  const t = ticketOf(l.ticket);
  const rule = voidRule(l, t);
  if (rule === 'none' || locked(o)) return;
  const fid = uid('vf');
  const qty = l.qty > 1 ? field({ label: 'هيتلغي كام', name: 'q', type: 'number', value: l.qty, attrs: { min: '1', max: String(l.qty), step: '1', inputmode: 'numeric' }, hint: `من ${num(l.qty)}` }) : null;
  const reason = field({ label: 'السبب', name: 'r', type: 'select', required: true, options: [['', 'اختار السبب'], ...VOID_REASONS.map((x) => [x, x]), ['other', 'سبب تاني']] });
  const other = field({ label: 'اكتب السبب', name: 'o', attrs: { maxlength: '60' } });
  other.hidden = true;
  reason.input.addEventListener('change', () => { other.hidden = reason.input.value !== 'other'; });
  const mgr = rule === 'manager' ? field({ label: 'موافقة المدير', name: 'm', type: 'select', required: true, options: [['', 'اختار المدير'], ...mgrs().map((s) => [s.id, s.name])] }) : null;
  const form = h('form', { class: 'form', id: fid, novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const n = qty ? wholeField(qty, 1, l.qty) : 1;
    const why = reason.input.value === 'other' ? clip(other.input.value, 60) : VOID_REASONS.includes(reason.input.value) ? reason.input.value : '';
    let bad = null;
    if (n === null) bad = bad || qty.input;
    setError(reason, reason.input.value ? '' : 'لازم سبب للإلغاء'); if (!reason.input.value) bad = bad || reason.input;
    if (reason.input.value === 'other') { setError(other, !realText(why, 3) ? 'اكتب السبب' : ''); if (!realText(why, 3)) bad = bad || other.input; }
    if (mgr) { setError(mgr, isMgr(mgr.input.value) ? '' : 'لازم مدير يوافق'); if (!isMgr(mgr.input.value)) bad = bad || mgr.input; }
    if (bad) { bad.focus(); return; }
    if (voidRule(l, ticketOf(l.ticket)) !== rule) { toast('حالة الصنف اتغيرت في المطبخ، افتح الإلغاء تاني', 'warn'); dlg.close('x'); return; }
    const v = { reason: why, at: Date.now(), mgr: mgr ? mgr.input.value : null, prepared: rule === 'manager', by: o.waiter };
    if (n < l.qty) {
      const part = { ...l, id: uid('l'), qty: n, void: v };
      l.qty -= n;
      o.lines.splice(o.lines.indexOf(l) + 1, 0, part);
      if (t) { t.lines.push(part.id); if (has(t.ready, l.id)) t.ready[part.id] = t.ready[l.id]; }
    } else l.void = v;
    save(); dlg.close('ok');
    toast(`${l.name} اتلغى${rule === 'manager' ? ' واتسجل كهالك' : ''}`);
  } },
  h('p', { class: rule === 'manager' ? 'notice warn' : 'notice' }, rule === 'manager' ? 'الصنف ده اتحضر خلاص. إلغاؤه محتاج موافقة مدير، وهيتسجل في التقارير كهالك.' : 'الصنف لسه بيتحضر، والإلغاء هيوصل لشاشة المطبخ على طول.'),
  qty, reason, other, mgr);
  const dlg = openDialog({ title: `إلغاء ${l.name}`, size: 'sm', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'الغي الصنف', kind: 'danger', submit: true, form: fid, close: false }] });
}
function editOrderDialog(o) {
  const fid = uid('ef');
  const g = field({ label: 'عدد الأفراد', name: 'g', type: 'number', value: o.guests, attrs: { min: '1', max: '40', step: '1', inputmode: 'numeric' } });
  const w = field({ label: o.type === 'dine' ? 'الويتر' : 'مين واخد الطلب', name: 'w', type: 'select', value: o.waiter, options: D().staff.filter((s) => s.active || s.id === o.waiter).map((s) => [s.id, s.name]) });
  const form = h('form', { class: 'form', id: fid, novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    if (o.type === 'dine') {
      const n = wholeField(g, 1, 40);
      if (n === null) { g.input.focus(); return; }
      o.guests = n;
    }
    if (staffOf(w.input.value)) o.waiter = w.input.value;
    save(); dlg.close('ok'); toast('الطلب اتعدل');
  } }, o.type === 'dine' ? g : null, w);
  const dlg = openDialog({ title: `تعديل ${orderLabel(o)}`, size: 'sm', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', submit: true, form: fid, close: false }] });
}
// Moving takes the whole party (and every table of a merged order) to one free table that fits them.
function moveOptions(o) {
  return TABLES.filter((t) => !orderAt(t.id)).map((t) => ({ t, small: t.seats + 2 < o.guests, nr: nextRes(t.id) }))
    .sort((a, b) => (a.small ? 1 : 0) - (b.small ? 1 : 0) || (a.nr ? 1 : 0) - (b.nr ? 1 : 0) || a.t.no - b.t.no);
}
function moveDialog(o) {
  if (locked(o)) return;
  const opts = moveOptions(o);
  const merged = o.tables.length > 1;
  const dlg = openDialog({
    title: `نقل ${orderLabel(o)}`, size: 'sm',
    body: opts.length ? h('div', null,
      h('p', { class: 'muted mb-s' }, merged ? `الـ ${pl(o.guests, ['فرد', 'فردين', 'أفراد'])} هيتنقلوا على ترابيزة واحدة، وترابيزات ${tableNos(o).join(' و ')} هيفضوا. الطلب والتذاكر هيتنقلوا معاهم.` : `اختار الترابيزة الجديدة لـ ${pl(o.guests, ['فرد', 'فردين', 'أفراد'])}. الطلب والتذاكر هيتنقلوا معاها.`),
      h('div', { class: 'pickgrid' }, opts.map(({ t, small, nr }) => h('button', { type: 'button', class: 'pick', disabled: small, 'data-fk': `mv-${t.id}`, onclick: () => moveTo(o, t, dlg) },
        h('b', null, `ترابيزة ${t.no}`), h('span', { class: 'sub' }, `${cnt(t.seats, 'كرسي واحد', 'كرسيين', 'كراسي', 'كرسي')}، ${ZONES[t.zone]}`),
        small ? h('span', { class: 'sub warn-txt' }, 'صغيرة عليهم') : nr ? h('span', { class: 'sub warn-txt' }, `محجوزة ${fmtTime(nr.x.time)}`) : null))))
      : h('p', { class: 'muted' }, 'مفيش ترابيزة فاضية دلوقتي.'),
    actions: [{ label: 'رجوع', kind: 'ghost' }],
  });
}
async function moveTo(o, t, dlg) {
  if (locked(o) || !isLive(o)) { dlg.close('x'); return; }
  if (orderAt(t.id)) { toast('الترابيزة دي اتفتحت دلوقتي', 'warn'); return; }
  if (t.seats + 2 < o.guests) { toast(`ترابيزة ${t.no} ${cnt(t.seats, 'كرسي واحد', 'كرسيين', 'كراسي', 'كرسي')} بس، ومعاك ${pl(o.guests, ['فرد', 'فردين', 'أفراد'])}`, 'warn'); return; }
  const nr = nextRes(t.id);
  if (nr) {
    dlg.close('x');
    if (!(await confirmBox('الترابيزة محجوزة', `ترابيزة ${t.no} محجوزة الساعة ${fmtTime(nr.x.time)} باسم ${nr.x.name}. تنقلهم عليها برضه؟`, { ok: 'انقلهم' }))) return;
    if (orderAt(t.id) || locked(o) || !isLive(o)) { toast('الترابيزة أو الطلب اتغيروا، جرب تاني', 'warn'); return; }
  }
  const from = tableNos(o).join(' + ');
  o.tables = [t.id];
  // the reservation that brought them follows them when that does not clash with another booking
  const rv = o.res ? D().reservations.find((x) => x.id === o.res) : null;
  if (rv && rv.table !== t.id && !resConflicts(D().reservations, { ...rv, table: t.id }).length) rv.table = t.id;
  save();
  dlg.close('ok');
  toast(`الطلب اتنقل من ترابيزة ${from} لترابيزة ${t.no}`);
}
// A discount was approved for one bill only, so two bills merge only when neither has a discount:
// the waiter removes it, merges, then asks for a discount on the whole bill.
const DISC_MERGE = 'عليها خصم: شيل الخصم الأول، وبعد الدمج اعمل خصم على الحساب كله';
function mergeDialog(o) {
  if (locked(o)) return;
  const others = liveOrders().filter((x) => x.type === 'dine' && x.id !== o.id && !x.pays.length);
  const body = o.disc ? h('p', { class: 'notice warn' }, `${orderLabel(o)} ${DISC_MERGE}.`)
    : others.length ? h('div', null, h('p', { class: 'muted mb-s' }, 'الطلب التاني هيتضاف على الطلب ده، والترابيزتين يبقوا حساب واحد.'), h('div', { class: 'pickgrid' }, others.map((x) => h('button', { type: 'button', class: 'pick', disabled: !!x.disc, 'data-fk': `mg-${x.id}`, onclick: async () => {
      if (x.disc) return;
      dlg.close('x');
      if (!(await confirmBox('دمج الترابيزات', `${orderLabel(x)} (${pl(x.guests, ['فرد', 'فردين', 'أفراد'])}) هيتدمج في ${orderLabel(o)}. مينفعش ترجع في الدمج بعد كده.`, { ok: 'ادمج' }))) return;
      mergeInto(o, x);
    } }, h('b', null, orderLabel(x)), h('span', { class: 'sub' }, `${pl(x.guests, ['فرد', 'فردين', 'أفراد'])}، ${staffName(x.waiter)}`), h('span', { class: 'sub num' }, money(billOf(x).total / 100)), x.disc ? h('span', { class: 'sub warn-txt' }, 'عليها خصم، شيله الأول') : null)))) : h('p', { class: 'muted' }, 'مفيش ترابيزة تانية مفتوحة تتدمج.');
  const dlg = openDialog({ title: `دمج مع ${orderLabel(o)}`, size: 'sm', body, actions: [{ label: 'رجوع', kind: 'ghost' }] });
}
function mergeInto(o, x) {
  if (locked(o) || locked(x) || !isLive(x)) { toast('مينفعش الدمج بعد ما حد دفع', 'warn'); return false; }
  if (o.disc || x.disc) { toast(`${orderLabel(o.disc ? o : x)} ${DISC_MERGE}`, 'warn'); return false; }
  o.lines.push(...x.lines);
  D().tickets.forEach((t) => { if (t.order === x.id) t.order = o.id; });
  o.tables = [...o.tables, ...x.tables.filter((t) => !o.tables.includes(t))];
  o.guests = Math.min(40, o.guests + x.guests);
  if (x.status === 'bill') o.status = 'bill';
  o.split = null;
  x.lines = [];
  x.status = 'merged';
  x.into = o.id;
  x.closed = Date.now();
  save();
  toast(`اتدمجوا: ${orderLabel(o)}`);
}
async function cancelOrder(o) {
  if (o.pays.length || o.lines.some((l) => l.ticket && !l.void)) return;
  if (!(await confirmBox('إلغاء الطلب', `${orderLabel(o)} هيتقفل من غير حساب${o.type === 'dine' ? ' والترابيزة هتفضى' : ''}.`, { ok: 'الغي الطلب', danger: true }))) return;
  if (!o.lines.some((l) => l.ticket)) D().orders = D().orders.filter((x) => x !== o);
  else { o.status = 'void'; o.closed = Date.now(); }
  save();
  toast('الطلب اتلغى');
  router.go('floor');
}

// ------------------------------------------------------------------ screen: bill, discount, split and payment
const GUEST = (i) => `الفرد ${num(i + 1)}`;
function splitParts(o, T) {
  const sp = o.split;
  if (!sp) return null;
  if (sp.mode === 'equal') return { parts: splitEqual(T, sp.n), ready: true, left: [] };
  const units = unitsOf(o);
  const left = unassigned(units, sp.assign, sp.n);
  return { parts: splitByWeights(T, itemWeights(units, sp.assign, sp.n)), ready: left.length === 0, left, units };
}
const partPaid = (o, i) => o.pays.find((p) => p.part === i);
function billRows(o, b) {
  const rate = (x) => `${num(x)}%`;
  const c = ctxOf(o);
  return [
    h('div', null, h('span', null, 'المجموع'), h('span', { class: 'num' }, moneyP(b.sub))),
    b.disc ? h('div', { class: 'pos' }, h('span', null, `خصم ${o.disc.kind === 'pct' ? rate(o.disc.v) : ''} (${o.disc.reason})`), h('span', { class: 'num' }, `- ${moneyP(b.disc)}`)) : null,
    o.type === 'dine' && c.serviceOn ? h('div', null, h('span', null, `خدمة ${rate(c.serviceRate)}`), h('span', { class: 'num' }, moneyP(b.service))) : null,
    o.type === 'deliv' ? h('div', null, h('span', null, 'توصيل'), h('span', { class: 'num' }, moneyP(b.fee))) : null,
    h('div', null, h('span', null, `ضريبة القيمة المضافة ${rate(c.vatRate)}`), h('span', { class: 'num' }, moneyP(b.vat))),
    h('div', { class: 'sep' }, h('span', null, 'الإجمالي قبل التقريب'), h('span', { class: 'num' }, moneyP(b.exact))),
    h('div', null, h('span', null, 'تقريب لأقرب جنيه'), h('span', { class: 'num' }, roundTxt(b.rounding))),
    h('div', { class: 'grand' }, h('span', null, 'المطلوب'), h('span', { class: 'num' }, money(b.total / 100))),
  ];
}
function viewBill(id) {
  const o = orderOf(id);
  if (!o || o.status === 'merged') { missing('bill', 'الحساب ده مش موجود', 'يمكن الطلب اتدمج مع ترابيزة تانية أو اتمسح.'); return; }
  const b = billOf(o);
  const T = b.total / 100;
  const ps = payState(b.total, o.pays);
  const live = isLive(o);
  const ds = drafts(o);
  const lines = billLines(o).filter((l) => !l.void);
  const voids = o.lines.filter((l) => l.void);
  const billCard = h('section', { class: 'card bill-card', 'aria-labelledby': 'bl-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'bl-h' }, `حساب ${orderLabel(o)}`), h('span', { class: 'muted' }, `طلب ${noTxt(o.no)}`)),
    h('div', { class: 'card-pad' },
      h('p', { class: 'sub mb-s' }, `${staffName(o.waiter)}، ${pl(o.guests, ['فرد', 'فردين', 'أفراد'])}، فتح ${fmtTime(hhmm(o.opened))}${o.closed && o.status === 'paid' ? `، اتقفل ${fmtTime(hhmm(o.closed))}` : ''}`),
      lines.length ? h('ul', { class: 'blines' }, lines.map((l) => h('li', null, h('span', { class: 'grow' }, qtyTxt(l), lineOpts(l) ? h('small', { class: 'sub' }, ` (${lineOpts(l)})`) : null), h('span', { class: 'num' }, money(lineTotal(l)))))) : h('p', { class: 'muted' }, 'مفيش أصناف اتبعتت لسه.'),
      voids.length ? h('p', { class: 'mini mb-s' }, `اتلغى ومش محسوب: ${voids.map((l) => `${num(l.qty)} ${l.name}`).join('، ')}`) : null,
      h('div', { class: 'totals' }, billRows(o, b),
        o.pays.length ? h('div', null, h('span', null, 'اتدفع'), h('span', { class: 'num pos' }, money(ps.paid / 100))) : null,
        o.pays.length && ps.left ? h('div', null, h('span', null, 'الباقي'), h('span', { class: 'num neg' }, money(ps.left / 100))) : null),
      h('div', { class: 'row-actions mt' },
        live && !o.pays.length ? h('button', { type: 'button', class: 'btn btn-sm', onclick: () => discDialog(o) }, icon(I.pct, 'ic-sm'), o.disc ? 'عدّل الخصم' : 'خصم') : null,
        live && !o.pays.length && o.disc ? h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: async () => { if (await confirmBox('شيل الخصم', `الخصم (${o.disc.reason}) هيتشال من الحساب.`, { ok: 'شيله' })) { o.disc = null; save(); toast('الخصم اتشال'); } } }, 'شيل الخصم') : null,
        h('button', { type: 'button', class: 'btn btn-sm', disabled: !lines.length, onclick: () => { if (o.status === 'open') { o.status = 'bill'; save(); } printReceipt(o, null); } }, icon(I.print, 'ic-sm'), live ? 'اطبع الحساب' : 'اطبع الإيصال'),
        live && o.type === 'dine' ? h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { o.status = o.status === 'bill' ? 'open' : 'bill'; save(); toast(o.status === 'bill' ? 'الترابيزة اتعلّمت إنها طالبة الحساب' : 'الترابيزة رجعت طلب مفتوح'); } }, icon(I.bell, 'ic-sm'), o.status === 'bill' ? 'الغي طلب الحساب' : 'علّم إنها طلبت الحساب') : null)));

  let payCard;
  if (!live) {
    payCard = h('section', { class: 'card card-pad done-box', 'aria-labelledby': 'pd-h' },
      svg(MARK, 'done-mark'),
      h('h2', { id: 'pd-h', tabindex: '-1' }, o.status === 'paid' ? 'الحساب اتقفل' : 'الطلب اتلغى'),
      o.status === 'paid' ? h('p', { class: 'muted' }, `${o.pays.length ? `اتدفع ${money(ps.paid / 100)}` : 'اتقفل ضيافة من غير دفع'}${o.type === 'dine' ? '، والترابيزة فضيت' : ''}.`) : null,
      o.pays.length ? h('ul', { class: 'pays' }, o.pays.map((p) => h('li', null, h('span', null, p.part >= 0 ? GUEST(p.part) : 'الحساب كله'), h('span', null, PAYM[p.m]), h('b', { class: 'num' }, money(p.a))))) : null,
      h('div', { class: 'row-actions' }, h('a', { class: 'btn btn-primary', href: '#/floor' }, 'رجوع للصالة'), o.status === 'paid' ? h('button', { type: 'button', class: 'btn', onclick: () => printReceipt(o, null) }, icon(I.print, 'ic-sm'), 'اطبع الإيصال') : null));
  } else {
    const mode = o.split ? o.split.mode : 'one';
    const lockedSplit = o.pays.length > 0;
    const setMode = (m) => {
      if (lockedSplit) return;
      o.split = m === 'one' ? null : { mode: m, n: o.split ? o.split.n : Math.max(2, Math.min(o.guests, 4)), assign: m === 'items' && o.split && o.split.mode === 'items' ? o.split.assign : {} };
      save();
    };
    const setN = (n) => {
      if (lockedSplit || !o.split) return;
      o.split.n = Math.min(12, Math.max(2, n));
      for (const k of Object.keys(o.split.assign)) if (!(o.split.assign[k] < o.split.n)) delete o.split.assign[k];
      if ((ui.guest[o.id] || 0) >= o.split.n) ui.guest[o.id] = 0;
      save();
    };
    const blocks = [];
    if (ds.length) blocks.push(h('p', { class: 'notice warn' }, `فيه ${pl(sum(ds, (l) => l.qty), ['صنف', 'صنفين', 'أصناف'])} لسه ماتبعتتش للمطبخ ومش محسوبة. `, h('a', { href: `#/order/${o.id}` }, 'ابعتهم أو شيلهم الأول')));
    if (!lines.length) blocks.push(h('p', { class: 'muted' }, 'مفيش حاجة تتدفع لسه.'));
    // A full discount leaves nothing to pay: the bill is closed as a comp with no payment row.
    const comp = lines.length > 0 && !ds.length && T === 0 && !o.pays.length;
    if (comp) {
      blocks.push(h('div', { class: 'pay-one' }, h('span', { class: 'kick' }, 'الحساب صفر بعد الخصم'),
        h('p', { class: 'sub' }, 'الخصم غطى الحساب كله، فمفيش فلوس تتدفع. اقفله ضيافة على حساب المحل، والخصم هيتسجل في التقارير.'),
        h('button', { type: 'button', class: 'btn btn-primary btn-lg btn-block', 'data-fk': 'comp', onclick: () => compClose(o) }, icon(I.check), 'اقفل الحساب (ضيافة)')));
    } else {
    blocks.push(h('div', { class: 'pay-mode' }, h('span', { class: 'kick' }, 'هيدفعوا إزاي؟'),
      lockedSplit ? h('p', null, h('b', null, mode === 'one' ? 'دفعة واحدة' : mode === 'equal' ? `بالتساوي على ${pl(o.split.n, ['فرد', 'فردين', 'أفراد'])}` : `كل واحد طلباته، ${pl(o.split.n, ['فرد', 'فردين', 'أفراد'])}`), h('span', { class: 'sub' }, '، اتدفع جزء فالتقسيم اتقفل'))
        : seg(`pm-${o.id}`, [['one', 'دفعة واحدة'], ['equal', 'بالتساوي'], ['items', 'كل واحد طلباته']], mode, setMode, 'طريقة تقسيم الحساب')));
    const canPay = !ds.length && lines.length && T > 0;
    if (mode === 'one') {
      blocks.push(h('div', { class: 'pay-one' }, h('span', { class: 'kick' }, ps.paid ? 'الباقي' : 'المطلوب'), h('b', { class: 'big-num num' }, money(ps.left / 100)),
        h('button', { type: 'button', class: 'btn btn-primary btn-lg btn-block', disabled: !canPay, onclick: () => payDialog(o, -1, ps.left / 100) }, icon(I.money), `ادفع ${money(ps.left / 100)}`)));
    } else {
      const sp = splitParts(o, T);
      const nBox = h('div', { class: 'qty big', role: 'group', 'aria-label': 'عدد الأفراد اللي هيدفعوا' },
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'فرد أقل', disabled: lockedSplit || o.split.n <= 2, 'data-fk': 'n-minus', onclick: () => setN(o.split.n - 1) }, icon(I.minus)),
        h('span', { class: 'num' }, num(o.split.n)),
        h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'فرد زيادة', disabled: lockedSplit || o.split.n >= 12, 'data-fk': 'n-plus', onclick: () => setN(o.split.n + 1) }, icon(I.plus)));
      blocks.push(h('div', { class: 'opt-foot' }, h('span', null, 'عدد الأفراد'), nBox, h('span', { class: 'grow' }), sp.ready ? h('span', { class: 'sub' }, `مجموع الأجزاء ${money(sum(sp.parts))} = ${money(T)}`) : null));
      if (mode === 'items') {
        const active = Math.min(ui.guest[o.id] || 0, o.split.n - 1);
        blocks.push(h('div', null, h('span', { class: 'kick' }, 'اختار الفرد، وبعدين دوس على الأصناف بتاعته'),
          seg(`gs-${o.id}`, Array.from({ length: o.split.n }, (_, i) => [String(i), GUEST(i)]), String(active), (v) => { ui.guest[o.id] = int(v, 0, 11); refreshKeepFocus(); }, 'الفرد اللي بتوزع عليه')));
        blocks.push(h('div', { class: 'units', role: 'group', 'aria-label': 'الأصناف' }, sp.units.map((u) => {
          const g = has(o.split.assign, u.key) ? o.split.assign[u.key] : -1;
          const mine = g === active;
          return h('button', { type: 'button', class: ['unit', g >= 0 && 'is-set', mine && 'is-mine'], 'aria-pressed': String(mine), disabled: lockedSplit, 'data-fk': `u-${u.key}`, onclick: () => {
            if (lockedSplit) return;
            if (mine) delete o.split.assign[u.key]; else o.split.assign[u.key] = active;
            save();
          } }, h('span', null, u.line.name), h('span', { class: 'sub num' }, money(u.price)), h('span', { class: 'u-who' }, g >= 0 ? GUEST(g) : 'مش متوزع'));
        })));
        if (sp.left.length && !lockedSplit) blocks.push(h('div', { class: 'row-actions' }, h('span', { class: 'notice warn grow' }, `${pl(sp.left.length, ['صنف', 'صنفين', 'أصناف'])} لسه مش متوزعين`), h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { sp.left.forEach((u) => { o.split.assign[u.key] = active; }); save(); } }, `حطهم على ${GUEST(active)}`)));
      }
      blocks.push(h('ul', { class: 'parts' }, sp.parts.map((a, i) => {
        const paid = partPaid(o, i);
        const mine = mode === 'items' ? sp.units.filter((u) => o.split.assign[u.key] === i) : [];
        const cnt = mine.length;
        if (!sp.ready && !paid) {
          return h('li', null, h('span', { class: 'grow' }, h('b', null, GUEST(i)), h('span', { class: 'sub' }, ` ${pl(cnt, ['صنف', 'صنفين', 'أصناف'], 'مفيش أصناف')}${cnt ? `، ${money(sum(mine, (u) => u.price))} قبل الخدمة والضريبة` : ''}`)), badge('لسه بيتوزع', 'warn'));
        }
        return h('li', { class: paid ? 'is-paid' : '' }, h('span', { class: 'grow' }, h('b', null, GUEST(i)), mode === 'items' ? h('span', { class: 'sub' }, ` ${pl(cnt, ['صنف', 'صنفين', 'أصناف'], 'مفيش أصناف')}`) : null),
          h('b', { class: 'num' }, money(a)),
          paid ? badge(`اتدفع ${PAYM[paid.m]}`, 'ok') : a === 0 ? badge('مفيش عليه', 'neutral')
            : h('button', { type: 'button', class: 'btn btn-sm btn-primary', disabled: !canPay || !sp.ready, 'data-fk': `pp-${i}`, onclick: () => payDialog(o, i, a) }, 'ادفع'),
          paid || a === 0 ? null : h('button', { type: 'button', class: 'icon-btn sm', 'aria-label': `اطبع جزء ${GUEST(i)}`, disabled: !sp.ready, onclick: () => printReceipt(o, i) }, icon(I.print)));
      })));
    }
    }
    if (o.pays.length) blocks.push(h('div', null, h('span', { class: 'kick' }, 'المدفوعات'), h('ul', { class: 'pays' }, o.pays.map((p) => h('li', null, h('span', null, p.part >= 0 ? GUEST(p.part) : 'دفعة'), h('span', null, `${PAYM[p.m]}، ${fmtTime(hhmm(p.at))}`), h('b', { class: 'num' }, money(p.a)))))));
    payCard = h('section', { class: 'card card-pad pay-card', 'aria-labelledby': 'py-h' }, h('h2', { id: 'py-h', class: 'h-s' }, 'الدفع'), blocks);
  }
  page('bill', `حساب ${orderLabel(o)}`, live ? (o.status === 'bill' ? 'طالبة الحساب' : 'الطلب لسه مفتوح') : o.status === 'paid' ? `اتقفل ${relWhen(o.closed)}` : 'اتلغى',
    [live ? h('a', { class: 'btn', href: `#/order/${o.id}` }, icon(I.back, 'ic-sm'), 'رجوع للطلب') : h('a', { class: 'btn', href: '#/floor' }, icon(I.back, 'ic-sm'), 'الصالة')],
    h('div', { class: 'grid bill-grid' }, billCard, payCard));
}

async function compClose(o) {
  const b = billOf(o);
  const ok = () => isLive(o) && !drafts(o).length && !o.pays.length && billOf(o).total === 0 && billLines(o).some((l) => !l.void);
  if (!ok()) { toast('الحساب اتغير، افتحه تاني', 'warn'); return; }
  if (!(await confirmBox('قفل الحساب ضيافة', `${orderLabel(o)} هيتقفل من غير دفع${o.disc ? `، والخصم (${o.disc.reason}) بقيمة ${moneyP(b.disc)} هيتسجل في التقارير` : ''}${o.type === 'dine' ? '، والترابيزة هتفضى' : ''}.`, { ok: 'اقفل الحساب' }))) return;
  if (!ok()) { toast('الحساب اتغير، افتحه تاني', 'warn'); return; }
  if (!o.calc) o.calc = calcNow();
  o.split = null;
  o.status = 'paid';
  o.closed = Date.now();
  save();
  toast(`${orderLabel(o)} اتقفل ضيافة`);
}
function payDialog(o, part, amount) {
  const fid = uid('pf');
  let m = 'cash';
  const GIVEN_MAX = 1000000;
  const given = field({ label: 'العميل دفع كام كاش؟ (اختياري)', name: 'g', type: 'number', attrs: { min: String(amount), max: String(GIVEN_MAX), step: '1', inputmode: 'numeric' }, hint: 'عشان نحسب الباقي اللي يرجعله' });
  const change = h('p', { class: 'notice', 'aria-live': 'polite' });
  const paintChange = () => {
    const raw = given.input.value.trim();
    const e = raw === '' ? '' : wholeErr(raw, 0, GIVEN_MAX);
    const g = e ? 0 : wholeOf(raw);
    change.textContent = raw === '' ? `المطلوب ${money(amount)}` : e ? e : g < amount ? `المبلغ أقل من المطلوب بـ ${money(amount - g)}` : `رجّعله ${money(g - amount)}`;
  };
  given.input.addEventListener('input', paintChange);
  const cashBox = h('div', { class: 'form' }, given, change);
  const form = h('form', { class: 'form', id: fid, novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    if (m === 'cash' && given.input.value.trim() !== '') {
      const e = wholeErr(given.input.value, 0, GIVEN_MAX) || (wholeOf(given.input.value) < amount ? 'المبلغ أقل من المطلوب' : '');
      setError(given, e);
      if (e) { given.input.focus(); return; }
    }
    const b = billOf(o);
    const now = payState(b.total, o.pays);
    let ok = isLive(o) && drafts(o).length === 0;
    if (part >= 0) { const sp = splitParts(o, b.total / 100); ok = ok && sp && sp.ready && sp.parts[part] === amount && !partPaid(o, part); } else ok = ok && now.left / 100 === amount;
    if (!ok || amount <= 0) { toast('الحساب اتغير، افتح الدفع تاني', 'warn'); dlg.close('x'); return; }
    if (!o.calc) o.calc = calcNow();
    o.pays.push({ a: amount, m, at: Date.now(), part });
    const after = payState(b.total, o.pays);
    if (after.done) { o.status = 'paid'; o.closed = Date.now(); }
    save(); dlg.close('ok');
    toast(after.done ? `اتدفع ${money(amount)} ${PAYM[m]}، والحساب اتقفل` : `اتدفع ${money(amount)} ${PAYM[m]}، باقي ${money(after.left / 100)}`);
  } },
  h('p', { class: 'pay-amt' }, h('span', { class: 'kick' }, part >= 0 ? `جزء ${GUEST(part)}` : 'المبلغ'), h('b', { class: 'num' }, money(amount))),
  seg(`${fid}-m`, PAY_KEYS.map((k) => [k, PAYM[k]]), m, (v) => { m = v; cashBox.hidden = v !== 'cash'; }, 'طريقة الدفع'),
  cashBox);
  paintChange();
  const dlg = openDialog({ title: `دفع ${orderLabel(o)}`, size: 'sm', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل الدفع', kind: 'primary', submit: true, form: fid, close: false }] });
}

function discDialog(o) {
  if (locked(o)) return;
  const fid = uid('df');
  const b0 = billCalc(billLines(o), { ...ctxOf(o), disc: null });
  let kind = o.disc ? o.disc.kind : 'pct';
  const val = field({ label: 'القيمة', name: 'v', type: 'number', required: true, value: o.disc ? o.disc.v : '', attrs: { min: '1', max: '100', step: '1', inputmode: 'numeric' } });
  const reason = field({ label: 'السبب', name: 'r', type: 'select', required: true, value: o.disc && DISC_REASONS.includes(o.disc.reason) ? o.disc.reason : o.disc ? 'other' : '', options: [['', 'اختار السبب'], ...DISC_REASONS.map((x) => [x, x]), ['other', 'سبب تاني']] });
  const other = field({ label: 'اكتب السبب', name: 'o', value: o.disc && !DISC_REASONS.includes(o.disc.reason) ? o.disc.reason : '', attrs: { maxlength: '60' } });
  const mgr = field({ label: 'موافقة المدير', name: 'm', type: 'select', value: o.disc && o.disc.mgr ? o.disc.mgr : '', options: [['', 'اختار المدير'], ...mgrs().map((s) => [s.id, s.name])], hint: 'أي خصم أكبر من 20% من المجموع محتاج مدير' });
  const preview = h('p', { class: 'notice', 'aria-live': 'polite' });
  const read = () => ({ kind, v: wholeErr(val.input.value, 0, 1e7) ? 0 : wholeOf(val.input.value) });
  const paint = () => {
    other.hidden = reason.input.value !== 'other';
    const d = read();
    mgr.hidden = !discNeedsMgr(d, b0.sub);
    val.querySelector('label').firstChild.textContent = kind === 'pct' ? 'النسبة %' : 'المبلغ (جنيه)';
    val.input.max = String(kind === 'pct' ? 100 : Math.max(1, Math.floor(b0.sub / 100)));
    const nb = billCalc(billLines(o), { ...ctxOf(o), disc: d.v > 0 ? d : null });
    preview.textContent = d.v > 0 ? `الخصم ${moneyP(nb.disc)}، والحساب يبقى ${money(nb.total / 100)} بدل ${money(b0.total / 100)}` : `المجموع قبل الخصم ${moneyP(b0.sub)}`;
  };
  [val.input, reason.input].forEach((x) => x.addEventListener('input', paint));
  reason.input.addEventListener('change', paint);
  const form = h('form', { class: 'form', id: fid, novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const d = read();
    const max = kind === 'pct' ? 100 : Math.floor(b0.sub / 100);
    const why = reason.input.value === 'other' ? clip(other.input.value, 60) : DISC_REASONS.includes(reason.input.value) ? reason.input.value : '';
    let bad = null;
    if (max < 1) { setError(val, 'مفيش أصناف اتبعتت عشان يتعمل عليها خصم'); bad = val.input; } else if (wholeField(val, 1, max) === null) bad = bad || val.input;
    setError(reason, reason.input.value ? '' : 'لازم سبب للخصم'); if (!reason.input.value) bad = bad || reason.input;
    if (reason.input.value === 'other') { setError(other, !realText(why, 3) ? 'اكتب السبب' : ''); if (!realText(why, 3)) bad = bad || other.input; }
    const need = discNeedsMgr(d, b0.sub);
    if (need) { setError(mgr, isMgr(mgr.input.value) ? '' : 'الخصم ده محتاج موافقة مدير'); if (!isMgr(mgr.input.value)) bad = bad || mgr.input; }
    if (bad) { bad.focus(); return; }
    if (locked(o)) { dlg.close('x'); return; }
    o.disc = { kind, v: d.v, reason: why, mgr: need ? mgr.input.value : null, by: o.waiter };
    save(); dlg.close('ok'); toast('الخصم اتسجل');
  } },
  seg(`${fid}-k`, [['pct', 'نسبة %'], ['amt', 'مبلغ']], kind, (v) => { kind = v; paint(); }, 'نوع الخصم'), val, reason, other, mgr, preview);
  paint();
  const dlg = openDialog({ title: `خصم على ${orderLabel(o)}`, size: 'sm', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل الخصم', kind: 'primary', submit: true, form: fid, close: false }] });
}

// ---------- printing (80 mm receipt)
function printDoc(node) {
  document.querySelectorAll('.receipt').forEach((x) => x.remove());
  document.body.appendChild(node);
  const done = () => { node.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
}
function receiptHead() {
  return [h('h2', null, `${BIZ}، ${BIZ_SUB}`), h('p', { class: 'c' }, `${BIZ_AREA}، تليفون `, h('span', { class: 'ltr' }, '010 0000 0480')),
    h('p', { class: 'c sm' }, 'رقم التسجيل الضريبي: ', h('span', { class: 'ltr' }, '000-000-000'), ' (وهمي)')];
}
// Only the choices that differ from the default go on the 80 mm receipt.
function receiptOpts(l) {
  const n = normalizeOpts(l.okeys, l.opts);
  const parts = [];
  for (const [k, v] of Object.entries(n)) {
    const g = OPT_GROUPS[k];
    for (const [id, lab] of g.opts) if (g.type === 'one' ? v === id && id !== g.def : v.includes(id)) parts.push(lab);
  }
  return parts.join('، ');
}
function printReceipt(o, part) {
  const b = billOf(o);
  const c = ctxOf(o);
  const T = b.total / 100;
  const sp = part !== null && part >= 0 ? splitParts(o, T) : null;
  const ps = payState(b.total, o.pays);
  // A closed bill shows when it was closed; a bill printed at the table shows the moment it was printed.
  const ts = o.status === 'paid' && okTs(o.closed) ? o.closed : Date.now();
  const rows = (items) => h('table', null, h('tbody', null, items.map(([a, c]) => h('tr', null, h('td', null, a), h('td', { class: 'r' }, c)))));
  const r = h('div', { class: 'receipt' },
    receiptHead(),
    h('p', { class: 'c' }, `${orderLabel(o)}، طلب ${noTxt(o.no)}`),
    h('p', { class: 'c' }, `${fmtDate(iso(new Date(ts)), { year: true })}، ${fmtTime(hhmm(ts))}، ${staffName(o.waiter)}`),
    rows(billLines(o).filter((l) => !l.void).map((l) => [`${num(l.qty)} × ${l.name}${receiptOpts(l) ? ` (${receiptOpts(l)})` : ''}`, money(lineTotal(l))])),
    h('hr'),
    rows([
      ['المجموع', moneyP(b.sub)],
      ...(b.disc ? [[`خصم (${o.disc.reason})`, `- ${moneyP(b.disc)}`]] : []),
      ...(o.type === 'dine' && c.serviceOn ? [[`خدمة ${num(c.serviceRate)}%`, moneyP(b.service)]] : []),
      ...(o.type === 'deliv' ? [['توصيل', moneyP(b.fee)]] : []),
      [`ضريبة ${num(c.vatRate)}%`, moneyP(b.vat)],
      ['تقريب', roundTxt(b.rounding)],
    ]),
    h('p', { class: 'tot' }, `الإجمالي ${money(T)}`),
    sp ? h('p', { class: 'tot' }, `جزء ${GUEST(part)} من ${num(o.split.n)}: ${money(sp.parts[part])}`) : null,
    sp && o.split.mode === 'items' ? h('p', null, `أصنافه: ${sp.units.filter((u) => o.split.assign[u.key] === part).map((u) => u.line.name).join('، ')}`) : null,
    o.pays.length && !sp ? rows([...o.pays.map((p) => [`${p.part >= 0 ? GUEST(p.part) : 'دفع'} ${PAYM[p.m]}`, money(p.a)]),
      ...(ps.left > 0 ? [['اتدفع', money(ps.paid / 100)], ['الباقي', money(ps.left / 100)]] : [])]) : null,
    o.status === 'paid' && !o.pays.length ? h('p', { class: 'c' }, 'ضيافة على حساب المحل') : null,
    h('p', { class: 'c' }, 'شكرا لزيارتك'),
    h('p', { class: 'c sm' }, 'نسخة تجريبية ببيانات وهمية'));
  printDoc(r);
}

// ------------------------------------------------------------------ screen: kitchen display
function viewKds() {
  const all = activeTickets();
  const st = ui.kst;
  const list = all.filter((t) => st === 'all' || t.st === st);
  const now = Date.now();
  const recent = D().tickets.filter((t) => t.bumped && now - t.bumped < 20 * MIN && (st === 'all' || t.st === st)).sort((a, b) => b.bumped - a.bumped).slice(0, 6);
  const cnt = (k) => all.filter((t) => k === 'all' || t.st === k).length;
  const cards = list.map((t) => {
    const o = orderOf(t.order);
    const age = minsAgo(t.at, now);
    const s = kdsState(age);
    const ls = tkLines(t);
    const left = ls.filter((l) => !l.void && !has(t.ready, l.id)).length;
    return h('article', { class: `tk tk-${s}`, dataset: { since: String(t.at), fmt: 'tk' }, 'aria-labelledby': `tkh-${t.id}` },
      h('header', { class: 'tk-h' },
        h('div', { class: 'grow' }, h('h3', { id: `tkh-${t.id}` }, orderLabel(o)), h('span', { class: 'sub' }, `تذكرة ${noTxt(t.no)}، ${staffName(o.waiter)}${o.cust && o.cust.name && o.type !== 'dine' ? `، ${o.cust.name}` : ''}`)),
        h('div', { class: 'tk-tags' }, h('span', { class: `k-st k-${t.st}` }, STATIONS[t.st]), t.kind === 'add' ? badge('إضافة', 'acc') : badge('جديد', 'neutral'))),
      h('div', { class: 'tk-time' }, h('b', { class: 'num tk-min' }, `${num(age)} د`), h('span', { class: 'tk-lbl' }, KDS_L[s]), h('span', { class: 'sub' }, `اتبعتت ${fmtTime(hhmm(t.at))}`)),
      h('ul', { class: 'tk-lines' }, ls.map((l) => {
        if (l.void) return h('li', { class: 'tl is-void' }, h('span', { class: 'grow' }, h('s', null, qtyTxt(l)), h('span', { class: 'sub' }, ` اتلغى: ${l.void.reason}`)), badge('اتلغى', 'bad'));
        const ready = has(t.ready, l.id);
        return h('li', null, h('button', { type: 'button', class: ['tl', ready && 'is-ready'], 'aria-pressed': String(ready), 'data-fk': `tl-${l.id}`, onclick: () => toggleReady(t, l) },
          h('span', { class: 'tl-box', 'aria-hidden': 'true' }, ready ? icon(I.check, 'ic-sm') : null),
          h('span', { class: 'grow' }, h('b', null, qtyTxt(l)), lineOpts(l) ? h('span', { class: 'sub d' }, lineOpts(l)) : null, l.note ? h('span', { class: 'sub d note' }, `ملاحظة: ${l.note}`) : null),
          h('span', { class: 'tl-st' }, ready ? 'جاهز' : 'بيتحضر')));
      })),
      h('footer', { class: 'tk-f' }, h('span', { class: 'sub' }, left ? `فاضل ${pl(left, ['صنف', 'صنفين', 'أصناف'])}` : 'كله جاهز'),
        h('button', { type: 'button', class: ['btn btn-sm', !left && 'btn-primary'], 'data-fk': `bump-${t.id}`, onclick: () => bump(t) }, icon(I.check, 'ic-sm'), 'خلّص التذكرة')));
  });
  const recentCard = recent.length ? h('section', { class: 'card', 'aria-labelledby': 'rc-h' },
    cardHead('rc-h', 'خلصت من شوية', h('span', { class: 'muted' }, 'لو خلّصت تذكرة بالغلط رجّعها')),
    h('ul', { class: 'list' }, recent.map((t) => h('li', null, h('span', { class: `k-st k-${t.st}` }, STATIONS[t.st]),
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, `${orderLabel(orderOf(t.order) || { type: 'take', no: 0 })}، تذكرة ${noTxt(t.no)}`), h('div', { class: 'sub' }, `خلصت ${fmtTime(hhmm(t.bumped))} بعد ${minsTxt(Math.round((t.bumped - t.at) / MIN))}`)),
      h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `rb-${t.id}`, onclick: () => { t.bumped = null; save(); toast(`تذكرة ${noTxt(t.no)} رجعت للشاشة`); } }, icon(I.undo, 'ic-sm'), 'رجّعها'))))) : null;
  const late = all.filter((t) => kdsState(minsAgo(t.at, now)) === 'late').length;
  page('kds', 'شاشة المطبخ والبار', `${pl(all.length, ['تذكرة', 'تذكرتين', 'تذاكر'], 'مفيش تذاكر')} شغالة${late ? `، منهم ${lateTk(late)}` : ''}. الوقت بيتحدث لوحده.`,
    [seg('kst', [['all', 'الكل', cnt('all')], ['kitchen', 'المطبخ', cnt('kitchen')], ['bar', 'البار', cnt('bar')]], st, (v) => { ui.kst = v; refreshKeepFocus(); }, 'المحطة')],
    h('p', { class: 'kds-legend' }, h('span', { class: 'tk-key tk-ok' }, 'أقل من 10 دقايق: في الوقت'), h('span', { class: 'tk-key tk-warn' }, 'من 10 لـ 20: عدّى 10 دقايق'), h('span', { class: 'tk-key tk-late' }, '20 دقيقة وأكتر: متأخر')),
    cards.length ? h('div', { class: 'kds' }, cards) : h('section', { class: 'card' }, empty(PASS, 'مفيش تذاكر مستنية', 'أول ما الويتر يبعت طلب هيظهر هنا بالوقت.')),
    recentCard ? h('div', { class: 'mt' }, recentCard) : null);
}
function toggleReady(t, l) {
  if (t.bumped || l.void) return;
  if (has(t.ready, l.id)) delete t.ready[l.id]; else t.ready[l.id] = Date.now();
  save();
}
function bump(t) {
  const o = orderOf(t.order);
  const now = Date.now();
  for (const l of tkLines(t)) if (!l.void && !has(t.ready, l.id)) t.ready[l.id] = now;
  t.bumped = now;
  save();
  toast(`تذكرة ${noTxt(t.no)} خلصت${o ? `، ${orderLabel(o)}` : ''}`);
}

// ------------------------------------------------------------------ screen: reservations
const resDays = () => { const out = []; for (let i = -2; i <= 13; i++) out.push(iso(addDays(toDate(today()), i))); return out; };
const SLOTS = (() => { const out = []; for (let m = 8 * 60; m <= 25 * 60; m += 15) out.push(`${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`); return out; })();
const slotIdx = (t) => { const m = toMin(t); return m < 5 * 60 ? m + 1440 : m; };
function viewRes() {
  const now = Date.now();
  const days = resDays();
  if (!days.includes(ui.resDay)) ui.resDay = today();
  const d = ui.resDay;
  const list = D().reservations.filter((x) => x.date === d).sort((a, b) => slotIdx(a.time) - slotIdx(b.time));
  const live = list.filter((x) => x.status === 'booked' || x.status === 'arrived');
  const dayBtns = h('div', { class: 'daypick', role: 'group', 'aria-label': 'اليوم' }, days.map((x) => {
    const n = D().reservations.filter((y) => y.date === x && (y.status === 'booked' || y.status === 'arrived')).length;
    return h('button', { type: 'button', 'aria-pressed': String(x === d), 'data-fk': `day-${x}`, onclick: () => { ui.resDay = x; refreshKeepFocus(); } },
      h('span', null, x === today() ? 'النهارده' : dayName(x)), h('b', { class: 'num' }, toDate(x).getDate()), h('span', null, n ? pl(n, ['حجز', 'حجزين', 'حجوزات']) : fmtDate(x).split(' ')[1]));
  }));
  const rows = list.length ? h('ul', { class: 'reslist' }, list.map((x) => {
    const ts = resTs(x.date, x.time);
    const past = ts < now;
    const o = x.order ? orderOf(x.order) : null;
    const tone = x.status === 'arrived' ? 'ok' : x.status === 'noshow' ? 'bad' : x.status === 'cancel' ? 'neutral' : past ? 'warn' : 'info';
    return h('li', { class: ['res', `res-${x.status}`] },
      h('div', { class: 'res-t' }, h('b', { class: 'num' }, fmtTime(x.time)), h('span', { class: 'sub' }, `ترابيزة ${TABLE[x.table].no}`)),
      h('div', { class: 'grow' }, h('div', null, h('b', null, x.name)),
        x.phone ? h('div', { class: 'sub' }, h('span', { class: 'ltr num ph' }, fmtPhone(x.phone))) : null,
        h('div', { class: 'sub' }, `${pl(x.guests, ['فرد', 'فردين', 'أفراد'])}، ${ZONES[TABLE[x.table].zone]}${x.note ? `، ${x.note}` : ''}`)),
      badge(x.status === 'booked' && past ? 'فات ميعاده' : RES_ST[x.status], tone),
      h('div', { class: 'row-actions' },
        x.status === 'booked' ? [
          d === today() ? h('button', { type: 'button', class: 'btn btn-sm btn-primary', 'data-fk': `ra-${x.id}`, onclick: () => arriveRes(x) }, 'وصل') : null,
          h('button', { type: 'button', class: 'btn btn-sm', disabled: !past, title: past ? null : 'بعد ميعاد الحجز بس', 'data-fk': `rn-${x.id}`, onclick: async () => { if (await confirmBox('الحجز ماجاش', `محدش جه على حجز ${x.name} الساعة ${fmtTime(x.time)}؟ الترابيزة هتفضى.`, { ok: 'سجّل إن الحجز ماجاش' })) { x.status = 'noshow'; save(); toast('اتسجل إنه ماجاش'); } } }, 'ماجاش'),
          h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `re-${x.id}`, onclick: () => resDialog(x) }, 'عدّل'),
          h('button', { type: 'button', class: 'btn btn-sm btn-ghost danger-txt', 'data-fk': `rc-${x.id}`, onclick: async () => { if (await confirmBox('إلغاء الحجز', `حجز ${x.name} الساعة ${fmtTime(x.time)} هيتلغي.`, { ok: 'الغي الحجز', danger: true })) { x.status = 'cancel'; save(); toast('الحجز اتلغى'); } } }, 'الغي'),
        ] : null,
        x.status === 'arrived' && o && isLive(o) ? h('a', { class: 'btn btn-sm', href: `#/order/${o.id}` }, 'افتح الطلب') : null));
  })) : empty(CUP, 'مفيش حجوزات في اليوم ده', 'اعمل حجز جديد، والنظام هيمنع أي حجزين على نفس الترابيزة في خلال ساعتين.');

  // timeline: one row per table, 8 in the morning to 2 at night
  const t0 = 8 * 60;
  const span = 18 * 60;
  const pos = (t) => ((slotIdx(t) - t0) / span) * 100;
  const axis = h('div', { class: 'tl-axis', 'aria-hidden': 'true' }, [8, 10, 12, 14, 16, 18, 20, 22, 24].map((hr) => h('span', { style: { insetInlineStart: `${((hr * 60 - t0) / span) * 100}%` } }, fmtHour(hr))));
  const nowPos = d === today() ? ((bizHour(now) * 60 + new Date(now).getMinutes() - t0) / span) * 100 : null;
  const timeline = h('div', { class: 'tline' }, axis, TABLES.map((t) => h('div', { class: 'tl-row' },
    h('span', { class: 'tl-name' }, `ترابيزة ${t.no}`),
    h('div', { class: 'tl-track' },
      nowPos !== null && nowPos >= 0 && nowPos <= 100 ? h('i', { class: 'tl-now', style: { insetInlineStart: `${nowPos}%` }, 'aria-hidden': 'true' }) : null,
      live.filter((x) => x.table === t.id).map((x) => h('button', { type: 'button', class: ['tl-block', `res-${x.status}`], style: { insetInlineStart: `${Math.max(0, pos(x.time))}%`, width: `${(Math.max(15, Math.min(120, t0 + span - slotIdx(x.time))) / span) * 100}%` }, 'aria-label': `ترابيزة ${t.no}، ${x.name}، ${fmtTime(x.time)} لمدة ساعتين، ${RES_ST[x.status]}`, onclick: () => (x.status === 'booked' ? resDialog(x) : null) }, h('span', { class: 'num' }, fmtTime(x.time)), ` ${x.name}`))))));

  page('res', 'الحجوزات', `${dayLabel(d)}: ${pl(live.length, ['حجز', 'حجزين', 'حجوزات'], 'مفيش حجوزات')}، ${pl(sum(live, (x) => x.guests), ['فرد', 'فردين', 'أفراد'], 'صفر أفراد')}`,
    [h('button', { type: 'button', class: 'btn btn-primary', onclick: () => resDialog(null, { date: d }) }, icon(I.plus), 'حجز جديد')],
    dayBtns,
    h('div', { class: 'grid' },
      h('section', { class: 'card', 'aria-labelledby': 'rl-h' }, cardHead('rl-h', `حجوزات ${dayLabel(d)}`, h('span', { class: 'muted' }, 'كل حجز بياخد الترابيزة ساعتين')), rows),
      h('section', { class: 'card', 'aria-labelledby': 'tl-h' }, cardHead('tl-h', 'الترابيزات على مدار اليوم', null), h('div', { class: 'tl-wrap' }, timeline),
        h('p', { class: 'mini card-foot' }, 'كل مستطيل حجز مدته ساعتين. مينفعش حجزين يتقابلوا على نفس الترابيزة.'))));
}

function resDialog(x, pre = {}) {
  const fid = uid('rf');
  const days = resDays().filter((d) => d >= today());
  const isNew = !x;
  const r0 = x || { name: '', phone: '', guests: 2, date: pre.date && days.includes(pre.date) ? pre.date : today(), time: '', table: '', note: '' };
  const firstFree = (() => { const now = Date.now(); return SLOTS.find((t) => resTs(r0.date, t) > now + 15 * MIN) || SLOTS[SLOTS.length - 1]; })();
  const name = field({ label: 'الاسم', name: 'n', required: true, value: r0.name, attrs: { maxlength: '50', autocomplete: 'off' } });
  const phone = field({ label: 'رقم الموبايل', name: 'p', type: 'tel', required: true, value: r0.phone, attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'off' }, hint: 'رقم مصري يبدأ بـ 01' });
  const guests = field({ label: 'عدد الأفراد', name: 'g', type: 'number', required: true, value: r0.guests, attrs: { min: '1', max: '20', step: '1', inputmode: 'numeric' } });
  const date = field({ label: 'اليوم', name: 'd', type: 'select', value: r0.date, options: days.map((d) => [d, dayLabel(d)]) });
  const time = field({ label: 'الساعة', name: 't', type: 'select', value: r0.time || firstFree, options: SLOTS.map((t) => [t, fmtTime(t)]) });
  const tbl = field({ label: 'الترابيزة', name: 'tb', type: 'select', required: true, options: [] });
  const note = field({ label: 'ملاحظة', name: 'no', wide: true, value: r0.note, attrs: { maxlength: '80' }, hint: 'مثلا: كرسي أطفال، أو عيد ميلاد' });
  const consent = h('input', { type: 'checkbox', id: `${fid}-c`, checked: !isNew });
  const consentErr = h('small', { class: 'err', 'aria-live': 'polite' });
  let chosen = r0.table;
  function paintTables() {
    const g = int(guests.input.value, 1, 20);
    const cand = { id: x ? x.id : null, date: date.input.value, time: time.input.value };
    const opts = TABLES.map((t) => {
      const c = resConflicts(D().reservations, { ...cand, table: t.id });
      const small = t.seats + 2 < g;
      return { t, c, small, ok: !c.length && !small };
    });
    if (!opts.some((y) => y.t.id === chosen && y.ok)) { const best = opts.filter((y) => y.ok).sort((a, b) => a.t.seats - b.t.seats || a.t.no - b.t.no).find((y) => y.t.seats >= g) || opts.find((y) => y.ok); chosen = best ? best.t.id : ''; }
    mount(tbl.input, h('option', { value: '' }, 'اختار ترابيزة'), opts.map(({ t, c, small }) => h('option', { value: t.id, disabled: !!c.length || small, selected: t.id === chosen },
      `ترابيزة ${t.no}، ${cnt(t.seats, 'كرسي واحد', 'كرسيين', 'كراسي', 'كرسي')}، ${ZONES[t.zone]}${c.length ? `، محجوزة ${fmtTime(c[0].time)}` : small ? '، صغيرة' : ''}`)));
  }
  [guests.input, date.input, time.input].forEach((el) => el.addEventListener('change', paintTables));
  guests.input.addEventListener('input', paintTables);
  tbl.input.addEventListener('change', () => { chosen = tbl.input.value; });
  paintTables();
  const form = h('form', { class: 'form cols', id: fid, novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const nm = clip(name.input.value, 50);
    const ph = normPhone(phone.input.value);
    const gErr = wholeErr(guests.input.value, 1, 20);
    const g = gErr ? 0 : wholeOf(guests.input.value);
    const dv = date.input.value;
    const tv = time.input.value;
    const t = TABLE[tbl.input.value];
    let bad = null;
    const err = (f, m) => { setError(f, m); if (m) bad = bad || f.input; };
    err(name, !realText(nm) ? 'اكتب اسم صاحب الحجز' : '');
    err(phone, ph ? '' : 'اكتب رقم موبايل مصري، 11 رقم يبدأ بـ 01');
    err(guests, gErr);
    err(date, days.includes(dv) ? '' : 'اختار يوم');
    const ts = resTs(dv, tv);
    const timeChanged = isNew || dv !== x.date || tv !== x.time;
    err(time, !SLOTS.includes(tv) ? 'اختار ساعة' : timeChanged && ts < Date.now() ? 'الساعة دي فاتت، اختار ساعة جاية' : '');
    let tErr = '';
    if (!t) tErr = 'اختار ترابيزة';
    else if (gErr) tErr = '';
    else if (t.seats + 2 < g) tErr = `الترابيزة دي ${cnt(t.seats, 'كرسي واحد', 'كرسيين', 'كراسي', 'كرسي')} بس`;
    else { const c = resConflicts(D().reservations, { id: x ? x.id : null, table: t.id, date: dv, time: tv }); if (c.length) tErr = `فيه حجز تاني على نفس الترابيزة الساعة ${fmtTime(c[0].time)} (${c[0].name})، لازم ساعتين بين الحجزين`; }
    err(tbl, tErr);
    if (isNew) { consentErr.textContent = consent.checked ? '' : 'لازم العميل يوافق الأول'; if (!consent.checked) bad = bad || consent; }
    if (bad) { bad.focus(); return; }
    const rec = x || { id: uid('r'), status: 'booked', created: Date.now(), order: null };
    Object.assign(rec, { name: nm, phone: ph, guests: g, date: dv, time: tv, table: t.id, note: clip(note.input.value, 80) });
    if (isNew) D().reservations.push(rec);
    ui.resDay = dv;
    save(); dlg.close('ok');
    toast(isNew ? `الحجز اتسجل: ${dayLabel(dv)} ${fmtTime(tv)}، ترابيزة ${t.no}` : 'الحجز اتعدل');
  } }, name, phone, guests, date, time, tbl, note,
  isNew ? h('div', { class: 'wide' }, h('label', { class: 'check', for: `${fid}-c` }, consent, 'العميل وافق إننا نحتفظ باسمه ورقمه عشان الحجز ده بس'), consentErr) : null);
  const dlg = openDialog({ title: isNew ? 'حجز جديد' : `تعديل حجز ${x.name}`, body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: isNew ? 'احجز' : 'احفظ', kind: 'primary', submit: true, form: fid, close: false }] });
}
// Free tables that can take this reservation now: big enough, and no other booking on them within 2 hours.
function seatOptions(x) {
  return TABLES.filter((y) => !orderAt(y.id) && y.seats + 2 >= x.guests).map((y) => ({ y, c: resConflicts(D().reservations, { ...x, table: y.id }) }))
    .sort((a, b) => (a.c.length ? 1 : 0) - (b.c.length ? 1 : 0) || Math.abs(a.y.seats - x.guests) - Math.abs(b.y.seats - x.guests) || a.y.no - b.y.no);
}
function arriveRes(x) {
  const t = TABLE[x.table];
  if (!orderAt(t.id)) { openTableDialog(t, tableState(t), x); return; }
  const opts = seatOptions(x);
  const okN = opts.filter((v) => !v.c.length).length;
  const dlg = openDialog({
    title: `حجز ${x.name} وصل، وترابيزة ${t.no} لسه مشغولة`, size: 'sm',
    body: opts.length ? h('div', null, h('p', { class: 'muted mb-s' }, okN ? 'قعّدهم على ترابيزة فاضية. الترابيزة اللي عليها حجز تاني في خلال ساعتين مقفولة.' : 'كل الترابيزات الفاضية اللي تكفيهم عليها حجوزات تانية في خلال ساعتين.'),
      h('div', { class: 'pickgrid' }, opts.map(({ y, c }) => h('button', { type: 'button', class: 'pick', disabled: c.length > 0, 'data-fk': `seat-${y.id}`, onclick: () => {
        if (c.length) return;
        dlg.close('x');
        setTimeout(() => openTableDialog(y, tableState(y), x), 0);
      } }, h('b', null, `ترابيزة ${y.no}`), h('span', { class: 'sub' }, `${cnt(y.seats, 'كرسي واحد', 'كرسيين', 'كراسي', 'كرسي')}، ${ZONES[y.zone]}`), c.length ? h('span', { class: 'sub warn-txt' }, `محجوزة ${fmtTime(c[0].time)}`) : null))))
      : h('p', { class: 'muted' }, 'مفيش ترابيزة فاضية تكفيهم دلوقتي.'),
    actions: [{ label: 'رجوع', kind: 'ghost' }],
  });
}

// ------------------------------------------------------------------ screen: menu
function viewMenu() {
  const q = ui.menuQ;
  const cats = D().cats;
  if (ui.menuCat !== 'all' && !cats.some((c) => c.id === ui.menuCat)) ui.menuCat = 'all';
  const list = D().items.filter((i) => (ui.menuCat === 'all' || i.cat === ui.menuCat) && matches(q, i.name, catName(i.cat)))
    .sort((a, b) => cats.findIndex((c) => c.id === a.cat) - cats.findIndex((c) => c.id === b.cat) || a.name.localeCompare(b.name, 'ar'));
  const outN = D().items.filter(isSoldOut).length;
  const rows = list.map((it) => {
    const out = isSoldOut(it);
    const edit = (cls) => h('button', { type: 'button', class: ['icon-btn', cls], 'aria-label': `عدّل ${it.name}`, 'data-fk': `ie-${it.id}${cls ? '-m' : ''}`, onclick: () => itemEdit(it) }, icon(I.edit));
    const del = (cls) => h('button', { type: 'button', class: ['icon-btn', cls], 'aria-label': `امسح ${it.name}`, 'data-fk': `id-${it.id}${cls ? '-m' : ''}`, onclick: () => delItem(it) }, icon(I.trash));
    return h('tr', { class: !it.active ? 'is-off' : null },
      h('td', { class: 't-main', 'data-l': 'الصنف' }, h('b', null, it.name), it.opts.length ? h('div', { class: 'sub' }, it.opts.map((k) => OPT_GROUPS[k].l).filter((v, i, a) => a.indexOf(v) === i).join('، ')) : null,
        h('div', { class: 'sub m-meta' }, `${catName(it.cat)}، ${STATIONS[it.st]}`)),
      h('td', { 'data-l': 'القسم', class: 't-cat' }, catName(it.cat)),
      h('td', { 'data-l': 'المحطة', class: 't-st' }, h('span', { class: `k-st k-${it.st}` }, STATIONS[it.st])),
      h('td', { 'data-l': 'السعر', class: 'num t-price' }, money(defPrice(it)), it.opts.includes('size') ? h('div', { class: 'sub' }, `وسط، الصغير ${money(it.price)}`) : defPrice(it) !== it.price ? h('div', { class: 'sub' }, `الأساسي ${money(it.price)}`) : null),
      h('td', { 'data-l': 'النهارده', class: 't-today' }, h('div', { class: 'row-actions' }, !it.active ? badge('مقفول', 'neutral') : out ? badge('خلص النهارده', 'bad') : badge('متاح', 'ok'),
        it.active ? h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `so-${it.id}`, 'aria-label': out ? `رجّع ${it.name} متاح` : `علّم ${it.name} إنه خلص النهارده`, onclick: () => { it.soldOut = out ? null : today(); save(); toast(out ? `${it.name} رجع متاح` : `${it.name} خلص النهارده، واتقفل في شاشة الطلب`); } }, out ? 'رجّعه متاح' : 'علّمه خلص') : null,
        h('span', { class: 'grow ib-inline', 'aria-hidden': 'true' }), edit('ib-inline'), del('ib-inline'))),
      h('td', { 'data-l': '', class: 't-end' }, h('div', { class: 'row-actions end' }, edit(), del())));
  });
  page('menu', 'المنيو', `${pl(D().items.length, ['صنف', 'صنفين', 'أصناف'])} في ${pl(cats.length, ['قسم', 'قسمين', 'أقسام'])}${outN ? `، ${num(outN)} خلصوا النهارده` : ''}`,
    [h('button', { type: 'button', class: 'btn', onclick: catsDialog }, icon(I.menu), 'الأقسام'), h('button', { type: 'button', class: 'btn btn-primary', onclick: () => itemEdit(null) }, icon(I.plus), 'صنف جديد')],
    h('div', { class: 'toolbar' },
      h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', placeholder: 'دوّر على صنف', 'aria-label': 'دوّر على صنف', value: q, maxlength: '40', 'data-fk': 'menuq', oninput: debounce((e) => { ui.menuQ = clip(e.target.value, 40); refreshKeepFocus(); }, 200) })),
      h('div', { class: 'field inline' }, h('label', { for: 'mcat' }, 'القسم'), h('select', { id: 'mcat', 'data-fk': 'mcat', onchange: (e) => { ui.menuCat = e.target.value; refreshKeepFocus(); } }, h('option', { value: 'all', selected: ui.menuCat === 'all' }, 'كل الأقسام'), cats.map((c) => h('option', { value: c.id, selected: ui.menuCat === c.id }, c.name))))),
    h('section', { class: 'card' }, list.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack menu-tbl' },
      h('thead', null, h('tr', null, ['الصنف', 'القسم', 'المحطة', 'السعر', 'النهارده', ''].map((x, i) => h('th', { scope: 'col', class: i === 5 ? 't-end' : null }, x ? x : h('span', { class: 'sr' }, 'إجراءات'))))),
      h('tbody', null, rows))) : empty(CUP, 'مفيش أصناف', q ? 'جرّب كلمة تانية.' : 'ضيف أول صنف في القسم ده.')),
    h('p', { class: 'mini mt' }, 'الصنف اللي يتعلم "خلص النهارده" بيتقفل في شاشة الطلب لحد يوم الشغل الجاي (5 الصبح)، أو لحد ما ترجّعه متاح.'));
}
async function delItem(it) {
  if (liveOrders().some((o) => o.lines.some((l) => l.item === it.id && !l.void))) { toast('الصنف ده في طلبات مفتوحة دلوقتي، قفّله بدل ما تمسحه', 'warn'); return; }
  if (await confirmBox('مسح صنف', `${it.name} هيتشال من المنيو. الطلبات القديمة هتفضل زي ما هي في التقارير.`, { ok: 'امسح', danger: true })) { D().items = D().items.filter((x) => x !== it); save(); toast('الصنف اتمسح'); }
}
function itemEdit(it) {
  const fid = uid('mf');
  const isNew = !it;
  const cats = D().cats;
  if (!cats.length) { toast('اعمل قسم الأول', 'warn'); return; }
  const name = field({ label: 'اسم الصنف', name: 'n', required: true, value: it ? it.name : '', attrs: { maxlength: '40', autocomplete: 'off' } });
  const cat = field({ label: 'القسم', name: 'c', type: 'select', value: it ? it.cat : (ui.menuCat !== 'all' ? ui.menuCat : cats[0].id), options: cats.map((c) => [c.id, c.name]) });
  const price = field({ label: 'السعر (جنيه)', name: 'p', type: 'number', required: true, value: it ? it.price : '', attrs: { min: '1', max: '5000', step: '1', inputmode: 'numeric' }, hint: 'لو الصنف ليه أحجام، ده سعر الصغير: الوسط +15 والكبير +30' });
  const st = field({ label: 'بيتحضر في', name: 's', type: 'select', value: it ? it.st : (catOf(cat.input.value) || cats[0]).st, options: Object.keys(STATIONS).map((k) => [k, STATIONS[k]]) });
  cat.input.addEventListener('change', () => { const c = catOf(cat.input.value); if (c && isNew) st.input.value = c.st; });
  const groups = h('fieldset', { class: 'optset wide' }, h('legend', null, 'الاختيارات اللي تظهر للويتر'),
    h('div', { class: 'optrow' }, GROUP_KEYS.map((k) => { const id = uid('g'); return h('span', { class: 'opt-c' }, h('input', { type: 'checkbox', id, value: k, checked: it ? it.opts.includes(k) : false }), h('label', { for: id }, `${OPT_GROUPS[k].l}${OPT_GROUPS[k].type === 'many' ? ` (${OPT_GROUPS[k].opts.map((o) => o[1]).slice(0, 2).join('، ')})` : ''}`)); })));
  const active = h('input', { type: 'checkbox', id: `${fid}-a`, checked: it ? it.active : true });
  const form = h('form', { class: 'form cols', id: fid, novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const nm = clip(name.input.value, 40);
    let bad = null;
    const dup = D().items.some((x) => x !== it && x.name === nm);
    setError(name, !realText(nm) ? 'اكتب اسم الصنف' : dup ? 'فيه صنف بنفس الاسم' : ''); if (!realText(nm) || dup) bad = bad || name.input;
    const p = wholeField(price, 1, 5000); if (p === null) bad = bad || price.input;
    if (bad) { bad.focus(); return; }
    const rec = it || { id: uid('i'), soldOut: null };
    Object.assign(rec, { name: nm, cat: catOf(cat.input.value) ? cat.input.value : cats[0].id, price: p, st: has(STATIONS, st.input.value) ? st.input.value : 'kitchen', opts: $$('input[type=checkbox]', groups).filter((x) => x.checked && has(OPT_GROUPS, x.value)).map((x) => x.value), active: active.checked });
    if (isNew) D().items.push(rec);
    save(); dlg.close('ok'); toast(isNew ? 'الصنف اتضاف للمنيو' : 'الصنف اتعدل، والطلبات المفتوحة فاضلة بسعرها القديم');
  } }, name, cat, price, st, groups, h('label', { class: 'check wide', for: `${fid}-a` }, active, 'الصنف ظاهر في شاشة الطلب'));
  const dlg = openDialog({ title: isNew ? 'صنف جديد' : `تعديل ${it.name}`, body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', submit: true, form: fid, close: false }] });
}
function catsDialog() {
  const fid = uid('cf');
  const box = h('div', { class: 'form' });
  const paint = () => mount(box, D().cats.map((c) => {
    const n = D().items.filter((i) => i.cat === c.id).length;
    const inp = h('input', { value: c.name, maxlength: '30', 'aria-label': `اسم قسم ${c.name}`, onchange: (e) => { const v = clip(e.target.value, 30); if (realText(v) && !D().cats.some((x) => x !== c && x.name === v)) { c.name = v; save(); } else { e.target.value = c.name; toast('اسم القسم لازم يبقى فيه حروف ومايتكررش', 'warn'); } } });
    return h('div', { class: 'cat-row' }, inp, h('span', { class: 'sub nowrap' }, pl(n, ['صنف', 'صنفين', 'أصناف'], 'فاضي')),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': `امسح قسم ${c.name}`, disabled: n > 0, title: n ? 'القسم فيه أصناف' : null, onclick: () => { if (D().items.some((i) => i.cat === c.id)) return; D().cats = D().cats.filter((x) => x !== c); save(); paint(); } }, icon(I.trash)));
  }));
  const nn = field({ label: 'قسم جديد', name: 'nc', attrs: { maxlength: '30' } });
  const ns = field({ label: 'بيتحضر في', name: 'ns', type: 'select', options: Object.keys(STATIONS).map((k) => [k, STATIONS[k]]) });
  const form = h('form', { class: 'form cols', id: fid, novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const v = clip(nn.input.value, 30);
    const why = !realText(v) ? 'اكتب اسم القسم' : D().cats.some((c) => c.name === v) ? 'القسم ده موجود' : D().cats.length >= 14 ? 'أقصى حاجة 14 قسم' : '';
    setError(nn, why);
    if (why) return;
    D().cats.push({ id: uid('c'), name: v, st: has(STATIONS, ns.input.value) ? ns.input.value : 'kitchen' });
    save(); nn.input.value = ''; paint(); toast('القسم اتضاف');
  } }, nn, ns);
  paint();
  openDialog({ title: 'أقسام المنيو', body: [h('p', { class: 'muted mb-s' }, 'غيّر الاسم واضغط برا الخانة. القسم اللي فيه أصناف مينفعش يتمسح.'), box, h('hr', { class: 'sep-line' }), form], actions: [{ label: 'تمام', kind: 'ghost' }, { label: 'ضيف القسم', kind: 'primary', submit: true, form: fid, close: false }] });
}

// ------------------------------------------------------------------ screen: reports and day close
const PERIODS = [['today', 'النهارده'], ['yday', 'امبارح'], ['w', 'آخر 7 أيام'], ['2w', 'آخر 14 يوم']];
function periodRange(p) {
  const t = today();
  const back = (n) => iso(addDays(toDate(t), -n));
  if (p === 'yday') return [back(1), back(1)];
  if (p === 'w') return [back(6), t];
  if (p === '2w') return [back(13), t];
  return [t, t];
}
function report(from, to) {
  const inR = (d) => d >= from && d <= to;
  const orders = D().orders.filter((o) => o.status === 'paid' && o.closed && inR(bizDay(o.closed)));
  const R = { orders, count: orders.length, total: 0, sub: 0, disc: 0, service: 0, vat: 0, fee: 0, rounding: 0, items: new Map(), cats: new Map(), hours: new Map(), waiters: new Map(), methods: new Map(PAY_KEYS.map((k) => [k, 0])), days: new Map(), discs: [], voids: [], guests: 0 };
  for (const o of orders) {
    const b = billOf(o);
    R.total += b.total; R.sub += b.sub; R.disc += b.disc; R.service += b.service; R.vat += b.vat; R.fee += b.fee; R.rounding += b.rounding;
    if (o.type === 'dine') R.guests += o.guests;
    for (const l of billLines(o)) {
      if (l.void) continue;
      const it = R.items.get(l.name) || { name: l.name, cat: l.cat, qty: 0, v: 0 };
      it.qty += l.qty; it.v += lineTotal(l);
      R.items.set(l.name, it);
      R.cats.set(l.cat, (R.cats.get(l.cat) || 0) + lineTotal(l));
    }
    const hr = bizHour(o.closed);
    R.hours.set(hr, (R.hours.get(hr) || 0) + b.total);
    const w = R.waiters.get(o.waiter) || { n: 0, v: 0 };
    w.n++; w.v += b.total;
    R.waiters.set(o.waiter, w);
    for (const p of o.pays) R.methods.set(p.m, (R.methods.get(p.m) || 0) + p.a);
    const dd = bizDay(o.closed);
    R.days.set(dd, (R.days.get(dd) || 0) + b.total);
    if (o.disc) R.discs.push({ o, v: b.disc });
  }
  for (const o of D().orders) for (const l of o.lines) if (l.void && inR(bizDay(l.void.at))) R.voids.push({ o, l });
  R.voids.sort((a, b) => b.l.void.at - a.l.void.at);
  R.partial = sum(D().orders.filter(isLive).flatMap((o) => o.pays).filter((p) => inR(bizDay(p.at))), (p) => p.a);
  return R;
}
function viewReports() {
  const [from, to] = periodRange(ui.rep);
  const R = report(from, to);
  const T = R.total / 100;
  const one = from === to;
  const topItems = [...R.items.values()].sort((a, b) => b.v - a.v).slice(0, 10);
  const itemMax = Math.max(1, ...topItems.map((x) => x.v));
  const catRows = [...R.cats.entries()].sort((a, b) => b[1] - a[1]);
  const catMax = Math.max(1, ...catRows.map((x) => x[1]));
  const hrs = [];
  // every closing hour of the working day that had a bill, so the bars always add up to the total
  const hKeys = [...R.hours.keys()];
  const hFrom = Math.min(7, ...hKeys);
  const hTo = Math.max(25, ...hKeys);
  for (let hr = hFrom; hr <= hTo; hr++) hrs.push({ label: fmtHour(hr), short: fmtHour(hr), value: (R.hours.get(hr) || 0) / 100 });
  const best = hrs.reduce((a, b) => (b.value > a.value ? b : a), hrs[0]);
  hrs.forEach((x) => { x.hi = x === best && x.value > 0; });
  const dayItems = [];
  if (!one) for (let d = from; d <= to; d = iso(addDays(toDate(d), 1))) dayItems.push({ label: `${dayName(d)} ${fmtDate(d)}`, short: String(toDate(d).getDate()), value: (R.days.get(d) || 0) / 100, hi: d === today() });
  const mTot = Math.max(1, sum([...R.methods.values()]));

  const stats = h('div', { class: 'stats' },
    stat(I.money, 'المبيعات', money(T), `${pl(R.count, ['حساب', 'حسابين', 'حسابات'], 'مفيش حسابات')} اتقفلت`, 'acc'),
    stat(I.users, 'متوسط الحساب', money(R.count ? T / R.count : 0), `${pl(R.guests, ['فرد', 'فردين', 'أفراد'], 'مفيش أفراد')} في الصالة`),
    stat(I.pct, 'الخصومات', moneyP(R.disc), R.discs.length ? `${pl(R.discs.length, ['حساب', 'حسابين', 'حسابات'])} ${R.discs.length === 1 ? 'عليه' : R.discs.length === 2 ? 'عليهم' : 'عليها'} خصم` : 'مفيش حسابات عليها خصم'),
    stat(I.x, 'الإلغاءات', num(R.voids.length), `بقيمة ${money(sum(R.voids, (v) => v.l.unit * v.l.qty))}، ${num(R.voids.filter((v) => v.l.void.prepared).length)} منهم هالك`));

  const recon = h('section', { class: 'card', 'aria-labelledby': 'rc-h' }, cardHead('rc-h', 'الحساب من أوله لآخره', null),
    h('div', { class: 'card-pad' }, h('div', { class: 'totals' },
      h('div', null, h('span', null, 'مبيعات الأصناف'), h('span', { class: 'num' }, moneyP(R.sub))),
      h('div', null, h('span', null, 'الخصومات'), h('span', { class: 'num pos' }, `- ${moneyP(R.disc)}`)),
      h('div', null, h('span', null, 'الخدمة'), h('span', { class: 'num' }, moneyP(R.service))),
      h('div', null, h('span', null, 'التوصيل'), h('span', { class: 'num' }, moneyP(R.fee))),
      h('div', null, h('span', null, 'ضريبة القيمة المضافة'), h('span', { class: 'num' }, moneyP(R.vat))),
      h('div', null, h('span', null, 'فروق التقريب'), h('span', { class: 'num' }, roundTxt(R.rounding))),
      h('div', { class: 'grand' }, h('span', null, 'الإجمالي اللي اتحصّل'), h('span', { class: 'num' }, money(T)))),
    R.partial ? h('p', { class: 'mini mt' }, `غير كده اتدفع ${money(R.partial)} جزء من حسابات لسه مفتوحة، وهيتحسبوا لما الحساب يتقفل.`) : null));

  const methods = h('section', { class: 'card', 'aria-labelledby': 'mt-h' }, cardHead('mt-h', 'حسب طريقة الدفع', null),
    h('div', { class: 'paysplit' },
      h('div', { class: 'stack-bar', role: 'img', 'aria-label': PAY_KEYS.map((k) => `${PAYM[k]} ${money(R.methods.get(k))}`).join('، ') }, PAY_KEYS.map((k) => h('i', { class: `pm-${k}`, style: { width: `${(R.methods.get(k) / mTot) * 100}%` } }))),
      h('ul', { class: 'pm-list' }, PAY_KEYS.map((k) => h('li', null, h('span', { class: `sw pm-${k}`, 'aria-hidden': 'true' }), h('span', { class: 'grow' }, PAYM[k]), h('b', { class: 'num' }, money(R.methods.get(k))), h('span', { class: 'muted num pctv' }, `${Math.round((R.methods.get(k) / mTot) * 100)}%`))))));

  const itemsCard = h('section', { class: 'card', 'aria-labelledby': 'ti-h' }, cardHead('ti-h', 'أكتر الأصناف بيعا', h('span', { class: 'muted' }, 'بالقيمة قبل الخصم')),
    topItems.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' },
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, '#'), h('th', { scope: 'col' }, 'الصنف'), h('th', { scope: 'col' }, 'العدد'), h('th', { scope: 'col', class: 't-end' }, 'القيمة'))),
      h('tbody', null, topItems.map((x, i) => h('tr', null, h('td', { class: 'num muted' }, num(i + 1)), h('td', null, x.name, h('span', { class: 'mbar', 'aria-hidden': 'true' }, h('i', { style: { width: `${(x.v / itemMax) * 100}%` } }))), h('td', { class: 'num' }, num(x.qty)), h('td', { class: 'num t-end' }, money(x.v))))))) : empty(null, 'مفيش مبيعات في الفترة دي', null));

  const catCard = h('section', { class: 'card', 'aria-labelledby': 'ct-h' }, cardHead('ct-h', 'حسب القسم', null),
    catRows.length ? h('div', { class: 'lane' }, catRows.map(([c, v]) => h('div', { class: 'lane-row' }, h('span', null, catName(c)), h('span', { class: 'lane-bar', role: 'presentation' }, h('i', { style: { width: `${(v / catMax) * 100}%` } })), h('span', { class: 'num' }, money(v))))) : empty(null, 'مفيش مبيعات', null));

  const hourCard = h('section', { class: 'card', 'aria-labelledby': 'hh-h' }, cardHead('hh-h', 'حسب الساعة', h('span', { class: 'muted' }, best.value ? `أعلى ساعة ${best.label}` : '')), h('div', { class: 'card-pad chart-wrap' }, barChartSafe(hrs, `المبيعات حسب ساعة قفل الحساب: ${hrs.filter((x) => x.value).map((x) => `${x.label} ${money(x.value)}`).join('، ')}`)));
  const dayCard = !one ? h('section', { class: 'card', 'aria-labelledby': 'dd-h' }, cardHead('dd-h', 'كل يوم', null), h('div', { class: 'card-pad chart-wrap' }, hBars(dayItems, `المبيعات كل يوم: ${dayItems.map((x) => `${x.label} ${money(x.value)}`).join('، ')}`))) : null;

  const wRows = [...R.waiters.entries()].sort((a, b) => b[1].v - a[1].v);
  const waiterCard = h('section', { class: 'card', 'aria-labelledby': 'wt-h' }, cardHead('wt-h', 'حسب الويتر', null),
    wRows.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['الاسم', 'الحسابات', 'المبيعات', 'المتوسط'].map((x, i) => h('th', { scope: 'col', class: i > 1 ? 't-end' : null }, x)))),
      h('tbody', null, wRows.map(([id, w]) => h('tr', null, h('td', { class: 't-main', 'data-l': 'الاسم' }, staffName(id)), h('td', { 'data-l': 'الحسابات', class: 'num' }, num(w.n)), h('td', { 'data-l': 'المبيعات', class: 'num t-end' }, money(w.v / 100)), h('td', { 'data-l': 'المتوسط', class: 'num t-end' }, money(w.v / 100 / w.n))))))) : empty(null, 'مفيش حسابات', null));

  const voidCard = h('section', { class: 'card', 'aria-labelledby': 'vd-h' }, cardHead('vd-h', 'الإلغاءات وأسبابها', h('span', { class: 'muted' }, `${pl(R.voids.length, ['صنف', 'صنفين', 'أصناف'], 'مفيش')}`)),
    R.voids.length ? h('div', { class: 'tbl-wrap scroll-y' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['الصنف', 'الطلب', 'السبب', 'القيمة'].map((x, i) => h('th', { scope: 'col', class: i === 3 ? 't-end' : null }, x)))),
      h('tbody', null, R.voids.slice(0, 40).map(({ o, l }) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'الصنف' }, qtyTxt(l), l.void.prepared ? h('span', null, ' ', badge('هالك', 'bad')) : null),
        h('td', { 'data-l': 'الطلب' }, h('span', null, o.status === 'merged' ? `طلب ${noTxt(o.no)}` : orderLabel(o)), h('div', { class: 'sub' }, relWhen(l.void.at))),
        h('td', { 'data-l': 'السبب' }, l.void.reason, l.void.mgr ? h('div', { class: 'sub' }, `موافقة ${staffName(l.void.mgr)}`) : null),
        h('td', { 'data-l': 'القيمة', class: 'num t-end' }, money(l.unit * l.qty))))))) : empty(null, 'مفيش إلغاءات في الفترة دي', null));

  const discCard = h('section', { class: 'card', 'aria-labelledby': 'ds-h' }, cardHead('ds-h', 'الخصومات', h('b', { class: 'num' }, moneyP(R.disc))),
    R.discs.length ? h('ul', { class: 'list scroll-y' }, R.discs.slice().sort((a, b) => b.o.closed - a.o.closed).slice(0, 30).map(({ o, v }) => h('li', null,
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, `${orderLabel(o)}، ${o.disc.reason}`), h('div', { class: 'sub' }, `${o.disc.kind === 'pct' ? `${num(o.disc.v)}%` : 'مبلغ ثابت'}، ${relWhen(o.closed)}${o.disc.mgr ? `، موافقة ${staffName(o.disc.mgr)}` : ''}`)),
      h('b', { class: 'num' }, moneyP(v))))) : empty(null, 'مفيش خصومات في الفترة دي', null));

  page('reports', 'التقارير وتقفيل اليوم', one ? dayLabel(from) : `من ${fmtDate(from)} لـ ${fmtDate(to)}`,
    [seg('rp', PERIODS, ui.rep, (v) => { ui.rep = v; refreshKeepFocus(); }, 'الفترة'),
      h('button', { type: 'button', class: 'btn', onclick: () => printZ(from, to, R) }, icon(I.print), 'اطبع التقرير')],
    stats,
    h('div', { class: 'grid g-side-l mb' }, hourCard, methods),
    dayCard ? h('div', { class: 'mb' }, dayCard) : null,
    h('div', { class: 'grid g-side-l mb' }, itemsCard, h('div', { class: 'grid' }, catCard, recon)),
    h('div', { class: 'grid g2 mb' }, waiterCard, discCard),
    h('div', { class: 'mb' }, voidCard),
    closeCard(ui.rep === 'yday' ? from : today()));
}
function cashOn(day) { return sum(D().orders.flatMap((o) => o.pays).filter((p) => p.m === 'cash' && bizDay(p.at) === day), (p) => p.a); }
function closeCard(day) {
  const cash = cashOn(day);
  const flt = int(S().float, 0, 1e6);
  const exp = flt + cash;
  const closed = D().closes.filter((c) => c.day === day).sort((a, b) => b.at - a.at)[0];
  const openN = day === today() ? liveOrders().length : 0;
  const counted = field({ label: 'الكاش اللي في الدرج فعلا (جنيه)', name: 'cnt', type: 'number', attrs: { min: '0', max: '10000000', step: '1', inputmode: 'numeric' }, hint: 'بالجنيه الصحيح، من غير قروش' });
  const who = field({ label: 'مين قفّل', name: 'who', type: 'select', options: mgrs().concat(D().staff.filter((s) => s.role === 'cash' && s.active)).map((s) => [s.id, s.name]) });
  const cnote = field({ label: 'ملاحظة', name: 'cn', attrs: { maxlength: '80' } });
  const st = closed ? cashClose(closed.float, closed.cash, closed.counted) : null;
  const history = D().closes.slice().sort((a, b) => b.day.localeCompare(a.day)).slice(0, 7);
  return h('section', { class: 'card', 'aria-labelledby': 'cl-h' }, cardHead('cl-h', `تقفيل الخزنة، ${dayLabel(day)}`, null),
    h('div', { class: 'grid g2 card-pad' },
      h('div', null,
        h('div', { class: 'totals' },
          h('div', null, h('span', null, 'فكة أول اليوم'), h('span', { class: 'num' }, money(flt))),
          h('div', null, h('span', null, 'كاش دخل من الحسابات'), h('span', { class: 'num pos' }, money(cash))),
          h('div', { class: 'grand' }, h('span', null, 'المفروض يبقى في الدرج'), h('span', { class: 'num' }, money(exp)))),
        openN ? h('p', { class: 'notice warn mt' }, `لسه فيه ${pl(openN, ['طلب', 'طلبين', 'طلبات'])} مفتوحة. قفّل بعد آخر حساب عشان الرقم يبقى نهائي.`) : null,
        closed ? h('div', { class: ['notice', 'mt', st.state === 'ok' ? 'ok' : 'warn'] },
          h('p', null, `اتقفلت ${fmtTime(hhmm(closed.at))} بإيد ${staffName(closed.by)}: اتعد ${money(closed.counted)} والمفروض ${money(st.expected)}. `,
            h('b', null, st.state === 'ok' ? 'مظبوط' : st.state === 'over' ? `زيادة ${money(st.diff)}` : `عجز ${money(-st.diff)}`), closed.note ? `، ${closed.note}` : ''),
          closed.cash !== cash ? h('p', null, `من ساعتها دخل كاش تاني، والمفروض دلوقتي ${money(exp)}.`) : null,
          h('button', { type: 'button', class: 'btn btn-sm mt', onclick: async () => { if (await confirmBox('اعد الدرج تاني', 'التقفيل ده هيتلغي وتسجل عدّة جديدة.', { ok: 'الغي التقفيل' })) { D().closes = D().closes.filter((c) => c !== closed); save(); toast('التقفيل اتلغى'); } } }, 'اعد الدرج تاني'))
          : h('form', { class: 'form mt', novalidate: true, onsubmit: (e) => {
            e.preventDefault();
            const v = wholeField(counted, 0, 10000000);
            if (v === null) { counted.input.focus(); return; }
            const rec = { day, float: flt, cash: cashOn(day), counted: v, at: Date.now(), note: clip(cnote.input.value, 80), by: staffOf(who.input.value) ? who.input.value : (mgrs()[0] || D().staff[0] || { id: 's1' }).id };
            D().closes.push(rec);
            save();
            const r = cashClose(rec.float, rec.cash, rec.counted);
            toast(r.state === 'ok' ? 'الخزنة اتقفلت، مظبوطة' : r.state === 'over' ? `الخزنة اتقفلت، فيها زيادة ${money(r.diff)}` : `الخزنة اتقفلت، فيها عجز ${money(-r.diff)}`, r.state === 'ok' ? 'ok' : 'warn');
          } }, counted, who, cnote, h('button', { type: 'submit', class: 'btn btn-primary' }, 'قفّل الخزنة'))),
      h('div', null, h('span', { class: 'kick' }, 'آخر التقفيلات'), h('ul', { class: 'list compact' }, history.map((c) => {
        const r = cashClose(c.float, c.cash, c.counted);
        return h('li', null, h('span', { class: 'grow' }, dayLabel(c.day)), h('span', { class: 'num' }, money(c.counted)), badge(r.state === 'ok' ? 'مظبوط' : r.state === 'over' ? `+${num(r.diff)}` : `${num(r.diff)}`, r.state === 'ok' ? 'ok' : r.state === 'over' ? 'info' : 'bad'));
      })))));
}
function printZ(from, to, R) {
  const rows = (items) => h('table', null, h('tbody', null, items.map(([a, c]) => h('tr', null, h('td', null, a), h('td', { class: 'r' }, c)))));
  const day = from === to ? from : null;
  const cl = day ? D().closes.filter((c) => c.day === day).sort((a, b) => b.at - a.at)[0] : null;
  printDoc(h('div', { class: 'receipt' }, receiptHead(),
    h('p', { class: 'c' }, h('b', null, day ? `تقرير يوم ${fmtDate(day, { year: true })}` : `تقرير من ${fmtDate(from)} لـ ${fmtDate(to)}`)),
    rows([['الحسابات', num(R.count)], ['مبيعات الأصناف', moneyP(R.sub)], ['الخصومات', `- ${moneyP(R.disc)}`], ['الخدمة', moneyP(R.service)], ['التوصيل', moneyP(R.fee)], ['الضريبة', moneyP(R.vat)], ['التقريب', roundTxt(R.rounding)]]),
    h('p', { class: 'tot' }, `الإجمالي ${money(R.total / 100)}`),
    h('hr'), rows(PAY_KEYS.map((k) => [PAYM[k], money(R.methods.get(k))])),
    h('hr'), rows([...R.items.values()].sort((a, b) => b.v - a.v).slice(0, 8).map((x) => [`${num(x.qty)} × ${x.name}`, money(x.v)])),
    h('hr'), rows([['الإلغاءات', `${num(R.voids.length)} (${money(sum(R.voids, (v) => v.l.unit * v.l.qty))})`]]),
    cl ? rows([['الدرج المفروض', money(cl.float + cl.cash)], ['اتعد', money(cl.counted)], ['الفرق', money(cl.counted - cl.float - cl.cash)]]) : null,
    h('p', { class: 'c sm' }, 'نسخة تجريبية ببيانات وهمية')));
}

// ------------------------------------------------------------------ screen: settings, staff and data
function viewSettings() {
  const s = S();
  const fid = 'setf';
  const svcOn = h('input', { type: 'checkbox', id: 'svc-on', checked: s.serviceOn });
  const svc = field({ label: 'نسبة الخدمة %', name: 'svc', type: 'number', value: s.serviceRate, attrs: { min: '0', max: '25', step: '1', inputmode: 'numeric' }, hint: 'على الصالة بس، مش على التيك أواي والدليفري' });
  const vat = field({ label: 'ضريبة القيمة المضافة %', name: 'vat', type: 'number', value: s.vatRate, attrs: { min: '0', max: '30', step: '1', inputmode: 'numeric' }, hint: 'بتتحسب على المجموع بعد الخصم والخدمة والتوصيل' });
  const fee = field({ label: 'رسوم التوصيل (جنيه)', name: 'fee', type: 'number', value: s.deliveryFee, attrs: { min: '0', max: '200', step: '1', inputmode: 'numeric' } });
  const flt = field({ label: 'فكة الدرج أول اليوم (جنيه)', name: 'flt', type: 'number', value: s.float, attrs: { min: '0', max: '50000', step: '1', inputmode: 'numeric' } });
  const calcForm = h('form', { class: 'form cols', id: fid, novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const checks = [[svc, 0, 25], [vat, 0, 30], [fee, 0, 200], [flt, 0, 50000]];
    let bad = null;
    for (const [f, lo, hi] of checks) if (wholeField(f, lo, hi) === null) bad = bad || f.input;
    if (bad) { bad.focus(); return; }
    Object.assign(s, { serviceOn: svcOn.checked, serviceRate: int(svc.input.value, 0, 25), vatRate: int(vat.input.value, 0, 30), deliveryFee: int(fee.input.value, 0, 200), float: int(flt.input.value, 0, 50000) });
    save(); toast('الإعدادات اتحفظت');
  } }, h('label', { class: 'check wide', for: 'svc-on' }, svcOn, 'فيه خدمة على حسابات الصالة'), svc, vat, fee, flt,
  h('p', { class: 'mini wide' }, 'التعديل بيسري على الحسابات المفتوحة اللي لسه محدش دفع فيها. الحسابات اللي اتدفعت بتفضل بالنسب اللي اتقفلت بيها.'),
  h('div', { class: 'wide' }, h('button', { type: 'submit', class: 'btn btn-primary' }, 'احفظ الإعدادات')));

  const staffRows = D().staff.map((m) => {
    const busy = liveOrders().some((o) => o.waiter === m.id);
    return h('li', { class: !m.active ? 'is-off' : null }, h('span', { class: 'avatar' }, m.name.split(' ').slice(0, 2).map((w) => w[0]).join(' ')),
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, m.name), h('div', { class: 'sub' }, ROLES[m.role], busy ? '، فيه طلبات مفتوحة باسم الموظف ده' : '')),
      h('button', { type: 'button', class: ['btn btn-sm toggle', m.active && 'is-ok'], 'aria-pressed': String(m.active), 'data-fk': `st-${m.id}`, onclick: () => {
        if (m.active && busy) { toast('انقل الطلبات المفتوحة لويتر تاني الأول', 'warn'); return; }
        if (m.active && m.role === 'mgr' && mgrs().length <= 1) { toast('لازم يفضل مدير واحد على الأقل عشان الموافقات', 'warn'); return; }
        m.active = !m.active; save(); toast(m.active ? `${m.name}: رجع للقوايم` : `${m.name}: اتشال من القوايم`);
      } }, m.active ? 'شغال' : 'مش شغال'));
  });
  const nName = field({ label: 'الاسم', name: 'sn', attrs: { maxlength: '40', autocomplete: 'off' } });
  const nRole = field({ label: 'الدور', name: 'sr', type: 'select', value: 'waiter', options: Object.keys(ROLES).map((k) => [k, ROLES[k]]) });
  const staffForm = h('form', { class: 'form cols', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const nm = clip(nName.input.value, 40);
    const why = !realText(nm, 3) ? 'اكتب الاسم بالحروف' : D().staff.some((x) => x.name === nm) ? 'الاسم ده موجود' : D().staff.length >= 40 ? 'أقصى عدد 40' : '';
    setError(nName, why);
    if (why) { nName.input.focus(); return; }
    D().staff.push({ id: uid('s'), name: nm, role: has(ROLES, nRole.input.value) ? nRole.input.value : 'waiter', active: true });
    save(); toast(`${nm}: اتضاف للموظفين`);
  } }, nName, nRole, h('div', { class: 'wide' }, h('button', { type: 'submit', class: 'btn' }, icon(I.plus, 'ic-sm'), 'ضيف موظف')));

  const keep = field({ label: 'نمسح أرقام وعناوين العملاء بعد', name: 'kd', type: 'select', value: String(s.keepDays), options: KEEP_OPTIONS.map((d) => [String(d), `${num(d)} يوم`]) });
  keep.input.addEventListener('change', () => { s.keepDays = KEEP_OPTIONS.includes(Number(keep.input.value)) ? Number(keep.input.value) : 30; const n = purgeOld(); save(); toast(n ? `اتمسحت بيانات ${pl(n, ['حجز أو طلب', 'اتنين', 'حجوزات وطلبات'])} أقدم من المدة` : 'المدة اتغيرت'); });
  const ph = field({ label: 'رقم العميل اللي طالب نمسح بياناته', name: 'ep', type: 'tel', attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'off' } });
  const eraseForm = h('form', { class: 'form', novalidate: true, onsubmit: async (e) => {
    e.preventDefault();
    const p = normPhone(ph.input.value);
    setError(ph, p ? '' : 'اكتب رقم موبايل مصري صحيح');
    if (!p) { ph.input.focus(); return; }
    const rs = D().reservations.filter((x) => x.phone === p);
    const os = D().orders.filter((o) => o.cust && o.cust.phone === p);
    if (!rs.length && !os.length) { setError(ph, 'مفيش أي بيانات بالرقم ده'); return; }
    if (!(await confirmBox('مسح بيانات عميل', `هيتمسح الاسم والرقم والعنوان من ${pl(rs.length, ['حجز', 'حجزين', 'حجوزات'], 'صفر حجوزات')} و${pl(os.length, ['طلب', 'طلبين', 'طلبات'], 'صفر طلبات')}. المبالغ في التقارير هتفضل زي ما هي.`, { ok: 'امسح البيانات', danger: true }))) return;
    rs.forEach((x) => { x.name = 'اسم اتمسح'; x.phone = ''; x.note = ''; });
    os.forEach((o) => { anonymize(o); if (isBase(o) && !D().erased.includes(o.id)) D().erased.push(o.id); });
    save(); toast('بيانات العميل اتمسحت');
  } }, ph, h('button', { type: 'submit', class: 'btn btn-danger' }, icon(I.trash, 'ic-sm'), 'امسح بياناته'));

  page('settings', 'الإعدادات والبيانات', `${BIZ}، ${BIZ_SUB}، ${BIZ_AREA}`, null,
    h('div', { class: 'grid g2 mb' },
      h('section', { class: 'card', 'aria-labelledby': 'sc-h' }, cardHead('sc-h', 'الحساب والضريبة', null), h('div', { class: 'card-pad' }, calcForm)),
      h('section', { class: 'card', 'aria-labelledby': 'ss-h' }, cardHead('ss-h', 'الموظفين', h('span', { class: 'muted' }, 'الويتر والكاشير بيظهروا في الطلبات، والإدارة في الموافقات')), h('ul', { class: 'list' }, staffRows), h('div', { class: 'card-pad bt' }, staffForm))),
    h('section', { class: 'card', 'aria-labelledby': 'pv-h' }, cardHead('pv-h', 'بيانات العملاء والخصوصية', icon(I.shield)),
      h('div', { class: 'grid g2 card-pad' },
        h('div', { class: 'prose' },
          h('h3', null, 'بنحتفظ بإيه'), h('p', { class: 'muted' }, 'اسم ورقم صاحب الحجز، واسم ورقم وعنوان عميل الدليفري. مفيش أي بيانات تانية بتتسجل عن العملاء، ومفيش بيانات دفع: الكارت والإنستاباي بيتسجل نوعهم ومبلغهم بس.'),
          h('h3', null, 'ليه'), h('p', { class: 'muted' }, 'عشان نأكد الحجز ونوصل الطلب. الموظف لازم يعلّم إن العميل وافق قبل ما يحفظ رقمه.'),
          h('h3', null, 'لحد إمتى'), h('p', { class: 'muted' }, `الرقم والعنوان بيتمسحوا لوحدهم بعد ${num(s.keepDays)} يوم من الحجز أو الطلب، والمبالغ بتفضل في التقارير من غير اسم.`),
          h('h3', null, 'النسخة دي'), h('p', { class: 'muted' }, 'دي نسخة تجريبية. كل البيانات وهمية ومحفوظة في المتصفح ده بس، ومفيش حاجة بتتبعت لأي حد.')),
        h('div', { class: 'form' }, keep, h('hr', { class: 'sep-line' }), eraseForm))));
}

// ------------------------------------------------------------------ boot
const router = createRouter({
  today: viewToday, floor: viewFloor, order: viewOrder, bill: viewBill, kds: viewKds, res: viewRes, menu: viewMenu, reports: viewReports, settings: viewSettings,
}, 'today', { storeKey: STORE_KEY });
// Repaint the screen and put focus back on the same control (matched by data-fk, or radio name and value).
function refreshKeepFocus() {
  const a = document.activeElement;
  const key = a && a !== document.body ? { fk: a.getAttribute('data-fk'), name: a.name, value: a.value, radio: a.type === 'radio', inMain: !!(main && main.contains(a)) } : null;
  const y = window.scrollY;
  router.refresh();
  if (Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
  if (!key || document.querySelector('dialog.dlg[open]')) return;
  let el = key.fk ? document.querySelector(`[data-fk="${CSS.escape(key.fk)}"]`) : null;
  if (!el && key.radio && key.name) el = document.querySelector(`input[name="${CSS.escape(key.name)}"][value="${CSS.escape(String(key.value))}"]`);
  if (el && !el.disabled) {
    el.focus({ preventScroll: true });
    if (el.tagName === 'INPUT' && (el.type === 'search' || el.type === 'text')) { const n = el.value.length; try { el.setSelectionRange(n, n); } catch (e) { /* ignore */ } }
  } else if (key.inMain && main && document.contains(main)) main.focus({ preventScroll: true });
}
const typing = () => { const a = document.activeElement; return !!(a && main && main.contains(a) && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT') && a.type !== 'radio' && a.type !== 'checkbox' && a.type !== 'search'); };
store.onChange(() => {
  if (document.querySelector('dialog.dlg[open]')) return;
  refreshKeepFocus();
});
document.addEventListener('close', (e) => {
  if (e.target instanceof HTMLDialogElement && e.target.returnValue !== 'nav') {
    setTimeout(() => { if (!document.querySelector('dialog.dlg[open]')) refreshKeepFocus(); }, 0);
  }
}, true);
window.addEventListener('hashchange', () => { if (location.hash.startsWith('#/')) window.scrollTo(0, 0); });

// Live timers: minutes on screen move every 20 seconds; the floor and the dashboard redraw every minute.
function tick() {
  paintClock();
  const now = Date.now();
  for (const el of $$('[data-since]')) {
    const ts = Number(el.dataset.since);
    if (!okTs(ts)) continue;
    const f = el.dataset.fmt;
    if (f === 'age') { const s = kdsState(minsAgo(ts, now)); el.textContent = ageTxt(ts); el.className = `age age-${s}`; } else if (f === 'tk') {
      const m = minsAgo(ts, now);
      const s = kdsState(m);
      el.classList.remove('tk-ok', 'tk-warn', 'tk-late'); el.classList.add(`tk-${s}`);
      const mm = el.querySelector('.tk-min'); if (mm) mm.textContent = `${num(m)} د`;
      const lb = el.querySelector('.tk-lbl'); if (lb) lb.textContent = KDS_L[s];
    } else el.textContent = fmtSince(ts, f);
  }
}
let minuteMark = Math.floor(Date.now() / MIN);
setInterval(() => {
  tick();
  const m = Math.floor(Date.now() / MIN);
  if (m !== minuteMark) {
    minuteMark = m;
    const r = router.current && router.current.name;
    if ((r === 'floor' || r === 'today' || r === 'kds') && !document.querySelector('dialog.dlg[open]') && !typing()) refreshKeepFocus();
  }
}, 20000);

if (purgeOld()) store.save();
router.start();
if (!store.persistent) toast('المتصفح مش سامح بالحفظ، التعديلات هتفضل لحد ما تقفل الصفحة بس.', 'warn');
// Screenshot mode for the portfolio preview images (?shot=1&y=N): no fixed bars, page scrolled to y.
if (/[?&]shot=1\b/.test(location.search)) {
  document.documentElement.classList.add('shot');
  const y = Number((/[?&]y=(\d{1,5})\b/.exec(location.search) || [])[1] || 0);
  setTimeout(() => { window.scrollTo(0, y); document.title = `H=${document.documentElement.scrollHeight} Y=${Math.round(window.scrollY)}`; }, 600);
}
