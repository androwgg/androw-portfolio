import {
  $, h, mount, svg, icon, num, money, fmtDate, fmtTime, iso, addDays, today, daysBetween,
  normPhone, fmtPhone, matches, uid, sum, rng, dayName, createStore, createRouter, toast, openDialog,
  confirmBox, field, setError, badge, empty, seg, demoBanner, barChart, debounce, copyText, latinDigits,
} from './core.js';
import { MARK, SHELF, VAN, CLIP, I } from './art.js';

// ------------------------------------------------------------------ reference data
// All company, shop, people names and phone numbers are invented for the demo.
const STORE_KEY = 'rayhan-dist-demo';
const VERSION = 1;
const table = (o) => Object.freeze(Object.assign(Object.create(null), o));
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const DAY = 86400000;
const EXP_SOON = 45; // days: a batch closer than this to its date is flagged

const WAREHOUSES = [
  { id: 'w1', name: 'المخزن الرئيسي', place: 'المنيا، المنطقة الصناعية' },
  { id: 'w2', name: 'مخزن ملوي', place: 'ملوي، طريق المحطة' },
];
const WH = table(Object.fromEntries(WAREHOUSES.map((w) => [w.id, w])));

const ROUTES = [
  { id: 'r1', name: 'خط المنيا', wh: 'w1' },
  { id: 'r2', name: 'خط ملوي', wh: 'w2' },
  { id: 'r3', name: 'خط سمالوط', wh: 'w1' },
];
const ROUTE = table(Object.fromEntries(ROUTES.map((r) => [r.id, r])));

const REPS = [
  { id: 'p1', name: 'محمود عبد الحميد', phone: '01000001201', route: 'r1', days: [6, 2] },
  { id: 'p2', name: 'بيتر نصيف', phone: '01000001202', route: 'r2', days: [0, 3] },
  { id: 'p3', name: 'إسلام فوزي', phone: '01000001203', route: 'r3', days: [1, 4] },
];
const REP = table(Object.fromEntries(REPS.map((r) => [r.id, r])));

// Prices per carton or sack, EGP, end of 2026. life = shelf life in days, used for the seed batches.
const ITEMS = [
  { id: 'i01', name: 'زيت عباد الشمس 1 لتر', pack: 'كرتونة 12', cost: 1020, price: 1110, reorder: 40, life: 540 },
  { id: 'i02', name: 'سكر أبيض 1 كجم', pack: 'شيكارة 10', cost: 330, price: 360, reorder: 60, life: 720 },
  { id: 'i03', name: 'أرز مصري 1 كجم', pack: 'شيكارة 10', cost: 340, price: 375, reorder: 60, life: 540 },
  { id: 'i04', name: 'مكرونة 400 جم', pack: 'كرتونة 20', cost: 260, price: 290, reorder: 50, life: 540 },
  { id: 'i05', name: 'شاي ناعم 250 جم', pack: 'كرتونة 24', cost: 1450, price: 1580, reorder: 20, life: 720 },
  { id: 'i06', name: 'صلصة طماطم 360 جم', pack: 'كرتونة 24', cost: 590, price: 650, reorder: 30, life: 540 },
  { id: 'i07', name: 'تونة قطع 160 جم', pack: 'كرتونة 48', cost: 2350, price: 2560, reorder: 15, life: 1095 },
  { id: 'i08', name: 'جبنة بيضاء 500 جم', pack: 'كرتونة 12', cost: 690, price: 760, reorder: 25, life: 90 },
  { id: 'i09', name: 'عصير جوافة 200 مل', pack: 'كرتونة 27', cost: 260, price: 290, reorder: 40, life: 270 },
  { id: 'i10', name: 'بسكويت بالتمر', pack: 'كرتونة 48', cost: 210, price: 240, reorder: 40, life: 240 },
  { id: 'i11', name: 'مسحوق غسيل أوتوماتيك 2.5 كجم', pack: 'كرتونة 6', cost: 1260, price: 1380, reorder: 20, life: 1095 },
  { id: 'i12', name: 'سائل أطباق 1 لتر', pack: 'كرتونة 12', cost: 480, price: 530, reorder: 25, life: 1095 },
  { id: 'i13', name: 'مياه معدنية 1.5 لتر', pack: 'شرنك 6', cost: 66, price: 78, reorder: 100, life: 365 },
  { id: 'i14', name: 'لبن كامل الدسم 1 لتر', pack: 'كرتونة 12', cost: 430, price: 470, reorder: 30, life: 120 },
  { id: 'i15', name: 'سمنة نباتي 1.5 كجم', pack: 'كرتونة 6', cost: 780, price: 850, reorder: 15, life: 365 },
  { id: 'i16', name: 'فول مدمس 400 جم', pack: 'كرتونة 24', cost: 380, price: 420, reorder: 30, life: 720 },
];

const CUSTOMERS = [
  ['c01', 'سوبر ماركت الهدى', 'سيد عبد الله', 'r1', 'حي الجامعة', 'credit', 70000, 0.85],
  ['c02', 'بقالة البركة', 'عم صبحي حسن', 'r1', 'أبو هلال', 'cash', 0, 1],
  ['c03', 'ماركت الصفا', 'أشرف كمال', 'r1', 'شلبي', 'credit', 30000, 0.22],
  ['c04', 'هايبر الأسرة', 'مدحت رزق', 'r1', 'المحطة', 'credit', 120000, 0.9],
  ['c05', 'ميني ماركت الزهور', 'رانيا سمير', 'r1', 'حي الجامعة', 'cash', 0, 1],
  ['c06', 'سوبر ماركت المحطة', 'جمال عزيز', 'r2', 'ملوي البلد', 'credit', 70000, 0.7],
  ['c07', 'بقالة الأمانة', 'حسين علي', 'r2', 'الروضة', 'credit', 22000, 0.1],
  ['c08', 'ماركت النخيل', 'فادي منير', 'r2', 'ملوي البلد', 'credit', 70000, 0.95],
  ['c09', 'بقالة المدينة', 'شعبان رجب', 'r2', 'ملوي، شارع الجيش', 'cash', 0, 1],
  ['c10', 'سوبر ماركت الشروق', 'عادل فخري', 'r3', 'سمالوط، شارع البحر', 'credit', 80000, 0.8],
  ['c11', 'ماركت الفردوس', 'نادية لطفي', 'r3', 'سمالوط، الموقف', 'credit', 45000, 0.25],
  ['c12', 'بقالة الحاج رمضان', 'رمضان عبد الغني', 'r3', 'سمالوط البلد', 'cash', 0, 1],
  ['c13', 'كافيتريا ومحل السلام', 'وليد سعد', 'r1', 'أبو هلال', 'credit', 40000, 0.6],
  ['c14', 'سوبر ماركت النور', 'مينا عادل', 'r3', 'سمالوط، المحطة', 'credit', 70000, 0.9],
];

const STATUS = [
  { k: 'new', l: 'جديدة', tone: 'info' },
  { k: 'ready', l: 'اتجهزت', tone: 'warn' },
  { k: 'out', l: 'خرجت مع العربية', tone: 'acc' },
  { k: 'done', l: 'اتسلمت', tone: 'ok' },
  { k: 'void', l: 'اتلغت', tone: 'neutral' },
];
const ST = table(Object.fromEntries(STATUS.map((s) => [s.k, s])));
const FLOW = ['new', 'ready', 'out', 'done'];
const NEXT = table({ new: ['ready', 'جهّز الطلبية واصرف من المخزن'], ready: ['out', 'طلّعها مع العربية'], out: ['done', 'العميل استلم'] });
const METHODS = table({ cash: 'كاش مع المندوب', instapay: 'إنستاباي', bank: 'تحويل بنكي' });
const MOVE_T = table({ in: 'استلام بضاعة', out: 'صرف لطلبية', back: 'رجوع من طلبية ملغية', tr_out: 'تحويل لمخزن تاني', tr_in: 'تحويل من مخزن تاني', adj: 'جرد وتسوية' });

// ------------------------------------------------------------------ small helpers
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const at = (dayIso, H, M = 0) => { const [y, m, d] = dayIso.split('-').map(Number); return new Date(y, m - 1, d, H, M).getTime(); };
const isoOf = (ms) => iso(new Date(ms));
// A time of today for the seed, moved back so it is never later than now (minutes = how far back at most).
const past = (ms, minutes) => Math.min(ms, Date.now() - minutes * 60000);
const realDay = (s) => { if (!/^\d{4}-\d\d-\d\d$/.test(s || '')) return false; const [y, m, d] = s.split('-').map(Number); const x = new Date(y, m - 1, d); return x.getFullYear() === y && x.getMonth() === m - 1 && x.getDate() === d; };
function dayWord(d) {
  const n = daysBetween(today(), d);
  if (n === 0) return 'النهارده';
  if (n === 1) return 'بكرة';
  if (n === -1) return 'امبارح';
  if (n === -2) return 'أول امبارح';
  return fmtDate(d, { year: Math.abs(n) > 200 });
}
const when = (ms) => `${dayWord(isoOf(ms))} ${fmtTime(hhmm(ms))}`;
const intIn = (s, lo, hi) => { const n = Number(latinDigits(String(s ?? '')).replace(/[,٬\s]/g, '')); return Number.isInteger(n) && n >= lo && n <= hi ? n : null; };
const egp = (n) => money(n, 'ج.م');
// Phone numbers inside Arabic sentences keep their digit groups in order.
const tel = (p) => `\u2066${fmtPhone(p)}\u2069`;
// Lot codes inside Arabic sentences: kept left to right and never broken at the hyphen.
const lotEl = (l) => h('bdi', { class: 'ltr nowrap', dir: 'ltr' }, l);
const lotTxt = (l) => `\u2066${String(l).replace(/-/g, '\u2011')}\u2069`;
const cartons = (n) => (n === 1 ? 'كرتونة واحدة' : n === 2 ? 'كرتونتين' : n >= 3 && n <= 10 ? `${num(n)} كراتين` : `${num(n)} كرتونة`);
const shopsWord = (n) => (n === 1 ? 'محل واحد' : n === 2 ? 'محلين' : n >= 3 && n <= 10 ? `${num(n)} محلات` : `${num(n)} محل`);
const daysWord = (n) => (n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n >= 3 && n <= 10 ? `${num(n)} أيام` : `${num(n)} يوم`);
const collWord = (n) => (n === 1 ? 'تحصيل واحد' : n === 2 ? 'تحصيلين' : n >= 3 && n <= 10 ? `${num(n)} تحصيلات` : `${num(n)} تحصيل`);
const itemsWord = (n) => (n === 1 ? 'صنف واحد' : n === 2 ? 'صنفين' : n >= 3 && n <= 10 ? `${num(n)} أصناف` : `${num(n)} صنف`);
// Text typed by a visitor: no bidi control characters, so it can never flip the line around it.
const clean = (v, max) => String(v ?? '').replace(/[\u202A-\u202E\u2066-\u2069\u200E\u200F]/g, '').trim().slice(0, max);
const ordersWord = (n) => (n === 1 ? 'طلبية واحدة' : n === 2 ? 'طلبيتين' : n >= 3 && n <= 10 ? `${num(n)} طلبيات` : `${num(n)} طلبية`);

