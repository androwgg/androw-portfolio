import {
  $, h, mount, svg, icon, num, money, fmtDate, fmtTime, toDate, iso, addDays, today, daysBetween,
  latinDigits, normPhone, fmtPhone, matches, uid, sum, initials, rng, dayName, plural, createStore, createRouter, toast, openDialog,
  confirmBox, field, setError, badge, empty, seg, demoBanner, debounce, cleanText,
} from './core.js?v=20261220z';
import { I, MARK, STACK } from './art.js?v=20261220z';

// ------------------------------------------------------------------ reference data
// Every name, phone number, address and record here is invented for the demo.
// Lookup tables have no prototype, so a key read from storage such as "__proto__" finds nothing.
const STORE_KEY = 'raghwa-laundry-demo';
const VERSION = 2; // 2: seed times on quarter hours inside opening hours
const BIZ = 'مغسلة رغوة';
const BIZ_SUB = 'غسيل وكي ودراي كلين';
const MIN = 60000;
const HOUR = 3600000;
const TS_MAX = 4e12;
const table = (o) => Object.freeze(Object.assign(Object.create(null), o));
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const toMin = (t) => { const m = /^(\d{2}):(\d{2})$/.exec(String(t || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const at = (dateIso, t) => { const d = toDate(dateIso); const m = toMin(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60).getTime(); };
const isTime = (t) => { if (typeof t !== 'string') return false; const m = toMin(t); return Number.isFinite(m) && m >= 0 && m < 1440; };
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toDate(s).getTime());
const okTs = (n) => Number.isFinite(n) && n > 0 && n < TS_MAX;
const int = (v, lo = 0, hi = 1e7) => { const n = Math.round(Number(latinDigits(v))); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };

const SVCS = table({ w: 'غسيل بس', wi: 'غسيل وكي', i: 'كي بس', dc: 'دراي كلين' });
const NEEDS_WASH = table({ w: true, wi: true, dc: true, i: false });
const NEEDS_IRON = table({ w: false, wi: true, dc: true, i: true });
// Price per piece (or per metre) in EGP for each service the laundry offers on that item.
const ITEMS = [
  { k: 'shirt', l: 'قميص', p: { wi: 25, i: 10, dc: 45 } },
  { k: 'pants', l: 'بنطلون', p: { wi: 25, i: 10, dc: 45 } },
  { k: 'tshirt', l: 'تيشيرت', p: { wi: 18, i: 8 } },
  { k: 'galabeya', l: 'جلابية', p: { wi: 30, i: 15, dc: 55 } },
  { k: 'suit', l: 'بدلة قطعتين', p: { i: 35, dc: 120 } },
  { k: 'jacket', l: 'جاكيت أو بالطو', p: { i: 25, dc: 90 } },
  { k: 'dress', l: 'فستان', p: { wi: 40, i: 20, dc: 90 } },
  { k: 'soiree', l: 'فستان سواريه', p: { i: 60, dc: 220 } },
  { k: 'scarf', l: 'طرحة أو إيشارب', p: { wi: 15, i: 7, dc: 30 } },
  { k: 'sheet', l: 'ملاية سرير', p: { w: 22, wi: 30, i: 15 } },
  { k: 'blanket', l: 'بطانية', p: { w: 150 } },
  { k: 'quilt', l: 'لحاف', p: { w: 200 } },
  { k: 'curtain', l: 'ستارة (بالمتر)', p: { w: 40, wi: 50 } },
  { k: 'carpet', l: 'سجادة (بالمتر المربع)', p: { w: 60 } },
];
const ITEM = table(Object.fromEntries(ITEMS.map((x) => [x.k, x])));
const priceOf = (k, s) => (has(ITEM, k) && has(ITEM[k].p, s) ? ITEM[k].p[s] : 0);
const firstSvc = (k) => (has(ITEM, k) ? Object.keys(ITEM[k].p)[0] : 'wi');

const STAGES = [
  { k: 'recv', l: 'استلمنا', fwd: 'دخّل الغسيل' },
  { k: 'wash', l: 'غسيل وتنشيف', fwd: 'حوّل للكي' },
  { k: 'iron', l: 'كي وتطبيق', fwd: 'جاهز للتسليم' },
  { k: 'ready', l: 'جاهز', fwd: 'سلّم للعميل' },
  { k: 'out', l: 'اتسلم', fwd: '' },
];
const SIDX = table(Object.fromEntries(STAGES.map((s, i) => [s.k, i])));
const STAGE = table(Object.fromEntries(STAGES.map((s) => [s.k, s])));

const ROLES = table({ mgr: 'مدير المحل', desk: 'استقبال وكاشير', wash: 'غسيل', iron: 'مكوجي', driver: 'مندوب توصيل' });
const ROLE_COLOR = table({ mgr: '#5b6b7c', desk: '#2f6f9a', wash: '#2a7f8f', iron: '#9a6a2f', driver: '#4d7a45' });
const TPLS = ['am', 'pm', 'full'];
const TPL_L = table({ am: 'صباحي', pm: 'مسائي', full: 'يوم كامل' });
const KINDS = table({ pickup: 'استلام من البيت', delivery: 'توصيل للبيت', dropoff: 'ميعاد في المحل' });
const KIND_S = table({ pickup: 'استلام', delivery: 'توصيل', dropoff: 'في المحل' });
const PAY = ['كاش', 'فودافون كاش', 'إنستاباي'];
const EXP_CATS = ['منظفات ومسحوق', 'كهربا', 'مية', 'بنزين التوصيل', 'إيجار', 'صيانة مكن', 'أكياس وشماعات', 'تانية'];
const AREAS = ['وسط البلد', 'حي الجامعة', 'الكورنيش', 'حي المحطة', 'المنطقة الجديدة', 'الحي السكني', 'شارع المدارس'];
const WEEK = [6, 0, 1, 2, 3, 4, 5]; // Saturday first, like most Egyptian shops
const WASH_RATE = 20; // pieces an hour for each washer on shift
const IRON_RATE = 12; // pieces an hour for each ironer on shift

const FIRST_M = ['محمد', 'أحمد', 'محمود', 'مصطفى', 'كريم', 'عمرو', 'شريف', 'طارق', 'مينا', 'بيشوي', 'جورج', 'وائل', 'ياسر', 'إسلام', 'حسام', 'تامر', 'أيمن', 'خالد'];
const FIRST_F = ['منى', 'نهى', 'دينا', 'ريهام', 'سارة', 'مريم', 'هبة', 'إيمان', 'مارينا', 'ياسمين', 'نيرمين', 'شيماء'];
const LAST = ['عبد العزيز', 'السيد', 'فهمي', 'حنا', 'إبراهيم', 'جرجس', 'منصور', 'رمضان', 'نبيل', 'شحاتة', 'لطفي', 'عزت', 'زكي', 'سليمان', 'يوسف', 'بدوي'];

// ------------------------------------------------------------------ seed
function seed() {
  const r = rng(41);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const now = Date.now();
  const settings = {
    // index = JS weekday (0 Sunday). Friday opens late.
    hours: [['09:00', '22:00'], ['09:00', '22:00'], ['09:00', '22:00'], ['09:00', '22:00'], ['09:00', '22:00'], ['14:00', '22:00'], ['09:00', '22:00']],
    tpl: { am: ['08:30', '16:30'], pm: ['14:00', '22:00'], full: ['09:00', '21:00'] },
    slotMin: 60, dropCap: 4, deliveryFee: 20, urgentPct: 50, float: 500,
  };
  const staff = [
    { id: 's1', name: 'نادر سمير', role: 'mgr', phone: '01000000101', wage: 500 },
    { id: 's2', name: 'مريم عادل', role: 'desk', phone: '01000000102', wage: 300 },
    { id: 's3', name: 'هاني رأفت', role: 'desk', phone: '01000000103', wage: 300 },
    { id: 's4', name: 'صابر عبد الله', role: 'wash', phone: '01000000104', wage: 280 },
    { id: 's5', name: 'فادي ميلاد', role: 'wash', phone: '01000000105', wage: 280 },
    { id: 's6', name: 'رجب حسين', role: 'iron', phone: '01000000106', wage: 300 },
    { id: 's7', name: 'مينا وجيه', role: 'iron', phone: '01000000107', wage: 300 },
    { id: 's8', name: 'أحمد شعبان', role: 'driver', phone: '01000000108', wage: 280 },
    { id: 's9', name: 'كيرلس نبيل', role: 'driver', phone: '01000000109', wage: 280 },
  ];
  // Weekly roster: each person has one day off. Morning and evening teams overlap from 2 to 4:30.
  const plan = { s1: ['full', 5], s2: ['am', 1], s3: ['pm', 3], s4: ['am', 2], s5: ['pm', 4], s6: ['am', 3], s7: ['pm', 1], s8: ['am', 4], s9: ['pm', 2] };
  const shifts = {};
  for (const [id, [tpl, off]] of Object.entries(plan)) {
    for (let d = 0; d < 7; d++) if (d !== off) shifts[`${id}:${d}`] = d === 5 && tpl === 'am' ? 'pm' : tpl;
  }

  const customers = [];
  for (let i = 0; i < 28; i++) {
    const female = r() < 0.45;
    const name = `${pick(female ? FIRST_F : FIRST_M)} ${pick(LAST)}`;
    customers.push({ id: 'c' + (i + 1), name, phone: '0100000' + String(2000 + i * 37).slice(0, 4), area: pick(AREAS), addr: `عمارة ${1 + Math.floor(r() * 40)}، الدور ${1 + Math.floor(r() * 8)}`, since: iso(addDays(new Date(), -40 - Math.floor(r() * 200))) });
  }

  const hoursOf = (ms) => { const d = new Date(ms); const hr = settings.hours[d.getDay()]; return hr; };
  const randIn = (dateObj) => { const hr = settings.hours[dateObj.getDay()]; const a = toMin(hr[0]) + 20; const b = toMin(hr[1]) - 60; const m = a + Math.floor(r() * (b - a)); return at(iso(dateObj), fromMin(m - (m % 5))); };
  // Seed times land on quarter hours inside opening hours, like real shop times.
  const snap = (ms) => {
    const q = 15 * MIN;
    let t = Math.round(ms / q) * q;
    const d = new Date(t);
    const hr = settings.hours[d.getDay()];
    if (!hr) return t;
    const m = d.getHours() * 60 + d.getMinutes();
    if (m < toMin(hr[0]) + 30) t = at(iso(d), fromMin(toMin(hr[0]) + 60));
    else if (m > toMin(hr[1]) - 30) t = at(iso(d), fromMin(toMin(hr[1]) - 60));
    return t;
  };
  const makeItems = () => {
    const n = 1 + Math.floor(r() * 3);
    const out = [];
    const pool = r() < 0.15 ? ['blanket', 'quilt', 'carpet', 'curtain'] : ['shirt', 'pants', 'tshirt', 'galabeya', 'suit', 'jacket', 'dress', 'scarf', 'sheet', 'soiree'];
    for (let i = 0; i < n; i++) {
      const k = pick(pool);
      if (out.some((x) => x.k === k)) continue;
      const svcs = Object.keys(ITEM[k].p);
      const s = svcs.length > 1 && r() < 0.65 ? svcs[0] : pick(svcs);
      const big = ['blanket', 'quilt'].includes(k);
      out.push({ k, s, q: big ? 1 + Math.floor(r() * 2) : k === 'carpet' || k === 'curtain' ? 3 + Math.floor(r() * 6) : 1 + Math.floor(r() * 6) });
    }
    return out;
  };
  const orders = [];
  let no = 1001;
  const total = (o) => { const st = sum(o.items, (x) => priceOf(x.k, x.s) * x.q); return st + (o.urgent ? Math.round(st * settings.urgentPct / 100) : 0) + (o.delivery ? settings.deliveryFee : 0) - (o.disc || 0); };
  // Finished orders over the last 30 days.
  for (let d = 30; d >= 1; d--) {
    const day = addDays(new Date(), -d);
    if (!hoursOf(day.getTime())) continue;
    const n = 3 + Math.floor(r() * 4);
    for (let j = 0; j < n; j++) {
      const c = pick(customers);
      const created = randIn(day);
      const urgent = r() < 0.12;
      const o = { id: uid('o'), no: no++, cust: c.id, items: makeItems(), created, urgent, delivery: r() < 0.35, disc: r() < 0.1 ? 10 : 0, note: '', stage: 'out', pays: [], log: [] };
      o.due = snap(created + (urgent ? 4 : 24 + Math.floor(r() * 24)) * HOUR);
      const outAt = o.due + Math.floor(r() * 6) * HOUR;
      const t = total(o);
      const method = r() < 0.62 ? 'كاش' : r() < 0.6 ? 'فودافون كاش' : 'إنستاباي';
      if (r() < 0.4) { const dep = Math.min(t, 50 + Math.floor(r() * 4) * 25); o.pays.push({ a: dep, m: 'كاش', at: created }); if (r() < 0.93) o.pays.push({ a: t - dep, m: method, at: Math.min(outAt, now - HOUR) }); } else if (r() < 0.94) o.pays.push({ a: t, m: method, at: Math.min(outAt, now - HOUR) });
      o.log = STAGES.map((s, i) => ({ s: s.k, at: Math.min(created + ((outAt - created) * i) / 4, now - HOUR) }));
      orders.push(o);
    }
  }
  // Orders in the shop now.
  const live = [['recv', 0.5], ['recv', 1], ['wash', 3], ['wash', 5], ['wash', 20], ['iron', 6], ['iron', 22], ['iron', 26], ['ready', 24], ['ready', 28], ['ready', 50], ['recv', 2]];
  live.forEach(([st, ago], i) => {
    const c = customers[(i * 5 + 3) % customers.length];
    const created = Math.min(now - 10 * MIN, Math.round((now - ago * HOUR) / (15 * MIN)) * 15 * MIN);
    const urgent = i === 2 || i === 11;
    const o = { id: uid('o'), no: no++, cust: c.id, items: makeItems(), created, urgent, delivery: i % 3 === 0, disc: 0, note: i === 4 ? 'بقعة زيت على كم القميص الأبيض' : '', stage: st, pays: [], log: [] };
    o.due = snap(created + (urgent ? 4 : 28) * HOUR);
    if (i === 10) o.due = snap(now - 26 * HOUR); // ready since yesterday, customer hasn't come
    if (i === 7) o.due = Math.ceil((now + 1.5 * HOUR) / (15 * MIN)) * 15 * MIN; // close to due
    const t = total(o);
    if (i % 2 === 0) o.pays.push({ a: Math.min(t, 50), m: 'كاش', at: created });
    if (st === 'ready' && i === 9) o.pays = [{ a: t, m: 'فودافون كاش', at: created }];
    o.log = STAGES.slice(0, SIDX[st] + 1).map((s, k) => ({ s: s.k, at: created + k * Math.min(ago, 20) * HOUR / 4 }));
    orders.push(o);
  });

  // Bookings: past done, today mixed, next days some, plus two online requests waiting for confirmation.
  const bookings = [];
  const driverAt = (dateObj, t) => { let n = 0; for (const s of staff) { if (s.role !== 'driver') continue; const tp = shifts[`${s.id}:${dateObj.getDay()}`]; if (!tp) continue; const [a, b] = settings.tpl[tp]; if (toMin(t) >= toMin(a) && toMin(t) + 60 <= toMin(b)) n++; } return n; };
  for (let d = -6; d <= 6; d++) {
    const day = addDays(new Date(), d);
    const hr = settings.hours[day.getDay()];
    if (!hr) continue;
    const slots = [];
    for (let m = toMin(hr[0]); m + 60 <= toMin(hr[1]); m += 60) slots.push(fromMin(m));
    const n = d < 0 ? 4 : d === 0 ? 6 : 2 + Math.floor(r() * 2);
    const used = {};
    for (let j = 0; j < n; j++) {
      const t = pick(slots);
      const kind = r() < 0.45 ? 'pickup' : r() < 0.6 ? 'delivery' : 'dropoff';
      const cap = kind === 'dropoff' ? settings.dropCap : driverAt(day, t);
      const key = `${t}:${kind === 'dropoff' ? 'd' : 'v'}`;
      if ((used[key] || 0) >= cap) continue;
      used[key] = (used[key] || 0) + 1;
      const c = pick(customers);
      const slotTs = at(iso(day), t);
      bookings.push({ id: uid('b'), kind, date: iso(day), time: t, cust: c.id, area: c.area, addr: c.addr, note: '', src: r() < 0.3 ? 'online' : 'desk', status: slotTs < now - HOUR ? 'done' : 'confirmed', orderId: null, created: Math.min(now, slotTs - 26 * HOUR) });
    }
  }
  const tmr = iso(addDays(new Date(), 1));
  const tHr = settings.hours[toDate(tmr).getDay()];
  if (tHr) {
    const c1 = customers[6]; const c2 = customers[11];
    const t1 = fromMin(toMin(tHr[0]) + 120); const t2 = fromMin(toMin(tHr[0]) + 240);
    bookings.push({ id: uid('b'), kind: 'pickup', date: tmr, time: t1, cust: c1.id, area: c1.area, addr: c1.addr, note: 'بطانيتين ولحاف', src: 'online', status: 'new', orderId: null, created: now - 40 * MIN });
    bookings.push({ id: uid('b'), kind: 'dropoff', date: tmr, time: t2, cust: c2.id, area: c2.area, addr: '', note: 'بدلة فرح محتاجها الخميس', src: 'online', status: 'new', orderId: null, created: now - 15 * MIN });
  }
  // Link each ready delivery order to a delivery booking today when a driver is free.
  const tdy = new Date();
  if (settings.hours[tdy.getDay()]) {
    const rd = orders.filter((o) => o.stage === 'ready' && o.delivery);
    rd.forEach((o, i) => {
      const t = fromMin(Math.max(toMin(settings.hours[tdy.getDay()][1]) - 120 - i * 60, toMin(settings.hours[tdy.getDay()][0])));
      const c = customers.find((x) => x.id === o.cust);
      if (driverAt(tdy, t) > bookings.filter((b) => b.date === iso(tdy) && b.time === t && b.kind !== 'dropoff' && b.status !== 'cancel').length) {
        bookings.push({ id: uid('b'), kind: 'delivery', date: iso(tdy), time: t, cust: o.cust, area: c.area, addr: c.addr, note: '', src: 'desk', status: 'confirmed', orderId: o.id, created: now - 2 * HOUR });
      }
    });
  }

  // Attendance for the past 7 days and this morning.
  const attendance = [];
  for (let d = -7; d <= 0; d++) {
    const day = addDays(new Date(), d);
    for (const s of staff) {
      const tp = shifts[`${s.id}:${day.getDay()}`];
      if (!tp) continue;
      const [a, b] = settings.tpl[tp];
      const start = at(iso(day), a);
      if (start > now) continue;
      const late = r() < 0.15 ? 20 + Math.floor(r() * 25) : Math.floor(r() * 10) - 5;
      const inn = start + late * MIN;
      if (inn > now) continue;
      const endTs = at(iso(day), b);
      const out = d === 0 && endTs > now ? null : endTs + Math.floor(r() * 15) * MIN;
      if (d < 0 && r() < 0.04) continue; // a missed day
      attendance.push({ id: uid('a'), staff: s.id, date: iso(day), in: inn, out, wage: s.wage });
    }
  }

  const expenses = [];
  const ex = (d, cat, a, m = 'كاش', note = '') => expenses.push({ id: uid('e'), date: iso(addDays(new Date(), -d)), cat, a, m, note });
  for (let d = 29; d >= 0; d--) {
    if (d % 5 === 2) ex(d, 'منظفات ومسحوق', 850 + Math.floor(r() * 4) * 50, 'كاش', 'مسحوق ومنعم وكلور');
    if (d % 2 === 0) ex(d, 'بنزين التوصيل', 150 + Math.floor(r() * 3) * 25);
    if (d % 7 === 3) ex(d, 'أكياس وشماعات', 350, 'كاش', 'أكياس تغليف وشماعات');
  }
  ex(26, 'إيجار', 6000, 'إنستاباي', 'إيجار الشهر');
  ex(20, 'كهربا', 4200, 'فودافون كاش', 'فاتورة الشهر اللي فات');
  ex(19, 'مية', 650);
  ex(11, 'صيانة مكن', 1200, 'كاش', 'تغيير سير الغسالة الكبيرة');

  return { settings, staff, shifts, customers, orders, bookings, attendance, expenses, closes: [], nextNo: no, nextBk: 2201 };
}

function validate(d) {
  const arrs = ['staff', 'customers', 'orders', 'bookings', 'attendance', 'expenses', 'closes'];
  if (!arrs.every((k) => Array.isArray(d[k]))) return false;
  if (!d.settings || !Array.isArray(d.settings.hours) || d.settings.hours.length !== 7 || !d.settings.tpl) return false;
  if (!d.shifts || typeof d.shifts !== 'object') return false;
  if (!d.settings.hours.every((x) => x === null || (Array.isArray(x) && isTime(x[0]) && isTime(x[1])))) return false;
  if (!TPLS.every((k) => Array.isArray(d.settings.tpl[k]) && isTime(d.settings.tpl[k][0]) && isTime(d.settings.tpl[k][1]))) return false;
  if (!d.orders.every((o) => o && typeof o.id === 'string' && has(STAGE, o.stage) && Array.isArray(o.items) && Array.isArray(o.pays) && okTs(o.created) && okTs(o.due))) return false;
  if (!d.bookings.every((b) => b && typeof b.id === 'string' && has(KINDS, b.kind) && isDate(b.date) && isTime(b.time))) return false;
  if (!d.attendance.every((a) => a && typeof a.staff === 'string' && isDate(a.date) && okTs(a.in) && (a.out === null || okTs(a.out)))) return false;
  const str = (x) => typeof x === 'string';
  const fin = (x) => typeof x === 'number' && Number.isFinite(x);
  if (!d.customers.every((c) => c && str(c.id) && str(c.name) && str(c.phone))) return false;
  if (!d.staff.every((x) => x && str(x.id) && str(x.name) && str(x.role) && fin(x.wage))) return false;
  if (!d.orders.every((o) => Array.isArray(o.log) && o.log.every((l) => l && str(l.s) && fin(l.at)) && fin(o.no) && str(o.cust)
    && o.items.every((x) => x && str(x.k) && str(x.s) && fin(x.q)) && o.pays.every((p) => p && fin(p.a) && str(p.m) && fin(p.at)))) return false;
  if (!d.bookings.every((b) => str(b.cust) && str(b.status))) return false;
  if (!d.expenses.every((e) => e && str(e.id) && isDate(e.date) && fin(e.a) && str(e.cat) && str(e.m))) return false;
  if (!d.closes.every((c) => c && isDate(c.date) && fin(c.expected) && fin(c.counted) && fin(c.at))) return false;
  const st = d.settings;
  if (![30, 60].includes(st.slotMin) || ![st.dropCap, st.deliveryFee, st.urgentPct].every(fin) || (st.float !== undefined && !fin(st.float))) return false;
  return true;
}

const store = createStore(STORE_KEY, VERSION, seed, validate);
const D = () => store.data;

// ------------------------------------------------------------------ domain helpers
const cust = (id) => D().customers.find((c) => c.id === id) || { id: '', name: 'عميل محذوف', phone: '', area: '', addr: '' };
const person = (id) => D().staff.find((s) => s.id === id);
const order = (id) => D().orders.find((o) => o.id === id);
const subTotal = (o) => sum(o.items, (x) => priceOf(x.k, x.s) * int(x.q, 0, 999));
const urgentAmt = (o) => (o.urgent ? Math.round(subTotal(o) * (D().settings.urgentPct || 0) / 100) : 0);
const feeAmt = (o) => (o.delivery ? int(D().settings.deliveryFee, 0, 1000) : 0);
const totalOf = (o) => Math.max(0, subTotal(o) + urgentAmt(o) + feeAmt(o) - int(o.disc, 0, 1e6));
const paidOf = (o) => sum(o.pays, (p) => int(p.a, 0, 1e7));
const dueOf = (o) => Math.max(0, totalOf(o) - paidOf(o));
const pieces = (o) => sum(o.items, (x) => int(x.q, 0, 999));
const active = () => D().orders.filter((o) => o.stage !== 'out');
const isLate = (o) => o.stage !== 'out' && o.stage !== 'ready' && o.due < Date.now();
// Arabic counts where the bare singular would read as just a noun: 1 -> 'قطعة واحدة'.
const ONE = table({ 'قطعة': 'قطعة واحدة', 'طلب': 'طلب واحد', 'بند': 'بند واحد', 'ميعاد': 'ميعاد واحد', 'دقيقة': 'دقيقة واحدة' });
const pl = (n, forms, zero) => (Math.round(Number(n) || 0) === 1 && has(ONE, forms[0]) ? ONE[forms[0]] : plural(n, forms, zero));
const cnt = (n, one, two, many, single, zero) => { const k = Math.abs(Math.round(Number(n) || 0)); return k === 0 && zero ? zero : k === 1 ? one : k === 2 ? two : k <= 10 ? `${num(k)} ${many}` : `${num(k)} ${single}`; };
const orderNo = (o) => `طلب ${int(o.no, 0, 1e9)}`;

function nextStage(o) {
  const needWash = o.items.some((x) => NEEDS_WASH[x.s]);
  const needIron = o.items.some((x) => NEEDS_IRON[x.s]);
  const i = SIDX[o.stage];
  for (let j = i + 1; j < STAGES.length; j++) {
    const k = STAGES[j].k;
    if (k === 'wash' && !needWash) continue;
    if (k === 'iron' && !needIron) continue;
    return k;
  }
  return null;
}
function prevStage(o) {
  if (o.stage === 'out') return null;
  const needWash = o.items.some((x) => NEEDS_WASH[x.s]);
  const needIron = o.items.some((x) => NEEDS_IRON[x.s]);
  for (let j = SIDX[o.stage] - 1; j >= 0; j--) {
    const k = STAGES[j].k;
    if (k === 'wash' && !needWash) continue;
    if (k === 'iron' && !needIron) continue;
    return k;
  }
  return null;
}

// ---------- opening hours and shifts
const stepMin = () => (D().settings.slotMin === 30 ? 30 : 60);
const hoursOn = (dateIso) => { const x = D().settings.hours[toDate(dateIso).getDay()]; return x && toMin(x[0]) < toMin(x[1]) ? x : null; };
function openState(ms = Date.now()) {
  const d = iso(new Date(ms));
  const hr = hoursOn(d);
  const m = toMin(hhmm(ms));
  if (hr && m >= toMin(hr[0]) && m < toMin(hr[1])) return { open: true, until: hr[1] };
  for (let i = 0; i < 8; i++) {
    const day = iso(addDays(new Date(ms), i));
    const h2 = hoursOn(day);
    if (!h2) continue;
    if (i === 0 && m >= toMin(h2[0])) continue;
    return { open: false, next: at(day, h2[0]) };
  }
  return { open: false, next: null };
}
// Adds working hours on top of a moment, skipping closed time (night, days off).
function addWorkHours(fromMs, hrs) {
  let left = hrs * 60;
  let cur = fromMs;
  for (let i = 0; i < 21 && left > 0; i++) {
    const day = iso(addDays(new Date(fromMs), i));
    const hr = hoursOn(day);
    if (!hr) continue;
    const a = Math.max(at(day, hr[0]), i === 0 ? cur : 0);
    const b = at(day, hr[1]);
    if (a >= b) continue;
    const avail = (b - a) / MIN;
    if (avail >= left) return a + left * MIN;
    left -= avail;
    cur = b;
  }
  return cur;
}
const tplOf = (staffId, dateIso) => { const k = D().shifts[`${staffId}:${toDate(dateIso).getDay()}`]; return TPLS.includes(k) ? k : null; };
const tplTimes = (k) => D().settings.tpl[k];
function onShiftAt(s, ms) {
  const d = iso(new Date(ms));
  const k = tplOf(s.id, d);
  if (!k) return false;
  const [a, b] = tplTimes(k);
  const m = toMin(hhmm(ms));
  return m >= toMin(a) && m < toMin(b);
}
const scheduledOn = (dateIso, role) => (hoursOn(dateIso) ? D().staff.filter((s) => (!role || s.role === role) && tplOf(s.id, dateIso)) : []);
function driversFor(dateIso, t) {
  const slot = stepMin();
  return D().staff.filter((s) => {
    if (s.role !== 'driver') return false;
    const k = tplOf(s.id, dateIso);
    if (!k) return false;
    const [a, b] = tplTimes(k);
    return toMin(t) >= toMin(a) && toMin(t) + slot <= toMin(b);
  }).length;
}
function slotsOn(dateIso) {
  const hr = hoursOn(dateIso);
  if (!hr) return [];
  const step = stepMin();
  const out = [];
  for (let m = toMin(hr[0]); m + step <= toMin(hr[1]); m += step) out.push(fromMin(m));
  return out;
}
const liveBookings = (dateIso, t) => D().bookings.filter((b) => b.date === dateIso && (t === undefined || b.time === t) && b.status !== 'cancel');
function capInfo(kind, dateIso, t, ignoreId) {
  const list = liveBookings(dateIso, t).filter((b) => b.id !== ignoreId);
  if (kind === 'dropoff') { const used = list.filter((b) => b.kind === 'dropoff').length; return { used, cap: int(D().settings.dropCap, 0, 50) }; }
  const used = list.filter((b) => b.kind !== 'dropoff').length;
  return { used, cap: driversFor(dateIso, t) };
}
const hasRoom = (kind, dateIso, t, ignoreId) => { const c = capInfo(kind, dateIso, t, ignoreId); return c.used < c.cap; };

// ---------- wait time
function workload() {
  let wash = 0; let iron = 0;
  for (const o of active()) {
    const i = SIDX[o.stage];
    for (const x of o.items) {
      const q = int(x.q, 0, 999);
      if (NEEDS_WASH[x.s] && i <= SIDX.wash) wash += q;
      if (NEEDS_IRON[x.s] && i <= SIDX.iron) iron += q;
    }
  }
  // The crew that will do the work: today's if the shop is still open today, otherwise the next open day's.
  const st = openState();
  const d = st.open ? today() : st.next ? iso(new Date(st.next)) : today();
  const washers = scheduledOn(d, 'wash').length;
  const ironers = scheduledOn(d, 'iron').length;
  const hrs = Math.max(wash / (Math.max(1, washers) * WASH_RATE), iron / (Math.max(1, ironers) * IRON_RATE));
  return { wash, iron, washers, ironers, hrs, crewDay: d };
}
function etaFor(urgent) {
  const w = workload();
  const base = Date.now();
  const hrs = urgent ? 2 : Math.max(3, Math.ceil((w.hrs + 1.5) * 2) / 2);
  const raw = addWorkHours(base, hrs);
  const q = 15 * MIN;
  return { ts: Math.ceil(raw / q) * q, hrs, w };
}
function relWhen(ms) {
  const n = daysBetween(today(), iso(new Date(ms)));
  const t = fmtTime(hhmm(ms));
  if (n === 0) return `النهارده ${t}`;
  if (n === 1) return `بكرة ${t}`;
  if (n === -1) return `امبارح ${t}`;
  return `${dayName(new Date(ms))} ${fmtDate(new Date(ms))}، ${t}`;
}

// ---------- attendance
const attFor = (staffId, dateIso) => D().attendance.find((a) => a.staff === staffId && a.date === dateIso);
function lateBy(a) {
  const k = tplOf(a.staff, a.date);
  if (!k) return 0;
  return Math.max(0, Math.round((a.in - at(a.date, tplTimes(k)[0])) / MIN));
}
function wagesBetween(fromIso, toIso) {
  let t = 0;
  for (const a of D().attendance) {
    if (a.date < fromIso || a.date > toIso) continue;
    const s = person(a.staff);
    t += int(Number.isFinite(a.wage) ? a.wage : s ? s.wage : 0, 0, 1e5);
  }
  return t;
}

// ------------------------------------------------------------------ shell
const app = $('#app');
const NAV = [
  ['today', 'لوحة النهارده', 'النهارده', I.today],
  ['orders', 'الطلبات', 'الطلبات', I.orders],
  ['book', 'المواعيد والحجز', 'المواعيد', I.book],
  ['customers', 'العملاء', 'العملاء', I.people],
  ['team', 'الموظفين والحضور', 'الفريق', I.staff],
  ['time', 'ساعات العمل والشيفتات', 'الوقت', I.clock],
  ['money', 'الحسابات', 'الحسابات', I.money],
];
const TABS = ['today', 'orders', 'book', 'team', 'time', 'money'];
let main;
let topTitle;
let openPill;

function shell(route) {
  const navLinks = (list, cls) => list.map(([k, l, s, ic]) => h('a', { href: `#/${k}`, class: cls, 'aria-current': k === route ? 'page' : null }, icon(ic), cls === 'tab' ? s : l));
  const brand = h('a', { class: 'brand', href: '#/today' }, h('span', { class: 'brand-mark' }, svg(MARK)), h('span', { class: 'brand-name' }, BIZ, h('span', { class: 'brand-sub' }, BIZ_SUB)));
  main = h('main', { id: 'main', class: 'content', tabindex: '-1' });
  topTitle = h('span', { class: 'top-title' });
  openPill = h('span', { class: 'open-pill' });
  paintOpen();
  mount(app,
    demoBanner(store, 'كل الأسماء والأرقام والطلبات هنا وهمية، وأي تعديل بيتحفظ في متصفحك بس.'),
    h('div', { class: 'shell' },
      h('aside', { class: 'side', 'aria-label': 'القايمة' },
        h('a', { class: 'brand', href: '#/today' }, h('span', { class: 'brand-mark' }, svg(MARK)), h('span', { class: 'brand-name' }, BIZ, h('span', { class: 'brand-sub' }, BIZ_SUB))),
        h('nav', { class: 'nav', 'aria-label': 'أقسام النظام' }, navLinks(NAV)),
        h('a', { class: 'btn btn-sm', href: '#/client' }, icon(I.ext, 'ic-sm'), 'صفحة الحجز اللي العميل بيشوفها'),
        h('div', { class: 'side-foot' }, h('span', null, 'نسخة تجريبية للعرض'), h('span', null, 'البيانات محفوظة في المتصفح ده بس'))),
      h('div', { class: 'main' },
        h('header', { class: 'topbar' }, brand, topTitle,
          h('div', { class: 'top-tools' }, openPill,
            h('button', { type: 'button', class: 'btn btn-primary btn-sm', onclick: () => newOrderDialog() }, icon(I.plus, 'ic-sm'), 'طلب جديد'))),
        main)),
    h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, navLinks(NAV.filter((n) => TABS.includes(n[0])), 'tab')));
}
function paintOpen() {
  if (!openPill) return;
  const st = openState();
  mount(openPill, h('span', { class: ['dot', st.open ? 'is-open' : 'is-closed'] }),
    h('span', null, st.open ? 'مفتوح' : 'مقفول'),
    h('span', { class: 't muted' }, st.open ? `لحد ${fmtTime(st.until)}` : st.next ? `بيفتح ${relWhen(st.next)}` : ''));
}
setInterval(paintOpen, 60000);

function page(route, title, kicker, actions, ...body) {
  if (!main || !document.contains(main) || app.dataset.route !== route) { shell(route); app.dataset.route = route; }
  document.title = `${title} | ${BIZ} (نسخة تجريبية)`;
  topTitle.textContent = title;
  mount(main, h('div', { class: 'phead' }, h('div', null, kicker ? h('span', { class: 'kicker' }, kicker) : null, h('h1', null, title)), actions ? h('div', { class: 'actions' }, actions) : null), ...body);
}

// ------------------------------------------------------------------ shared pieces
const stageBadge = (k) => h('span', { class: 'badge b-neutral' }, h('span', { class: 'dot', style: { color: `var(--st-${k})` } }), STAGE[k].l);
const kindTag = (k) => h('span', { class: `k k-${k}` }, KIND_S[k]);
function custLine(c) { return h('span', null, h('b', null, c.name), c.phone ? h('span', { class: 'num ltr muted' }, '  ', fmtPhone(c.phone)) : null); }
const stepper = (o) => h('div', { class: 'steps' }, h('span', { class: 'sr' }, `مرحلة الطلب دلوقتي: ${STAGE[o.stage].l}`), STAGES.map((s, i) => h('span', { class: i < SIDX[o.stage] ? 'done' : i === SIDX[o.stage] ? 'now' : '', 'aria-hidden': 'true' }, s.l)));

// ------------------------------------------------------------------ screen: today
function viewToday() {
  const d = today();
  const now = Date.now();
  const st = openState();
  const eta = etaFor(false);
  const urg = etaFor(true);
  const act = active();
  const ready = act.filter((o) => o.stage === 'ready');
  const late = act.filter(isLate);
  const soon = act.filter((o) => !isLate(o) && o.stage !== 'ready' && o.due - now < 3 * HOUR);
  const bks = liveBookings(d).sort((a, b) => a.time.localeCompare(b.time));
  const pending = D().bookings.filter((b) => b.status === 'new');
  const income = sum(D().orders.flatMap((o) => o.pays).filter((p) => iso(new Date(p.at)) === d), (p) => p.a);
  const onNow = D().staff.filter((s) => onShiftAt(s, now));

  const etaCard = h('section', { class: 'card eta', 'aria-labelledby': 'eta-h' },
    h('span', { class: 'kick', id: 'eta-h' }, 'لو استلمت طلب عادي دلوقتي'),
    h('p', { class: 'eta-big' }, 'يجهز تقريبا ', h('span', { class: 'acc' }, relWhen(eta.ts))),
    h('p', { class: 'muted' }, `المستعجل (+${num(D().settings.urgentPct)}%) يجهز ${relWhen(urg.ts)}. الحساب ده من القطع اللي في الشغل وعدد الغسالين والمكوجية في الشيفتات، ومن ساعات الشغل بس.`),
    h('div', { class: 'eta-meta' },
      h('span', { class: 'chip' }, 'قطع مستنية غسيل: ', h('b', null, num(eta.w.wash))),
      h('span', { class: 'chip' }, 'قطع مستنية كي: ', h('b', null, num(eta.w.iron))),
      h('span', { class: 'chip' }, `غسالين ${eta.w.crewDay === today() ? 'النهارده' : dayName(eta.w.crewDay)}: `, h('b', null, num(eta.w.washers))),
      h('span', { class: 'chip' }, `مكوجية ${eta.w.crewDay === today() ? 'النهارده' : dayName(eta.w.crewDay)}: `, h('b', null, num(eta.w.ironers)))),
    !st.open ? h('p', { class: 'notice' }, `المحل مقفول دلوقتي${st.next ? `، وبيفتح ${relWhen(st.next)}` : ''}. الوقت المتوقع محسوب من ساعات الشغل بس.`) : null);

  const crew = h('section', { class: 'card', 'aria-labelledby': 'crew-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'crew-h' }, 'مين في الشيفت دلوقتي'), h('a', { href: '#/team', class: 'btn btn-sm btn-ghost' }, 'الحضور')),
    onNow.length ? h('ul', { class: 'list' }, onNow.map((s) => {
      const a = attFor(s.id, d);
      const k = tplOf(s.id, d);
      return h('li', null, h('span', { class: 'avatar', style: { '--av': ROLE_COLOR[s.role] } }, initials(s.name)),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, s.name), h('div', { class: 'sub' }, `${ROLES[s.role]}، ${TPL_L[k]} لحد ${fmtTime(tplTimes(k)[1])}`)),
        a && !a.out ? badge(`حاضر من ${fmtTime(hhmm(a.in))}`, lateBy(a) > 15 ? 'warn' : 'ok') : a ? badge('مشي', 'neutral') : badge('لسه ماسجلش حضور', 'bad'));
    })) : h('p', { class: 'card-pad muted' }, st.open ? 'مفيش حد في الشيفت دلوقتي حسب الجدول.' : 'المحل مقفول، ومفيش شيفت شغال دلوقتي.'));

  const stats = h('div', { class: 'stats' },
    stat(I.orders, 'طلبات في المحل', num(act.length), `${pl(sum(act, pieces), ['قطعة', 'قطعتين', 'قطع'], 'مفيش قطع')} لسه مااتسلمتش`),
    stat(I.bag, 'جاهزة ومستنية العميل', num(ready.length), ready.length ? `عليها ${money(sum(ready, dueOf))} لسه ماتدفعتش` : 'مفيش حاجة مستنية'),
    stat(I.cal, 'مواعيد النهارده', num(bks.length), `${num(bks.filter((b) => b.kind === 'pickup').length)} استلام، ${num(bks.filter((b) => b.kind === 'delivery').length)} توصيل، ${num(bks.filter((b) => b.kind === 'dropoff').length)} في المحل`),
    stat(I.money, 'اتحصّل النهارده', money(income), 'كاش وفودافون كاش وإنستاباي'));

  const bkCard = h('section', { class: 'card', 'aria-labelledby': 'bk-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'bk-h' }, 'مواعيد النهارده'), h('a', { href: '#/book', class: 'btn btn-sm btn-ghost' }, 'كل المواعيد')),
    bks.length ? h('ul', { class: 'list' }, bks.map((b) => {
      const c = cust(b.cust);
      const past = at(b.date, b.time) + HOUR < now && b.status !== 'done';
      return h('li', null, h('span', { class: 'nowrap' }, fmtTime(b.time)), kindTag(b.kind),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, c.name), h('div', { class: 'sub ellip' }, b.kind === 'dropoff' ? 'هيعدي على المحل' : b.area || '')),
        b.status === 'done' ? badge('خلص', 'ok') : b.status === 'new' ? badge('مستني تأكيد', 'warn') : past ? badge('فات ميعاده', 'bad') : null,
        h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `b-${b.id}`, onclick: () => bookingDialog(b) }, 'افتح'));
    })) : empty(STACK, 'مفيش مواعيد النهارده', 'أي حجز من الصفحة أو من المحل هيظهر هنا.'));

  const watch = [...late, ...soon];
  const lateCard = h('section', { class: 'card', 'aria-labelledby': 'late-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'late-h' }, 'طلبات محتاجة تتبص عليها'), h('a', { href: '#/orders', class: 'btn btn-sm btn-ghost' }, 'لوحة الطلبات')),
    watch.length ? h('ul', { class: 'list' }, watch.map((o) => h('li', null,
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, `${orderNo(o)}، ${cust(o.cust).name}`), h('div', { class: 'sub' }, `${STAGE[o.stage].l}، ميعاده ${relWhen(o.due)}`)),
      isLate(o) ? badge('متأخر', 'bad') : badge('قرب ميعاده', 'warn'),
      h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `lo-${o.id}`, onclick: () => orderDialog(o.id) }, 'افتح')))) : empty(null, 'كل الطلبات ماشية في ميعادها', 'هنا بيظهر أي طلب عدى ميعاده أو فاضله أقل من 3 ساعات.'));

  const lanes = h('section', { class: 'card', 'aria-labelledby': 'lane-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'lane-h' }, 'الطلبات في كل مرحلة')),
    h('div', { class: 'lane' }, STAGES.filter((s) => s.k !== 'out').map((s) => {
      const n = act.filter((o) => o.stage === s.k).length;
      return h('div', { class: 'lane-row' }, h('span', null, s.l), h('span', { class: 'lane-bar', role: 'presentation' }, h('i', { style: { width: `${act.length ? (n / act.length) * 100 : 0}%`, background: `var(--st-${s.k})` } })), h('span', { class: 'num' }, num(n)));
    })));

  page('today', 'لوحة النهارده', `${dayName(new Date())} ${fmtDate(new Date(), { year: true })}`,
    [h('button', { type: 'button', class: 'btn', onclick: () => bookingDialog(null, { date: d }) }, icon(I.cal), 'حجز جديد'),
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => newOrderDialog() }, icon(I.plus), 'طلب جديد')],
    pending.length ? h('p', { class: 'notice warn', style: { marginBottom: '16px' } }, `${plural(pending.length, ['حجز جديد', 'حجزين جداد', 'حجوزات جديدة'])} من صفحة الحجز ${pending.length === 1 ? 'مستني' : 'مستنيين'} تأكيد. `, h('a', { href: '#/book/pending' }, pending.length === 1 ? 'شوفه' : 'شوفهم')) : null,
    h('div', { class: 'hero-day' }, etaCard, crew), stats,
    h('div', { class: 'grid g2', style: { marginBottom: '16px' } }, bkCard, lateCard), lanes);
}
function stat(ic, l, v, s) { return h('div', { class: 'stat' }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), l), h('div', { class: 'v' }, v), s ? h('div', { class: 's' }, s) : null); }

// ------------------------------------------------------------------ screen: orders
const ui = { orderView: 'board', orderFilter: 'all', orderQ: '', page: 0, money: 'day', bookDay: null };
function viewOrders() {
  const q = ui.orderQ;
  const now = Date.now();
  const filt = (o) => {
    if (ui.orderFilter === 'urgent' && !o.urgent) return false;
    if (ui.orderFilter === 'late' && !isLate(o)) return false;
    if (ui.orderFilter === 'delivery' && !o.delivery) return false;
    if (ui.orderFilter === 'unpaid' && dueOf(o) <= 0) return false;
    const c = cust(o.cust);
    return matches(q, c.name, c.phone, String(o.no));
  };
  const search = h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', placeholder: 'دوّر برقم الطلب أو اسم العميل أو تليفونه', 'aria-label': 'بحث في الطلبات', value: q, 'data-fk': 'order-q', oninput: debounce((e) => { ui.orderQ = e.target.value; ui.page = 0; paint(); }) }));
  const holder = h('div');
  const counts = h('p', { class: 'mini', 'aria-live': 'polite' });
  function paint() {
    if (ui.orderView === 'board') {
      const cols = STAGES.map((s) => {
        let list = D().orders.filter((o) => o.stage === s.k && filt(o));
        if (s.k === 'out') list = list.filter((o) => { const l = o.log.find((x) => x.s === 'out'); return l && iso(new Date(l.at)) === today(); });
        list.sort((a, b) => (b.urgent - a.urgent) || a.due - b.due);
        return h('section', { class: 'col', 'aria-label': s.l },
          h('div', { class: 'col-h' }, h('span', { class: 'dot', style: { color: `var(--st-${s.k})` } }), s.k === 'out' ? 'اتسلم النهارده' : s.l, h('span', { class: 'n' }, num(list.length))),
          h('div', { class: 'col-b' }, list.length ? list.map((o) => {
            const c = cust(o.cust);
            return h('button', { type: 'button', class: ['ocard', isLate(o) && 'late'], 'data-fk': `o-${o.id}`, onclick: () => orderDialog(o.id) },
              h('span', { class: 'top' }, h('span', { class: 'no num' }, String(int(o.no, 0, 1e9))), o.urgent ? badge('مستعجل', 'warn') : null, o.delivery ? badge('توصيل', 'info') : null),
              h('span', { class: 'nm' }, c.name),
              h('span', { class: 'meta' }, h('span', null, pl(pieces(o), ['قطعة', 'قطعتين', 'قطع'])), s.k === 'out' ? null : h('span', null, `ميعاده ${relWhen(o.due)}`)),
              dueOf(o) > 0 ? h('span', { class: 'meta' }, badge(`باقي ${money(dueOf(o))}`, isLate(o) ? 'bad' : 'neutral')) : h('span', { class: 'meta' }, badge('مدفوع', 'ok')));
          }) : h('p', { class: 'col-empty' }, 'مفيش طلبات هنا')));
      });
      mount(holder, h('div', { class: 'board' }, cols));
      counts.textContent = `${cnt(active().filter(filt).length, 'طلب واحد', 'طلبين', 'طلبات', 'طلب', 'مفيش طلبات')} في المحل`;
    } else {
      const list = D().orders.filter(filt).sort((a, b) => b.created - a.created);
      const per = 30;
      const pages = Math.max(1, Math.ceil(list.length / per));
      ui.page = Math.min(ui.page, pages - 1);
      const rows = list.slice(ui.page * per, ui.page * per + per);
      counts.textContent = `${num(list.length)} طلب`;
      mount(holder, h('div', { class: 'card' }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
        h('thead', null, h('tr', null, ['الطلب', 'العميل', 'القطع', 'الحالة', 'الميعاد', 'الإجمالي', 'الباقي'].map((x) => h('th', { scope: 'col' }, x)))),
        h('tbody', null, rows.length ? rows.map((o) => h('tr', null,
          h('td', { class: 't-main', 'data-l': 'الطلب' }, h('button', { type: 'button', class: 'linkish', onclick: () => orderDialog(o.id) }, orderNo(o))),
          h('td', { 'data-l': 'العميل' }, cust(o.cust).name),
          h('td', { 'data-l': 'القطع' }, num(pieces(o))),
          h('td', { 'data-l': 'الحالة' }, stageBadge(o.stage), isLate(o) ? badge('متأخر', 'bad') : null),
          h('td', { 'data-l': 'الميعاد' }, o.stage === 'out' ? fmtDate(new Date(o.due)) : relWhen(o.due)),
          h('td', { 'data-l': 'الإجمالي', class: 'num' }, money(totalOf(o))),
          h('td', { 'data-l': 'الباقي', class: 'num' }, money(dueOf(o))))) : h('tr', null, h('td', { colspan: '7' }, empty(STACK, 'مفيش طلبات بالبحث ده', 'جرّب اسم تاني أو شيل الفلتر.')))))),
      pages > 1 ? h('div', { class: 'row-actions', style: { padding: '12px 16px', justifyContent: 'center' } },
        h('button', { type: 'button', class: 'btn btn-sm', disabled: ui.page === 0, onclick: () => { ui.page--; paint(); } }, 'السابق'),
        h('span', { class: 'muted', style: { alignSelf: 'center' } }, `صفحة ${num(ui.page + 1)} من ${num(pages)}`),
        h('button', { type: 'button', class: 'btn btn-sm', disabled: ui.page >= pages - 1, onclick: () => { ui.page++; paint(); } }, 'التالي')) : null));
    }
  }
  page('orders', 'الطلبات', 'من الاستلام لحد ما العميل ياخد هدومه',
    [h('a', { class: 'btn', href: '#/customers' }, icon(I.people), 'العملاء'), h('button', { type: 'button', class: 'btn btn-primary', onclick: () => newOrderDialog() }, icon(I.plus), 'طلب جديد')],
    h('div', { class: 'toolbar' }, search,
      seg('ov', [['board', 'لوحة'], ['list', 'كل الطلبات']], ui.orderView, (v) => { ui.orderView = v; paint(); }, 'طريقة العرض'),
      seg('of', [['all', 'الكل'], ['urgent', 'مستعجل'], ['late', 'متأخر'], ['delivery', 'توصيل'], ['unpaid', 'عليه فلوس']], ui.orderFilter, (v) => { ui.orderFilter = v; ui.page = 0; paint(); }, 'فلتر')),
    counts, holder);
  paint();
}