// ------------------------------------------------------------------ seed
function seed() {
  const R = rng(26);
  const pick = (a) => a[Math.floor(R() * a.length)];
  const T = today();
  const items = ITEMS.map(({ life, ...i }) => ({ ...i }));
  const life = Object.fromEntries(ITEMS.map((i) => [i.id, i.life]));
  const customers = CUSTOMERS.map(([id, name, owner, route, area, terms, limit], ix) => ({
    id, name, owner, route, area, terms, limit, rep: REPS.find((r) => r.route === route).id,
    phone: `0100000${String(1301 + ix)}`, created: iso(addDays(T, -200 + ix * 3)),
  }));
  const payRate = Object.fromEntries(CUSTOMERS.map((c) => [c[0], c[7]]));
  const orders = []; const payments = []; const opening = []; const moves = []; const handovers = [];
  const bal = Object.fromEntries(customers.map((c) => [c.id, 0]));

  // Balances carried over from the old paper ledger.
  for (const [cid, amt] of [['c03', 14200], ['c07', 9600], ['c11', 7400], ['c06', 5200]]) {
    opening.push({ id: uid('ob'), cust: cid, date: iso(addDays(T, -84)), amount: amt, note: 'رصيد مُرحّل من الدفتر القديم' });
    bal[cid] += amt;
  }

  const lot = (exp) => `L${exp.slice(2, 4)}${exp.slice(5, 7)}-${pad(1 + Math.floor(R() * 40))}`;
  function makeLines(n, whId) {
    const chosen = new Set();
    const lines = [];
    while (lines.length < n) {
      const it = pick(items);
      if (chosen.has(it.id)) continue;
      chosen.add(it.id);
      const qty = it.id === 'i13' ? 10 + Math.floor(R() * 30) : 2 + Math.floor(R() * (it.price > 1500 ? 4 : 12));
      lines.push({ item: it.id, qty, price: it.price, cost: it.cost, alloc: [] });
    }
    return lines;
  }

  // Six weeks of visits: each rep goes out on his two route days.
  for (let d = -42; d <= -1; d++) {
    const day = iso(addDays(T, d));
    const wd = new Date(at(day, 12)).getDay();
    for (const rep of REPS) {
      if (!rep.days.includes(wd)) continue;
      const route = ROUTE[rep.route];
      const custs = customers.filter((c) => c.route === rep.route);
      const visit = custs.filter(() => R() < 0.62);
      visit.forEach((c, k) => {
        // Credit shops pay part of what they owe when the rep comes by.
        if (c.terms === 'credit' && bal[c.id] > 0 && R() < 0.85) {
          const amt = Math.round((bal[c.id] * payRate[c.id] * (0.75 + R() * 0.25)) / 50) * 50;
          if (amt >= 50) {
            payments.push({ id: uid('pm'), cust: c.id, rep: rep.id, date: day, at: at(day, 10 + k, 15), amount: amt, method: R() < 0.8 ? 'cash' : 'instapay', note: '', handed: true, handedAt: at(day, 19, 30) });
            bal[c.id] -= amt;
          }
        }
        // A shop past 90% of its limit gets no new credit order until it pays.
        if (c.terms === 'credit' && bal[c.id] > c.limit * 0.9) return;
        const lines = makeLines(2 + Math.floor(R() * 4), route.wh);
        for (const l of lines) {
          const exp = iso(addDays(day, Math.round(life[l.item] * (0.45 + R() * 0.4))));
          l.alloc = [{ batch: null, lot: lot(exp), exp, qty: l.qty }];
        }
        const created = at(iso(addDays(day, -1)), 15 + (k % 4), 10 + k * 7);
        const o = {
          id: uid('o'), no: 0, cust: c.id, rep: rep.id, wh: route.wh, pay: c.terms, disc: 0, note: '', lines, status: 'done',
          createdAt: created, readyAt: at(day, 8, 20 + k * 3), outAt: at(day, 9, 30), doneAt: at(day, 10 + k, 40),
        };
        const total = orderTotal(o);
        if (total > 15000 && R() < 0.5) o.disc = Math.round(total * 0.01 / 10) * 10;
        orders.push(o);
        if (c.terms === 'cash') {
          payments.push({ id: uid('pm'), cust: c.id, rep: rep.id, date: day, at: o.doneAt + 60000, amount: orderTotal(o), method: 'cash', note: 'كاش وقت الاستلام', handed: true, handedAt: at(day, 19, 30) });
        } else bal[c.id] += orderTotal(o);
      });
      handovers.push({ id: uid('ho'), rep: rep.id, at: at(day, 19, 30), amount: 0, count: 0 });
    }
  }
  // Fill the hand-over records with what each one covered.
  for (const ho of handovers) {
    const mine = payments.filter((p) => p.rep === ho.rep && p.method === 'cash' && p.handedAt === ho.at);
    ho.amount = sum(mine, (p) => p.amount); ho.count = mine.length;
  }
  const hand = handovers.filter((x) => x.count > 0);

  // Stock on hand now, by batch. A few batches are set up to show the alerts.
  const batches = [];
  const addB = (item, wh, qty, expDays, recvDays) => {
    const exp = iso(addDays(T, expDays));
    const b = { id: uid('b'), item, wh, lot: lot(exp), exp, qty, recv: iso(addDays(T, recvDays)) };
    batches.push(b);
    return b;
  };
  const special = {
    i07: [[6, 700, -30], [3, 690, -26, 'w2']],
    i15: [[8, 260, -40], [4, 250, -35, 'w2']],
    i05: [[11, 610, -50], [7, 600, -44, 'w2']],
    i08: [[18, 12, -66], [34, 74, -9], [16, 61, -11, 'w2']],
    i14: [[22, 19, -85], [40, 105, -6], [20, 98, -8, 'w2']],
    i09: [[30, 41, -200, 'w2'], [60, 230, -20], [25, 222, -22, 'w2']],
    i10: [[6, -3, -230, 'w2'], [70, 210, -15], [40, 200, -18, 'w2']],
  };
  for (const it of ITEMS) {
    if (special[it.id]) { for (const [q, e, r, w] of special[it.id]) addB(it.id, w || 'w1', q, e, r); continue; }
    const big = it.reorder * (1.4 + R() * 1.4);
    addB(it.id, 'w1', Math.round(big * 0.55), Math.round(it.life * 0.35), -Math.round(it.life * 0.5));
    addB(it.id, 'w1', Math.round(big * 0.6), Math.round(it.life * 0.85), -Math.round(5 + R() * 20));
    addB(it.id, 'w2', Math.round(big * 0.45), Math.round(it.life * 0.7), -Math.round(10 + R() * 30));
  }
  // Receipts in the movement log for the batches that came in during the last month.
  for (const b of batches) {
    const days = daysBetween(b.recv, T);
    if (days > 30) continue;
    moves.push({ id: uid('mv'), at: at(b.recv, 11, 30), type: 'in', item: b.item, wh: b.wh, qty: b.qty, lot: b.lot, note: 'فاتورة مورد' });
  }

  orders.sort((a, b) => a.createdAt - b.createdAt).forEach((o, k) => { o.no = 1001 + k; });
  const data = {
    seedDay: T,
    settings: { name: 'شركة رَيحان للتوزيع', sub: 'مواد غذائية ومنظفات', phone: '01000001200', nextNo: 1001 + orders.length },
    items, customers, batches, orders, payments, opening, moves, handovers: hand, ui: {},
  };

  // Today: orders at every step, prepared ones already took their stock.
  const mk = (cid, status, k) => {
    const c = customers.find((x) => x.id === cid);
    const route = ROUTE[c.route];
    const o = { id: uid('o'), no: data.settings.nextNo++, cust: c.id, rep: c.rep, wh: route.wh, pay: c.terms, disc: 0, note: '', lines: makeLines(3 + (k % 2), route.wh), status: 'new', createdAt: at(iso(addDays(T, -1)), 16, 5 + k * 6) };
    for (const l of o.lines) l.qty = Math.min(l.qty, 6);
    data.orders.push(o);
    if (status !== 'new') {
      const tReady = past(at(T, 8, 15 + k * 4), 50);
      const res = allocate(data, o, tReady);
      if (res.ok) { o.status = 'ready'; o.readyAt = tReady; }
      if (res.ok && status !== 'ready') { o.status = 'out'; o.outAt = past(at(T, 9, 40), 35); }
      const tDone = Math.min(Date.now() - 15 * 60000, at(T, 11, 20));
      if (res.ok && status === 'done' && tDone > o.outAt) {
        o.status = 'done'; o.doneAt = tDone;
        if (c.terms === 'cash') data.payments.push({ id: uid('pm'), cust: c.id, rep: c.rep, date: T, at: tDone + 60000, amount: orderTotal(o), method: 'cash', note: `كاش فاتورة ${o.no}`, handed: false });
      }
    }
    return o;
  };
  mk('c04', 'new', 0); mk('c13', 'new', 1); mk('c10', 'new', 2); mk('c14', 'new', 3);
  mk('c06', 'ready', 4); mk('c08', 'ready', 5); mk('c01', 'out', 6); mk('c05', 'out', 7); mk('c02', 'done', 8);

  // Cash the reps collected that has not reached the office yet.
  const y = iso(addDays(T, -1));
  const part = (cid, f) => Math.max(50, Math.round((Math.max(0, bal[cid]) * f) / 50) * 50);
  if (bal.c11 > 100) payments.push({ id: uid('pm'), cust: 'c11', rep: 'p3', date: y, at: at(y, 12, 40), amount: part('c11', 0.3), method: 'cash', note: '', handed: false });
  if (bal.c10 > 100) payments.push({ id: uid('pm'), cust: 'c10', rep: 'p3', date: y, at: at(y, 13, 55), amount: part('c10', 0.4), method: 'cash', note: '', handed: false });
  if (bal.c03 > 100) payments.push({ id: uid('pm'), cust: 'c03', rep: 'p1', date: isoOf(past(at(T, 10, 5), 25)), at: past(at(T, 10, 5), 25), amount: part('c03', 0.08), method: 'cash', note: 'وعد يكمل الأسبوع الجاي', handed: false });

  data.orders.sort((a, b) => a.createdAt - b.createdAt);
  data.payments.sort((a, b) => a.at - b.at);
  return data;
}

// ------------------------------------------------------------------ validation of stored data
const isObj = (o) => o && typeof o === 'object' && !Array.isArray(o);
const okStr = (s, max) => typeof s === 'string' && s.length <= max;
const okNum = (n, lo, hi) => typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi;
const okId = (s) => typeof s === 'string' && /^[a-z0-9]{1,20}$/i.test(s) && !(s in Object.prototype);
const okTs = (n) => okNum(n, 1e12, 4e12);
function validData(d) {
  try {
    const S = d.settings;
    if (!isObj(S) || !okStr(S.name, 60) || !S.name || !okStr(S.sub, 80) || !/^01[0125]\d{8}$/.test(S.phone) || !okNum(S.nextNo, 1, 1e7)) return false;
    const lists = ['items', 'customers', 'batches', 'orders', 'payments', 'opening', 'moves', 'handovers'];
    if (lists.some((k) => !Array.isArray(d[k]) || d[k].length > 50000)) return false;
    const itemIds = new Set();
    for (const i of d.items) { if (!isObj(i) || !okId(i.id) || !okStr(i.name, 80) || !i.name || !okStr(i.pack, 40) || !okNum(i.cost, 0, 1e6) || !okNum(i.price, 0, 1e6) || !okNum(i.reorder, 0, 1e5)) return false; itemIds.add(i.id); }
    const custIds = new Set();
    for (const c of d.customers) {
      if (!isObj(c) || !okId(c.id) || !okStr(c.name, 80) || !c.name || !okStr(c.owner, 60) || !has(ROUTE, c.route) || !has(REP, c.rep) || !okStr(c.area, 60)
        || !['cash', 'credit'].includes(c.terms) || !okNum(c.limit, c.terms === 'credit' ? 1 : 0, 1e8) || !/^01[0125]\d{8}$/.test(c.phone) || custIds.has(c.id)) return false;
      custIds.add(c.id);
    }
    for (const b of d.batches) { if (!isObj(b) || !okId(b.id) || !itemIds.has(b.item) || !has(WH, b.wh) || !okStr(b.lot, 30) || !realDay(b.exp) || !Number.isInteger(b.qty) || b.qty < 0 || b.qty > 1e6) return false; }
    for (const o of d.orders) {
      if (!isObj(o) || !okId(o.id) || !Number.isInteger(o.no) || !custIds.has(o.cust) || !has(REP, o.rep) || !has(WH, o.wh) || !has(ST, o.status) || !['cash', 'credit'].includes(o.pay)
        || !okNum(o.disc, 0, 1e8) || !okStr(o.note, 300) || !okTs(o.createdAt) || !Array.isArray(o.lines) || !o.lines.length || o.lines.length > 60) return false;
      for (const l of o.lines) {
        if (!isObj(l) || !itemIds.has(l.item) || !Number.isInteger(l.qty) || l.qty < 1 || l.qty > 1e5 || !okNum(l.price, 0, 1e6) || !okNum(l.cost, 0, 1e6) || !Array.isArray(l.alloc)) return false;
        for (const a of l.alloc) if (!isObj(a) || !Number.isInteger(a.qty) || a.qty < 1 || !okStr(a.lot, 30) || !realDay(a.exp)) return false;
      }
      for (const k of ['readyAt', 'outAt', 'doneAt', 'voidAt']) if (o[k] !== undefined && !okTs(o[k])) return false;
      if (o.status === 'done' && !okTs(o.doneAt)) return false;
    }
    for (const p of d.payments) { if (!isObj(p) || !okId(p.id) || !custIds.has(p.cust) || !has(REP, p.rep) || !realDay(p.date) || !okTs(p.at) || !okNum(p.amount, 1, 1e8) || !has(METHODS, p.method) || !okStr(p.note, 200) || typeof p.handed !== 'boolean') return false; }
    for (const ob of d.opening) { if (!isObj(ob) || !custIds.has(ob.cust) || !realDay(ob.date) || !okNum(ob.amount, 1, 1e8) || !okStr(ob.note, 120)) return false; }
    for (const m of d.moves) { if (!isObj(m) || !okTs(m.at) || !has(MOVE_T, m.type) || !itemIds.has(m.item) || !has(WH, m.wh) || !Number.isInteger(m.qty) || !okStr(m.note, 200)) return false; }
    for (const x of d.handovers) { if (!isObj(x) || !has(REP, x.rep) || !okTs(x.at) || !okNum(x.amount, 0, 1e9) || !Number.isInteger(x.count)) return false; }
    return isObj(d.ui);
  } catch (e) { return false; }
}


// ------------------------------------------------------------------ stock
function orderTotal(o) { return Math.max(0, sum(o.lines, (l) => l.qty * l.price) - (o.disc || 0)); }
function orderCost(o) { return sum(o.lines, (l) => l.qty * l.cost); }
const usable = (b) => b.qty > 0 && b.exp > today();
function onHand(item, wh, d = db()) { return sum(d.batches.filter((b) => b.item === item && (!wh || b.wh === wh) && usable(b)), (b) => b.qty); }
// Cartons promised to orders that are not prepared yet.
function reserved(item, wh, d = db(), except) {
  return sum(d.orders.filter((o) => o.status === 'new' && (!wh || o.wh === wh) && o.id !== except), (o) => sum(o.lines.filter((l) => l.item === item), (l) => l.qty));
}
const freeQty = (item, wh, except) => onHand(item, wh) - reserved(item, wh, db(), except);
const fefoSort = (a, b) => (a.exp < b.exp ? -1 : a.exp > b.exp ? 1 : a.qty - b.qty);
// Takes stock for every line of an order, oldest expiry first. All or nothing.
function allocate(d, o, ts = Date.now()) {
  const short = [];
  for (const l of o.lines) {
    const have = sum(d.batches.filter((b) => b.item === l.item && b.wh === o.wh && usable(b)), (b) => b.qty);
    if (have < l.qty) short.push({ item: l.item, need: l.qty, have });
  }
  if (short.length) return { ok: false, short };
  for (const l of o.lines) {
    let left = l.qty;
    l.alloc = [];
    for (const b of d.batches.filter((x) => x.item === l.item && x.wh === o.wh && usable(x)).sort(fefoSort)) {
      if (left <= 0) break;
      const t = Math.min(b.qty, left);
      b.qty -= t; left -= t;
      l.alloc.push({ batch: b.id, lot: b.lot, exp: b.exp, qty: t });
    }
    d.moves.push({ id: uid('mv'), at: ts, type: 'out', item: l.item, wh: o.wh, qty: -l.qty, lot: l.alloc.map((a) => a.lot).join('، '), note: `طلبية رقم ${o.no || ''}`.trim() });
  }
  return { ok: true };
}
function release(o) {
  for (const l of o.lines) {
    for (const a of l.alloc) {
      let b = db().batches.find((x) => x.id === a.batch);
      if (!b) { b = { id: uid('b'), item: l.item, wh: o.wh, lot: a.lot, exp: a.exp, qty: 0, recv: today() }; db().batches.push(b); }
      b.qty += a.qty;
    }
    db().moves.push({ id: uid('mv'), at: Date.now(), type: 'back', item: l.item, wh: o.wh, qty: l.qty, lot: l.alloc.map((a) => a.lot).join('، '), note: `طلبية رقم ${o.no} اتلغت` });
    l.alloc = [];
  }
}
function itemAlerts(it) {
  const total = onHand(it.id);
  const bs = db().batches.filter((b) => b.item === it.id && b.qty > 0);
  const expired = bs.filter((b) => b.exp <= today());
  const soon = bs.filter((b) => b.exp > today() && daysBetween(today(), b.exp) <= EXP_SOON);
  return { total, low: total < it.reorder, expired, soon };
}

// ------------------------------------------------------------------ accounts
function ledger(cid) {
  const rows = [];
  for (const ob of db().opening.filter((x) => x.cust === cid)) rows.push({ date: ob.date, ts: at(ob.date, 0), kind: 'open', text: ob.note, debit: ob.amount, credit: 0 });
  for (const o of db().orders.filter((x) => x.cust === cid && x.status === 'done')) rows.push({ date: isoOf(o.doneAt), ts: o.doneAt, kind: 'inv', text: `فاتورة رقم ${o.no}`, debit: orderTotal(o), credit: 0, ref: o.id });
  for (const p of db().payments.filter((x) => x.cust === cid)) rows.push({ date: p.date, ts: p.at, kind: 'pay', text: `تحصيل ${METHODS[p.method]}${p.note ? '، ' + p.note : ''}`, debit: 0, credit: p.amount, rep: p.rep });
  rows.sort((a, b) => a.ts - b.ts || (a.kind === 'pay' ? 1 : -1));
  let run = 0;
  for (const r of rows) { run += r.debit - r.credit; r.bal = run; }
  return rows;
}
const balanceOf = (cid) => { const l = ledger(cid); return l.length ? l[l.length - 1].bal : 0; };
// Payments settle the oldest bills first; what is left is grouped by age.
function aging(cid) {
  const rows = ledger(cid);
  let paid = sum(rows, (r) => r.credit);
  const out = { a: 0, b: 0, c: 0, d: 0, oldest: 0 };
  for (const r of rows.filter((x) => x.debit > 0)) {
    const use = Math.min(paid, r.debit); paid -= use;
    const left = r.debit - use;
    if (left <= 0) continue;
    const age = daysBetween(r.date, today());
    out.oldest = Math.max(out.oldest, age);
    if (age <= 30) out.a += left; else if (age <= 60) out.b += left; else if (age <= 90) out.c += left; else out.d += left;
  }
  return out;
}
const openOrdersValue = (cid, except) => sum(db().orders.filter((o) => o.cust === cid && o.pay === 'credit' && ['new', 'ready', 'out'].includes(o.status) && o.id !== except), orderTotal);
function custState(c) {
  const bal = balanceOf(c.id);
  const ag = aging(c.id);
  const used = c.terms === 'credit' ? (bal + openOrdersValue(c.id)) / c.limit : 0;
  return { bal, ag, used, over: c.terms === 'credit' && used > 1, late: ag.oldest > 60 };
}
const unhanded = (rep) => db().payments.filter((p) => !p.handed && p.method === 'cash' && (!rep || p.rep === rep));

const store = createStore(STORE_KEY, VERSION, seed, validData);
const db = () => store.data;
const itemById = (id) => db().items.find((i) => i.id === id);
const custById = (id) => db().customers.find((c) => c.id === id);
const orderById = (id) => db().orders.find((o) => o.id === id);
const repName = (id) => (has(REP, id) ? REP[id].name : '');
const whName = (id) => (has(WH, id) ? WH[id].name : '');

// ------------------------------------------------------------------ shell
const NAV = [
  ['today', 'لوحة اليوم', I.today],
  ['orders', 'الطلبيات', I.orders],
  ['stock', 'المخازن', I.stock],
  ['customers', 'العملاء والحسابات', I.users],
  ['reps', 'المناديب والتحصيل', I.van],
  ['reports', 'التقارير', I.chart],
];
const TABS = [['today', 'اليوم', I.today], ['orders', 'الطلبيات', I.orders], ['stock', 'المخازن', I.stock], ['customers', 'العملاء', I.users], ['reps', 'المناديب', I.van], ['reports', 'التقارير', I.chart]];
const app = $('#app');
const content = h('main', { id: 'main', class: 'content', tabindex: '-1' });
const titleEl = h('span', { class: 'top-title' });
const navLinks = {}; const tabLinks = {};
let clockEl; let newBadge;

function brand(compact) {
  return h('a', { class: 'brand', href: '#/today', 'aria-label': compact ? db().settings.name : null },
    h('span', { class: 'brand-mark' }, svg(MARK)),
    h('span', { class: 'brand-name' }, compact ? 'رَيحان للتوزيع' : db().settings.name, compact ? null : h('span', { class: 'brand-sub' }, 'المخازن والطلبيات والحسابات')));
}
const clockText = () => `${fmtDate(today(), { day: true })} · ${fmtTime(hhmm(Date.now()))}`;
function buildShell() {
  newBadge = h('span', { class: 'nav-n', hidden: true });
  const side = h('aside', { class: 'side', 'aria-label': 'القائمة' },
    brand(),
    h('nav', { 'aria-label': 'أقسام النظام' }, h('ul', { class: 'nav' }, NAV.map(([k, l, ic]) => {
      navLinks[k] = h('a', { href: '#/' + k }, icon(ic), l, k === 'orders' ? newBadge : null);
      return h('li', null, navLinks[k]);
    }))),
    h('div', { class: 'side-foot' }, svg(VAN, 'side-art'), h('span', null, 'مخزنين و3 خطوط توزيع'), h('span', null, 'المنيا، ملوي، سمالوط')));
  clockEl = h('span', { class: 'clock' }, icon(I.clock, 'ic-sm'), h('span', null, clockText()));
  const top = h('header', { class: 'topbar' }, brand(true), titleEl, h('div', { class: 'top-tools' }, clockEl,
    h('a', { class: 'btn btn-primary btn-sm', href: '#/new' }, icon(I.plus), h('span', null, 'طلبية', h('span', { class: 'lbl-long' }, ' جديدة')))));
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, TABS.map(([k, l, ic]) => (tabLinks[k] = h('a', { href: '#/' + k }, icon(ic), l))));
  mount(app, demoBanner(store), h('div', { class: 'shell' }, side, h('div', { class: 'main' }, top, content)), tabbar);
}
function setActive(key, title) {
  for (const [k, a] of [...Object.entries(navLinks), ...Object.entries(tabLinks)]) {
    if (k === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  titleEl.textContent = title;
  document.title = `${title} | ${db().settings.name} (نسخة تجريبية)`;
  const n = db().orders.filter((o) => o.status === 'new').length;
  newBadge.hidden = !n;
  mount(newBadge, h('span', { 'aria-hidden': 'true' }, num(n)), h('span', { class: 'sr' }, `، ${ordersWord(n)} مستنية تتجهز`));
}
let lastRoute = '';
function page(key, title, ...kids) {
  setActive(key, title);
  const same = location.hash === lastRoute;
  const y = window.scrollY;
  // A redraw of the same screen (a filter, a save) keeps keyboard focus on the same control.
  const ae = document.activeElement;
  let back = null;
  if (same && ae && content.contains(ae) && ae !== content) {
    const esc = (v) => (window.CSS && CSS.escape ? CSS.escape(v) : String(v).replace(/["\\]/g, ''));
    if (ae.type === 'radio' && ae.name) back = `input[name="${esc(ae.name)}"][value="${esc(ae.value)}"]`;
    else if (ae.getAttribute('aria-label')) back = `[aria-label="${esc(ae.getAttribute('aria-label'))}"]`;
    else if (ae.id && !/^[fs]/.test(ae.id)) back = `#${esc(ae.id)}`;
  }
  mount(content, ...kids);
  if (!same) {
    lastRoute = location.hash;
    window.scrollTo(0, 0);
    if (!document.querySelector('dialog[open]')) content.focus({ preventScroll: true });
  } else {
    window.scrollTo(0, y);
    const target = back && content.querySelector(back);
    if (target) target.focus({ preventScroll: true });
    else if (!document.querySelector('dialog[open]') && (document.activeElement === document.body || !document.activeElement)) content.focus({ preventScroll: true });
  }
}
// After a dialog closes, the button that opened it may have been redrawn: keep focus inside the page.
document.addEventListener('close', () => {
  setTimeout(() => { if (!document.querySelector('dialog[open]') && (document.activeElement === document.body || !document.activeElement)) content.focus({ preventScroll: true }); }, 0);
}, true);
function pageHead(title, sub, actions, kicker) {
  return h('div', { class: 'phead' }, h('div', null, kicker ? h('span', { class: 'kicker' }, kicker) : null, h('h1', null, title), sub ? h('p', null, sub) : null), actions ? h('div', { class: 'actions' }, actions) : null);
}
function saved(msg, tone = 'ok') {
  const before = store.data;
  const ok = store.save();
  if (ok && msg) toast(msg, tone);
  return ok || store.data === before;
}
const stBadge = (s) => badge(ST[s].l, ST[s].tone);
function card(title, ic, body, extra, id) {
  const hid = id || uid('h');
  return h('section', { class: 'card', 'aria-labelledby': hid },
    h('div', { class: 'card-head' }, h('h2', { id: hid }, ic ? icon(ic) : null, title), extra || null), body);
}
function stat(label, value, sub, ic, href) {
  const s = h('div', { class: 'stat' }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), label), h('div', { class: 'v' }, value), sub ? h('div', { class: 's' }, sub) : null);
  return href ? h('a', { class: 'stat-link', href }, s) : s;
}
function td(label, ...kids) { return h('td', { 'data-l': label }, ...kids); }
function limitMeter(c, st) {
  if (c.terms !== 'credit') return h('span', { class: 'muted' }, 'كاش');
  const p = Math.min(1, st.used);
  return h('div', { class: 'lim' },
    h('div', { class: ['meter', st.used > 1 ? 'bad' : st.used > 0.8 ? 'warn' : ''], role: 'img', 'aria-label': `مستخدم ${Math.round(st.used * 100)}% من حد الائتمان` }, h('i', { style: { width: `${Math.round(p * 100)}%` } })),
    h('small', null, `${Math.round(st.used * 100)}% من ${egp(c.limit)}`));
}

// ------------------------------------------------------------------ today
function viewToday() {
  const d = db(); const T = today();
  const doneToday = d.orders.filter((o) => o.status === 'done' && isoOf(o.doneAt) === T);
  const payToday = d.payments.filter((p) => p.date === T);
  const receivable = sum(d.customers, (c) => Math.max(0, balanceOf(c.id)));
  const alerts = d.items.map((it) => ({ it, ...itemAlerts(it) }));
  const low = alerts.filter((a) => a.low);
  const pending = d.orders.filter((o) => ['new', 'ready', 'out'].includes(o.status)).sort((a, b) => FLOW.indexOf(a.status) - FLOW.indexOf(b.status) || a.createdAt - b.createdAt);
  const cash = unhanded();

  const stockList = h('ul', { class: 'list alerts' });
  const expiredB = alerts.flatMap((a) => a.expired.map((b) => ({ a, b })));
  const soonB = alerts.flatMap((a) => a.soon.map((b) => ({ a, b }))).sort((x, y) => (x.b.exp < y.b.exp ? -1 : 1));
  for (const { a, b } of expiredB) stockList.append(h('li', null, h('span', { class: 'ico-tile bad' }, icon(I.alert)), h('div', { class: 'grow' }, h('b', null, a.it.name), h('div', { class: 'sub' }, `${cartons(b.qty)} في ${whName(b.wh)}، تشغيلة `, lotEl(b.lot), `، صلاحيتها خلصت ${fmtDate(b.exp)}. محتاجة تتشال من الرف بجرد.`)), badge('منتهية', 'bad')));
  for (const { a, b } of soonB.slice(0, 5)) stockList.append(h('li', null, h('span', { class: 'ico-tile' }, icon(I.clock)), h('div', { class: 'grow' }, h('b', null, a.it.name), h('div', { class: 'sub' }, `${cartons(b.qty)} في ${whName(b.wh)}، تشغيلة `, lotEl(b.lot), `، باقي ${daysWord(daysBetween(T, b.exp))} على الصلاحية. النظام بيصرفها الأول.`)), badge(fmtDate(b.exp), 'warn')));
  for (const a of low) stockList.append(h('li', null, h('span', { class: 'ico-tile' }, icon(I.stock)), h('div', { class: 'grow' }, h('b', null, a.it.name), h('div', { class: 'sub' }, `الموجود ${cartons(a.total)} والحد الأدنى ${num(a.it.reorder)}. محتاج طلب من المورد.`)), badge('تحت حد الطلب', 'warn')));

  const pendList = pending.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
    h('thead', null, h('tr', null, h('th', null, 'الطلبية'), h('th', null, 'العميل'), h('th', null, 'المندوب'), h('th', null, 'الحالة'), h('th', { class: 't-end' }, 'القيمة'))),
    h('tbody', null, pending.map((o) => h('tr', null,
      td('الطلبية', h('a', { class: 'row-link', href: `#/order/${o.id}` }, `رقم ${o.no}`)),
      td('العميل', custById(o.cust).name), td('المندوب', repName(o.rep)), td('الحالة', stBadge(o.status)),
      h('td', { 'data-l': 'القيمة', class: 't-end num' }, egp(orderTotal(o)))))))) : empty(CLIP, 'مفيش طلبيات مفتوحة', 'كل طلبيات النهارده اتسلمت.');

  const cashBody = cash.length ? h('ul', { class: 'list' }, REPS.filter((r) => unhanded(r.id).length).map((r) => {
    const mine = unhanded(r.id);
    return h('li', null, h('span', { class: 'ico-tile ok' }, icon(I.cash)), h('div', { class: 'grow' }, h('b', null, r.name), h('div', { class: 'sub' }, `${collWord(mine.length)} لسه ما اتسلمتش للخزنة`)), h('b', { class: 'num' }, egp(sum(mine, (p) => p.amount))));
  })) : h('p', { class: 'card-pad muted' }, 'كل النقدية اللي المناديب حصّلوها اتسلمت للخزنة.');

  const risky = d.customers.map((c) => ({ c, st: custState(c) })).filter((x) => x.st.over || x.st.late).sort((a, b) => b.st.ag.oldest - a.st.ag.oldest);
  const riskBody = risky.length ? h('ul', { class: 'list' }, risky.map(({ c, st }) => h('li', null,
    h('span', { class: 'ico-tile bad' }, icon(I.wallet)),
    h('div', { class: 'grow' }, h('a', { class: 'row-link', href: `#/customer/${c.id}` }, c.name), h('div', { class: 'sub' }, [st.over ? 'عدّى حد الائتمان' : null, st.late ? `أقدم فلوس عليه من ${daysWord(st.ag.oldest)}` : null].filter(Boolean).join('، '))),
    h('b', { class: 'num' }, egp(st.bal))))) : h('p', { class: 'card-pad muted' }, 'مفيش عملاء عدّوا الحد أو متأخرين أكتر من 60 يوم.');

  page('today', 'لوحة اليوم',
    pageHead(`${new Date().getHours() < 12 ? 'صباح الخير' : 'مساء الخير'}، ${fmtDate(T, { day: true })}`, 'اللي محتاج يتعمل النهارده في المخازن والطلبيات والتحصيل.', [h('a', { class: 'btn', href: '#/reports' }, icon(I.chart), 'التقارير'), h('a', { class: 'btn btn-primary', href: '#/new' }, icon(I.plus), 'طلبية جديدة')], db().settings.name),
    h('div', { class: 'stats' },
      stat('مبيعات اتسلمت النهارده', egp(sum(doneToday, orderTotal)), doneToday.length ? ordersWord(doneToday.length) : 'لسه مفيش تسليم', I.orders, '#/orders'),
      stat('تحصيل النهارده', egp(sum(payToday, (p) => p.amount)), payToday.length ? `من ${shopsWord(new Set(payToday.map((p) => p.cust)).size)}` : 'لسه مفيش تحصيل', I.cash, '#/reps'),
      stat('فلوس لينا عند العملاء', egp(receivable), 'إجمالي أرصدة العملاء', I.wallet, '#/customers'),
      stat('تنبيهات المخزن', num(low.length + expiredB.length + soonB.length), `${num(low.length)} تحت حد الطلب، ${num(expiredB.length + soonB.length)} تشغيلات صلاحيتها قريبة أو خلصت`, I.alert, '#/stock')),
    h('div', { class: 'split' },
      h('div', { class: 'grid' },
        card('الطلبيات المفتوحة', I.orders, pendList, h('a', { class: 'btn btn-sm', href: '#/orders' }, 'كل الطلبيات')),
        card('تنبيهات المخزن', I.alert, stockList.childElementCount ? stockList : h('p', { class: 'card-pad muted' }, 'مفيش تنبيهات.'), h('a', { class: 'btn btn-sm', href: '#/stock' }, 'المخازن'))),
      h('div', { class: 'grid', style: { alignContent: 'start' } },
        card('نقدية مع المناديب', I.cash, cashBody, h('a', { class: 'btn btn-sm', href: '#/reps' }, 'استلام')),
        card('عملاء محتاجين متابعة', I.wallet, riskBody))));
}

// ------------------------------------------------------------------ orders list
function viewOrders() {
  const ui = db().ui;
  const filt = has(ST, ui.oFilter) || ui.oFilter === 'open' ? ui.oFilter : 'open';
  const q = typeof ui.oQ === 'string' ? ui.oQ : '';
  const all = db().orders.slice().sort((a, b) => b.createdAt - a.createdAt);
  const open = all.filter((o) => ['new', 'ready', 'out'].includes(o.status));
  const counts = Object.fromEntries(STATUS.map((s) => [s.k, all.filter((o) => o.status === s.k).length]));
  const body = h('div');
  function draw() {
    const list = (filt === 'open' ? open : all.filter((o) => o.status === filt)).filter((o) => matches(q, custById(o.cust).name, String(o.no), repName(o.rep)));
    const shown = list.slice(0, 80);
    mount(body, list.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('caption', { class: 'sr' }, 'الطلبيات'),
      h('thead', null, h('tr', null, h('th', null, 'رقم'), h('th', null, 'العميل'), h('th', null, 'المندوب والمخزن'), h('th', null, 'اتسجلت'), h('th', null, 'الحالة'), h('th', null, 'الدفع'), h('th', { class: 't-end' }, 'القيمة'))),
      h('tbody', null, shown.map((o) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'رقم' }, h('a', { class: 'row-link', href: `#/order/${o.id}` }, `طلبية ${o.no}`)),
        td('العميل', custById(o.cust).name),
        td('المندوب والمخزن', h('span', null, repName(o.rep), h('span', { class: 'sub' }, ` · ${whName(o.wh)}`))),
        td('اتسجلت', when(o.createdAt)),
        td('الحالة', stBadge(o.status)),
        td('الدفع', o.pay === 'cash' ? 'كاش' : 'آجل'),
        h('td', { class: 't-end num', 'data-l': 'القيمة' }, egp(orderTotal(o)))))))) : empty(CLIP, 'مفيش طلبيات هنا', q ? 'جرّب كلمة بحث تانية.' : 'مفيش طلبيات بالحالة دي.'),
    list.length > shown.length ? h('p', { class: 'foot-note card-pad' }, `ظاهر أحدث ${num(shown.length)} من ${num(list.length)}. استخدم البحث للوصول للأقدم.`) : null);
  }
  const search = h('input', { type: 'search', placeholder: 'دور باسم المحل أو رقم الطلبية', 'aria-label': 'بحث في الطلبيات', value: q, oninput: debounce((e) => { ui.oQ = e.target.value.slice(0, 60); draw(); }, 150) });
  draw();
  page('orders', 'الطلبيات',
    pageHead('الطلبيات', 'كل طلبية بتمشي على أربع خطوات: جديدة، اتجهزت وخرجت من المخزن، خرجت مع العربية، والعميل استلم.', h('a', { class: 'btn btn-primary', href: '#/new' }, icon(I.plus), 'طلبية جديدة')),
    h('div', { class: 'toolbar' },
      seg('of', [['open', 'المفتوحة', open.length], ...STATUS.map((s) => [s.k, s.l, counts[s.k]])], filt, (v) => { ui.oFilter = v; viewOrders(); }, 'فلتر حسب الحالة'),
      h('label', { class: 'search' }, icon(I.search), search)),
    h('div', { class: 'card' }, body));
}