// ---------- order detail
function orderDialog(id) {
  const o = order(id);
  if (!o) { toast('الطلب ده مش موجود', 'bad'); return; }
  const c = cust(o.cust);
  const nx = nextStage(o);
  const pv = prevStage(o);
  const rows = o.items.map((x) => h('tr', null,
    h('td', { class: 't-main', 'data-l': 'القطعة' }, has(ITEM, x.k) ? ITEM[x.k].l : 'قطعة'),
    h('td', { 'data-l': 'الخدمة' }, has(SVCS, x.s) ? SVCS[x.s] : ''),
    h('td', { 'data-l': 'العدد', class: 'num' }, num(x.q)),
    h('td', { 'data-l': 'السعر', class: 'num t-end' }, money(priceOf(x.k, x.s) * int(x.q, 0, 999)))));
  const linkedBk = D().bookings.filter((b) => b.orderId === o.id && b.status !== 'cancel');
  const body = [
    stepper(o),
    h('div', { class: 'grid g2' },
      h('div', { class: 'glass2', style: { padding: '12px 14px' } }, h('span', { class: 'kick' }, 'العميل'), custLine(c), h('div', { class: 'sub' }, [c.area, o.delivery ? c.addr : ''].filter(Boolean).join('، '))),
      h('div', { class: 'glass2', style: { padding: '12px 14px' } }, h('span', { class: 'kick' }, o.stage === 'out' ? 'اتسلم' : 'ميعاد التسليم'),
        h('b', null, relWhen(o.stage === 'out' ? ((o.log.find((x) => x.s === 'out') || {}).at || o.due) : o.due)),
        h('div', { class: 'sub' }, [o.urgent ? 'مستعجل' : 'عادي', o.delivery ? 'توصيل للبيت' : 'هيستلم من المحل'].join('، ')), isLate(o) ? badge('عدى ميعاده', 'bad') : null)),
    o.note ? h('p', { class: 'notice', style: { marginTop: '12px' } }, h('b', null, 'ملاحظة: '), o.note) : null,
    h('div', { class: 'tbl-wrap', style: { marginTop: '12px' } }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['القطعة', 'الخدمة', 'العدد', 'السعر'].map((x, i) => h('th', { scope: 'col', class: i === 3 ? 't-end' : null }, x)))), h('tbody', null, rows))),
    totalsBox(o),
    o.pays.length ? h('div', { style: { marginTop: '12px' } }, h('span', { class: 'kick' }, 'المدفوعات'), h('ul', { class: 'list' }, o.pays.map((p) => h('li', { style: { padding: '8px 0' } }, h('span', { class: 'grow' }, `${p.m}، ${relWhen(p.at)}`), h('b', { class: 'num' }, money(p.a)))))) : null,
    linkedBk.length ? h('p', { class: 'mini', style: { marginTop: '10px' } }, `مربوط بميعاد ${KINDS[linkedBk[0].kind]} ${fmtDate(linkedBk[0].date, { day: true })} ${fmtTime(linkedBk[0].time)}`) : null,
  ];
  const acts = [];
  if (pv && o.stage !== 'ready') acts.push({ label: `رجّعه لـ ${STAGE[pv].l}`, kind: 'ghost', onClick: () => { moveStage(o, pv); orderDialog(o.id); } });
  acts.push({ label: 'اطبع الإيصال', icon: I.print, onClick: () => { printReceipt(o); return false; }, close: false });
  if (dueOf(o) > 0) acts.push({ label: 'سجّل دفع', icon: I.wallet, onClick: () => { setTimeout(() => payDialog(o), 0); } });
  if (o.stage === 'ready' && o.delivery && !linkedBk.length) acts.push({ label: 'حدد ميعاد التوصيل', icon: I.truck, onClick: () => { setTimeout(() => bookingDialog(null, { kind: 'delivery', cust: o.cust, orderId: o.id, date: today() }), 0); } });
  if (nx) acts.push({ label: STAGE[o.stage].fwd, kind: 'primary', onClick: () => { if (nx === 'out') { setTimeout(() => handOver(o), 0); return; } moveStage(o, nx); toast(`${orderNo(o)} اتنقل لـ ${STAGE[nx].l}`); } });
  openDialog({ title: `${orderNo(o)}، ${c.name}`, size: 'lg', body, actions: acts });
}
function totalsBox(o) {
  return h('div', { class: 'totals', style: { marginTop: '12px' } },
    h('div', null, h('span', null, 'القطع'), h('span', { class: 'num' }, money(subTotal(o)))),
    o.urgent ? h('div', null, h('span', null, `مستعجل +${num(D().settings.urgentPct)}%`), h('span', { class: 'num' }, money(urgentAmt(o)))) : null,
    o.delivery ? h('div', null, h('span', null, 'توصيل'), h('span', { class: 'num' }, money(feeAmt(o)))) : null,
    int(o.disc) ? h('div', null, h('span', null, 'خصم'), h('span', { class: 'num' }, `- ${money(o.disc)}`)) : null,
    h('div', { class: 'grand' }, h('span', null, 'الإجمالي'), h('span', { class: 'num' }, money(totalOf(o)))),
    h('div', null, h('span', null, 'اتدفع'), h('span', { class: 'num pos' }, money(paidOf(o)))),
    h('div', null, h('span', null, 'الباقي'), h('span', { class: ['num', dueOf(o) ? 'neg' : 'pos'] }, money(dueOf(o)))));
}
function moveStage(o, k) {
  if (!has(STAGE, k)) return;
  o.stage = k;
  o.log.push({ s: k, at: Date.now() });
  store.save();
}
function handOver(o) {
  if (dueOf(o) > 0) {
    openDialog({
      title: 'العميل لسه عليه فلوس', size: 'sm',
      body: h('p', { class: 'muted' }, `باقي ${money(dueOf(o))} على ${orderNo(o)}. لو سلّمته من غير ما يدفع، المبلغ هيفضل آجل على العميل في الحسابات.`),
      actions: [
        { label: 'رجوع', kind: 'ghost' },
        { label: 'سلّم وخليه آجل', onClick: () => { finishHandOver(o); } },
        { label: 'سجّل الدفع وسلّم', kind: 'primary', onClick: () => { setTimeout(() => payDialog(o, true), 0); } },
      ],
    });
    return;
  }
  finishHandOver(o);
}
function finishHandOver(o) {
  if (o.stage !== 'ready') return;
  o.stage = 'out';
  o.log.push({ s: 'out', at: Date.now() });
  D().bookings.filter((b) => b.orderId === o.id && b.kind === 'delivery' && (b.status === 'confirmed' || b.status === 'new')).forEach((b) => { b.status = 'done'; });
  store.save();
  toast(`${orderNo(o)} اتسلم`);
}
function payDialog(o, thenHand) {
  const due = dueOf(o);
  const amt = field({ label: 'المبلغ', name: 'a', type: 'number', value: due, required: true, attrs: { min: '1', max: String(due), inputmode: 'numeric' }, hint: `الباقي ${money(due)}` });
  const m = field({ label: 'طريقة الدفع', name: 'm', type: 'select', options: PAY, value: 'كاش' });
  const form = h('form', { class: 'form cols', id: 'payf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const a = int(amt.input.value, 0, 1e7);
    setError(amt, a < 1 ? 'اكتب مبلغ أكبر من صفر' : a > dueOf(o) ? `أكبر مبلغ ${money(dueOf(o))}` : '');
    if (a < 1 || a > dueOf(o)) { amt.input.focus(); return; }
    o.pays.push({ a, m: PAY.includes(m.input.value) ? m.input.value : 'كاش', at: Date.now() });
    store.save();
    dlg.close('ok');
    toast(`اتسجل ${money(a)} على ${orderNo(o)}`);
    if (thenHand && dueOf(o) === 0) finishHandOver(o);
  } }, amt, m);
  const dlg = openDialog({ title: `دفع ${orderNo(o)}`, size: 'sm', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل', kind: 'primary', submit: true, form: 'payf', close: false }] });
}
function printReceipt(o) {
  const c = cust(o.cust);
  const r = h('div', { class: 'receipt' },
    h('h2', null, BIZ), h('p', { style: { textAlign: 'center' } }, `${orderNo(o)}، ${fmtDate(new Date(o.created), { year: true })}`),
    h("p", null, `العميل: ${c.name}، `, h("span", { class: "ltr" }, c.phone)),
    h('table', null, h('tbody', null, o.items.map((x) => h('tr', null, h('td', null, `${has(ITEM, x.k) ? ITEM[x.k].l : ''} (${has(SVCS, x.s) ? SVCS[x.s] : ''}) × ${num(x.q)}`), h('td', { style: { textAlign: 'left' } }, money(priceOf(x.k, x.s) * int(x.q, 0, 999))))))),
    h('p', null, `الإجمالي: ${money(totalOf(o))}، اتدفع: ${money(paidOf(o))}، الباقي: ${money(dueOf(o))}`),
    h('p', null, `ميعاد التسليم: ${relWhen(o.due)}`),
    h('p', { style: { textAlign: 'center' } }, 'نسخة تجريبية ببيانات وهمية'));
  document.body.appendChild(r);
  document.querySelectorAll('.receipt').forEach((x) => { if (x !== r) x.remove(); });
  const done = () => { r.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
}

// ---------- new order
function newOrderDialog(pre = {}) {
  const st = openState();
  const lines = [];
  const itemsBox = h('div', { class: 'items' });
  const totals = h('div');
  const custSel = field({ label: 'العميل', name: 'cust', type: 'select', required: true, value: pre.cust || '', options: [['', 'اختار عميل'], ['__new', 'عميل جديد'], ...D().customers.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar')).map((c) => [c.id, `${c.name}، ${c.phone}`])] });
  const nName = field({ label: 'اسم العميل الجديد', name: 'nname', attrs: { maxlength: '60', autocomplete: 'off' } });
  const nPhone = field({ label: 'موبايله', name: 'nphone', type: 'tel', attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'off' }, hint: 'رقم مصري يبدأ بـ 01' });
  const nArea = field({ label: 'المنطقة', name: 'narea', type: 'select', options: AREAS });
  const newBox = h('div', { class: 'form cols wide', hidden: custSel.input.value !== '__new' }, nName, nPhone, nArea);
  custSel.input.addEventListener('change', () => { newBox.hidden = custSel.input.value !== '__new'; if (!newBox.hidden) nName.input.focus(); });
  const urgent = h('input', { type: 'checkbox', name: 'urgent', onchange: () => { syncDue(); paintTotals(); } });
  const delivery = h('input', { type: 'checkbox', name: 'delivery', checked: !!pre.delivery, onchange: paintTotals });
  const disc = field({ label: 'خصم (جنيه)', name: 'disc', type: 'number', value: 0, attrs: { min: '0', inputmode: 'numeric' } });
  const payNow = field({ label: 'دفع دلوقتي (جنيه)', name: 'pay', type: 'number', value: 0, attrs: { min: '0', inputmode: 'numeric' }, hint: 'عربون أو المبلغ كله' });
  const payM = field({ label: 'طريقة الدفع', name: 'pm', type: 'select', options: PAY });
  const dueF = field({ label: 'ميعاد التسليم', name: 'due', type: 'datetime-local', required: true });
  const dueHint = h('small', { class: 'hint' });
  dueF.appendChild(dueHint);
  const note = field({ label: 'ملاحظة على الهدوم', name: 'note', type: 'textarea', rows: 2, wide: true, attrs: { maxlength: '200' }, hint: 'بقع، زراير ناقصة، قطعة محتاجة عناية' });
  let dueTouched = false;
  dueF.input.addEventListener('input', () => { dueTouched = true; });
  function syncDue() {
    if (dueTouched) return;
    const e = etaFor(urgent.checked);
    dueF.input.value = `${iso(new Date(e.ts))}T${hhmm(e.ts)}`;
    dueHint.textContent = `محسوب من الشغل اللي في المحل: يجهز ${relWhen(e.ts)}. تقدر تغيّره.`;
  }
  function addLine(k = 'shirt', s, q = 1) {
    const line = { k, s: s || firstSvc(k), q };
    const itemSel = h('select', { 'aria-label': 'القطعة' }, ITEMS.map((x) => h('option', { value: x.k, selected: x.k === line.k }, x.l)));
    const svcSel = h('select', { 'aria-label': 'الخدمة' });
    const qty = h('input', { type: 'number', min: '1', max: '200', value: String(q), 'aria-label': 'العدد', inputmode: 'numeric', dir: 'ltr' });
    const price = h('span', { class: 'price num' });
    const fillSvc = () => { mount(svcSel, Object.keys(ITEM[line.k].p).map((sv) => h('option', { value: sv, selected: sv === line.s }, `${SVCS[sv]} (${money(ITEM[line.k].p[sv])})`))); };
    const upd = () => { price.textContent = money(priceOf(line.k, line.s) * line.q); paintTotals(); syncDue(); };
    itemSel.addEventListener('change', () => { line.k = has(ITEM, itemSel.value) ? itemSel.value : 'shirt'; if (!has(ITEM[line.k].p, line.s)) line.s = firstSvc(line.k); fillSvc(); upd(); });
    svcSel.addEventListener('change', () => { line.s = has(ITEM[line.k].p, svcSel.value) ? svcSel.value : firstSvc(line.k); upd(); });
    qty.addEventListener('input', () => { line.q = int(qty.value, 0, 200); upd(); });
    const row = h('div', { class: 'item-row' }, itemSel, svcSel, qty, price,
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'شيل القطعة دي', onclick: () => { if (lines.length === 1) { toast('الطلب لازم يبقى فيه قطعة واحدة على الأقل', 'warn'); return; } lines.splice(lines.indexOf(line), 1); row.remove(); paintTotals(); syncDue(); } }, icon(I.x)));
    fillSvc();
    lines.push(line);
    itemsBox.appendChild(row);
    upd();
  }
  function draft() { return { items: lines.filter((l) => l.q > 0).map((l) => ({ k: l.k, s: l.s, q: l.q })), urgent: urgent.checked, delivery: delivery.checked, disc: int(disc.input.value, 0, 1e6), pays: [] }; }
  function paintTotals() { mount(totals, totalsBox(draft())); }
  disc.input.addEventListener('input', paintTotals);

  const form = h('form', { class: 'form', id: 'nof', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    let bad = null;
    let cid = custSel.input.value;
    setError(custSel, ''); setError(nName, ''); setError(nPhone, ''); setError(payNow, ''); setError(dueF, ''); setError(disc, '');
    if (!cid) { setError(custSel, 'اختار العميل أو عميل جديد'); bad = bad || custSel; }
    let phone = null;
    if (cid === '__new') {
      if (cleanText(nName.input.value).trim().length < 2) { setError(nName, 'اكتب اسم العميل'); bad = bad || nName; }
      phone = normPhone(nPhone.input.value);
      if (!phone) { setError(nPhone, 'اكتب رقم موبايل مصري صح، 11 رقم يبدأ بـ 01'); bad = bad || nPhone; }
      else if (D().customers.some((c) => c.phone === phone)) { setError(nPhone, 'الرقم ده متسجل لعميل قبل كده، اختاره من القايمة'); bad = bad || nPhone; }
    } else if (cid && !D().customers.some((c) => c.id === cid)) { setError(custSel, 'العميل ده مش موجود'); bad = bad || custSel; }
    const d = draft();
    if (!d.items.length) { toast('اكتب عدد القطع', 'warn'); bad = bad || { input: itemsBox.querySelector('input') }; }
    const tot = totalOf(d);
    if (d.disc > subTotal(d)) { setError(disc, 'الخصم أكبر من سعر القطع'); bad = bad || disc; }
    const pay = int(payNow.input.value, 0, 1e7);
    if (pay > tot) { setError(payNow, `أكبر مبلغ ${money(tot)}`); bad = bad || payNow; }
    const dv = dueF.input.value;
    const dueTs = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(dv) ? new Date(dv).getTime() : NaN;
    if (!okTs(dueTs)) { setError(dueF, 'حدد ميعاد التسليم'); bad = bad || dueF; }
    else if (dueTs < Date.now()) { setError(dueF, 'الميعاد ده فات، اختار وقت جاي'); bad = bad || dueF; }
    else { const hr = hoursOn(iso(new Date(dueTs))); const m = toMin(hhmm(dueTs)); if (!hr || m < toMin(hr[0]) || m > toMin(hr[1])) { setError(dueF, 'المحل مقفول في الميعاد ده، شوف ساعات العمل'); bad = bad || dueF; } }
    if (bad) { if (bad.input && bad.input.focus) bad.input.focus(); return; }
    if (cid === '__new') {
      cid = uid('c');
      D().customers.push({ id: cid, name: cleanText(nName.input.value).trim().slice(0, 60), phone, area: AREAS.includes(nArea.input.value) ? nArea.input.value : AREAS[0], addr: '', since: today() });
    }
    const no = int(D().nextNo, 1, 1e9) || 1;
    D().nextNo = no + 1;
    const o = { id: uid('o'), no, cust: cid, items: d.items, created: Date.now(), due: dueTs, urgent: d.urgent, delivery: d.delivery, disc: d.disc, note: cleanText(note.input.value).trim().slice(0, 200), stage: 'recv', pays: [], log: [{ s: 'recv', at: Date.now() }] };
    if (pay > 0) o.pays.push({ a: pay, m: PAY.includes(payM.input.value) ? payM.input.value : 'كاش', at: Date.now() });
    D().orders.push(o);
    if (pre.bookingId) { const b = D().bookings.find((x) => x.id === pre.bookingId); if (b) { b.status = 'done'; b.orderId = o.id; } }
    store.save();
    dlg.close('ok');
    toast(`${orderNo(o)} اتسجل، ميعاده ${relWhen(o.due)}`);
  } },
  custSel, newBox,
  h('div', null, h('span', { class: 'kick' }, 'القطع'), itemsBox, h('button', { type: 'button', class: 'btn btn-sm', style: { marginTop: '8px' }, onclick: () => addLine() }, icon(I.plus, 'ic-sm'), 'زوّد قطعة')),
  h('div', { class: 'form cols' },
    h('label', { class: 'check' }, urgent, `مستعجل (+${num(D().settings.urgentPct)}%)`),
    h('label', { class: 'check' }, delivery, `توصيل للبيت (+${money(D().settings.deliveryFee)})`),
    disc, dueF, payNow, payM, note),
  totals,
  !st.open ? h('p', { class: 'notice' }, 'المحل مقفول دلوقتي، والميعاد المتوقع محسوب من أول ما يفتح.') : null);
  (pre.items && pre.items.length ? pre.items : [{ k: 'shirt', s: 'wi', q: 3 }]).forEach((x) => addLine(x.k, x.s, x.q));
  syncDue();
  const dlg = openDialog({ title: pre.bookingId ? 'طلب من ميعاد استلام' : 'طلب جديد', size: 'lg', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل الطلب', kind: 'primary', submit: true, form: 'nof', close: false }] });
}

// ------------------------------------------------------------------ screen: bookings
function viewBook(arg) {
  const days = [];
  for (let i = 0; i < 14; i++) days.push(iso(addDays(new Date(), i)));
  if (!ui.bookDay || ui.bookDay < today()) ui.bookDay = today();
  const pendingOnly = arg === 'pending';
  const holder = h('div');
  const pick = h('div', { class: 'daypick', role: 'group', 'aria-label': 'اختار اليوم' });
  function paintDays() {
    mount(pick, days.map((d) => {
      const open = !!hoursOn(d);
      const n = liveBookings(d).length;
      return h('button', { type: 'button', class: open ? '' : 'off', 'data-fk': `d-${d}`, 'aria-pressed': String(d === ui.bookDay), onclick: () => { ui.bookDay = d; paintDays(); paint(); } },
        h('span', null, d === today() ? 'النهارده' : dayName(d)), h('b', { class: 'num' }, toDate(d).getDate()), h('span', null, open ? (n ? pl(n, ['ميعاد', 'ميعادين', 'مواعيد']) : 'فاضي') : 'إجازة'));
    }));
  }
  function paint() {
    const d = ui.bookDay;
    const pend = D().bookings.filter((b) => b.status === 'new').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const pendCard = pend.length ? h('section', { class: 'card', style: { marginBottom: '16px' }, 'aria-labelledby': 'pend-h' },
      h('div', { class: 'card-head' }, h('h2', { id: 'pend-h' }, 'حجوزات جديدة من الصفحة مستنية تأكيد')),
      h('ul', { class: 'list' }, pend.map((b) => h('li', null, kindTag(b.kind),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, cust(b.cust).name), h('div', { class: 'sub' }, `${fmtDate(b.date, { day: true })}، ${fmtTime(b.time)}${b.note ? `، ${b.note}` : ''}`)),
        h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `pb-${b.id}`, onclick: () => bookingDialog(b) }, 'افتح'))))) : null;
    if (pendingOnly && !pend.length) { mount(holder, empty(STACK, 'مفيش حجوزات مستنية تأكيد', 'كل الحجوزات اللي جت من الصفحة اتأكدت.')); return; }
    const hr = hoursOn(d);
    if (!hr) {
      const left = liveBookings(d);
      mount(holder, pendCard, h('div', { class: 'card' }, empty(STACK, `${dayName(d)} إجازة`, left.length ? `المحل مقفول اليوم ده، بس فيه ${pl(left.length, ['ميعاد', 'ميعادين', 'مواعيد'])} اتحجزت قبل ما تتغير ساعات العمل. افتحها وغيّر ميعادها أو الغيها.` : 'المحل مقفول اليوم ده حسب ساعات العمل. تقدر تغيّرها من صفحة ساعات العمل.', h('a', { class: 'btn', href: '#/time' }, 'ساعات العمل')),
        left.length ? h('div', { class: 'card-pad slot-b' }, left.map((b) => h('button', { type: 'button', class: 'bk', 'data-fk': `b-${b.id}`, onclick: () => bookingDialog(b) }, kindTag(b.kind), h('span', null, `${fmtTime(b.time)}، ${cust(b.cust).name}`)))) : null));
      return;
    }
    const now = Date.now();
    const slots = slotsOn(d).map((t) => {
      const list = liveBookings(d, t);
      const v = capInfo('pickup', d, t);
      const dr = capInfo('dropoff', d, t);
      const past = at(d, t) + stepMin() * MIN <= now;
      return h('div', { class: ['slot', past && 'past'] },
        h('div', { class: 'slot-t nowrap' }, fmtTime(t)),
        h('div', { class: 'slot-b' },
          list.map((b) => h('button', { type: 'button', class: ['bk', b.status === 'new' && 'new'], 'data-fk': `b-${b.id}`, onclick: () => bookingDialog(b) }, kindTag(b.kind), h('span', { class: 'ellip' }, cust(b.cust).name), b.status === 'done' ? icon(I.check, 'ic-sm') : null)),
          !past ? h('button', { type: 'button', class: 'add-slot', 'data-fk': `as-${d}-${t}`, 'aria-label': `حجز جديد الساعة ${fmtTime(t)}`, onclick: () => bookingDialog(null, { date: d, time: t }) }, '+ حجز') : null,
          h('span', { class: 'cap' }, `مندوبين ${num(v.used)} من ${num(v.cap)}، في المحل ${num(dr.used)} من ${num(dr.cap)}`)));
    });
    const orphans = liveBookings(d).filter((b) => !slotsOn(d).includes(b.time));
    const orphanRow = orphans.length ? h('div', { class: 'slot' }, h('div', { class: 'slot-t' }, 'برا الجدول'),
      h('div', { class: 'slot-b' }, orphans.map((b) => h('button', { type: 'button', class: 'bk', 'data-fk': `b-${b.id}`, onclick: () => bookingDialog(b) }, kindTag(b.kind), h('span', { class: 'ellip' }, `${fmtTime(b.time)}، ${cust(b.cust).name}`))),
        h('span', { class: 'cap' }, 'اتحجزت قبل ما ساعات العمل أو مدة الميعاد تتغير'))) : null;
    mount(holder, pendCard, h('section', { class: 'card card-pad', 'aria-label': `مواعيد ${dayName(d)}` },
      h('p', { class: 'mini', style: { marginBottom: '10px' } }, `مفتوح من ${fmtTime(hr[0])} لـ ${fmtTime(hr[1])}. كل مندوب بيعمل زيارة استلام أو توصيل واحدة في كل ميعاد، فعدد الزيارات بيتحسب من المندوبين اللي في الشيفت.`),
      h('div', { class: 'slots' }, slots, orphanRow)));
  }
  page('book', 'المواعيد والحجز', 'استلام من البيت، توصيل، ومواعيد في المحل',
    [h('a', { class: 'btn', href: '#/client' }, icon(I.ext), 'صفحة الحجز للعميل'), h('button', { type: 'button', class: 'btn btn-primary', onclick: () => bookingDialog(null, { date: ui.bookDay }) }, icon(I.plus), 'حجز جديد')],
    pick, holder);
  paintDays();
  paint();
}