// ------------------------------------------------------------------ new / edit order
function viewNew(param) {
  const editing = param && orderById(param) && orderById(param).status === 'new' ? orderById(param) : null;
  const preCust = !editing && param && custById(param) ? param : '';
  const st = { cust: editing ? editing.cust : preCust, lines: editing ? editing.lines.map((l) => ({ item: l.item, qty: l.qty })) : [{ item: '', qty: 1 }], disc: editing ? editing.disc : 0, note: editing ? editing.note : '', override: false };
  const custF = field({ label: 'العميل', name: 'cust', type: 'select', required: true, value: st.cust, options: [['', 'اختار المحل'], ...db().customers.map((c) => [c.id, `${c.name} (${ROUTE[c.route].name})`])] });
  const info = h('div', { class: 'mini-note' });
  const linesBox = h('div', { class: 'lines' });
  const sumBox = h('div', { class: 'sumbox g2c' });
  const warn = h('div');
  const discF = field({ label: 'خصم على الفاتورة (ج.م)', name: 'disc', type: 'number', value: st.disc || '', attrs: { min: 0, step: 10, inputmode: 'numeric' } });
  const noteF = field({ label: 'ملاحظة للمخزن أو المندوب', name: 'note', type: 'textarea', value: st.note, rows: 2, wide: true });
  const cust = () => custById(st.cust);
  const wh = () => (cust() ? ROUTE[cust().route].wh : 'w1');

  function lineRow(l, ix) {
    const itF = field({ label: `الصنف ${ix + 1}`, name: `item${ix}`, type: 'select', value: l.item, options: [['', 'اختار صنف'], ...db().items.map((i) => [i.id, `${i.name}، ${i.pack}`])] });
    const qF = field({ label: `الكمية (كرتونة)، صنف ${ix + 1}`, name: `qty${ix}`, type: 'number', value: l.qty, attrs: { min: 1, max: 9999, step: 1, inputmode: 'numeric' } });
    const tot = h('div', { class: 'tot' });
    const freeNote = h('small', { class: 'hint' });
    itF.appendChild(freeNote);
    function upd() {
      const it = itemById(l.item);
      tot.textContent = it ? egp(it.price * (l.qty || 0)) : '';
      freeNote.textContent = it ? `متاح في ${whName(wh())}: ${num(Math.max(0, freeQty(it.id, wh(), editing && editing.id)))}، سعر الكرتونة ${egp(it.price)}` : '';
    }
    itF.input.addEventListener('change', () => { l.item = itF.input.value; upd(); refresh(); });
    qF.input.addEventListener('input', () => { l.qty = intIn(qF.input.value, 1, 9999) || 0; upd(); refresh(); });
    upd();
    const del = h('button', { type: 'button', class: 'icon-btn', 'aria-label': `شيل الصنف ${ix + 1}`, disabled: st.lines.length === 1, onclick: () => { st.lines.splice(ix, 1); drawLines(); refresh(); } }, icon(I.trash));
    return h('div', { class: 'line' }, itF, qF, tot, del);
  }
  function drawLines() { mount(linesBox, st.lines.map(lineRow)); }
  function refresh() {
    const c = cust();
    if (c) {
      const s = custState(c);
      mount(info, `${c.owner} · ${tel(c.phone)} · ${c.area} · المندوب ${repName(c.rep)} · بيتصرف من ${whName(ROUTE[c.route].wh)} · ${c.terms === 'cash' ? 'كاش' : `آجل، الرصيد ${egp(s.bal)} من حد ${egp(c.limit)}`}`);
    } else mount(info, 'المندوب والمخزن بيتحددوا لوحدهم من خط العميل.');
    const lines = st.lines.filter((l) => itemById(l.item) && l.qty > 0);
    const gross = sum(lines, (l) => itemById(l.item).price * l.qty);
    const disc = intIn(discF.input.value || 0, 0, 1e8) || 0;
    const total = Math.max(0, gross - disc);
    mount(sumBox,
      h('div', { class: 'row' }, h('span', null, `${itemsWord(lines.length)}، ${cartons(sum(lines, (l) => l.qty))}`), h('span', { class: 'num' }, egp(gross))),
      disc ? h('div', { class: 'row' }, h('span', null, 'خصم'), h('span', { class: 'num money-out' }, `- ${egp(disc)}`)) : null,
      h('div', { class: 'row big' }, h('span', null, 'الإجمالي'), h('b', { class: 'num' }, egp(total))));
    // Shortages and credit limit
    const msgs = [];
    const need = Object.create(null);
    for (const l of lines) need[l.item] = (need[l.item] || 0) + l.qty;
    for (const [id, q] of Object.entries(need)) { const f = freeQty(id, wh(), editing && editing.id); if (q > f) msgs.push(`${itemById(id).name}: مطلوب ${num(q)} والمتاح ${num(Math.max(0, f))} بس في ${whName(wh())}.`); }
    const kids = [];
    if (msgs.length) kids.push(h('div', { class: 'warnbox soft', role: 'status' }, icon(I.alert), h('div', null, h('b', null, 'الكمية مش كفاية في المخزن'), h('ul', null, msgs.map((m) => h('li', null, m))), h('div', null, 'تقدر تحفظها، بس مش هتتجهز غير لما البضاعة توصل أو تقلل الكمية.'))));
    if (c && c.terms === 'credit') {
      const after = balanceOf(c.id) + openOrdersValue(c.id, editing && editing.id) + total;
      if (after > c.limit) {
        // The approval covers this exact total; any change to the order asks again.
        if (st.override && st.overrideAt !== after) st.override = false;
        const chk = h('input', { type: 'checkbox', id: 'ovr', checked: st.override, onchange: (e) => { st.override = e.target.checked; st.overrideAt = after; } });
        kids.push(h('div', { class: 'warnbox', role: 'alert' }, icon(I.wallet), h('div', null, h('b', null, 'الطلبية دي هتعدّي حد الائتمان'), h('div', null, `رصيده مع الطلبيات المفتوحة والطلبية دي هيبقى ${egp(after)}، والحد ${egp(c.limit)}.`), h('label', { for: 'ovr' }, chk, 'المدير وافق يعدّيها'))));
      } else st.override = false;
    }
    mount(warn, kids);
  }
  custF.input.addEventListener('change', () => { st.cust = custF.input.value; setError(custF, ''); drawLines(); refresh(); });
  discF.input.addEventListener('input', refresh);

  const form = h('form', { class: 'grid', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const c = cust();
    if (!c) { setError(custF, 'اختار العميل'); custF.input.focus(); return; }
    const lines = st.lines.filter((l) => itemById(l.item));
    if (!lines.length || lines.some((l) => !(l.qty >= 1))) { toast('كل صنف لازم يكون له كمية كرتونة واحدة أو أكتر.', 'warn'); return; }
    const merged = [];
    for (const l of lines) { const m = merged.find((x) => x.item === l.item); if (m) m.qty += l.qty; else merged.push({ item: l.item, qty: l.qty }); }
    const disc = intIn(discF.input.value || 0, 0, 1e8);
    if (disc === null) { setError(discF, 'الخصم رقم صحيح من غير كسور'); return; }
    const gross = sum(merged, (l) => itemById(l.item).price * l.qty);
    if (disc > gross) { setError(discF, 'الخصم أكبر من قيمة الطلبية'); return; }
    setError(discF, '');
    const total = gross - disc;
    const afterTotal = balanceOf(c.id) + openOrdersValue(c.id, editing && editing.id) + total;
    const overLimit = c.terms === 'credit' && afterTotal > c.limit;
    if (overLimit && !(st.override && st.overrideAt === afterTotal)) { toast('العميل هيعدّي حد الائتمان. علّم على موافقة المدير الأول أو قلل الطلبية.', 'bad'); $('#ovr')?.focus(); return; }
    const route = ROUTE[c.route];
    const linesOut = merged.map((l) => { const it = itemById(l.item); return { item: it.id, qty: l.qty, price: it.price, cost: it.cost, alloc: [] }; });
    let o = editing;
    const approval = overLimit ? { amount: afterTotal, limit: c.limit, at: Date.now() } : undefined;
    if (o) { Object.assign(o, { cust: c.id, rep: c.rep, wh: route.wh, pay: c.terms, disc, note: clean(noteF.input.value, 300), lines: linesOut }); if (approval) o.approval = approval; else delete o.approval; }
    else {
      o = { id: uid('o'), no: db().settings.nextNo++, cust: c.id, rep: c.rep, wh: route.wh, pay: c.terms, disc, note: clean(noteF.input.value, 300), lines: linesOut, status: 'new', createdAt: Date.now(), ...(approval ? { approval } : {}) };
      db().orders.push(o);
    }
    if (saved(editing ? `اتعدلت طلبية ${o.no}` : `اتسجلت طلبية ${o.no} لـ ${c.name}`)) router.go('order', o.id);
  } },
  h('div', { class: 'card card-pad grid' }, custF, info),
  h('div', { class: 'card card-pad grid' }, h('h2', { style: { fontSize: '16px' } }, 'الأصناف'), linesBox,
    h('div', null, h('button', { type: 'button', class: 'btn', onclick: () => { if (st.lines.length >= 40) return; st.lines.push({ item: '', qty: 1 }); drawLines(); refresh(); linesBox.lastElementChild?.querySelector('select')?.focus(); } }, icon(I.plus), 'صنف تاني'))),
  h('div', { class: 'card card-pad form cols' }, discF, h('div'), noteF),
  warn, sumBox,
  h('div', { class: 'actions', style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, h('button', { type: 'submit', class: 'btn btn-primary btn-lg' }, icon(I.check), editing ? 'احفظ التعديل' : 'سجّل الطلبية'), h('a', { class: 'btn btn-lg btn-ghost', href: editing ? `#/order/${editing.id}` : '#/orders' }, 'رجوع')));
  drawLines(); refresh();
  page('orders', editing ? `تعديل طلبية ${editing.no}` : 'طلبية جديدة', pageHead(editing ? `تعديل طلبية ${editing.no}` : 'طلبية جديدة', 'اختار المحل والأصناف. السعر بيتحسب من قائمة الأسعار، والنظام بيقولك لو الكمية مش متاحة أو لو العميل هيعدّي حده.'), form);
}

// ------------------------------------------------------------------ order page
function viewOrder(id) {
  const o = orderById(id);
  if (!o) return notFound('الطلبية دي مش موجودة');
  const c = custById(o.cust);
  const ix = FLOW.indexOf(o.status);
  const steps = h('div', { class: 'steps', role: 'list', 'aria-label': 'مراحل الطلبية' }, FLOW.map((k, i) => h('span', { role: 'listitem', class: o.status === 'void' ? '' : i < ix ? 'done' : i === ix ? 'on' : '', 'aria-current': i === ix ? 'step' : null }, i < ix ? icon(I.check, 'ic-sm') : null, ST[k].l)));
  const times = [['اتسجلت', o.createdAt], ['اتجهزت', o.readyAt], ['خرجت', o.outAt], ['اتسلمت', o.doneAt], ['اتلغت', o.voidAt]].filter(([, t]) => t);
  const actions = [];
  if (has(NEXT, o.status)) actions.push(h('button', { class: 'btn btn-primary', type: 'button', onclick: () => advance(o) }, icon(I.check), NEXT[o.status][1]));
  if (o.status === 'new') actions.push(h('a', { class: 'btn', href: `#/new/${o.id}` }, 'تعديل'));
  if (['ready', 'out', 'done'].includes(o.status)) actions.push(h('a', { class: 'btn', href: `#/print/inv/${o.id}` }, icon(I.print), 'الفاتورة'));
  if (['new', 'ready', 'out'].includes(o.status)) actions.push(h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => voidOrder(o) }, icon(I.x), 'إلغاء'));

  const rows = o.lines.map((l) => {
    const it = itemById(l.item);
    return h('tr', null,
      h('td', { class: 't-main', 'data-l': 'الصنف' }, h('div', null, it.name, h('div', { class: 'sub' }, it.pack))),
      h('td', { 'data-l': 'الكمية', class: 'num' }, num(l.qty)),
      h('td', { 'data-l': 'السعر', class: 'num' }, egp(l.price)),
      h('td', { 'data-l': 'التشغيلة' }, l.alloc.length ? h('ul', { class: 'batch-list' }, l.alloc.map((a) => h('li', null, h('span', { class: 'ltr' }, a.lot), h('span', null, `${num(a.qty)} · لحد ${fmtDate(a.exp, { year: true })}`)))) : h('span', { class: 'muted' }, o.status === 'new' ? 'بتتحدد وقت التجهيز' : '')),
      h('td', { 'data-l': 'الإجمالي', class: 't-end num' }, egp(l.qty * l.price)));
  });
  page('orders', `طلبية ${o.no}`,
    pageHead(`طلبية ${o.no}`, null, actions, h('a', { href: '#/orders' }, 'الطلبيات')),
    h('div', { class: 'split' },
      h('div', { class: 'grid', style: { alignContent: 'start' } },
        h('div', { class: 'card card-pad grid' }, h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' } }, stBadge(o.status), h('span', { class: 'muted' }, o.status === 'void' ? (o.readyAt ? 'الطلبية دي اتلغت والبضاعة رجعت المخزن.' : 'الطلبية دي اتلغت قبل ما تتجهز.') : '')), o.status !== 'void' ? steps : null),
        card('الأصناف', I.stock, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
          h('thead', null, h('tr', null, h('th', null, 'الصنف'), h('th', null, 'كرتونة'), h('th', null, 'السعر'), h('th', null, 'اتصرف من تشغيلة'), h('th', { class: 't-end' }, 'الإجمالي'))),
          h('tbody', null, rows)))),
        h('div', { class: 'sumbox' },
          o.disc ? h('div', { class: 'row' }, h('span', null, 'خصم'), h('span', { class: 'num money-out' }, `- ${egp(o.disc)}`)) : null,
          h('div', { class: 'row big' }, h('span', null, 'الإجمالي'), h('b', { class: 'num' }, egp(orderTotal(o)))))),
      h('div', { class: 'grid', style: { alignContent: 'start' } },
        card('العميل', I.users, h('div', { class: 'card-pad' }, h('dl', { class: 'kv' },
          h('dt', null, 'المحل'), h('dd', null, h('a', { class: 'row-link', href: `#/customer/${c.id}` }, c.name)),
          h('dt', null, 'المسؤول'), h('dd', null, c.owner),
          h('dt', null, 'التليفون'), h('dd', { class: 'num' }, tel(c.phone)),
          h('dt', null, 'المكان'), h('dd', null, `${c.area}، ${ROUTE[c.route].name}`),
          h('dt', null, 'الدفع'), h('dd', null, o.pay === 'cash' ? 'كاش وقت الاستلام' : 'آجل على الحساب')))),
        card('التوصيل', I.van, h('div', { class: 'card-pad' }, h('dl', { class: 'kv' },
          h('dt', null, 'المندوب'), h('dd', null, repName(o.rep)),
          h('dt', null, 'المخزن'), h('dd', null, whName(o.wh)),
          ...times.flatMap(([l, t]) => [h('dt', null, l), h('dd', null, when(t))])),
          o.note ? h('p', { class: 'mini-note', style: { marginTop: '10px' } }, `ملاحظة: ${o.note}`) : null,
          o.approval && isObj(o.approval) && okNum(o.approval.amount, 0, 1e9) && okNum(o.approval.limit, 0, 1e9) ? h('p', { class: 'mini-note', style: { marginTop: '10px' } }, `المدير وافق يعدّي الحد: الرصيد بعد الطلبية ${egp(o.approval.amount)} والحد ${egp(o.approval.limit)}.`) : null)))));
}
async function advance(o) {
  const [to] = NEXT[o.status];
  if (to === 'ready') {
    const res = allocate(db(), o);
    if (!res.ok) {
      openDialog({ title: 'البضاعة مش كفاية', size: 'sm', body: h('div', { class: 'grid' }, h('p', { class: 'muted' }, `الطلبية محتاجة أصناف مش موجودة بالكمية دي في ${whName(o.wh)} (من غير المنتهي):`), h('ul', { class: 'batch-list' }, res.short.map((s) => h('li', null, h('span', null, itemById(s.item).name), h('span', null, `مطلوب ${num(s.need)}، موجود ${num(s.have)}`)))), h('p', { class: 'mini-note' }, 'استلم بضاعة أو حوّل من المخزن التاني، أو عدّل الكمية.')), actions: [{ label: 'تمام', kind: 'primary' }] });
      return;
    }
    o.status = 'ready'; o.readyAt = Date.now();
    saved(`اتجهزت طلبية ${o.no} واتصرفت من ${whName(o.wh)}`);
  } else if (to === 'out') {
    o.status = 'out'; o.outAt = Date.now();
    saved(`طلبية ${o.no} خرجت مع ${repName(o.rep)}`);
  } else if (to === 'done') {
    const c = custById(o.cust);
    if (o.pay === 'cash' && !(await confirmBox('العميل استلم ودفع؟', `الطلبية كاش، يعني ${repName(o.rep)} هيستلم ${egp(orderTotal(o))} من ${c.name} وتتسجل عهدة عليه لحد ما يسلمها للخزنة.`, { ok: 'استلم ودفع' }))) return;
    o.status = 'done'; o.doneAt = Date.now();
    if (o.pay === 'cash') db().payments.push({ id: uid('pm'), cust: o.cust, rep: o.rep, date: today(), at: Date.now(), amount: orderTotal(o), method: 'cash', note: `كاش فاتورة ${o.no}`, handed: false });
    saved(o.pay === 'cash' ? `اتسلمت طلبية ${o.no} واتسجل التحصيل على ${repName(o.rep)}` : `اتسلمت طلبية ${o.no} واتضافت على حساب ${c.name}`);
  }
}
async function voidOrder(o) {
  const msg = o.status === 'new' ? 'الطلبية لسه ما اتصرفتش من المخزن، هتتلغي بس.' : 'البضاعة اللي اتصرفت هترجع لنفس التشغيلات في المخزن.';
  if (!(await confirmBox(`إلغاء طلبية ${o.no}`, msg, { ok: 'إلغاء الطلبية', danger: true }))) return;
  if (o.status !== 'new') release(o);
  o.status = 'void'; o.voidAt = Date.now();
  saved(`اتلغت طلبية ${o.no}`);
}