function bookingDialog(b, pre = {}) {
  if (b) return bookingView(b);
  const kindF = field({ label: 'نوع الميعاد', name: 'kind', type: 'select', options: Object.entries(KINDS), value: pre.kind || 'pickup' });
  const custF = field({ label: 'العميل', name: 'cust', type: 'select', required: true, value: pre.cust || '', options: [['', 'اختار عميل'], ...D().customers.slice().sort((a, c) => a.name.localeCompare(c.name, 'ar')).map((c) => [c.id, `${c.name}، ${c.phone}`])] });
  const dateOpts = [];
  for (let i = 0; i < 14; i++) { const d = iso(addDays(new Date(), i)); if (hoursOn(d)) dateOpts.push([d, `${i === 0 ? 'النهارده' : i === 1 ? 'بكرة' : dayName(d)} ${fmtDate(d)}`]); }
  const dateF = field({ label: 'اليوم', name: 'date', type: 'select', options: dateOpts, value: pre.date && hoursOn(pre.date) ? pre.date : (dateOpts[0] || [''])[0] });
  const timeF = field({ label: 'الساعة', name: 'time', type: 'select', required: true, options: [] });
  const orderF = field({ label: 'الطلب اللي هيتوصّل', name: 'order', type: 'select', options: [] });
  const addrF = field({ label: 'العنوان', name: 'addr', wide: true, attrs: { maxlength: '120' }, hint: 'المندوب هيروح على العنوان ده' });
  const noteF = field({ label: 'ملاحظة', name: 'note', type: 'textarea', rows: 2, wide: true, attrs: { maxlength: '160' } });
  function fillAddr() {
    addrF.hidden = kindF.input.value === 'dropoff';
    const c = D().customers.find((x) => x.id === custF.input.value);
    if (c && !addrF.input.dataset.touched) addrF.input.value = c.addr || '';
  }
  addrF.input.addEventListener('input', () => { addrF.input.dataset.touched = '1'; });
  function fillTimes(keep) {
    const d = dateF.input.value;
    const now = Date.now();
    const k = kindF.input.value;
    const opts = slotsOn(d).filter((t) => at(d, t) > now).map((t) => {
      const c = capInfo(k, d, t);
      return h('option', { value: t, disabled: c.used >= c.cap, selected: t === keep }, `${fmtTime(t)}${c.used >= c.cap ? (c.cap === 0 ? '  (مفيش مندوب في الشيفت)' : '  (مليان)') : `  (فاضل ${num(c.cap - c.used)})`}`);
    });
    mount(timeF.input, opts.length ? [h('option', { value: '' }, 'اختار الساعة'), ...opts] : [h('option', { value: '' }, 'مفيش مواعيد فاضية في اليوم ده')]);
    if (keep && timeF.input.value !== keep) timeF.input.value = '';
  }
  function fillOrders() {
    const isDel = kindF.input.value === 'delivery';
    orderF.hidden = !isDel;
    const list = D().orders.filter((o) => o.stage === 'ready' && (!custF.input.value || o.cust === custF.input.value));
    mount(orderF.input, [h('option', { value: '' }, list.length ? 'اختار الطلب' : 'مفيش طلبات جاهزة للعميل ده'), ...list.map((o) => h('option', { value: o.id, selected: o.id === pre.orderId }, `${orderNo(o)}، ${cust(o.cust).name}`))]);
  }
  kindF.input.addEventListener('change', () => { fillTimes(timeF.input.value); fillOrders(); fillAddr(); });
  dateF.input.addEventListener('change', () => fillTimes(timeF.input.value));
  custF.input.addEventListener('change', () => { fillOrders(); fillAddr(); });
  fillTimes(pre.time);
  fillOrders();
  fillAddr();
  const form = h('form', { class: 'form cols', id: 'bkf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    [custF, timeF, orderF, addrF].forEach((f) => setError(f, ''));
    const k = has(KINDS, kindF.input.value) ? kindF.input.value : 'pickup';
    const d = dateF.input.value; const t = timeF.input.value; const cid = custF.input.value;
    let bad = null;
    if (!D().customers.some((c) => c.id === cid)) { setError(custF, 'اختار العميل'); bad = bad || custF; }
    if (!isDate(d) || !hoursOn(d)) { setError(timeF, 'اليوم ده إجازة'); bad = bad || timeF; }
    else if (!isTime(t) || !slotsOn(d).includes(t)) { setError(timeF, 'اختار ساعة من المواعيد المتاحة'); bad = bad || timeF; }
    else if (at(d, t) <= Date.now()) { setError(timeF, 'الميعاد ده فات'); bad = bad || timeF; }
    else if (!hasRoom(k, d, t)) { setError(timeF, 'الميعاد ده اتملى، اختار ساعة تانية'); bad = bad || timeF; fillTimes(''); }
    else if (liveBookings(d, t).some((x) => x.cust === cid)) { setError(timeF, 'العميل ده عنده ميعاد في نفس الساعة'); bad = bad || timeF; }
    const ad = cleanText(addrF.input.value).trim().slice(0, 120);
    if (k !== 'dropoff' && ad.length < 4) { setError(addrF, 'اكتب العنوان عشان المندوب يوصل'); bad = bad || addrF; }
    const oid = orderF.input.value;
    if (k === 'delivery') {
      const o = order(oid);
      if (!o || o.stage !== 'ready' || o.cust !== cid) { setError(orderF, 'اختار طلب جاهز للعميل ده'); bad = bad || orderF; }
      else if (D().bookings.some((x) => x.orderId === oid && x.kind === 'delivery' && x.status !== 'cancel' && x.status !== 'done')) { setError(orderF, 'الطلب ده ليه ميعاد توصيل خلاص'); bad = bad || orderF; }
    }
    if (bad) { bad.input.focus(); return; }
    const c = cust(cid);
    if (k !== 'dropoff' && !c.addr) { const rc = D().customers.find((x) => x.id === cid); if (rc) rc.addr = ad; }
    D().bookings.push({ id: uid('b'), kind: k, date: d, time: t, cust: cid, area: c.area, addr: k === 'dropoff' ? '' : ad, note: cleanText(noteF.input.value).trim().slice(0, 160), src: 'desk', status: 'confirmed', orderId: k === 'delivery' ? oid : null, created: Date.now() });
    if (k === 'delivery') { const o = order(oid); if (o && !o.delivery) o.delivery = true; }
    store.save();
    dlg.close('ok');
    toast(`اتحجز ${KINDS[k]} ${fmtDate(d, { day: true })} ${fmtTime(t)}`);
  } }, kindF, custF, dateF, timeF, orderF, addrF, noteF);
  const dlg = openDialog({ title: 'حجز جديد', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احجز', kind: 'primary', submit: true, form: 'bkf', close: false }] });
}
function bookingView(b) {
  const c = cust(b.cust);
  const o = b.orderId ? order(b.orderId) : null;
  const body = [
    h('div', { class: 'row-actions', style: { marginBottom: '10px' } }, kindTag(b.kind), b.src === 'online' ? badge('من صفحة الحجز', 'info') : badge('من المحل', 'neutral'),
      b.status === 'new' ? badge('مستني تأكيد', 'warn') : b.status === 'done' ? badge('خلص', 'ok') : b.status === 'cancel' ? badge('اتلغى', 'bad') : badge('متأكد', 'ok')),
    h('p', null, h('b', null, `${fmtDate(b.date, { day: true, year: true })}، ${fmtTime(b.time)}`)),
    h('p', { style: { marginTop: '8px' } }, custLine(c)),
    typeof b.typedName === 'string' && b.typedName ? h('p', { class: 'notice warn', style: { marginTop: '8px' } }, `الرقم ده متسجل باسم ${c.name}، واللي حجز كتب اسمه ${b.typedName}. اتأكد وانت بتكلمه.`) : null,
    b.kind !== 'dropoff' ? h('p', { class: 'muted' }, [b.area, b.addr].filter(Boolean).join('، ')) : null,
    b.note ? h('p', { class: 'notice', style: { marginTop: '10px' } }, b.note) : null,
    o ? h('p', { class: 'mini', style: { marginTop: '10px' } }, `${orderNo(o)}، ${STAGE[o.stage].l}${dueOf(o) ? `، باقي ${money(dueOf(o))}` : '، مدفوع'}`) : null,
  ];
  const acts = [];
  if (b.status === 'new' || b.status === 'confirmed') acts.push({ label: 'إلغاء الميعاد', kind: 'ghost', onClick: () => { setTimeout(async () => { if (await confirmBox('إلغاء الميعاد', `هيتلغي ميعاد ${c.name} ويفضى مكانه لحد تاني.`, { ok: 'إلغاء الميعاد', danger: true })) { b.status = 'cancel'; store.save(); toast('الميعاد اتلغى'); } }, 0); } });
  if (b.status === 'new') acts.push({ label: 'أكّد الميعاد', kind: 'primary', onClick: () => { if (!hasRoom(b.kind, b.date, b.time, b.id)) { toast('الساعة دي اتملت، كلم العميل واختار ميعاد تاني', 'warn'); return false; } b.status = 'confirmed'; store.save(); toast('الميعاد اتأكد، كلم العميل على الواتساب يعرف'); } });
  if (b.status === 'confirmed' && b.kind === 'pickup') acts.push({ label: 'استلمنا الهدوم، اعمل الطلب', kind: 'primary', onClick: () => { setTimeout(() => newOrderDialog({ cust: b.cust, delivery: true, bookingId: b.id }), 0); } });
  if (b.status === 'confirmed' && b.kind === 'dropoff') acts.push({ label: 'العميل جه، اعمل الطلب', kind: 'primary', onClick: () => { setTimeout(() => newOrderDialog({ cust: b.cust, bookingId: b.id }), 0); } });
  if (b.status === 'confirmed' && b.kind === 'delivery') acts.push({ label: 'اتوصّل', kind: 'primary', onClick: () => { if (o && o.stage === 'ready') { setTimeout(() => handOver(o), 0); } else { b.status = 'done'; store.save(); toast('الميعاد خلص'); } } });
  openDialog({ title: `${KINDS[b.kind]}، ${c.name}`, body, actions: acts.length ? acts : [{ label: 'تمام', kind: 'primary' }] });
}

// ------------------------------------------------------------------ screen: customers
function viewCustomers() {
  let q = ui.custQ || '';
  const holder = h('div');
  const stats = (c) => { const os = D().orders.filter((o) => o.cust === c.id); return { n: os.length, last: os.reduce((m, o) => Math.max(m, o.created), 0), due: sum(os, dueOf) }; };
  function paint() {
    const list = D().customers.filter((c) => matches(q, c.name, c.phone, c.area)).map((c) => ({ c, s: stats(c) })).sort((a, b) => b.s.last - a.s.last);
    mount(holder, h('div', { class: 'card' }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['العميل', 'الموبايل', 'المنطقة', 'الطلبات', 'آخر طلب', 'عليه'].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, list.length ? list.map(({ c, s }) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'العميل' }, h('button', { type: 'button', class: 'linkish', 'data-fk': `c-${c.id}`, onclick: () => customerDialog(c.id) }, c.name)),
        h('td', { 'data-l': 'الموبايل', class: 'num ltr' }, fmtPhone(c.phone)),
        h('td', { 'data-l': 'المنطقة' }, c.area),
        h('td', { 'data-l': 'الطلبات', class: 'num' }, num(s.n)),
        h('td', { 'data-l': 'آخر طلب' }, s.last ? fmtDate(new Date(s.last)) : 'لسه'),
        h('td', { 'data-l': 'عليه', class: 'num' }, s.due ? badge(money(s.due), 'warn') : money(0)))) : h('tr', null, h('td', { colspan: '6' }, empty(STACK, 'مفيش عميل بالاسم ده', null))))))));
  }
  page('customers', 'العملاء', `${cnt(D().customers.length, 'عميل واحد', 'عميلين', 'عملاء', 'عميل', 'مفيش عملاء')}`, [h('button', { type: 'button', class: 'btn btn-primary', onclick: () => newOrderDialog() }, icon(I.plus), 'طلب جديد')],
    h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', placeholder: 'دوّر بالاسم أو الموبايل أو المنطقة', 'aria-label': 'بحث في العملاء', value: q, 'data-fk': 'cust-q', oninput: debounce((e) => { q = e.target.value; ui.custQ = q; paint(); }) }))), holder);
  paint();
}
function customerDialog(id) {
  const c = D().customers.find((x) => x.id === id);
  if (!c) return;
  const os = D().orders.filter((o) => o.cust === id).sort((a, b) => b.created - a.created);
  openDialog({ title: c.name, size: 'lg', body: [
    h('p', { class: 'muted' }, h('span', { class: 'num ltr' }, fmtPhone(c.phone)), `، ${c.area}${c.addr ? `، ${c.addr}` : ''}`),
    h('div', { class: 'stats', style: { marginTop: '12px' } },
      stat(I.orders, 'عدد الطلبات', num(os.length)), stat(I.money, 'دفع لحد دلوقتي', money(sum(os, paidOf))), stat(I.wallet, 'عليه', money(sum(os, dueOf))), stat(I.cal, 'عميل من', fmtDate(c.since || today(), { year: true }))),
    os.length ? h('ul', { class: 'list' }, os.slice(0, 12).map((o) => h('li', null, h('div', { class: 'grow' }, h('div', null, orderNo(o)), h('div', { class: 'sub' }, `${fmtDate(new Date(o.created))}، ${pl(pieces(o), ['قطعة', 'قطعتين', 'قطع'])}`)), stageBadge(o.stage), h('span', { class: 'num' }, money(totalOf(o))), h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { setTimeout(() => orderDialog(o.id), 0); } }, 'افتح')))) : empty(null, 'لسه معملش طلبات', null),
  ], actions: [{ label: 'عدّل البيانات', onClick: () => { setTimeout(() => customerEdit(c), 0); } }, { label: 'طلب جديد للعميل', kind: 'primary', onClick: () => { setTimeout(() => newOrderDialog({ cust: c.id }), 0); } }] });
}
function customerEdit(c) {
  const name = field({ label: 'الاسم', name: 'name', required: true, value: c.name, attrs: { maxlength: '60', autocomplete: 'off' } });
  const phone = field({ label: 'الموبايل', name: 'phone', type: 'tel', required: true, value: c.phone, attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'off' } });
  const area = field({ label: 'المنطقة', name: 'area', type: 'select', options: AREAS, value: c.area });
  const addr = field({ label: 'العنوان', name: 'addr', wide: true, value: c.addr, attrs: { maxlength: '120' } });
  const form = h('form', { class: 'form cols', id: 'cef', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const nm = cleanText(name.input.value).trim();
    const ph = normPhone(phone.input.value);
    setError(name, nm.length < 2 ? 'اكتب الاسم' : '');
    setError(phone, !ph ? 'رقم موبايل مصري 11 رقم يبدأ بـ 01' : D().customers.some((x) => x.phone === ph && x.id !== c.id) ? 'الرقم ده متسجل لعميل تاني' : '');
    if (nm.length < 2 || !ph || D().customers.some((x) => x.phone === ph && x.id !== c.id)) return;
    Object.assign(c, { name: nm.slice(0, 60), phone: ph, area: AREAS.includes(area.input.value) ? area.input.value : c.area, addr: cleanText(addr.input.value).trim().slice(0, 120) });
    store.save(); dlg.close('ok'); toast('بيانات العميل اتعدلت');
  } }, name, phone, area, addr);
  const dlg = openDialog({ title: `تعديل ${c.name}`, body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', submit: true, form: 'cef', close: false }] });
}

// ------------------------------------------------------------------ screen: team
function viewTeam() {
  const d = today();
  const now = Date.now();
  const weekDays = []; for (let i = 6; i >= 0; i--) weekDays.push(iso(addDays(new Date(), -i)));
  const cards = D().staff.map((s) => {
    const k = tplOf(s.id, d);
    const a = attFor(s.id, d);
    const on = onShiftAt(s, now);
    let status;
    if (!k) status = badge('إجازة النهارده', 'neutral');
    else if (a && a.out) status = badge(`مشي ${fmtTime(hhmm(a.out))}`, 'neutral');
    else if (a) status = badge(lateBy(a) > 15 ? `حاضر، اتأخر ${pl(lateBy(a), ['دقيقة', 'دقيقتين', 'دقايق'])}` : `حاضر من ${fmtTime(hhmm(a.in))}`, lateBy(a) > 15 ? 'warn' : 'ok');
    else if (on) status = badge('لسه ماسجلش حضور', 'bad');
    else status = badge(at(d, tplTimes(k)[0]) > now ? `شيفته ${fmtTime(tplTimes(k)[0])}` : 'الشيفت خلص', 'neutral');
    const btn = !k ? null : !a ? h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `att-${s.id}`, disabled: at(d, tplTimes(k)[0]) - 2 * HOUR > now, onclick: () => { D().attendance.push({ id: uid('a'), staff: s.id, date: d, in: Date.now(), out: null, wage: int(s.wage, 0, 1e5) }); store.save(); toast(`اتسجل حضور ${s.name}`); } }, icon(I.login, 'ic-sm'), 'سجّل حضور')
      : !a.out ? h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `att-${s.id}`, onclick: () => { a.out = Date.now(); store.save(); toast(`اتسجل انصراف ${s.name}`); } }, icon(I.logout, 'ic-sm'), 'سجّل انصراف') : null;
    return h('article', { class: 'card person' },
      h('div', { class: 'row' }, h('span', { class: 'avatar', style: { '--av': ROLE_COLOR[s.role] } }, initials(s.name)),
        h('div', { class: 'grow' }, h('h2', { style: { fontSize: '16px' } }, s.name), h('div', { class: 'sub' }, ROLES[s.role])),
        h('button', { type: 'button', class: 'icon-btn', 'data-fk': `se-${s.id}`, 'aria-label': `تعديل بيانات ${s.name}`, onclick: () => staffDialog(s) }, icon(['M4 20h4l10-10-4-4L4 16z', 'M13.5 6.5l4 4']))),
      h('div', { class: 'sub' }, k ? `${TPL_L[k]}: ${fmtTime(tplTimes(k)[0])} لـ ${fmtTime(tplTimes(k)[1])}` : 'مفيش شيفت النهارده'),
      h('div', { class: 'row-actions', style: { alignItems: 'center' } }, status, btn));
  });
  const attTable = h('section', { class: 'card', style: { marginTop: '16px' }, 'aria-labelledby': 'att-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'att-h' }, 'الحضور آخر 7 أيام'), h('span', { class: 'muted' }, 'الساعة دخول وخروج، والأصفر تأخير أكتر من ربع ساعة')),
    h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' },
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'الموظف'), weekDays.map((x) => h('th', { scope: 'col' }, `${dayName(x)} ${toDate(x).getDate()}`)), h('th', { scope: 'col' }, 'أيام'))),
      h('tbody', null, D().staff.map((s) => {
        let n = 0;
        return h('tr', null, h('th', { scope: 'row', class: 'nowrap', style: { fontWeight: 500 } }, s.name), weekDays.map((x) => {
          const a = attFor(s.id, x);
          const k = tplOf(s.id, x);
          if (a) n++;
          return h('td', { class: 'nowrap', style: { fontSize: '13px' } }, a ? h('span', { class: lateBy(a) > 15 ? 'badge b-warn' : '' }, `${fmtTime(hhmm(a.in))}${a.out ? ` لـ ${fmtTime(hhmm(a.out))}` : ''}`) : k && at(x, tplTimes(k)[1]) < now ? h('span', { class: 'neg' }, 'غياب') : h('span', { class: 'muted' }, k ? '' : 'إجازة'));
        }), h('td', { class: 'num' }, num(n)));
      })))));
  page('team', 'الموظفين والحضور', `${num(D().staff.filter((s) => onShiftAt(s, now)).length)} في الشيفت دلوقتي من ${num(D().staff.length)}`,
    [h('a', { class: 'btn', href: '#/time' }, icon(I.clock), 'جدول الشيفتات'), h('button', { type: 'button', class: 'btn btn-primary', onclick: () => staffDialog(null) }, icon(I.plus), 'موظف جديد')],
    h('div', { class: 'staff-grid' }, cards), attTable);
}
function staffDialog(s) {
  const name = field({ label: 'الاسم', name: 'name', required: true, value: s ? s.name : '', attrs: { maxlength: '50', autocomplete: 'off' } });
  const role = field({ label: 'الوظيفة', name: 'role', type: 'select', options: Object.entries(ROLES), value: s ? s.role : 'desk' });
  const phone = field({ label: 'الموبايل', name: 'phone', type: 'tel', value: s ? s.phone : '', attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'off' } });
  const wage = field({ label: 'اليومية (جنيه)', name: 'wage', type: 'number', required: true, value: s ? s.wage : 280, attrs: { min: '0', inputmode: 'numeric' }, hint: 'بتتحسب في الحسابات على الأيام اللي حضرها' });
  const form = h('form', { class: 'form cols', id: 'stf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const nm = cleanText(name.input.value).trim();
    const ph = phone.input.value.trim() ? normPhone(phone.input.value) : '';
    setError(name, nm.length < 2 ? 'اكتب الاسم' : '');
    setError(phone, ph === null ? 'رقم موبايل مصري 11 رقم يبدأ بـ 01' : '');
    if (nm.length < 2 || ph === null) return;
    const rec = s || { id: uid('s') };
    Object.assign(rec, { name: nm.slice(0, 50), role: has(ROLES, role.input.value) ? role.input.value : 'desk', phone: ph || '', wage: int(wage.input.value, 0, 1e5) });
    if (!s) D().staff.push(rec);
    store.save();
    dlg.close('ok');
    toast(s ? 'البيانات اتعدلت' : `${rec.name} اتضاف، حدد شيفتاته من جدول الشيفتات`);
  } }, name, role, phone, wage);
  const acts = [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', submit: true, form: 'stf', close: false }];
  if (s) acts.unshift({ label: 'شيله من الفريق', kind: 'ghost', onClick: () => { setTimeout(async () => { if (await confirmBox('شيل الموظف', `${s.name} هيتشال من الفريق والشيفتات. الحضور القديم بتاعه هيفضل في الحسابات.`, { ok: 'شيله', danger: true })) { D().staff = D().staff.filter((x) => x.id !== s.id); for (const k of Object.keys(D().shifts)) if (k.startsWith(`${s.id}:`)) delete D().shifts[k]; store.save(); toast('اتشال من الفريق'); } }, 0); } });
  const dlg = openDialog({ title: s ? `تعديل ${s.name}` : 'موظف جديد', body: form, actions: acts });
}

// ------------------------------------------------------------------ screen: time (hours + shifts)
let repaintRoster = () => {};
store.onChange(() => repaintRoster());
function viewTime() {
  const set = D().settings;
  // opening hours
  const rows = WEEK.map((wd) => {
    const cur = set.hours[wd];
    const on = h('input', { type: 'checkbox', checked: !!cur, 'aria-label': `مفتوح يوم ${dayName(addDays(new Date(2026, 0, 4), wd))}` });
    const dn = dayName(addDays(new Date(2026, 0, 4), wd));
    const a = h('input', { type: 'time', value: cur ? cur[0] : '09:00', step: '1800', dir: 'ltr', 'aria-label': `${dn}: بيفتح الساعة` });
    const b = h('input', { type: 'time', value: cur ? cur[1] : '22:00', step: '1800', dir: 'ltr', 'aria-label': `${dn}: بيقفل الساعة` });
    const sync = () => { a.disabled = !on.checked; b.disabled = !on.checked; };
    on.addEventListener('change', sync); sync();
    return { wd, on, a, b, el: h('div', { class: 'hours-row' }, h('span', null, dayName(addDays(new Date(2026, 0, 4), wd))), h('label', { class: 'check' }, on, h('span', { class: 'sr' }, 'مفتوح')), a, b) };
  });
  const hoursErr = h('p', { class: 'err neg', 'aria-live': 'polite' });
  const hoursCard = h('section', { class: 'card card-pad', 'aria-labelledby': 'hr-h' },
    h('h2', { id: 'hr-h', style: { fontSize: '17px', marginBottom: '4px' } }, 'ساعات العمل'),
    h('p', { class: 'mini', style: { marginBottom: '12px' } }, 'منها بيتحسب الميعاد المتوقع لكل طلب، والمواعيد اللي العميل يقدر يحجزها، وحالة المحل في الشريط اللي فوق.'),
    h('div', { class: 'hours' }, rows.map((r) => r.el)), hoursErr,
    h('button', { type: 'button', class: 'btn btn-primary', style: { marginTop: '12px' }, onclick: () => {
      const next = set.hours.slice();
      for (const r of rows) {
        if (!r.on.checked) { next[r.wd] = null; continue; }
        if (!isTime(r.a.value) || !isTime(r.b.value) || toMin(r.a.value) >= toMin(r.b.value)) { hoursErr.textContent = `يوم ${dayName(addDays(new Date(2026, 0, 4), r.wd))}: وقت الفتح لازم يبقى قبل وقت القفل.`; r.a.focus(); return; }
        next[r.wd] = [r.a.value, r.b.value];
      }
      if (next.every((x) => !x)) { hoursErr.textContent = 'لازم يبقى فيه يوم واحد مفتوح على الأقل.'; return; }
      hoursErr.textContent = '';
      set.hours = next; store.save(); toast('ساعات العمل اتحفظت');
    } }, 'احفظ ساعات العمل'));

  // shift templates
  const tplRows = TPLS.map((k) => ({ k, a: h('input', { type: 'time', value: set.tpl[k][0], step: '1800', dir: 'ltr', 'aria-label': `بداية ${TPL_L[k]}` }), b: h('input', { type: 'time', value: set.tpl[k][1], step: '1800', dir: 'ltr', 'aria-label': `نهاية ${TPL_L[k]}` }) }));
  const tplErr = h('p', { class: 'err neg', 'aria-live': 'polite' });
  const tplCard = h('section', { class: 'card card-pad', 'aria-labelledby': 'tp-h' },
    h('h2', { id: 'tp-h', style: { fontSize: '17px', marginBottom: '12px' } }, 'مواعيد الشيفتات'),
    h('div', { class: 'hours' }, tplRows.map((r) => h('div', { class: 'hours-row', style: { gridTemplateColumns: '90px minmax(0,1fr) minmax(0,1fr)' } }, h('span', null, TPL_L[r.k]), r.a, r.b))), tplErr,
    h('button', { type: 'button', class: 'btn btn-primary', style: { marginTop: '12px' }, onclick: () => {
      for (const r of tplRows) if (!isTime(r.a.value) || !isTime(r.b.value) || toMin(r.a.value) >= toMin(r.b.value)) { tplErr.textContent = `${TPL_L[r.k]}: البداية لازم تبقى قبل النهاية.`; r.a.focus(); return; }
      tplErr.textContent = '';
      for (const r of tplRows) set.tpl[r.k] = [r.a.value, r.b.value];
      store.save(); toast('مواعيد الشيفتات اتحفظت');
    } }, 'احفظ المواعيد'));

  // booking + pricing rules
  const slotF = field({ label: 'مدة كل ميعاد', name: 'slot', type: 'select', options: [['30', 'نص ساعة'], ['60', 'ساعة']], value: String(set.slotMin) });
  const capF = field({ label: 'زباين في المحل في نفس الميعاد', name: 'cap', type: 'number', value: set.dropCap, attrs: { min: '1', max: '20', inputmode: 'numeric' } });
  const feeF = field({ label: 'سعر التوصيل (جنيه)', name: 'fee', type: 'number', value: set.deliveryFee, attrs: { min: '0', max: '500', inputmode: 'numeric' } });
  const urgF = field({ label: 'زيادة المستعجل (%)', name: 'urg', type: 'number', value: set.urgentPct, attrs: { min: '0', max: '200', inputmode: 'numeric' } });
  const rulesCard = h('section', { class: 'card card-pad', 'aria-labelledby': 'ru-h' },
    h('h2', { id: 'ru-h', style: { fontSize: '17px', marginBottom: '12px' } }, 'قواعد الحجز والأسعار'),
    h('div', { class: 'form cols' }, slotF, capF, feeF, urgF),
    h('button', { type: 'button', class: 'btn btn-primary', style: { marginTop: '12px' }, onclick: () => {
      set.slotMin = slotF.input.value === '30' ? 30 : 60;
      set.dropCap = int(capF.input.value, 1, 20); set.deliveryFee = int(feeF.input.value, 0, 500); set.urgentPct = int(urgF.input.value, 0, 200);
      store.save(); toast('القواعد اتحفظت');
    } }, 'احفظ القواعد'));

  // weekly roster
  const grid = h('div', { class: 'tbl-wrap' });
  const cover = h('div');
  function paintGrid() {
    mount(grid, h('table', { class: 'wk' },
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'الموظف'), WEEK.map((wd) => h('th', { scope: 'col' }, dayName(addDays(new Date(2026, 0, 4), wd)))))),
      h('tbody', null, D().staff.map((s) => h('tr', null, h('th', { scope: 'row', class: 'who' }, s.name, h('div', { class: 'sub' }, ROLES[s.role])), WEEK.map((wd) => {
        const key = `${s.id}:${wd}`;
        const k = TPLS.includes(D().shifts[key]) ? D().shifts[key] : null;
        const closed = !set.hours[wd];
        return h('td', null, h('button', { type: 'button', class: ['sh', k, closed && 'off-day'], 'data-fk': `sh-${key}`, disabled: closed, 'aria-label': `${s.name}، ${dayName(addDays(new Date(2026, 0, 4), wd))}: ${k ? TPL_L[k] : 'إجازة'}. دوس عشان تغيّر`, onclick: () => {
          const order = [null, 'am', 'pm', 'full'];
          const nxt = order[(order.indexOf(k) + 1) % order.length];
          if (nxt) D().shifts[key] = nxt; else delete D().shifts[key];
          store.save();
        } }, closed ? 'مقفول' : k ? TPL_L[k] : 'إجازة'));
      }))))));
    // coverage warnings per open day
    const warns = [];
    for (const wd of WEEK) {
      if (!set.hours[wd]) continue;
      const dn = dayName(addDays(new Date(2026, 0, 4), wd));
      const onDay = D().staff.filter((s) => TPLS.includes(D().shifts[`${s.id}:${wd}`]));
      for (const r of ['desk', 'wash', 'iron', 'driver']) if (!onDay.some((s) => s.role === r)) warns.push(`${dn}: مفيش ${ROLES[r]} في أي شيفت`);
      const [oa, ob] = set.hours[wd];
      const covered = (m) => onDay.some((s) => s.role === 'desk' && (() => { const [a, b] = set.tpl[D().shifts[`${s.id}:${wd}`]]; return m >= toMin(a) && m < toMin(b); })());
      const gaps = [];
      for (let m = toMin(oa); m < toMin(ob); m += 30) if (!covered(m)) gaps.push(m);
      if (gaps.length && onDay.some((s) => s.role === 'desk')) warns.push(`${dn}: الكاشير مش موجود من ${fmtTime(fromMin(gaps[0]))} لحد ${fmtTime(fromMin(gaps[gaps.length - 1] + 30))} والمحل مفتوح`);
    }
    mount(cover, warns.length ? h('ul', { class: 'notice warn', style: { display: 'grid', gap: '4px', marginTop: '12px' } }, warns.slice(0, 8).map((w) => h('li', null, w))) : h('p', { class: 'notice', style: { marginTop: '12px' } }, 'كل أيام الشغل فيها استقبال وغسيل وكي ومندوب، والكاشير موجود طول ساعات الفتح.'));
  }
  repaintRoster = () => {
    if (app.dataset.route !== 'time' || !document.contains(grid)) return;
    const fk = document.activeElement && document.activeElement.getAttribute('data-fk');
    paintGrid();
    const el = fk && grid.querySelector(`[data-fk="${CSS.escape(fk)}"]`);
    if (el) el.focus();
  };
  const rosterCard = h('section', { class: 'card card-pad', style: { marginTop: '16px' }, 'aria-labelledby': 'ro-h' },
    h('h2', { id: 'ro-h', style: { fontSize: '17px', marginBottom: '4px' } }, 'جدول الشيفتات الأسبوعي'),
    h('p', { class: 'mini', style: { marginBottom: '12px' } }, 'دوس على أي خانة عشان تغيّر بين إجازة وصباحي ومسائي ويوم كامل. عدد المندوبين في كل ساعة هو اللي بيحدد كام زيارة استلام وتوصيل ينفع تتحجز، وعدد الغسالين والمكوجية بيحدد وقت الانتظار.'),
    h('div', { class: 'legend', style: { marginBottom: '10px' } }, TPLS.map((k) => h('span', null, h('i', { style: { background: k === 'am' ? '#63c5ff' : k === 'pm' ? '#f0b35a' : '#4ade80' } }), `${TPL_L[k]} ${fmtTime(set.tpl[k][0])} لـ ${fmtTime(set.tpl[k][1])}`))),
    grid, cover);
  paintGrid();
  page('time', 'ساعات العمل والشيفتات', 'الوقت اللي بيمشي عليه المحل كله', null,
    hoursCard, h('div', { class: 'grid g2', style: { marginTop: '16px' } }, tplCard, rulesCard), rosterCard);
}