// ------------------------------------------------------------------ stock
function viewStock() {
  const ui = db().ui;
  const whF = ['all', 'w1', 'w2'].includes(ui.sWh) ? ui.sWh : 'all';
  const showF = ['all', 'alert'].includes(ui.sShow) ? ui.sShow : 'all';
  const q = typeof ui.sQ === 'string' ? ui.sQ : '';
  const body = h('div');
  function draw() {
    const rows = db().items.filter((it) => matches(q, it.name, it.pack)).map((it) => {
      const al = itemAlerts(it);
      const bs = db().batches.filter((b) => b.item === it.id && b.qty > 0 && (whF === 'all' || b.wh === whF)).sort(fefoSort);
      const next = bs.find((b) => b.exp > today());
      return { it, al, bs, next, attention: al.low || al.expired.length || al.soon.length };
    }).filter((r) => showF === 'all' || r.attention);
    mount(body, rows.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('caption', { class: 'sr' }, 'الأصناف والكميات'),
      h('thead', null, h('tr', null, h('th', null, 'الصنف'), ...WAREHOUSES.map((w) => h('th', { class: 'num' }, w.name)), h('th', null, 'محجوز لطلبيات'), h('th', null, 'أقرب صلاحية'), h('th', null, 'الحالة'), h('th', { class: 't-end' }, ''))),
      h('tbody', null, rows.map(({ it, al, next }) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'الصنف' }, h('div', null, h('b', { style: { fontWeight: 500 } }, it.name), h('div', { class: 'sub' }, `${it.pack} · حد الطلب ${num(it.reorder)}`))),
        ...WAREHOUSES.map((w) => h('td', { 'data-l': w.name, class: 'num' }, num(onHand(it.id, w.id)))),
        td('محجوز لطلبيات', h('span', { class: 'num' }, num(reserved(it.id)))),
        td('أقرب صلاحية', next ? h('span', null, fmtDate(next.exp, { year: true })) : h('span', { class: 'muted' }, 'مفيش')),
        td('الحالة', h('div', { class: 'chips' }, al.expired.length ? badge('فيه منتهي', 'bad') : null, al.soon.length ? badge('صلاحية قريبة', 'warn') : null, al.low ? badge('تحت حد الطلب', 'warn') : null, !al.expired.length && !al.soon.length && !al.low ? badge('تمام', 'ok') : null)),
        h('td', { class: 't-end' }, h('button', { type: 'button', class: 'btn btn-sm', onclick: () => itemDialog(it), 'aria-label': `تفاصيل ${it.name}` }, 'التشغيلات')))))))
      : empty(SHELF, 'مفيش أصناف هنا', 'غيّر الفلتر أو كلمة البحث.'));
  }
  const search = h('input', { type: 'search', placeholder: 'دور على صنف', 'aria-label': 'بحث في الأصناف', value: q, oninput: debounce((e) => { ui.sQ = e.target.value.slice(0, 60); draw(); }, 150) });
  draw();
  const value = (w) => sum(db().batches.filter((b) => b.wh === w && usable(b)), (b) => b.qty * itemById(b.item).cost);
  const recent = db().moves.slice().sort((a, b) => b.at - a.at).slice(0, 10);
  page('stock', 'المخازن',
    pageHead('المخازن', 'كل كرتونة متسجلة بالتشغيلة وتاريخ الصلاحية. الصرف بيبدأ بالأقرب في الصلاحية، والمنتهي ما بيتصرفش.', [
      h('button', { class: 'btn', type: 'button', onclick: adjustDialog }, icon(I.scale), 'جرد'),
      h('button', { class: 'btn', type: 'button', onclick: transferDialog }, icon(I.move), 'تحويل'),
      h('button', { class: 'btn btn-primary', type: 'button', onclick: receiveDialog }, icon(I.in), 'استلام بضاعة')]),
    h('div', { class: 'stats' }, ...WAREHOUSES.map((w) => stat(w.name, egp(value(w.id)), `قيمة البضاعة بسعر التكلفة، ${w.place}`, I.stock)),
      stat('أصناف تحت حد الطلب', num(db().items.filter((it) => itemAlerts(it).low).length), 'محتاجة طلب من المورد', I.alert),
      stat('تشغيلات صلاحيتها قريبة أو خلصت', num(db().items.reduce((t, it) => { const a = itemAlerts(it); return t + a.soon.length + a.expired.length; }, 0)), `أقل من ${num(EXP_SOON)} يوم`, I.clock)),
    h('div', { class: 'toolbar' },
      seg('sw', [['all', 'المخزنين'], ...WAREHOUSES.map((w) => [w.id, w.name])], whF, (v) => { ui.sWh = v; viewStock(); }, 'المخزن'),
      seg('ss', [['all', 'كل الأصناف'], ['alert', 'محتاجة انتباه']], showF, (v) => { ui.sShow = v; viewStock(); }, 'عرض'),
      h('label', { class: 'search' }, icon(I.search), search)),
    h('div', { class: 'card', style: { marginBottom: '16px' } }, body),
    card('آخر حركة في المخازن', I.move, recent.length ? h('ul', { class: 'list' }, recent.map((m) => h('li', null,
      h('span', { class: ['ico-tile', m.qty < 0 ? 'bad' : 'ok'] }, icon(m.qty < 0 ? I.van : I.in)),
      h('div', { class: 'grow' }, h('b', { style: { fontWeight: 500 } }, `${MOVE_T[m.type]}: ${itemById(m.item).name}`), h('div', { class: 'sub' }, [whName(m.wh), m.lot ? `تشغيلة ${lotTxt(m.lot)}` : null, m.note, when(m.at)].filter(Boolean).join(' · '))),
      h('b', { class: ['num', m.qty < 0 ? 'money-out' : 'money-in'] }, `${m.qty > 0 ? '+' : ''}${num(m.qty)}`)))) : h('p', { class: 'card-pad muted' }, 'مفيش حركة لسه.')));
}
function itemDialog(it) {
  const bs = db().batches.filter((b) => b.item === it.id && b.qty > 0).sort(fefoSort);
  const mv = db().moves.filter((m) => m.item === it.id).sort((a, b) => b.at - a.at).slice(0, 8);
  openDialog({
    title: it.name, size: 'lg',
    body: h('div', { class: 'grid' },
      h('p', { class: 'muted' }, `${it.pack} · التكلفة ${egp(it.cost)} · سعر البيع ${egp(it.price)} · هامش ${it.price > 0 ? Math.round(((it.price - it.cost) / it.price) * 100) : 0}% · حد الطلب ${num(it.reorder)}`),
      h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
        h('thead', null, h('tr', null, h('th', null, 'التشغيلة'), h('th', null, 'المخزن'), h('th', null, 'الصلاحية'), h('th', null, 'وصلت'), h('th', { class: 't-end' }, 'الكمية'))),
        h('tbody', null, bs.length ? bs.map((b) => {
          const left = daysBetween(today(), b.exp);
          return h('tr', null, h('td', { class: 't-main ltr', 'data-l': 'التشغيلة' }, b.lot), td('المخزن', whName(b.wh)),
            td('الصلاحية', h('span', null, fmtDate(b.exp, { year: true }), ' ', left <= 0 ? badge('منتهية', 'bad') : left <= EXP_SOON ? badge(`باقي ${daysWord(left)}`, 'warn') : null)),
            td('وصلت', b.recv ? fmtDate(b.recv, { year: true }) : ''), h('td', { class: 't-end num', 'data-l': 'الكمية' }, num(b.qty)));
        }) : h('tr', null, h('td', { colspan: 5, class: 'muted' }, 'مفيش رصيد من الصنف ده.'))))),
      mv.length ? h('div', null, h('h3', { style: { fontSize: '15px', marginBottom: '6px' } }, 'آخر حركة'), h('ul', { class: 'batch-list' }, mv.map((m) => h('li', null, h('span', null, `${MOVE_T[m.type]} · ${whName(m.wh)} · ${when(m.at)}`), h('b', { class: ['num', m.qty < 0 ? 'money-out' : 'money-in'] }, `${m.qty > 0 ? '+' : ''}${num(m.qty)}`))))) : null),
    actions: [{ label: 'قفل', kind: 'ghost' }],
  });
}
const itemOptions = () => db().items.map((i) => [i.id, `${i.name}، ${i.pack}`]);
const whOptions = () => WAREHOUSES.map((w) => [w.id, w.name]);
function receiveDialog() {
  const fItem = field({ label: 'الصنف', name: 'item', type: 'select', required: true, options: [['', 'اختار صنف'], ...itemOptions()] });
  const fWh = field({ label: 'المخزن', name: 'wh', type: 'select', required: true, options: whOptions() });
  const fQty = field({ label: 'الكمية (كرتونة)', name: 'qty', type: 'number', required: true, attrs: { min: 1, max: 99999, inputmode: 'numeric' } });
  const fExp = field({ label: 'تاريخ انتهاء الصلاحية', name: 'exp', type: 'date', required: true, attrs: { min: iso(addDays(today(), 1)) } });
  const fLot = field({ label: 'رقم التشغيلة', name: 'lot', hint: 'من على الكرتونة. لو فاضي النظام بيعمل رقم.', dir: 'ltr', attrs: { maxlength: 24 } });
  const fNote = field({ label: 'المورد أو رقم الفاتورة', name: 'note', attrs: { maxlength: 80 } });
  const form = h('form', { class: 'form cols', id: 'rcv', novalidate: true });
  form.append(fItem, fWh, fQty, fExp, fLot, fNote);
  openDialog({
    title: 'استلام بضاعة من المورد', body: form,
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل الاستلام', kind: 'primary', onClick: () => {
      let bad = false;
      const it = itemById(fItem.input.value); setError(fItem, it ? '' : 'اختار الصنف'); bad = bad || !it;
      const qty = intIn(fQty.input.value, 1, 99999); setError(fQty, qty ? '' : 'اكتب عدد كراتين صحيح'); bad = bad || !qty;
      const exp = fExp.input.value; const okExp = realDay(exp) && exp > today(); setError(fExp, okExp ? '' : 'التاريخ لازم يكون بعد النهارده'); bad = bad || !okExp;
      const wh = has(WH, fWh.input.value) ? fWh.input.value : null; bad = bad || !wh;
      if (bad) return false;
      const lot = latinDigits(fLot.input.value).replace(/[^\w\-/.]/g, '').slice(0, 24) || `L${exp.slice(2, 4)}${exp.slice(5, 7)}-${String(Math.floor(Math.random() * 90) + 10)}`;
      let b = db().batches.find((x) => x.item === it.id && x.wh === wh && x.lot === lot && x.exp === exp);
      if (b) b.qty += qty; else db().batches.push({ id: uid('b'), item: it.id, wh, lot, exp, qty, recv: today() });
      db().moves.push({ id: uid('mv'), at: Date.now(), type: 'in', item: it.id, wh, qty, lot, note: clean(fNote.input.value, 80) || 'استلام من مورد' });
      saved(`اتضاف ${cartons(qty)} ${it.name} في ${whName(wh)}`);
      return true;
    } }],
  });
}
function transferDialog() {
  const fItem = field({ label: 'الصنف', name: 'item', type: 'select', required: true, options: [['', 'اختار صنف'], ...itemOptions()] });
  const fFrom = field({ label: 'من مخزن', name: 'from', type: 'select', options: whOptions(), value: 'w1' });
  const fTo = field({ label: 'لـ مخزن', name: 'to', type: 'select', options: whOptions(), value: 'w2' });
  const fQty = field({ label: 'الكمية (كرتونة)', name: 'qty', type: 'number', required: true, attrs: { min: 1, inputmode: 'numeric' } });
  const avail = h('p', { class: 'mini-note wide' });
  const upd = () => { const it = itemById(fItem.input.value); avail.textContent = it ? `متاح للتحويل في ${whName(fFrom.input.value)}: ${num(Math.max(0, freeQty(it.id, fFrom.input.value)))} (بعد المحجوز للطلبيات الجديدة). بيتحول الأقرب في الصلاحية الأول.` : ''; };
  [fItem, fFrom].forEach((f) => f.input.addEventListener('change', upd));
  const form = h('form', { class: 'form cols', novalidate: true }, fItem, fQty, fFrom, fTo, avail);
  openDialog({
    title: 'تحويل بين المخازن', body: form,
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'حوّل', kind: 'primary', onClick: () => {
      const it = itemById(fItem.input.value); setError(fItem, it ? '' : 'اختار الصنف');
      const from = fFrom.input.value; const to = fTo.input.value;
      if (!has(WH, from) || !has(WH, to)) return false;
      setError(fTo, from === to ? 'اختار مخزن مختلف' : '');
      const qty = intIn(fQty.input.value, 1, 99999);
      const free = it ? freeQty(it.id, from) : 0;
      setError(fQty, !qty ? 'اكتب عدد كراتين صحيح' : qty > free ? `المتاح ${num(Math.max(0, free))} بس` : '');
      if (!it || from === to || !qty || qty > free) return false;
      let left = qty;
      for (const b of db().batches.filter((x) => x.item === it.id && x.wh === from && usable(x)).sort(fefoSort)) {
        if (left <= 0) break;
        const t = Math.min(b.qty, left); b.qty -= t; left -= t;
        const dst = db().batches.find((x) => x.item === it.id && x.wh === to && x.lot === b.lot && x.exp === b.exp);
        if (dst) dst.qty += t; else db().batches.push({ id: uid('b'), item: it.id, wh: to, lot: b.lot, exp: b.exp, qty: t, recv: today() });
      }
      db().moves.push({ id: uid('mv'), at: Date.now(), type: 'tr_out', item: it.id, wh: from, qty: -qty, lot: '', note: `لـ ${whName(to)}` });
      db().moves.push({ id: uid('mv'), at: Date.now(), type: 'tr_in', item: it.id, wh: to, qty, lot: '', note: `من ${whName(from)}` });
      saved(`اتحول ${cartons(qty)} ${it.name} لـ ${whName(to)}`);
      return true;
    } }],
  });
}
function adjustDialog() {
  const bs = db().batches.filter((b) => b.qty > 0).sort((a, b) => itemById(a.item).name.localeCompare(itemById(b.item).name, 'ar') || fefoSort(a, b));
  const label = (b) => `${itemById(b.item).name} · ${whName(b.wh)} · ${b.lot} · لحد ${fmtDate(b.exp, { year: true })} · في السيستم ${num(b.qty)}${b.exp <= today() ? ' · منتهية' : ''}`;
  const expiredFirst = bs.find((b) => b.exp <= today());
  const fB = field({ label: 'التشغيلة', name: 'b', type: 'select', options: bs.map((b) => [b.id, label(b)]), value: expiredFirst ? expiredFirst.id : '', wide: true });
  const fQty = field({ label: 'الكمية اللي اتعدّت فعلاً', name: 'qty', type: 'number', required: true, attrs: { min: 0, inputmode: 'numeric' } });
  const fWhy = field({ label: 'السبب', name: 'why', type: 'select', options: [['جرد دوري', 'جرد دوري'], ['منتهي الصلاحية واتشال', 'منتهي الصلاحية واتشال'], ['تالف أو مفتوح', 'تالف أو مفتوح'], ['غلطة في الاستلام', 'غلطة في الاستلام']], value: expiredFirst ? 'منتهي الصلاحية واتشال' : 'جرد دوري' });
  // Each batch change starts clean: an expired batch suggests 0, any other batch asks for a real count.
  const preset = () => {
    const b = bs.find((x) => x.id === fB.input.value);
    setError(fQty, '');
    if (b && b.exp <= today()) { fQty.input.value = '0'; fWhy.input.value = 'منتهي الصلاحية واتشال'; } else { fQty.input.value = ''; fWhy.input.value = 'جرد دوري'; }
  };
  const fZero = h('input', { type: 'checkbox' });
  fB.input.addEventListener('change', preset); preset();
  openDialog({
    title: 'جرد وتسوية تشغيلة', body: h('form', { class: 'form cols', novalidate: true }, fB, fQty, fWhy, h('label', { class: 'wide', style: { display: 'flex', gap: '8px', alignItems: 'center', fontSize: '14px' } }, fZero, 'متأكد إن التشغيلة دي خلصت أو اتشالت كلها'), h('p', { class: 'mini-note wide' }, 'الفرق بين الموجود في السيستم والمعدود بيتسجل في حركة المخزن بالسبب.')),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل الجرد', kind: 'primary', onClick: () => {
      const b = db().batches.find((x) => x.id === fB.input.value);
      const raw = fQty.input.value.trim();
      const qty = raw === '' ? null : intIn(raw, 0, 999999);
      setError(fQty, qty === null ? 'اكتب العدد اللي اتعدّ فعلاً، صفر أو أكتر' : '');
      if (!b || qty === null) return false;
      if (qty === 0 && b.exp > today() && !fZero.checked) { setError(fQty, 'التشغيلة دي لسه صالحة. علّم على التأكيد تحت لو فعلاً مفيش منها حاجة.'); fZero.focus(); return false; }
      const delta = qty - b.qty;
      if (delta === 0) { toast('الكمية زي السيستم بالظبط، مفيش تسوية.'); return true; }
      b.qty = qty;
      db().moves.push({ id: uid('mv'), at: Date.now(), type: 'adj', item: b.item, wh: b.wh, qty: delta, lot: b.lot, note: fWhy.input.value.slice(0, 60) });
      saved(`اتسجل الجرد: ${delta > 0 ? 'زيادة' : 'عجز'} ${num(Math.abs(delta))} في ${itemById(b.item).name}`);
      return true;
    } }],
  });
}