// ------------------------------------------------------------------ screen: money
function viewMoney() {
  const d = today();
  const per = ui.money;
  const from = per === 'day' ? d : per === 'week' ? iso(addDays(new Date(), -6)) : iso(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const inRange = (x) => x >= from && x <= d;
  const pays = D().orders.flatMap((o) => o.pays.map((p) => ({ ...p, o }))).filter((p) => okTs(p.at) && inRange(iso(new Date(p.at))));
  const income = sum(pays, (p) => p.a);
  const exps = D().expenses.filter((e) => isDate(e.date) && inRange(e.date)).sort((a, b) => b.date.localeCompare(a.date));
  const expTotal = sum(exps, (e) => e.a);
  const wages = wagesBetween(from, d);
  const net = income - expTotal - wages;
  const owed = sum(D().orders, dueOf);
  const byM = PAY.map((m) => [m, sum(pays.filter((p) => p.m === m), (p) => p.a)]);
  // value of work received in the period, by service
  const ordersIn = D().orders.filter((o) => inRange(iso(new Date(o.created))));
  const bySvc = Object.keys(SVCS).map((s) => [s, sum(ordersIn.flatMap((o) => o.items).filter((x) => x.s === s), (x) => priceOf(x.k, x.s) * int(x.q, 0, 999))]);
  const svcMax = Math.max(1, ...bySvc.map((x) => x[1]));
  const chartDays = []; for (let i = 13; i >= 0; i--) chartDays.push(iso(addDays(new Date(), -i)));
  const allPays = D().orders.flatMap((o) => o.pays);
  const dayVals = chartDays.map((x) => ({ x, v: sum(allPays.filter((p) => okTs(p.at) && iso(new Date(p.at)) === x), (p) => p.a) }));
  const vMax = Math.max(1, ...dayVals.map((y) => y.v));
  const chart = h('div', { class: 'bars', role: 'img', 'aria-label': `اللي اتحصّل كل يوم آخر 14 يوم: ${dayVals.map((y) => `${fmtDate(y.x)} ${money(y.v)}`).join('، ')}` },
    dayVals.map((y) => h('div', { class: ['bar-col', y.x === d && 'hi'], title: `${dayName(y.x)} ${fmtDate(y.x)}: ${money(y.v)}` }, h('i', { style: { height: `${Math.max(y.v ? 3 : 0, (y.v / vMax) * 100)}%` } }), h('span', null, String(toDate(y.x).getDate())))));

  // cash drawer close for today
  const cashIn = sum(allPays.filter((p) => p.m === 'كاش' && okTs(p.at) && iso(new Date(p.at)) === d), (p) => p.a);
  const cashOut = sum(D().expenses.filter((e) => e.date === d && e.m === 'كاش'), (e) => e.a);
  const flt = int(D().settings.float ?? 500, 0, 1e6);
  const expected = flt + cashIn - cashOut;
  const closed = D().closes.find((c) => c.date === d);
  const counted = field({ label: 'الكاش اللي في الدرج فعلا', name: 'cnt', type: 'number', attrs: { min: '0', inputmode: 'numeric' } });
  const cnote = field({ label: 'ملاحظة', name: 'cn', attrs: { maxlength: '120' } });
  const closeCard = h('section', { class: 'card card-pad', 'aria-labelledby': 'cl-h' },
    h('h2', { id: 'cl-h', style: { fontSize: '17px', marginBottom: '8px' } }, 'تقفيل الخزنة النهارده'),
    h('div', { class: 'totals' },
      h('div', null, h('span', null, 'فكة أول اليوم'), h('span', { class: 'num' }, money(flt))),
      h('div', null, h('span', null, 'كاش دخل'), h('span', { class: 'num pos' }, money(cashIn))),
      h('div', null, h('span', null, 'مصروفات كاش'), h('span', { class: 'num neg' }, `- ${money(cashOut)}`)),
      h('div', { class: 'grand' }, h('span', null, 'المفروض يبقى في الدرج'), h('span', { class: 'num' }, money(expected)))),
    closed ? h('p', { class: closed.counted === closed.expected ? 'notice' : 'notice warn', style: { marginTop: '12px' } },
      `اتقفلت الساعة ${fmtTime(hhmm(closed.at))}: اتعد ${money(closed.counted)}، ${closed.counted === closed.expected ? 'مظبوط' : closed.counted > closed.expected ? `زيادة ${money(closed.counted - closed.expected)}` : `ناقص ${money(closed.expected - closed.counted)}`}${closed.note ? `، ${closed.note}` : ''}.`,
      closed.expected !== expected ? ` من ساعتها دخل أو خرج كاش، والمفروض دلوقتي ${money(expected)}.` : '',
      h('button', { type: 'button', class: 'btn btn-sm', style: { marginTop: '10px', display: 'flex' }, onclick: () => { D().closes = D().closes.filter((c) => c !== closed); store.save(); toast('التقفيل اتلغى، اعد الدرج تاني'); } }, 'اعد الدرج تاني'))
      : h('form', { class: 'form', style: { marginTop: '12px' }, novalidate: true, onsubmit: (e) => {
        e.preventDefault();
        const v = counted.input.value.trim();
        setError(counted, v === '' ? 'اكتب المبلغ اللي اتعد' : '');
        if (v === '') { counted.input.focus(); return; }
        D().closes.push({ date: d, expected, counted: int(v, 0, 1e8), note: cleanText(cnote.input.value).trim().slice(0, 120), at: Date.now() });
        store.save(); toast('الخزنة اتقفلت');
      } }, counted, cnote, h('button', { type: 'submit', class: 'btn btn-primary' }, 'قفّل الخزنة')));

  const expCard = h('section', { class: 'card', 'aria-labelledby': 'ex-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'ex-h' }, 'المصروفات'), h('button', { type: 'button', class: 'btn btn-sm', onclick: expenseDialog }, icon(I.plus, 'ic-sm'), 'مصروف جديد')),
    exps.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['اليوم', 'البند', 'المبلغ', 'الدفع', ''].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, exps.slice(0, 40).map((e) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'اليوم' }, fmtDate(e.date)),
        h('td', { 'data-l': 'البند' }, e.cat, e.note ? h('div', { class: 'sub' }, e.note) : null),
        h('td', { 'data-l': 'المبلغ', class: 'num' }, money(e.a)),
        h('td', { 'data-l': 'الدفع' }, e.m),
        h('td', { 'data-l': '' }, h('button', { type: 'button', class: 'icon-btn', 'aria-label': `امسح مصروف ${e.cat}`, onclick: async () => { if (await confirmBox('مسح المصروف', `هيتمسح ${e.cat} بمبلغ ${money(e.a)}.`, { ok: 'امسح', danger: true })) { D().expenses = D().expenses.filter((x) => x.id !== e.id); store.save(); toast('المصروف اتمسح'); } } }, icon(I.x)))))))) : empty(null, 'مفيش مصروفات في الفترة دي', null));

  page('money', 'الحسابات', per === 'day' ? 'النهارده' : per === 'week' ? 'آخر 7 أيام' : 'من أول الشهر',
    [seg('mp', [['day', 'النهارده'], ['week', 'آخر 7 أيام'], ['month', 'الشهر ده']], per, (v) => { ui.money = v; refreshKeepFocus(); }, 'الفترة')],
    h('div', { class: 'stats' },
      stat(I.money, 'اتحصّل', money(income), `${pl(new Set(pays.map((p) => p.o.id)).size, ['طلب', 'طلبين', 'طلبات'], 'مفيش طلبات')}`),
      stat(I.wallet, 'مصروفات', money(expTotal), `${pl(exps.length, ['بند', 'بندين', 'بنود'], 'مفيش')}`),
      stat(I.staff, 'يوميات الموظفين', money(wages), 'محسوبة من الحضور'),
      stat(I.check, 'الصافي', h('span', { class: net >= 0 ? 'pos' : 'neg' }, money(net)), 'اللي اتحصّل ناقص المصروفات واليوميات')),
    h('p', { class: 'notice', style: { marginBottom: '16px' } }, `فلوس لسه ماتحصّلتش من العملاء (طلبات في المحل أو اتسلمت آجل): ${money(owed)}`),
    h('div', { class: 'grid g-side-l', style: { marginBottom: '16px' } },
      h('section', { class: 'card', 'aria-labelledby': 'ch-h' }, h('div', { class: 'card-head' }, h('h2', { id: 'ch-h' }, 'اللي اتحصّل كل يوم'), h('span', { class: 'muted' }, 'آخر 14 يوم')), h('div', { class: 'card-pad' }, chart)),
      h('section', { class: 'card', 'aria-labelledby': 'sp-h' }, h('div', { class: 'card-head' }, h('h2', { id: 'sp-h' }, 'الفلوس دخلت إزاي')),
        h('div', { class: 'ledger-split' }, byM.map(([m, v]) => h('div', { class: 'split-row' }, h('span', null, m), h('b', { class: 'num' }, money(v)))),
          h('span', { class: 'kick', style: { marginTop: '8px' } }, 'قيمة الشغل اللي اتستلم حسب الخدمة'),
          bySvc.map(([s, v]) => h('div', { class: 'lane-row', style: { gridTemplateColumns: '90px 1fr auto' } }, h('span', null, SVCS[s]), h('span', { class: 'lane-bar' }, h('i', { style: { width: `${(v / svcMax) * 100}%`, background: 'var(--acc)' } })), h('span', { class: 'num' }, money(v))))))),
    h('div', { class: 'grid g-side-l' }, expCard, closeCard));
}
function expenseDialog() {
  const cat = field({ label: 'البند', name: 'cat', type: 'select', options: EXP_CATS });
  const amt = field({ label: 'المبلغ (جنيه)', name: 'a', type: 'number', required: true, attrs: { min: '1', inputmode: 'numeric' } });
  const m = field({ label: 'اتدفع إزاي', name: 'm', type: 'select', options: PAY });
  const date = field({ label: 'اليوم', name: 'date', type: 'date', value: today(), attrs: { max: today() } });
  const note = field({ label: 'تفاصيل', name: 'note', wide: true, attrs: { maxlength: '120' } });
  const form = h('form', { class: 'form cols', id: 'exf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const a = int(amt.input.value, 0, 1e8);
    setError(amt, a < 1 ? 'اكتب المبلغ' : '');
    setError(date, !isDate(date.input.value) || date.input.value > today() ? 'اختار يوم النهارده أو قبله' : '');
    if (a < 1 || !isDate(date.input.value) || date.input.value > today()) return;
    D().expenses.push({ id: uid('e'), date: date.input.value, cat: EXP_CATS.includes(cat.input.value) ? cat.input.value : 'تانية', a, m: PAY.includes(m.input.value) ? m.input.value : 'كاش', note: cleanText(note.input.value).trim().slice(0, 120) });
    store.save(); dlg.close('ok'); toast('المصروف اتسجل');
  } }, cat, amt, m, date, note);
  const dlg = openDialog({ title: 'مصروف جديد', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل', kind: 'primary', submit: true, form: 'exf', close: false }] });
}

// ------------------------------------------------------------------ customer booking page
function viewClient() {
  app.dataset.route = 'client';
  main = null;
  document.title = `احجز مع ${BIZ} (نسخة تجريبية)`;
  const st = { kind: 'pickup', date: null, time: null };
  const days = [];
  for (let i = 0; i < 10 && days.length < 7; i++) { const d = iso(addDays(new Date(), i)); if (hoursOn(d) && slotsOn(d).some((t) => at(d, t) > Date.now() + 30 * MIN)) days.push(d); }
  st.date = days[0] || null;
  const kindBox = h('div', { class: 'opts', role: 'group', 'aria-label': 'نوع الخدمة' });
  const dayBox = h('div', { class: 'daypick', role: 'group', 'aria-label': 'اليوم' });
  const timeBox = h('div', { class: 'times', role: 'group', 'aria-label': 'الساعة' });
  const timeErr = h('p', { class: 'err neg', 'aria-live': 'assertive', id: 'time-err' });
  const name = field({ label: 'الاسم', name: 'name', required: true, attrs: { maxlength: '60', autocomplete: 'name' } });
  const phone = field({ label: 'رقم الموبايل (واتساب)', name: 'phone', type: 'tel', required: true, attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'tel' } });
  const area = field({ label: 'المنطقة', name: 'area', type: 'select', options: AREAS });
  const addr = field({ label: 'العنوان بالتفصيل', name: 'addr', attrs: { maxlength: '120', autocomplete: 'street-address' }, hint: 'الشارع ورقم العمارة والدور' });
  const note = field({ label: 'عايز تقولنا حاجة؟', name: 'note', type: 'textarea', rows: 2, wide: true, attrs: { maxlength: '160' }, hint: 'مثلا: بطانيتين ولحاف، أو بدلة محتاجها يوم معين' });
  const consent = h('input', { type: 'checkbox', required: true, id: 'cons' });
  const consentErr = h('p', { class: 'err neg', 'aria-live': 'polite' });
  const addrWrap = h('div', { class: 'form cols wide' }, area, addr);
  function paintKind() {
    mount(kindBox, [['pickup', 'مندوب ييجي ياخدها', `بنستلم من البيت ونرجعها مغسولة. التوصيل ${money(D().settings.deliveryFee)}.`], ['dropoff', 'هعدّيها على المحل', 'احجز ساعة تيجي فيها من غير ما تستنى.']].map(([k, l, s]) => h('button', { type: 'button', class: 'opt', 'aria-pressed': String(st.kind === k), onclick: () => { st.kind = k; st.time = null; paintKind(); paintTimes(); addrWrap.hidden = k !== 'pickup'; } }, h('b', null, l), h('span', null, s))));
  }
  function paintDays() {
    mount(dayBox, days.length ? days.map((d) => h('button', { type: 'button', 'aria-pressed': String(st.date === d), onclick: () => { st.date = d; st.time = null; paintDays(); paintTimes(); } }, h('span', null, d === today() ? 'النهارده' : dayName(d)), h('b', { class: 'num' }, toDate(d).getDate()), h('span', null, fmtDate(d).split(' ')[1]))) : h('p', { class: 'muted' }, 'مفيش أيام متاحة للحجز دلوقتي.'));
  }
  function paintTimes() {
    if (!st.date) { mount(timeBox); return; }
    const opts = slotsOn(st.date).filter((t) => at(st.date, t) > Date.now() + 30 * MIN);
    mount(timeBox, opts.length ? opts.map((t) => { const free = hasRoom(st.kind, st.date, t); return h('button', { type: 'button', disabled: !free, 'aria-pressed': String(st.time === t), 'aria-label': `${fmtTime(t)}${free ? '' : '، مش متاح'}`, onclick: () => { st.time = t; timeErr.textContent = ''; paintTimes(); } }, fmtTime(t)); }) : h('p', { class: 'muted' }, 'مفيش مواعيد فاضية في اليوم ده، جرّب يوم تاني.'));
  }
  const wrap = h('div', { class: 'client-in' });
  const formCard = h('form', { class: 'card form', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    let bad = null;
    const nm = cleanText(name.input.value).trim();
    const ph = normPhone(phone.input.value);
    setError(name, nm.length < 2 ? 'اكتب اسمك' : ''); if (nm.length < 2) bad = bad || name.input;
    setError(phone, ph ? '' : 'اكتب رقم موبايل مصري، 11 رقم يبدأ بـ 01'); if (!ph) bad = bad || phone.input;
    const ad = cleanText(addr.input.value).trim();
    if (st.kind === 'pickup') { setError(addr, ad.length < 4 ? 'اكتب العنوان عشان المندوب يوصلك' : ''); if (ad.length < 4) bad = bad || addr.input; } else setError(addr, '');
    if (!st.date || !st.time || !slotsOn(st.date).includes(st.time) || at(st.date, st.time) <= Date.now()) { timeErr.textContent = 'اختار يوم وساعة'; bad = bad || timeBox; }
    else if (!hasRoom(st.kind, st.date, st.time)) { timeErr.textContent = 'الساعة دي اتحجزت حالا، اختار ساعة تانية'; st.time = null; paintTimes(); bad = bad || timeBox; }
    consentErr.textContent = consent.checked ? '' : 'لازم توافق عشان نقدر نكلمك بخصوص الحجز';
    if (!consent.checked) bad = bad || consent;
    if (bad) { if (bad.focus) { if (bad === timeBox) timeBox.scrollIntoView({ block: 'center' }); else bad.focus(); } return; }
    let c = D().customers.find((x) => x.phone === ph);
    if (c && liveBookings(st.date, st.time).some((x) => x.cust === c.id)) { timeErr.textContent = 'الرقم ده عنده حجز في نفس الميعاد خلاص'; timeBox.scrollIntoView({ block: 'center' }); return; }
    if (!c) { c = { id: uid('c'), name: nm.slice(0, 60), phone: ph, area: AREAS.includes(area.input.value) ? area.input.value : AREAS[0], addr: ad.slice(0, 120), since: today() }; D().customers.push(c); }
    const code = int(D().nextBk, 1, 1e9) || 2201;
    D().nextBk = code + 1;
    D().bookings.push({ id: uid('b'), code, kind: st.kind, date: st.date, time: st.time, cust: c.id, area: st.kind === 'pickup' ? (AREAS.includes(area.input.value) ? area.input.value : c.area) : c.area, addr: st.kind === 'pickup' ? ad.slice(0, 120) : '', note: cleanText(note.input.value).trim().slice(0, 160), typedName: c.name !== nm ? nm.slice(0, 60) : undefined, src: 'online', status: 'new', orderId: null, created: Date.now() });
    store.save();
    mount(wrap, head(), h('section', { class: 'card done-box', role: 'status' },
      svg(MARK, 'brand-mark'),
      h('h2', { tabindex: '-1', id: 'done-h' }, 'حجزك وصل'), h('p', { class: 'ticket num' }, `رقم ${code}`),
      h('p', { class: 'muted' }, `${st.kind === 'pickup' ? 'المندوب هييجي' : 'مستنيينك في المحل'} ${fmtDate(st.date, { day: true })} الساعة ${fmtTime(st.time)}. المحل هيكلمك على الواتساب يأكد الميعاد.`),
      h('p', { class: 'mini' }, 'دي نسخة تجريبية، فمفيش رسالة هتتبعت فعلا، والحجز ظاهر دلوقتي في صفحة المواعيد عند المحل.'),
      h('div', { class: 'row-actions' }, h('a', { class: 'btn', href: '#/book/pending' }, 'شوف الحجز من ناحية المحل'), h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => viewClient() }, 'احجز تاني'))));
    const dh = document.getElementById('done-h'); if (dh) dh.focus();
  } },
  h('div', null, h('h2', { style: { fontSize: '18px', marginBottom: '10px' } }, '1. هتبعت الهدوم إزاي؟'), kindBox),
  h('div', null, h('h2', { style: { fontSize: '18px', marginBottom: '10px' } }, '2. اختار اليوم والساعة'), dayBox, timeBox, timeErr),
  h('div', null, h('h2', { style: { fontSize: '18px', marginBottom: '10px' } }, '3. بياناتك'), h('div', { class: 'form cols' }, name, phone, addrWrap, note)),
  h('div', null, h('label', { class: 'check', for: 'cons' }, consent, 'موافق إن المغسلة تستخدم اسمي ورقمي وعنواني عشان الحجز ده بس.'), h('a', { href: '#/privacy', class: 'mini' }, 'إزاي بنتعامل مع بياناتك'), consentErr),
  h('button', { type: 'submit', class: 'btn btn-primary btn-lg' }, 'احجز الميعاد'));
  function head() {
    return h('header', { class: 'client-head' }, h('span', { class: 'brand-mark' }, svg(MARK)), h('div', null, h('span', { class: 'kick' }, `${BIZ}، ${BIZ_SUB}`), h('h1', null, 'احجز ميعاد غسيل')));
  }
  const priceList = h('details', { class: 'card' }, h('summary', { style: { cursor: 'pointer', fontWeight: 500, minHeight: '28px' } }, 'الأسعار'),
    h('div', { class: 'tbl-wrap', style: { marginTop: '10px' } }, h('table', { class: 'tbl' },
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'القطعة'), Object.values(SVCS).map((s) => h('th', { scope: 'col' }, s)))),
      h('tbody', null, ITEMS.map((x) => h('tr', null, h('td', null, x.l), Object.keys(SVCS).map((s) => h('td', { class: 'num' }, has(x.p, s) ? money(x.p[s]) : '')))))),
    h('p', { class: 'mini', style: { marginTop: '8px' } }, `تقدر تطلب الطلب مستعجل في المحل بزيادة ${num(D().settings.urgentPct)}%، وبيتقدم على باقي الشغل.`)));
  mount(wrap, head(), formCard, priceList);
  paintKind(); paintDays(); paintTimes();
  mount(app, demoBanner(store, 'دي الصفحة اللي العميل بيحجز منها. الأسماء والمواعيد وهمية، ومفيش رسايل بتتبعت.'),
    h('main', { id: 'main', class: 'client', tabindex: '-1' }, h('a', { class: 'back-sys', href: '#/today' }, 'رجوع للنظام (شاشة المحل)'), wrap));
}

// ------------------------------------------------------------------ privacy note for the booking page
function viewPrivacy() {
  app.dataset.route = 'privacy';
  main = null;
  document.title = `بياناتك مع ${BIZ} (نسخة تجريبية)`;
  const sec = (t, ...p) => h('section', null, h('h2', { style: { fontSize: '17px', margin: '14px 0 6px' } }, t), p.map((x) => h('p', { class: 'muted' }, x)));
  mount(app, demoBanner(store, 'ده نص تجريبي. المحل الحقيقي بيكتب بياناته وطريقة التواصل معاه هنا.'),
    h('main', { id: 'main', class: 'client', tabindex: '-1' }, h('div', { class: 'client-in' },
      h('a', { class: 'back-sys', href: '#/client' }, 'رجوع لصفحة الحجز'),
      h('article', { class: 'card' }, h('h1', { style: { fontSize: '24px' } }, 'إزاي بنتعامل مع بياناتك'),
        sec('بناخد إيه', 'الاسم ورقم الموبايل، والعنوان لو طلبت مندوب ييجي ياخد الهدوم، وأي ملاحظة بتكتبها.'),
        sec('ليه', 'عشان نأكد معاك الميعاد على الواتساب، والمندوب يوصلك، ونعرف هدومك لما توصل المحل. مش بنستخدمها في إعلانات ومش بنبيعها لحد.'),
        sec('لحد إمتى', 'بنحتفظ بيها طول ما انت بتتعامل معانا، وتقدر تطلب نمسحها في أي وقت.'),
        sec('عايز نمسح بياناتك؟', 'ابعت للمحل على الواتساب أو كلمنا، وهنمسحها.'),
        sec('النسخة دي', 'دي نسخة تجريبية. اللي بتكتبه هنا بيتحفظ في متصفحك بس ومش بيتبعت لأي حد.')))));
}