// ------------------------------------------------------------------ customers
function viewCustomers() {
  const ui = db().ui;
  const rf = ['all', ...ROUTES.map((r) => r.id)].includes(ui.cRoute) ? ui.cRoute : 'all';
  const q = typeof ui.cQ === 'string' ? ui.cQ : '';
  const body = h('div');
  const states = new Map(db().customers.map((c) => [c.id, custState(c)]));
  function draw() {
    const list = db().customers.filter((c) => (rf === 'all' || c.route === rf) && matches(q, c.name, c.owner, c.area, c.phone)).sort((a, b) => states.get(b.id).bal - states.get(a.id).bal);
    mount(body, list.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('caption', { class: 'sr' }, 'العملاء وأرصدتهم'),
      h('thead', null, h('tr', null, h('th', null, 'المحل'), h('th', null, 'الخط والمندوب'), h('th', null, 'حد الائتمان'), h('th', null, 'أقدم فلوس'), h('th', { class: 't-end' }, 'الرصيد'))),
      h('tbody', null, list.map((c) => {
        const st = states.get(c.id);
        return h('tr', null,
          h('td', { class: 't-main', 'data-l': 'المحل' }, h('div', null, h('a', { class: 'row-link', href: `#/customer/${c.id}` }, c.name), h('div', { class: 'sub' }, `${c.owner} · ${c.area}`))),
          td('الخط والمندوب', `${ROUTE[c.route].name} · ${repName(c.rep)}`),
          td('حد الائتمان', limitMeter(c, st)),
          td('أقدم فلوس', st.ag.oldest ? h('span', { class: st.ag.oldest > 60 ? 'money-out' : '' }, `${daysWord(st.ag.oldest)}`) : h('span', { class: 'muted' }, 'مفيش')),
          h('td', { class: 't-end num', 'data-l': 'الرصيد' }, egp(st.bal)));
      })))) : empty(SHELF, 'مفيش عملاء هنا', 'غيّر الفلتر أو كلمة البحث.'));
  }
  const search = h('input', { type: 'search', placeholder: 'دور باسم المحل أو المسؤول أو التليفون', 'aria-label': 'بحث في العملاء', value: q, oninput: debounce((e) => { ui.cQ = e.target.value.slice(0, 60); draw(); }, 150) });
  draw();
  const all = [...states.values()];
  const totalAg = all.reduce((t, s) => ({ a: t.a + s.ag.a, b: t.b + s.ag.b, c: t.c + s.ag.c, d: t.d + s.ag.d }), { a: 0, b: 0, c: 0, d: 0 });
  page('customers', 'العملاء والحسابات',
    pageHead('العملاء والحسابات', 'رصيد كل محل محسوب من الفواتير اللي اتسلمت والتحصيلات، والفلوس متقسمة حسب قد إيه متأخرة.', h('button', { class: 'btn btn-primary', type: 'button', onclick: () => customerDialog() }, icon(I.plus), 'عميل جديد')),
    h('div', { class: 'card card-pad', style: { marginBottom: '16px' } }, agingBoxes(totalAg, 'فلوس لينا عند كل العملاء')),
    h('div', { class: 'toolbar' }, seg('cr', [['all', 'كل الخطوط'], ...ROUTES.map((r) => [r.id, r.name])], rf, (v) => { ui.cRoute = v; viewCustomers(); }, 'الخط'), h('label', { class: 'search' }, icon(I.search), search)),
    h('div', { class: 'card' }, body));
}
function agingBoxes(ag, caption) {
  const total = ag.a + ag.b + ag.c + ag.d;
  return h('div', { class: 'grid', style: { gap: '10px' } },
    h('div', { style: { display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' } }, h('span', { class: 'muted' }, caption), h('b', { class: 'num' }, egp(total))),
    h('div', { class: 'aging' }, [['من 0 لـ 30 يوم', ag.a], ['من 31 لـ 60 يوم', ag.b], ['من 61 لـ 90 يوم', ag.c, true], ['أكتر من 90 يوم', ag.d, true]].map(([l, v, late]) => h('div', { class: ['g2c', late && v > 0 ? 'late' : ''] }, h('div', { class: 'l' }, l), h('div', { class: 'v num' }, egp(v))))));
}
function viewCustomer(id) {
  const c = custById(id);
  if (!c) return notFound('العميل ده مش موجود');
  const st = custState(c);
  const rows = ledger(c.id);
  const shown = rows.slice(-40);
  const orders = db().orders.filter((o) => o.cust === c.id && ['new', 'ready', 'out'].includes(o.status));
  page('customers', c.name,
    pageHead(c.name, `${c.owner} · ${tel(c.phone)} · ${c.area}، ${ROUTE[c.route].name} · المندوب ${repName(c.rep)}`, [
      h('button', { class: 'btn', type: 'button', onclick: () => remind(c, st) }, icon(I.copy), 'نص تذكير'),
      h('a', { class: 'btn', href: `#/print/stmt/${c.id}` }, icon(I.print), 'كشف الحساب'),
      h('button', { class: 'btn', type: 'button', onclick: () => customerDialog(c) }, 'تعديل'),
      h('a', { class: 'btn', href: `#/new/${c.id}` }, icon(I.plus), 'طلبية'),
      h('button', { class: 'btn btn-primary', type: 'button', disabled: st.bal <= 0, onclick: () => payDialog(c) }, icon(I.cash), 'تسجيل تحصيل')], h('a', { href: '#/customers' }, 'العملاء')),
    h('div', { class: 'stats' },
      stat('الرصيد المستحق', egp(st.bal), c.terms === 'cash' ? 'عميل كاش' : `حد الائتمان ${egp(c.limit)}`, I.wallet),
      stat('طلبيات مفتوحة', egp(openOrdersValue(c.id) + sum(orders.filter((o) => o.pay === 'cash'), orderTotal)), orders.length ? ordersWord(orders.length) : 'مفيش', I.orders),
      stat('أقدم فلوس', st.ag.oldest ? `${daysWord(st.ag.oldest)}` : 'مفيش', st.late ? 'محتاج متابعة' : 'في المعاد', I.clock),
      stat('استخدام الحد', c.terms === 'credit' ? `${Math.round(st.used * 100)}%` : 'كاش', st.over ? 'عدّى الحد' : 'شامل الطلبيات المفتوحة', I.tag)),
    h('div', { class: 'card card-pad', style: { marginBottom: '16px' } }, agingBoxes(st.ag, 'تقسيم الرصيد حسب التأخير (التحصيل بيسدد الأقدم الأول)')),
    card('كشف الحساب', I.orders, shown.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, h('th', null, 'التاريخ'), h('th', null, 'البيان'), h('th', { class: 'num' }, 'عليه'), h('th', { class: 'num' }, 'دفع'), h('th', { class: 't-end' }, 'الرصيد'))),
      h('tbody', null, shown.slice().reverse().map((r) => h('tr', null,
        td('التاريخ', fmtDate(r.date, { year: true })),
        h('td', { class: 't-main', 'data-l': 'البيان' }, r.ref ? h('a', { class: 'row-link', href: `#/order/${r.ref}` }, r.text) : r.text, r.rep ? h('span', { class: 'sub' }, ` · ${repName(r.rep)}`) : null),
        td('عليه', r.debit ? h('span', { class: 'num' }, egp(r.debit)) : null),
        td('دفع', r.credit ? h('span', { class: 'num money-in' }, egp(r.credit)) : null),
        h('td', { class: 't-end num', 'data-l': 'الرصيد' }, egp(r.bal))))))) : empty(CLIP, 'مفيش حركة على الحساب', 'أول فاتورة هتظهر هنا لما العميل يستلم طلبية.'),
    rows.length > shown.length ? h('p', { class: 'foot-note card-pad' }, `ظاهر آخر ${num(shown.length)} حركة. الكشف المطبوع فيه كل الحركات.`) : null));
}
async function remind(c, st) {
  const text = `أهلا يا ${c.owner}، معاك ${db().settings.name}. حبينا نفكرك إن رصيد ${c.name} عندنا ${egp(st.bal)}${st.ag.oldest > 30 ? `، وفيه جزء منه من ${daysWord(st.ag.oldest)}` : ''}. ${repName(c.rep)} هيعدي عليك في ميعاد الخط، ولو حابب تحوّل إنستاباي ابعتلنا صورة التحويل. شكرا ليك.`;
  openDialog({ title: 'نص تذكير بالرصيد', body: h('div', { class: 'grid' }, h('p', { class: 'g2c', style: { padding: '14px', lineHeight: '1.9' } }, text), h('p', { class: 'mini-note' }, 'انسخه وابعته للعميل على الواتساب من موبايلك.')),
    actions: [{ label: 'قفل', kind: 'ghost' }, { label: 'انسخ النص', kind: 'primary', icon: I.copy, onClick: async () => { toast((await copyText(text)) ? 'اتنسخ النص' : 'المتصفح منع النسخ، حدّد النص وانسخه بإيدك', 'ok'); } }] });
}
function payDialog(c) {
  const st = custState(c);
  const fAmt = field({ label: 'المبلغ (ج.م)', name: 'amt', type: 'number', required: true, hint: `الرصيد المستحق ${egp(st.bal)}`, attrs: { min: 1, max: Math.max(1, Math.round(st.bal)), inputmode: 'numeric' } });
  const fM = field({ label: 'طريقة الدفع', name: 'm', type: 'select', options: Object.entries(METHODS), value: 'cash' });
  const fRep = field({ label: 'استلمه', name: 'rep', type: 'select', options: REPS.map((r) => [r.id, r.name]), value: c.rep });
  const fNote = field({ label: 'ملاحظة', name: 'note', attrs: { maxlength: 80 }, wide: true });
  openDialog({
    title: `تحصيل من ${c.name}`, body: h('form', { class: 'form cols', novalidate: true }, fAmt, fM, fRep, fNote, h('p', { class: 'mini-note wide' }, 'الكاش بيتسجل عهدة على المندوب لحد ما يسلّمه للخزنة. الإنستاباي والتحويل بيدخلوا على طول.')),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل التحصيل', kind: 'primary', onClick: () => {
      const amt = intIn(fAmt.input.value, 1, 1e8);
      setError(fAmt, !amt ? 'اكتب مبلغ صحيح بالجنيه' : amt > st.bal ? `المبلغ أكبر من الرصيد (${egp(st.bal)})` : '');
      if (!amt || amt > st.bal || !has(METHODS, fM.input.value) || !has(REP, fRep.input.value)) return false;
      const m = fM.input.value;
      db().payments.push({ id: uid('pm'), cust: c.id, rep: fRep.input.value, date: today(), at: Date.now(), amount: amt, method: m, note: clean(fNote.input.value, 80), handed: m !== 'cash', ...(m !== 'cash' ? { handedAt: Date.now() } : {}) });
      saved(`اتسجل تحصيل ${egp(amt)} من ${c.name}`);
      return true;
    } }],
  });
}
function customerDialog(c) {
  const fName = field({ label: 'اسم المحل', name: 'name', required: true, value: c?.name, attrs: { maxlength: 60 } });
  const fOwner = field({ label: 'اسم المسؤول', name: 'owner', required: true, value: c?.owner, attrs: { maxlength: 50 } });
  const fPhone = field({ label: 'الموبايل', name: 'phone', type: 'tel', required: true, value: c?.phone, attrs: { maxlength: 16, inputmode: 'tel' } });
  const fArea = field({ label: 'المنطقة', name: 'area', required: true, value: c?.area, attrs: { maxlength: 50 } });
  const fRoute = field({ label: 'خط التوزيع', name: 'route', type: 'select', options: ROUTES.map((r) => [r.id, `${r.name} (${repName(REPS.find((p) => p.route === r.id).id)})`]), value: c?.route || 'r1' });
  const fTerms = field({ label: 'طريقة الدفع', name: 'terms', type: 'select', options: [['credit', 'آجل بحد ائتمان'], ['cash', 'كاش وقت الاستلام']], value: c?.terms || 'credit' });
  const fLimit = field({ label: 'حد الائتمان (ج.م)', name: 'limit', type: 'number', value: c?.limit ?? 20000, attrs: { min: 0, step: 1000, inputmode: 'numeric' } });
  const sync = () => { fLimit.hidden = fTerms.input.value !== 'credit'; };
  fTerms.input.addEventListener('change', sync); sync();
  openDialog({
    title: c ? `تعديل ${c.name}` : 'عميل جديد', body: h('form', { class: 'form cols', novalidate: true }, fName, fOwner, fPhone, fArea, fRoute, fTerms, fLimit),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: c ? 'احفظ' : 'أضف العميل', kind: 'primary', onClick: () => {
      const name = clean(fName.input.value, 60); const owner = clean(fOwner.input.value, 50); const area = clean(fArea.input.value, 50);
      const phone = normPhone(fPhone.input.value);
      const terms = fTerms.input.value === 'cash' ? 'cash' : 'credit';
      const limit = terms === 'credit' ? (fLimit.input.value.trim() === '' ? null : intIn(fLimit.input.value, 1000, 1e8)) : 0;
      setError(fName, name ? '' : 'اكتب اسم المحل'); setError(fOwner, owner ? '' : 'اكتب اسم المسؤول'); setError(fArea, area ? '' : 'اكتب المنطقة');
      setError(fPhone, phone ? '' : 'رقم موبايل مصري من 11 رقم يبدأ بـ 01');
      setError(fLimit, limit === null ? 'اكتب حد ائتمان من 1,000 جنيه أو أكتر' : '');
      const dupe = phone && db().customers.find((x) => x.phone === phone && x !== c);
      if (dupe) setError(fPhone, `الرقم ده متسجل لـ ${dupe.name}`);
      if (!name || !owner || !area || !phone || limit === null || dupe || !has(ROUTE, fRoute.input.value)) return false;
      const route = fRoute.input.value;
      const rep = REPS.find((p) => p.route === route).id;
      if (c) Object.assign(c, { name: name.slice(0, 60), owner: owner.slice(0, 50), phone, area: area.slice(0, 50), route, rep, terms, limit });
      else db().customers.push({ id: uid('c'), name: name.slice(0, 60), owner: owner.slice(0, 50), phone, area: area.slice(0, 50), route, rep, terms, limit, created: today() });
      saved(c ? 'اتحفظت بيانات العميل' : `اتضاف ${name}`);
      return true;
    } }],
  });
}

// ------------------------------------------------------------------ reps and cash
function viewReps() {
  const T = today();
  const cards = REPS.map((r) => {
    const mine = unhanded(r.id);
    const tOrders = db().orders.filter((o) => o.rep === r.id && ['ready', 'out'].includes(o.status));
    const custs = db().customers.filter((c) => c.route === r.route);
    const collected7 = sum(db().payments.filter((p) => p.rep === r.id && p.method === 'cash' && daysBetween(p.date, T) < 7), (p) => p.amount);
    const owed = sum(custs, (c) => Math.max(0, balanceOf(c.id)));
    return h('section', { class: 'card repcard', 'aria-labelledby': `rep-${r.id}` },
      h('div', { class: 'card-head' }, h('h2', { id: `rep-${r.id}` }, icon(I.van), r.name), h('span', { class: 'muted' }, ROUTE[r.route].name)),
      h('div', { class: 'card-pad' },
        h('p', { class: 'mini-note' }, `أيام الخط: ${r.days.map((d) => dayName(iso(addDays(T, (d - new Date().getDay() + 7) % 7)))).join(' و')} · ${shopsWord(custs.length)} · بيحمّل من ${whName(ROUTE[r.route].wh)} · ${tel(r.phone)}`),
        h('div', { class: 'g2c', style: { padding: '12px 14px' } }, h('div', { class: 'muted', style: { fontSize: '13px' } }, 'نقدية معاه لسه ما اتسلمتش'), h('div', { class: 'bigv num' }, egp(sum(mine, (p) => p.amount))),
          mine.length ? h('ul', { class: 'batch-list', style: { marginTop: '8px' } }, mine.map((p) => h('li', null, h('span', null, `${custById(p.cust).name} · ${when(p.at)}`), h('span', { class: 'num' }, egp(p.amount))))) : null),
        h('dl', { class: 'kv' }, h('dt', null, 'حصّل كاش آخر 7 أيام'), h('dd', { class: 'num' }, egp(collected7)), h('dt', null, 'فلوس على محلات خطه'), h('dd', { class: 'num' }, egp(owed)), h('dt', null, 'طلبيات معاه دلوقتي'), h('dd', null, tOrders.length ? ordersWord(tOrders.length) : 'مفيش')),
        h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
          h('button', { class: 'btn btn-primary', type: 'button', disabled: !mine.length, onclick: () => handOver(r) }, icon(I.cash), 'استلام النقدية'),
          h('a', { class: 'btn', href: `#/print/load/${r.id}` }, icon(I.print), 'إذن التحميل'))));
  });
  const hist = db().handovers.slice().sort((a, b) => b.at - a.at).slice(0, 8);
  page('reps', 'المناديب والتحصيل',
    pageHead('المناديب والتحصيل', 'كل جنيه بيحصّله المندوب كاش بيتسجل عهدة عليه، ولما يسلّمه للخزنة بيتقفل باسم اللي استلم.'),
    h('div', { class: 'repcards', style: { marginBottom: '16px' } }, cards),
    card('آخر تسليمات للخزنة', I.cash, hist.length ? h('ul', { class: 'list' }, hist.map((x) => h('li', null, h('span', { class: 'ico-tile ok' }, icon(I.check)), h('div', { class: 'grow' }, h('b', { style: { fontWeight: 500 } }, repName(x.rep)), h('div', { class: 'sub' }, `${when(x.at)} · ${collWord(x.count)}`)), h('b', { class: 'num' }, egp(x.amount))))) : h('p', { class: 'card-pad muted' }, 'مفيش تسليمات لسه.')));
}
async function handOver(r) {
  const mine = unhanded(r.id);
  const total = sum(mine, (p) => p.amount);
  if (!(await confirmBox(`استلام نقدية ${r.name}`, `اتأكد إنك عدّيت ${egp(total)} في إيدك قبل ما تأكد. ده بيقفل ${collWord(mine.length)} من عهدته.`, { ok: 'استلمت المبلغ' }))) return;
  const t = Date.now();
  for (const p of mine) { p.handed = true; p.handedAt = t; }
  db().handovers.push({ id: uid('ho'), rep: r.id, at: t, amount: total, count: mine.length });
  saved(`اتسلم ${egp(total)} من ${r.name} للخزنة`);
}

// ------------------------------------------------------------------ reports
function viewReports() {
  const ui = db().ui;
  const span = [7, 30].includes(ui.rSpan) ? ui.rSpan : 30;
  const T = today();
  const done = db().orders.filter((o) => o.status === 'done' && daysBetween(isoOf(o.doneAt), T) < span);
  const rev = sum(done, orderTotal); const cost = sum(done, orderCost);
  const days = [];
  for (let i = Math.min(span, 14) - 1; i >= 0; i--) {
    const d = iso(addDays(T, -i));
    days.push({ label: fmtDate(d), short: String(new Date(at(d, 12)).getDate()), value: sum(done.filter((o) => isoOf(o.doneAt) === d), orderTotal), hi: i === 0 });
  }
  const byItem = db().items.map((it) => {
    const ls = done.flatMap((o) => o.lines.filter((l) => l.item === it.id).map((l) => ({ ...l, share: o.disc ? (l.qty * l.price) / (sum(o.lines, (x) => x.qty * x.price) || 1) * o.disc : 0 })));
    const r = sum(ls, (l) => l.qty * l.price - l.share); const c2 = sum(ls, (l) => l.qty * l.cost);
    return { it, qty: sum(ls, (l) => l.qty), rev: r, profit: r - c2 };
  }).sort((a, b) => b.rev - a.rev);
  const top = byItem[0] ? byItem[0].rev : 1;
  const byRep = REPS.map((r) => { const os = done.filter((o) => o.rep === r.id); const rv = sum(os, orderTotal); return { r, n: os.length, rev: rv, profit: rv - sum(os, orderCost), coll: sum(db().payments.filter((p) => p.rep === r.id && p.method === 'cash' && daysBetween(p.date, T) < span), (p) => p.amount) }; });
  // Slow movers: stock that would last more than 90 days at the last 30 days' pace.
  const done30 = db().orders.filter((o) => o.status === 'done' && daysBetween(isoOf(o.doneAt), T) < 30);
  const slow = db().items.map((it) => { const sold = sum(done30.flatMap((o) => o.lines.filter((l) => l.item === it.id)), (l) => l.qty); const have = onHand(it.id); return { it, sold, have, cover: sold ? Math.round(have / (sold / 30)) : Infinity }; }).filter((x) => x.have > 0 && x.cover > 90).sort((a, b) => b.cover - a.cover);

  page('reports', 'التقارير',
    pageHead('التقارير', 'محسوبة من الفواتير اللي اتسلمت فعلاً. الربح هنا ربح إجمالي: سعر البيع ناقص تكلفة البضاعة، بعد الخصم.', seg('rs', [[7, 'آخر 7 أيام'], [30, 'آخر 30 يوم']], span, (v) => { ui.rSpan = Number(v); viewReports(); }, 'الفترة')),
    h('div', { class: 'stats' },
      stat('المبيعات', egp(rev), ordersWord(done.length), I.orders),
      stat('الربح الإجمالي', egp(rev - cost), rev ? `هامش ${Math.round(((rev - cost) / rev) * 100)}%` : '', I.chart),
      stat('التحصيل', egp(sum(db().payments.filter((p) => daysBetween(p.date, T) < span), (p) => p.amount)), 'كل الطرق', I.cash),
      stat('متوسط الطلبية', egp(done.length ? rev / done.length : 0), 'قيمة الفاتورة', I.tag)),
    h('div', { class: 'split' },
      h('div', { class: 'grid', style: { alignContent: 'start' } },
        card(`المبيعات يوم بيوم (آخر ${num(days.length)} يوم)`, I.chart, h('div', { class: 'card-pad' }, barChart(days, { unit: ' ج.م', ariaLabel: `مبيعات آخر ${days.length} يوم` }))),
        card('الأصناف حسب المبيعات', I.stock, h('div', { class: 'card-pad' }, byItem.filter((x) => x.rev > 0).map((x) => h('div', { class: 'hbar' },
          h('span', { class: 'ellip', title: x.it.name }, x.it.name),
          h('div', { class: 'meter', role: 'img', 'aria-label': `${x.it.name}: ${egp(x.rev)}` }, h('i', { style: { width: `${Math.max(2, Math.round((x.rev / top) * 100))}%` } })),
          h('span', { class: 'num sub' }, `${egp(x.rev)} · ربح ${egp(x.profit)}`)))))),
      h('div', { class: 'grid', style: { alignContent: 'start' } },
        card('المناديب', I.van, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
          h('thead', null, h('tr', null, h('th', null, 'المندوب'), h('th', null, 'فواتير'), h('th', null, 'مبيعات'), h('th', { class: 't-end' }, 'حصّل كاش'))),
          h('tbody', null, byRep.map((x) => h('tr', null, h('td', { class: 't-main', 'data-l': 'المندوب' }, x.r.name), td('فواتير', num(x.n)), td('مبيعات', h('span', { class: 'num' }, egp(x.rev))), h('td', { class: 't-end num', 'data-l': 'حصّل كاش' }, egp(x.coll)))))))),
        card('بضاعة بتتحرك ببطء', I.clock, slow.length ? h('ul', { class: 'list' }, slow.map((x) => h('li', null, h('div', { class: 'grow' }, h('b', { style: { fontWeight: 500 } }, x.it.name), h('div', { class: 'sub' }, x.sold ? `اتباع ${num(x.sold)} في 30 يوم، والموجود ${num(x.have)} يكفي حوالي ${daysWord(x.cover)}` : `ما اتباعش في 30 يوم، والموجود ${num(x.have)}`)), badge('راجع الطلب', 'warn')))) : h('p', { class: 'card-pad muted' }, 'كل الأصناف بتتحرك بمعدل كويس.'), h('span', { class: 'muted', style: { fontSize: '13px' } }, 'الموجود يكفي أكتر من 90 يوم')))));
}

// ------------------------------------------------------------------ printing
function printPage(title, back, paper) {
  page(back.key, title, h('div', { class: 'print-bar' }, h('a', { class: 'btn', href: back.href }, icon(I.arrow, 'ic flip'), 'رجوع'), h('button', { class: 'btn btn-primary', type: 'button', onclick: () => window.print() }, icon(I.print), 'اطبع')), paper);
}
const head = (title, sub) => h('div', { class: 'ph' }, h('div', null, h('h1', null, db().settings.name), h('div', { class: 'muted' }, `${db().settings.sub} · ${tel(db().settings.phone)}`)), h('div', { style: { textAlign: 'end' } }, h('b', null, title), h('div', { class: 'muted' }, sub)));
function viewPrint(kind, id) {
  if (kind === 'inv') {
    const o = orderById(id);
    if (!o || !['ready', 'out', 'done'].includes(o.status)) return notFound('الفاتورة دي مش موجودة');
    const c = custById(o.cust);
    return printPage(`فاتورة ${o.no}`, { key: 'orders', href: `#/order/${o.id}` }, h('div', { class: 'paper' },
      head(`فاتورة رقم ${o.no}`, fmtDate(isoOf(o.doneAt || o.readyAt), { year: true })),
      h('div', null, h('b', null, c.name), ` · ${c.owner} · ${c.area} · ${tel(c.phone)}`),
      h('div', { class: 'muted' }, `المندوب: ${repName(o.rep)} · من ${whName(o.wh)} · ${o.pay === 'cash' ? 'كاش' : 'آجل'}`),
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'الصنف'), h('th', null, 'التشغيلة'), h('th', null, 'الكمية'), h('th', null, 'السعر'), h('th', null, 'الإجمالي'))),
        h('tbody', null, o.lines.map((l) => { const it = itemById(l.item); return h('tr', null, h('td', null, `${it.name}، ${it.pack}`), h('td', { class: 'ltr' }, l.alloc.map((a) => a.lot).join('، ')), h('td', null, num(l.qty)), h('td', null, egp(l.price)), h('td', null, egp(l.qty * l.price))); }),
          o.disc ? h('tr', null, h('td', { colspan: 4 }, 'خصم'), h('td', null, `- ${egp(o.disc)}`)) : null,
          h('tr', { class: 'tot' }, h('td', { colspan: 4 }, 'الإجمالي'), h('td', null, egp(orderTotal(o)))))),
      h('div', { class: 'sig' }, h('div', null, 'توقيع المندوب'), h('div', null, 'توقيع العميل بالاستلام'))));
  }
  if (kind === 'stmt') {
    const c = custById(id);
    if (!c) return notFound('العميل ده مش موجود');
    const rows = ledger(c.id);
    const ag = aging(c.id);
    return printPage(`كشف حساب ${c.name}`, { key: 'customers', href: `#/customer/${c.id}` }, h('div', { class: 'paper' },
      head('كشف حساب', `لحد ${fmtDate(today(), { year: true })}`),
      h('div', null, h('b', null, c.name), ` · ${c.owner} · ${c.area} · ${tel(c.phone)}`),
      h('table', null, h('thead', null, h('tr', null, h('th', null, 'التاريخ'), h('th', null, 'البيان'), h('th', null, 'عليه'), h('th', null, 'دفع'), h('th', null, 'الرصيد'))),
        h('tbody', null, rows.map((r) => h('tr', null, h('td', null, fmtDate(r.date, { year: true })), h('td', null, r.text), h('td', null, r.debit ? egp(r.debit) : ''), h('td', null, r.credit ? egp(r.credit) : ''), h('td', null, egp(r.bal)))),
          h('tr', { class: 'tot' }, h('td', { colspan: 4 }, 'الرصيد المستحق'), h('td', null, egp(rows.length ? rows[rows.length - 1].bal : 0))))),
      h('p', { class: 'muted', style: { marginTop: '12px' } }, `منه: لحد 30 يوم ${egp(ag.a)} · من 31 لـ 60 يوم ${egp(ag.b)} · من 61 لـ 90 يوم ${egp(ag.c)} · أكتر من 90 يوم ${egp(ag.d)}`)));
  }
  if (kind === 'load' && has(REP, id)) {
    const r = REP[id];
    const os = db().orders.filter((o) => o.rep === id && ['ready', 'out'].includes(o.status));
    const agg = Object.create(null);
    for (const o of os) for (const l of o.lines) agg[l.item] = (agg[l.item] || 0) + l.qty;
    return printPage(`إذن تحميل ${r.name}`, { key: 'reps', href: '#/reps' }, h('div', { class: 'paper' },
      head('إذن تحميل عربية', `${fmtDate(today(), { day: true, year: true })} · ${ROUTE[r.route].name}`),
      h('div', null, `المندوب: ${r.name} · من ${whName(ROUTE[r.route].wh)}`),
      os.length ? [
        h('table', null, h('thead', null, h('tr', null, h('th', null, 'الصنف'), h('th', null, 'إجمالي الكراتين'))), h('tbody', null, Object.entries(agg).map(([it, q]) => h('tr', null, h('td', null, `${itemById(it).name}، ${itemById(it).pack}`), h('td', null, num(q)))))),
        h('table', null, h('thead', null, h('tr', null, h('th', null, 'طلبية'), h('th', null, 'المحل'), h('th', null, 'المنطقة'), h('th', null, 'الدفع'), h('th', null, 'القيمة'))), h('tbody', null, os.map((o) => { const c = custById(o.cust); return h('tr', null, h('td', null, num(o.no)), h('td', null, c.name), h('td', null, c.area), h('td', null, o.pay === 'cash' ? 'كاش، يتحصل' : 'آجل'), h('td', null, egp(orderTotal(o)))); }))),
      ] : h('p', { class: 'muted', style: { marginTop: '14px' } }, 'مفيش طلبيات متجهزة للمندوب ده دلوقتي. جهّز الطلبيات الأول من صفحة الطلبية.'),
      h('div', { class: 'sig' }, h('div', null, 'أمين المخزن'), h('div', null, 'المندوب'))));
  }
  return notFound('الصفحة دي مش موجودة');
}

function notFound(msg) {
  page('today', 'مش موجود', h('div', { class: 'card' }, empty(SHELF, msg, 'ممكن تكون اتمسحت، أو البيانات التجريبية رجعت للأصل.', h('a', { class: 'btn btn-primary', href: '#/today' }, 'لوحة اليوم'))));
}

// ------------------------------------------------------------------ start
const router = createRouter({
  today: viewToday, orders: viewOrders, new: viewNew, order: viewOrder, stock: viewStock,
  customers: viewCustomers, customer: viewCustomer, reps: viewReps, reports: viewReports, print: viewPrint,
}, 'today');
buildShell();
// Forms keep what was typed: only redraw on outside changes when no form screen is open.
store.onChange(() => { if (router.current?.name !== 'new') router.refresh(); });
router.start();
setInterval(() => { if (clockEl) clockEl.lastChild.textContent = clockText(); }, 30000);