// ------------------------------------------------------------------ boot
const router = createRouter({
  today: viewToday, orders: viewOrders, book: viewBook, customers: viewCustomers, team: viewTeam, time: viewTime, money: viewMoney, client: viewClient, privacy: viewPrivacy,
}, 'today', STORE_KEY);
// Redraw the open screen when data changes, unless the visitor is typing in a dialog or on the booking page.
// Repaint the screen and put focus back on the same control (matched by data-fk, or radio name and value).
function refreshKeepFocus() {
  const a = document.activeElement;
  const key = a && a !== document.body ? { fk: a.getAttribute('data-fk'), name: a.name, value: a.value, radio: a.type === 'radio', inMain: !!(main && main.contains(a)) } : null;
  router.refresh();
  if (!key || document.querySelector('dialog.dlg[open]')) return;
  let el = key.fk ? document.querySelector(`[data-fk="${CSS.escape(key.fk)}"]`) : null;
  if (!el && key.radio && key.name) el = document.querySelector(`input[name="${CSS.escape(key.name)}"][value="${CSS.escape(String(key.value))}"]`);
  if (el) el.focus();
  else if (key.inMain && main && document.contains(main)) main.focus();
}
store.onChange(() => {
  if (document.querySelector('dialog.dlg[open]')) return;
  const r = router.current && router.current.name;
  if (r === 'client' || r === 'privacy' || r === 'time') return;
  refreshKeepFocus();
});
document.addEventListener('close', (e) => {
  if (e.target instanceof HTMLDialogElement && e.target.returnValue !== 'nav') {
    const r = router.current && router.current.name;
    if (r && r !== 'client' && r !== 'privacy' && r !== 'time' && !document.querySelector('dialog.dlg[open]')) setTimeout(() => { if (!document.querySelector('dialog.dlg[open]')) refreshKeepFocus(); }, 0);
  }
}, true);
router.start();
if (!store.persistent) toast('المتصفح مش سامح بالحفظ، التعديلات هتفضل لحد ما تقفل الصفحة بس.', 'warn');
// Screenshot mode for the portfolio preview images (?shot=1&y=N): no fixed bars, page scrolled to y.
if (/[?&]shot=1\b/.test(location.search)) {
  document.documentElement.classList.add('shot');
  const y = Number((/[?&]y=(\d{1,5})\b/.exec(location.search) || [])[1] || 0);
  setTimeout(() => { window.scrollTo(0, y); document.title = `H=${document.documentElement.scrollHeight} Y=${Math.round(window.scrollY)}`; }, 600);
}
