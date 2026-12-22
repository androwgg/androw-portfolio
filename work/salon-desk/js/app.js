import {
  $, h, mount, svg, icon, num, money, fmtDate, toDate, latinDigits, fmtPhone, matches, uid, sum, initials, rng, dayName,
  plural, createStore, createRouter, toast, openDialog, confirmBox, field, setError, badge, empty, seg, demoBanner, debounce, cleanText, hasLetters,
} from './core.js?v=20261220z';
import { I, MARK, CHAIR } from './art.js?v=20261220z';
import * as R from './rules.js?v=20261220z';

// ------------------------------------------------------------------ reference data
// Every name, phone number and record here is invented for the demo.
// Lookup tables have no prototype, so a key read from storage such as "__proto__" finds nothing.
const STORE_KEY = 'maqas-barber-demo';
const VERSION = 2;
// Bump when seed() changes: saved data then starts over instead of rebuilding a different history.
const SEED_REV = 1;
const BIZ = 'صالون مقص';
const BIZ_SUB = 'حلاقة وعناية للرجالة';
const BIZ_ADDR = 'المنطقة الجديدة';
const BIZ_PHONE = '010 0000 0500';
const MIN = 60000;
const HOUR = 3600000;
const TS_MAX = 4e12;
const table = (o) => Object.freeze(Object.assign(Object.create(null), o));
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const int = (v, lo = 0, hi = 1e7) => { const n = Math.round(Number(latinDigits(v))); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
const str = (x) => typeof x === 'string';
// Whole pounds typed in a form: returns the number, or null when it is not a whole number between lo and hi
// (never rounded or clamped behind the visitor's back). Empty counts as `empty`.
const wholeIn = (v, lo, hi, empty = null) => {
  const t = latinDigits(String(v ?? '')).trim();
  if (t === '') return empty;
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return Number.isSafeInteger(n) && n >= lo && n <= hi ? n : null;
};
const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const okTs = (n) => fin(n) && n > 0 && n < TS_MAX;

const PAY = table({ cash: 'كاش', visa: 'فيزا', vf: 'فودافون كاش', ipa: 'إنستاباي' });
const STATUS = table({
  pending: 'حجز أونلاين مستني تأكيد', booked: 'محجوز', waiting: 'في الطابور', chair: 'على الكرسي',
  done: 'خلص، مستني الحساب', paid: 'اتحاسب', noshow: 'ماجاش', cancel: 'اتلغى',
});
const STATUSES = Object.keys(STATUS);
const EXP_CATS = ['دفعة لحلاق من حسابه', 'مشروبات وضيافة', 'فوط ومناديل', 'أدوات ومستلزمات', 'نضافة', 'تانية'];
const ADVANCE = EXP_CATS[0];
const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const WEEK = [6, 0, 1, 2, 3, 4, 5]; // Saturday first
// Sat to Wed 12:00 to midnight, Thursday till 1 at night, Friday from 2 in the afternoon till 1 at night.
const DEFAULT_HOURS = [[720, 1440], [720, 1440], [720, 1440], [720, 1440], [720, 1500], [840, 1500], [720, 1440]];
const COLORS = ['#c2544e', '#3f7f8c', '#8a6a3a', '#5a6fa0', '#5d6b7a', '#4d7a52'];

const FIRST = ['محمد', 'أحمد', 'محمود', 'مصطفى', 'كريم', 'عمرو', 'شريف', 'طارق', 'مينا', 'بيشوي', 'جورج', 'وائل', 'ياسر', 'إسلام', 'حسام', 'تامر', 'أيمن', 'خالد', 'زياد', 'مروان', 'بولا', 'فادي', 'سامح', 'هشام', 'إيهاب', 'رامي', 'حازم', 'نادر', 'عبد الرحمن', 'علي'];
const LAST = ['عبد العزيز', 'السيد', 'فهمي', 'حنا', 'إبراهيم', 'جرجس', 'منصور', 'رمضان', 'نبيل', 'شحاتة', 'لطفي', 'عزت', 'زكي', 'سليمان', 'بدوي', 'الشريف', 'عوض', 'مكرم', 'سالم', 'قنديل'];
const NOTES = ['درجة 2 على الجناب وفوق بالمقص', 'بشرته حساسة، من غير كولونيا', 'بيحب الدقن مدببة من تحت', 'ابنه بييجي معاه (حلاقة أطفال)', 'مش بيحب السشوار', 'خط الدقن عالي شوية', 'بيحجز دايما يوم الخميس بالليل', 'شعره خفيف من قدام، بلاش تخفيف'];

// ------------------------------------------------------------------ demo clock
// The system runs on the real clock when the visitor opens it during the shop's busy evening hours.
// Opened at any other time (shop closed, quiet first hours, or the last half hour before closing),
// it runs on a labelled demo clock: the evening of the shown working day starts at 7:30 PM and then
// moves with real time, and it stops 30 minutes before closing so the shop never closes under the
// visitor. The decision (mode, reason, the two anchor moments) is saved once with the data and
// reused on every reload until that working day really ends, so the clock never jumps back, the
// date never goes backwards, and the data is rebuilt at most once per real working day.
const SIM_AT = 19 * 60 + 30;
const BUSY_FROM = 17 * 60;
const WHYS = ['closed', 'early', 'late'];
let SIM = false;
let OFFSET = 0;
let SIM_CAP = Infinity;
let CLOCK = null; // {mode, why, at, until, day, ar, as, cap}
let STORED_CLOCK = null;
const now = () => (SIM ? Math.min(SIM_CAP, Math.max(CLOCK.as, Date.now() + OFFSET)) : Date.now());
const simStopped = () => SIM && Date.now() + OFFSET >= SIM_CAP;
const validHours = (x) => Array.isArray(x) && x.length === 7 && x.every((d) => d === null || (Array.isArray(d) && d.length === 2 && d.every(Number.isInteger) && d[0] >= 0 && d[0] < d[1] && d[1] <= 1560));
const decideClock = (T, hrs) => R.decideClock(T, hrs, { simAt: SIM_AT, busyFrom: BUSY_FROM });
function clockOk(c) {
  if (!c || typeof c !== 'object' || !['sim', 'live'].includes(c.mode) || !okTs(c.at) || !okTs(c.until) || c.until <= c.at) return false;
  if (c.mode === 'live') return c.why === '';
  return WHYS.includes(c.why) && R.isIso(c.day) && okTs(c.ar) && okTs(c.as) && okTs(c.cap) && c.as < c.cap && c.cap - c.as < 24 * HOUR;
}
function useClock(c) {
  CLOCK = { mode: c.mode, why: c.why, at: c.at, until: c.until, day: c.day || null, ar: c.ar || 0, as: c.as || 0, cap: c.cap || 0 };
  SIM = c.mode === 'sim';
  OFFSET = SIM ? c.as - c.ar : 0;
  SIM_CAP = SIM ? c.cap : Infinity;
}
(function setupClock() {
  let p = null;
  try { const raw = localStorage.getItem(STORE_KEY); p = raw ? JSON.parse(raw) : null; } catch (e) { p = null; }
  const hrs = p && p.settings && validHours(p.settings.hours) ? p.settings.hours : DEFAULT_HOURS;
  const real = Date.now();
  const pc = p && p.__v === VERSION && p.clock && typeof p.clock === 'object' ? p.clock : null;
  // The saved decision holds until its working day really ends (and only if the device clock did not go back).
  if (pc && clockOk(pc) && real >= pc.at && real < pc.until) { STORED_CLOCK = pc; useClock(pc); return; }
  useClock(decideClock(real, hrs));
}());

// ------------------------------------------------------------------ seed
// Deterministic: the same `nowMs` always gives the same records with the same ids, so the history can
// be rebuilt from the seed on load instead of being stored (see pack/unpack below).
function seed(nowMs = now()) {
  const r = rng(73);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const seq = Object.create(null);
  const sid = (p) => { seq[p] = (seq[p] || 0) + 1; return `${p}0${seq[p].toString(36)}`; };
  const hours = DEFAULT_HOURS.map((x) => x && x.slice());
  const biz = R.bizAt(nowMs, hours);
  const D0 = biz.date;
  const settings = { hours, float: 500, loyaltyEvery: 6, loyaltyPct: 50 };
  const barbers = [
    { id: 'b1', name: 'أسامة رزق', phone: '01000000201', color: COLORS[0], from: 840, to: 1500, brk: [1080, 30], off: [1], svcPct: 45, prodPct: 10, active: true, note: 'كبير الحلاقين، العرسان والدقن' },
    { id: 'b2', name: 'كريم عادل', phone: '01000000202', color: COLORS[1], from: 720, to: 1200, brk: [960, 30], off: [2], svcPct: 40, prodPct: 10, active: true, note: 'قصات حديثة وتدريج' },
    { id: 'b3', name: 'مينا صبحي', phone: '01000000203', color: COLORS[2], from: 960, to: 1500, brk: [1230, 30], off: [3], svcPct: 40, prodPct: 10, active: true, note: 'دقن وتنظيف بشرة' },
    { id: 'b4', name: 'عمر جمال', phone: '01000000204', color: COLORS[3], from: 720, to: 1260, brk: [930, 30], off: [0], svcPct: 40, prodPct: 10, active: true, note: 'قص كلاسيك' },
    { id: 'b5', name: 'يوسف حمدي', phone: '01000000205', color: COLORS[4], from: 900, to: 1440, brk: [1140, 30], off: [6], svcPct: 35, prodPct: 10, active: true, note: 'حلاقة أطفال وسشوار' },
  ];
  const services = [
    { k: 'cut', name: 'قص شعر', price: 150, dur: 30, cut: true, on: true },
    { k: 'beard', name: 'دقن', price: 80, dur: 20, cut: false, on: true },
    { k: 'cutbeard', name: 'قص ودقن', price: 200, dur: 45, cut: true, on: true },
    { k: 'kids', name: 'حلاقة أطفال', price: 100, dur: 25, cut: true, on: true },
    { k: 'facial', name: 'تنظيف بشرة', price: 250, dur: 40, cut: false, on: true },
    { k: 'dye', name: 'صبغة دقن', price: 120, dur: 30, cut: false, on: true },
    { k: 'blow', name: 'سشوار', price: 60, dur: 15, cut: false, on: true },
    { k: 'groom', name: 'باكدج عريس', price: 950, dur: 120, cut: true, on: true },
  ];
  const products = [
    { k: 'wax', name: 'شمع شعر', price: 180, stock: 11, low: 5 },
    { k: 'oil', name: 'زيت دقن', price: 220, stock: 3, low: 5 },
    { k: 'shampoo', name: 'شامبو رجالي', price: 160, stock: 8, low: 4 },
    { k: 'after', name: 'كولونيا بعد الحلاقة', price: 130, stock: 6, low: 4 },
    { k: 'gel', name: 'جل شعر', price: 90, stock: 14, low: 5 },
  ];
  const svc = (k) => services.find((s) => s.k === k);
  const customers = [];
  const gen = {}; // seed-only: how often each customer comes and when next
  const used = new Set();
  for (let i = 0; customers.length < 46 && i < 400; i++) {
    const name = `${pick(FIRST)} ${pick(LAST)}`;
    if (used.has(name)) continue;
    used.add(name);
    const n = customers.length;
    const id = 'c' + (n + 1);
    const fav = barbers[n % 5].id;
    customers.push({ id, name, phone: '0100000' + String(1000 + n * 173).slice(-4), fav, note: n % 6 === 1 ? NOTES[(n / 6 | 0) % NOTES.length] : '', since: R.addDaysIso(D0, -50 - Math.floor(r() * 300)) });
    const every = n < 14 ? 6 + Math.floor(r() * 3) : 12 + Math.floor(r() * 18);
    gen[id] = { every, next: -42 + Math.floor(r() * every), kid: n % 9 === 4 };
  }
  const COMBOS = [
    [['cut'], 26], [['cutbeard'], 30], [['beard'], 14], [['kids'], 6], [['cut', 'blow'], 6], [['cutbeard', 'facial'], 4],
    [['beard', 'dye'], 3], [['cutbeard', 'dye'], 3], [['facial'], 2], [['groom'], 1],
  ];
  const wsum = COMBOS.reduce((t, c) => t + c[1], 0);
  const pickCombo = (kid) => {
    if (kid && r() < 0.5) return ['kids'];
    let x = r() * wsum;
    for (const [k, w] of COMBOS) { x -= w; if (x <= 0) return k.slice(); }
    return ['cut'];
  };
  const durOf = (keys) => sum(keys, (k) => svc(k).dur);
  const visits = [];
  const sales = [];
  const loyal = {};
  let saleNo = 3001;
  const PAYK = () => { const x = r(); return x < 0.58 ? 'cash' : x < 0.72 ? 'visa' : x < 0.87 ? 'vf' : 'ipa'; };
  // One person per name per day, and a registered customer at most once a day (history, today,
  // bookings, online requests and the queue all share these sets).
  const INIT = 'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'.split('').map((x) => `${x}.`);
  const anonUsed = new Map();
  const custUsed = new Map();
  const daySet = (m, date) => { if (!m.has(date)) m.set(date, new Set()); return m.get(date); };
  const anon = (date) => {
    const used = daySet(anonUsed, date);
    let n = '';
    for (let i = 0; i < 30; i++) { n = `${pick(FIRST)} ${pick(INIT)}`; if (!used.has(n)) break; }
    used.add(n);
    return n;
  };
  // A registered customer free on that day, searching from a fixed index (null if none is free).
  const freeCust = (date, from) => {
    const used = daySet(custUsed, date);
    for (let i = 0; i < customers.length; i++) { const c = customers[(from + i) % customers.length]; if (!used.has(c.id)) { used.add(c.id); return c; } }
    return null;
  };
  const qnOf = {};
  function chooseCust(dayIdx, b, today) {
    if (r() > 0.55) return null;
    const due = customers.filter((c) => gen[c.id].next <= dayIdx && !today.has(c.id));
    if (!due.length) return null;
    const mine = due.filter((c) => c.fav === b.id);
    const c = mine.length && r() < 0.75 ? pick(mine) : pick(due);
    gen[c.id].next = dayIdx + gen[c.id].every + Math.floor(r() * 3) - 1;
    today.add(c.id);
    return c;
  }
  function makeSale(v, b, atMs) {
    const lines = v.svcs.map((k) => { const s = svc(k); return { k, name: s.name, price: s.price, cut: s.cut }; });
    let loyalty = 0; let reward = false;
    if (v.cust && lines.some((l) => l.cut)) {
      const n = loyal[v.cust] || 0;
      if (n >= 5 && r() < 0.9) { loyalty = R.loyaltyAmount(lines, svc('cut').price, 50); reward = true; loyal[v.cust] = 0; } else loyal[v.cust] = n + 1;
    }
    const prods = [];
    if (r() < 0.18) { const p = pick(products); prods.push({ k: p.k, name: p.name, price: p.price, q: 1 }); }
    const tip = v.svcs.includes('groom') ? 100 : r() < 0.55 ? pick([10, 10, 20, 20, 20, 25, 30, 50]) : 0;
    const s = { id: sid('s'), no: saleNo++, visit: v.id, cust: v.cust, name: v.name, barber: b.id, date: v.date, at: atMs, lines, prods, loyalty, reward, disc: r() < 0.04 ? 20 : 0, tip, pay: PAYK(), svcPct: b.svcPct, prodPct: b.prodPct };
    sales.push(s);
    return s;
  }
  function addVisit(o) {
    const v = { id: sid('v'), kind: 'walk', src: 'walk', any: false, pref: null, cust: null, name: '', note: '', barber: null, start: null, end: null, arrived: null, startedAt: null, endedAt: null, sale: null, qn: 0, created: 0, ...o };
    if (v.kind === 'walk') { qnOf[v.date] = (qnOf[v.date] || 0) + 1; v.qn = qnOf[v.date]; }
    visits.push(v);
    return v;
  }
  const nowMin = R.minOf(D0, nowMs);
  // History: the last 42 working days, then today up to now.
  for (let di = -42; di <= 0; di++) {
    const date = R.addDaysIso(D0, di);
    const seen = daySet(custUsed, date);
    const isToday = di === 0;
    const onNow = isToday ? barbers.filter((b) => { const sh = R.shiftOn(b, date, hours); return sh && nowMin >= sh.from && nowMin < sh.to && !(sh.brk && nowMin >= sh.brk[0] && nowMin < sh.brk[1]); }) : [];
    // one chair just freed, its guest is at the till: a barber who has been working (not just back from the break)
    const freeBarber = onNow.length > 1 ? (onNow.slice().reverse().find((b) => { const sh = R.shiftOn(b, date, hours); const back = sh.brk && nowMin >= sh.brk[1] ? sh.brk[1] : sh.from; return nowMin - 35 >= back; }) || { id: null }).id : null;
    for (const b of barbers) {
      const sh = R.shiftOn(b, date, hours);
      if (!sh) continue;
      let limit = sh.to;
      let chairPlan = null;
      let donePlan = null;
      if (isToday) {
        const brkEnd = sh.brk && nowMin >= sh.brk[1] ? sh.brk[1] : sh.from;
        if (onNow.includes(b) && b.id !== freeBarber) {
          const keys = pickCombo(false);
          const dur = R.blockLen(durOf(keys));
          const start = Math.max(sh.from, brkEnd, Math.round(nowMin - dur * (0.2 + r() * 0.55)));
          chairPlan = { keys, dur, start };
          limit = start;
        } else if (b.id === freeBarber) {
          // the last guest just got up from this chair and is paying now
          const keys = ['cut'];
          const real = durOf(keys) - 2;
          const start = Math.floor(nowMin) - 3 - real;
          if (start >= Math.max(sh.from, brkEnd)) { donePlan = { keys, real, start }; limit = start; } else limit = Math.floor(nowMin);
        } else limit = Math.min(sh.to, Math.floor(nowMin));
      }
      let t = sh.from + pick([0, 15, 15, 30]);
      for (let guard = 0; guard < 60; guard++) {
        const c = chooseCust(di, b, seen);
        const keys = pickCombo(c ? gen[c.id].kid : r() < 0.06);
        if (keys.includes('groom') && ![4, 5].includes(R.weekday(date))) keys.splice(0, 1, 'cutbeard');
        const dur = R.blockLen(durOf(keys));
        if (sh.brk && t < sh.brk[1] && t + dur > sh.brk[0]) { t = sh.brk[1]; }
        if (t + dur > limit) { if (c) { seen.delete(c.id); gen[c.id].next = di + 1; } break; }
        const appt = r() < 0.36;
        const real = Math.min(dur, durOf(keys) + Math.floor(r() * 8));
        const startTs = R.tsOf(date, t);
        const st = appt && r() < 0.035 ? 'noshow' : 'paid';
        const v = addVisit({
          kind: appt ? 'appt' : 'walk', src: appt ? (r() < 0.3 ? 'online' : 'desk') : 'walk', date, start: t, dur, svcs: keys, barber: b.id,
          cust: c ? c.id : null, name: c ? c.name : anon(date), status: st, created: appt ? startTs - (1 + Math.floor(r() * 3)) * 24 * HOUR : startTs - Math.floor(r() * 25) * MIN,
          arrived: appt ? null : startTs - Math.floor(r() * 25) * MIN, pref: !appt && r() < 0.25 ? b.id : null,
        });
        if (st === 'paid') {
          v.startedAt = startTs; v.end = t + real; v.endedAt = R.tsOf(date, t + real);
          v.sale = makeSale(v, b, Math.max(v.endedAt, Math.min(v.endedAt + (1 + Math.floor(r() * 3)) * MIN, nowMs - MIN / 2))).id;
        }
        const late = t >= 1050;
        t += dur + (late ? pick([0, 0, 0, 15, 15, 30]) : pick([0, 15, 15, 30, 45, 60]));
      }
      if (donePlan) {
        const c = chooseCust(di, b, seen);
        const st = R.tsOf(date, donePlan.start);
        addVisit({ kind: 'walk', src: 'walk', date, start: donePlan.start, dur: R.blockLen(durOf(donePlan.keys)), svcs: donePlan.keys, barber: b.id, cust: c ? c.id : null, name: c ? c.name : anon(date), status: 'done', created: st - 15 * MIN, arrived: st - 15 * MIN, startedAt: st, end: donePlan.start + donePlan.real, endedAt: R.tsOf(date, donePlan.start + donePlan.real) });
      }
      if (chairPlan) {
        const c = chooseCust(di, b, seen);
        const v = addVisit({ kind: r() < 0.4 ? 'appt' : 'walk', src: 'desk', date, start: chairPlan.start, dur: chairPlan.dur, svcs: chairPlan.keys, barber: b.id, cust: c ? c.id : null, name: c ? c.name : anon(date), status: 'chair', created: R.tsOf(date, chairPlan.start) - 30 * MIN, startedAt: R.tsOf(date, chairPlan.start) });
        if (v.kind === 'walk') { v.src = 'walk'; v.arrived = v.startedAt - 12 * MIN; }
      }
    }
  }
  // Upcoming appointments: the rest of today and the next 6 days.
  for (let di = 0; di <= 6; di++) {
    const date = R.addDaysIso(D0, di);
    for (const b of barbers) {
      const sh = R.shiftOn(b, date, hours);
      if (!sh) continue;
      let t = di === 0 ? R.ceilTo(Math.max(sh.from, nowMin + 20), 15) : sh.from + 15 * Math.floor(r() * 4);
      if (di === 0) {
        const busyTill = visits.filter((v) => v.barber === b.id && v.date === date && v.status === 'chair').reduce((m, v) => Math.max(m, v.start + v.dur), 0);
        t = R.ceilTo(Math.max(t, busyTill + 15), 15);
      }
      for (let guard = 0; guard < 40 && t < sh.to; guard++) {
        const rate = di === 0 ? 0.42 : di === 1 ? 0.34 : 0.24;
        const keys = pickCombo(false);
        const dur = R.blockLen(durOf(keys));
        if (r() < rate && R.canPlace({ barber: b, date, start: t, dur, visits, hours, nowMs }).ok) {
          const c = r() < 0.8 ? freeCust(date, Math.floor(r() * customers.length)) : null;
          addVisit({ kind: 'appt', src: r() < 0.3 ? 'online' : 'desk', date, start: t, dur, svcs: keys, barber: b.id, cust: c ? c.id : null, name: c ? c.name : anon(date), status: 'booked', created: nowMs - Math.floor(1 + r() * 60) * HOUR });
          t += dur + pick([0, 15, 30]);
        } else t += pick([30, 45, 60]);
      }
    }
  }
  // Online requests waiting for the desk to confirm.
  const want = [[0, 'b3', ['cutbeard']], [1, 'b1', ['groom']], [1, null, ['cut', 'blow']], [2, 'b5', ['kids']]];
  for (const [di, bid, keys] of want) {
    const date = R.addDaysIso(D0, di);
    const dur = R.blockLen(durOf(keys));
    const ctx = { visits, hours, nowMs: nowMs + 20 * MIN };
    const opts = bid ? R.nextFree(ctx, barbers, bid, date, dur, { from: di === 0 ? nowMin + 60 : 1080, limit: 1, days: 1 }) : R.nextFree(ctx, barbers, 'any', date, dur, { from: 1110, limit: 1, days: 1 });
    if (!opts.length) continue;
    const c = freeCust(date, (di * 7 + keys.length * 3 + 5) % customers.length);
    addVisit({ kind: 'appt', src: 'online', any: !bid, date, start: opts[0].start, dur, svcs: keys, barber: opts[0].barber, cust: c ? c.id : null, name: c ? c.name : anon(date), status: 'pending', created: nowMs - (15 + di * 40) * MIN, note: keys.includes('groom') ? 'الفرح يوم الجمعة، عايز تجربة قبلها' : '' });
  }
  // Walk-ins waiting right now.
  if (biz.open) {
    const working = barbers.filter((b) => { const sh = R.shiftOn(b, D0, hours); return sh && nowMin >= sh.from && nowMin < sh.to - 30; }).length;
    const waitList = [[26, null, ['cutbeard']], [17, 'b1', ['cut', 'blow']], [9, null, ['beard']], [3, null, ['cut']], [1, null, ['kids']]].slice(0, Math.max(1, Math.min(5, working + 1)));
    waitList.forEach(([ago, pref, keys], i) => {
      const c = i % 2 === 0 ? freeCust(D0, 20 + i * 3) : null;
      const prefOk = pref && barbers.some((b) => b.id === pref && R.shiftOn(b, D0, hours));
      addVisit({ kind: 'walk', src: 'walk', date: D0, dur: durOf(keys), svcs: keys, pref: prefOk ? pref : null, cust: c ? c.id : null, name: c ? c.name : anon(D0), status: 'waiting', arrived: nowMs - ago * MIN, created: nowMs - ago * MIN });
    });
  }
  // Paid out of the drawer: guest drinks, towels, and part of the barbers' earnings during the week.
  const expenses = [];
  for (let di = -42; di <= 0; di++) {
    const date = R.addDaysIso(D0, di);
    const at = R.tsOf(date, 780 + Math.floor(r() * 300));
    if (di === 0 && at > nowMs) continue;
    expenses.push({ id: sid('e'), date, at, cat: 'مشروبات وضيافة', a: pick([45, 60, 60, 75, 90]), barber: null, note: 'شاي وقهوة للزباين' });
    if (di % 4 === 0) expenses.push({ id: sid('e'), date, at: at + 30 * MIN, cat: 'فوط ومناديل', a: 120, barber: null, note: '' });
    if (R.weekday(date) === 3 && di < 0) for (const b of barbers.slice(0, 3)) expenses.push({ id: sid('e'), date, at: at + HOUR, cat: ADVANCE, a: pick([300, 400, 500]), barber: b.id, note: 'تحت الحساب' });
    if (di % 11 === 5) expenses.push({ id: sid('e'), date, at: at + 2 * HOUR, cat: 'أدوات ومستلزمات', a: pick([180, 240, 350]), barber: null, note: 'شفرات وكريم حلاقة' });
  }
  // Closed days: counted cash matched the expected cash, with two small differences.
  const closes = [];
  for (let di = -14; di <= -1; di++) {
    const date = R.addDaysIso(D0, di);
    const c = R.dayClose(sales, expenses, date, settings.float);
    if (!c.count) continue;
    const diff = di === -9 ? -20 : di === -4 ? 10 : 0;
    closes.push({ date, float: settings.float, expected: c.expected, counted: c.expected + diff, note: diff < 0 ? 'فكة ناقصة' : diff > 0 ? 'بقشيش اتحط في الدرج' : '', at: R.tsOf(date, (R.hoursOn(date, hours) || [0, 1440])[1] - 10) });
  }
  // Receipt numbers follow the time the bill was paid.
  sales.sort((x, y) => x.at - y.at).forEach((x, i) => { x.no = 3001 + i; });
  saleNo = 3001 + sales.length;
  return { settings, barbers, services, products, customers, visits, sales, expenses, closes, nextSale: saleNo, nextCode: 5101, clock: { ...CLOCK, seedAt: nowMs, d0: D0 } };
}

// Checks everything read from storage. A record that fails is dropped on its own (the rest of the
// data stays); only a broken skeleton (settings, clock, no barber, no haircut service) starts over.
// In strict mode nothing is dropped: any bad record fails the check (used before every save, so a
// form can never write something that a later load would throw away).
const BAD = {};
let REPAIRED = false;
const isHex = (c) => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c);
const inR = (x, lo, hi) => fin(x) && x >= lo && x <= hi;
const intR = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
const sLen = (x, max) => typeof x === 'string' && x.length <= max;
function checkData(d, strict) {
  const arrs = ['barbers', 'services', 'products', 'customers', 'visits', 'sales', 'expenses', 'closes'];
  if (!arrs.every((k) => Array.isArray(d[k]))) return false;
  const st = d.settings;
  if (!st || !validHours(st.hours) || !intR(st.float, 0, 100000) || !intR(st.loyaltyEvery, 2, 20) || !intR(st.loyaltyPct, 0, 100)) return false;
  const ck = d.clock;
  if (!clockOk(ck) || !okTs(ck.seedAt) || !R.isIso(ck.d0) || !intR(d.nextSale, 1, 1e9) || !intR(d.nextCode, 1, 1e9)) return false;
  // dates stay within a year back and two years ahead of the working day the data was built for
  const lo = R.addDaysIso(ck.d0, -366); const hi = R.addDaysIso(ck.d0, 731);
  const okDate = (x) => R.isIso(x) && x >= lo && x <= hi;
  const tm = (x) => Number.isInteger(x) && x >= 0 && x <= 1560;
  const keep = (k, ok, idOf) => {
    const seen = new Set();
    const out = d[k].filter((x) => {
      let good = false;
      try { good = !!(x && typeof x === 'object' && ok(x)); } catch (e) { good = false; }
      if (!good) return false;
      const id = idOf(x);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
    if (out.length !== d[k].length) { if (strict) throw BAD; d[k] = out; REPAIRED = true; }
  };
  try {
    keep('barbers', (b) => str(b.id) && sLen(b.name, 60) && sLen(b.phone, 16) && isHex(b.color) && tm(b.from) && tm(b.to) && b.from < b.to && Array.isArray(b.brk) && b.brk.length === 2 && tm(b.brk[0]) && intR(b.brk[1], 0, 120)
      && Array.isArray(b.off) && b.off.every((x) => intR(x, 0, 6)) && intR(b.svcPct, 0, 100) && intR(b.prodPct, 0, 100) && typeof b.active === 'boolean' && sLen(b.note, 120), (b) => b.id);
    if (!d.barbers.length) return false;
    keep('services', (x) => str(x.k) && sLen(x.name, 60) && intR(x.price, 0, 10000) && intR(x.dur, 1, 300) && typeof x.cut === 'boolean' && typeof x.on === 'boolean', (x) => x.k);
    if (!d.services.some((x) => x.k === 'cut')) return false;
    keep('products', (p) => str(p.k) && sLen(p.name, 60) && intR(p.price, 0, 10000) && intR(p.stock, 0, 9999) && intR(p.low, 0, 999), (p) => p.k);
    keep('customers', (c) => str(c.id) && sLen(c.name, 80) && sLen(c.phone, 16) && str(c.fav) && sLen(c.note, 200) && (c.since === undefined || okDate(c.since)), (c) => c.id);
    keep('visits', (v) => str(v.id) && ['appt', 'walk'].includes(v.kind) && sLen(v.src, 12) && okDate(v.date) && has(STATUS, v.status) && Array.isArray(v.svcs) && v.svcs.length <= 20 && v.svcs.every(str)
      && intR(v.dur, 1, 600) && (v.start === null || inR(v.start, 0, 1560)) && (v.end === null || inR(v.end, 0, 2880)) && (v.barber === null || str(v.barber))
      && (v.pref === null || str(v.pref)) && (v.cust === null || str(v.cust)) && sLen(v.name, 80) && sLen(v.note, 400) && (v.arrived === null || okTs(v.arrived))
      && (v.startedAt === null || okTs(v.startedAt)) && (v.endedAt === null || okTs(v.endedAt)) && (v.sale === null || str(v.sale)) && intR(v.qn, 0, 1e6) && fin(v.created)
      && (v.status !== 'waiting' || okTs(v.arrived)) && (!R.BLOCKING.includes(v.status) || (fin(v.start) && str(v.barber)))
      && (v.phone === undefined || (sLen(v.phone, 16) && /^01\d{9}$/.test(v.phone))) && (v.consentAt === undefined || okTs(v.consentAt)) && (v.code === undefined || intR(v.code, 1, 1e9)) && (v.plan === undefined || inR(v.plan, 0, 1560))
      && (v.any === undefined || typeof v.any === 'boolean'), (v) => v.id);
    const line = (l) => l && typeof l === 'object' && str(l.k) && sLen(l.name, 60) && intR(l.price, 0, 10000);
    keep('sales', (x) => str(x.id) && intR(x.no, 1, 1e9) && okDate(x.date) && okTs(x.at) && Array.isArray(x.lines) && x.lines.length <= 20 && x.lines.every(line) && Array.isArray(x.prods) && x.prods.length <= 20 && x.prods.every((q) => line(q) && intR(q.q, 1, 999))
      && intR(x.loyalty, 0, 10000) && intR(x.disc, 0, 100000) && intR(x.tip, 0, 5000) && has(PAY, x.pay) && intR(x.svcPct, 0, 100) && intR(x.prodPct, 0, 100) && (x.barber === null || str(x.barber)) && (x.cust === null || str(x.cust)) && sLen(x.name, 80), (x) => x.id);
    keep('expenses', (e) => str(e.id) && okDate(e.date) && okTs(e.at) && intR(e.a, 1, 100000) && sLen(e.cat, 40) && (e.barber === null || str(e.barber)) && sLen(e.note, 160), (e) => e.id);
    keep('closes', (c) => okDate(c.date) && intR(c.expected, -1e7, 1e7) && intR(c.counted, 0, 1e7) && intR(c.float, 0, 100000) && okTs(c.at) && sLen(c.note, 160), (c) => c.date);
  } catch (e) {
    if (e === BAD) return false;
    return false;
  }
  return true;
}
const validate = (d) => checkData(d, false);

// ------------------------------------------------------------------ storage
// All the demos share one site, so the browser's storage is shared too. The 42 days of history are
// rebuilt from the seed (same seed time, same records, same ids) on every load; only today, what is
// coming, the visitor's own records and any change to an old record are written, plus the ids of old
// records the visitor deleted. That keeps the saved text far under 250,000 characters.
const HIST = ['visits', 'sales', 'expenses', 'closes'];
const recId = (k, x) => (k === 'closes' ? x.date : x.id);
let baseMemo = null;
function buildBase(d) {
  const cut = d.clock.d0;
  const out = { seedAt: d.clock.seedAt, cut, lists: {}, maps: {} };
  for (const k of HIST) {
    const list = []; const map = new Map();
    for (const x of d[k]) if (x.date < cut) { const j = JSON.stringify(x); list.push([recId(k, x), j]); map.set(recId(k, x), j); }
    out.lists[k] = list; out.maps[k] = map;
  }
  return out;
}
function baseFor(seedAt) {
  if (!baseMemo || baseMemo.seedAt !== seedAt) baseMemo = buildBase(seed(seedAt));
  return baseMemo;
}
function seedFresh() { const d = seed(); baseMemo = buildBase(d); return d; }
function pack(d) {
  const ck = d.clock;
  if (!ck || !okTs(ck.seedAt) || !R.isIso(ck.d0)) return d;
  const base = baseFor(ck.seedAt);
  if (base.cut !== ck.d0) return d;
  const out = { ...d, __packed: { rev: SEED_REV, seedAt: ck.seedAt, del: {} } };
  for (const k of HIST) {
    const map = base.maps[k]; const present = new Set(); const own = [];
    for (const x of d[k]) {
      const id = recId(k, x);
      if (x.date < base.cut && map.has(id) && !present.has(id)) { present.add(id); if (JSON.stringify(x) === map.get(id)) continue; }
      own.push(x);
    }
    out[k] = own;
    out.__packed.del[k] = [...map.keys()].filter((id) => !present.has(id));
  }
  return out;
}
function unpack(p) {
  if (!p.__packed) return p;
  const pk = p.__packed; const ck = p.clock;
  if (!pk || typeof pk !== 'object' || pk.rev !== SEED_REV || !ck || typeof ck !== 'object' || !okTs(pk.seedAt) || pk.seedAt !== ck.seedAt || !R.isIso(ck.d0) || !pk.del || typeof pk.del !== 'object') return null;
  const base = baseFor(pk.seedAt);
  if (base.cut !== ck.d0) return null;
  const d = { ...p };
  delete d.__packed;
  for (const k of HIST) {
    if (!Array.isArray(p[k]) || !Array.isArray(pk.del[k])) return null;
    const drop = new Set(pk.del[k].filter(str));
    for (const x of p[k]) if (x && typeof x === 'object') drop.add(recId(k, x));
    const hist = [];
    for (const [id, j] of base.lists[k]) if (!drop.has(id)) hist.push(JSON.parse(j));
    d[k] = hist.concat(p[k]);
  }
  return d;
}
const store = createStore(STORE_KEY, VERSION, seedFresh, validate, { pack, unpack, check: (d) => checkData(d, true) });
const D = () => store.data;
// Data built under another demo-clock decision belongs to an earlier working day: rebuild it once.
(function freshDay() {
  if (D().clock.at === CLOCK.at) return;
  store.reset();
  setTimeout(() => toast('بدأ يوم شغل جديد، والبيانات التجريبية اتجددت عليه'), 800);
}());
const save = () => store.save();
// Records dropped while loading are written back right away, so the bad copy does not stay in storage.
if (REPAIRED) { REPAIRED = false; save(); }

// ------------------------------------------------------------------ domain helpers
const hrs = () => D().settings.hours;
const biz = () => R.bizAt(now(), hrs());
const today = () => biz().date;
const nowMinOn = (date) => R.minOf(date, now());
const ctx = () => ({ visits: D().visits, hours: hrs(), nowMs: now() });
const activeBarbers = () => D().barbers.filter((b) => b.active);
const barber = (id) => (str(id) ? D().barbers.find((b) => b.id === id) || null : null);
const bName = (id) => { const b = barber(id); return b ? b.name : 'حلاق مش موجود'; };
const firstName = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const cust = (id) => (str(id) ? D().customers.find((c) => c.id === id) || null : null);
const svcOf = (k) => D().services.find((s) => s.k === k) || null;
const prodOf = (k) => D().products.find((p) => p.k === k) || null;
const svcNames = (keys) => keys.map((k) => { const s = svcOf(k); return s ? s.name : 'خدمة'; }).join(' + ');
const priceOfKeys = (keys) => sum(keys, (k) => { const s = svcOf(k); return s ? s.price : 0; });
const durOfKeys = (keys) => sum(keys, (k) => { const s = svcOf(k); return s ? s.dur : 0; });
const visit = (id) => D().visits.find((v) => v.id === id) || null;
const saleById = (id) => D().sales.find((s) => s.id === id) || null;
const vName = (v) => { const c = cust(v.cust); return c ? c.name : (v.name || 'زبون'); };
// On the shop TV only the first name and an initial show.
const tvName = (v) => {
  let p = vName(v).trim().split(/\s+/);
  if (p.length > 2 && p[0] === 'عبد') p = [`${p[0]} ${p[1]}`, ...p.slice(2)]; // compound first names like عبد الرحمن
  return p.length > 1 && !p[1].endsWith('.') ? `${p[0]} ${p[1].charAt(0)}.` : p.join(' ');
};
const cutPrice = () => (svcOf('cut') || { price: 0 }).price;
const money2 = (p) => `${R.pts(p)} ج.م`;
const ONE = table({ 'دقيقة': 'دقيقة واحدة', 'ميعاد': 'ميعاد واحد', 'زبون': 'زبون واحد', 'خدمة': 'خدمة واحدة', 'حلاقة': 'حلاقة واحدة', 'زيارة': 'زيارة واحدة', 'منتج': 'منتج واحد', 'بند': 'بند واحد' });
const pl = (n, forms, zero) => (Math.round(Number(n) || 0) === 1 && has(ONE, forms[0]) ? ONE[forms[0]] : plural(n, forms, zero));
const cnt = (n, one, two, many, single, zero) => { const k = Math.abs(Math.round(Number(n) || 0)); return k === 0 && zero ? zero : k === 1 ? one : k === 2 ? two : k <= 10 ? `${num(k)} ${many}` : `${num(k)} ${single}`; };
const MINS = ['دقيقة', 'دقيقتين', 'دقايق'];
function durText(m) {
  m = Math.max(0, Math.round(m));
  if (m < 60) return pl(m, MINS, 'دلوقتي');
  const hh = Math.floor(m / 60); const mm = m % 60;
  const hs = hh === 1 ? 'ساعة' : hh === 2 ? 'ساعتين' : `${hh} ساعات`;
  return mm ? `${hs} و${pl(mm, MINS)}` : hs;
}
const dayDiff = (a, b) => Math.round((R.dateOf(b) - R.dateOf(a)) / 86400000);
function dayWord(date) {
  const n = dayDiff(today(), date);
  if (n === 0) return 'النهارده';
  if (n === 1) return 'بكرة';
  if (n === -1) return 'امبارح';
  return `${dayName(toDate(date))} ${fmtDate(date)}`;
}
// A time after midnight belongs to the evening before: "النهارده بعد نص الليل 12:30 ص", never "النهارده 12:30 ص".
const whenText = (date, min) => (min >= R.DAY ? `${dayWord(date)} بعد نص الليل ${R.fmtMin(min)}` : `${dayWord(date)} ${R.fmtMin(min)}`);
const byWhen = (a, b) => a.date.localeCompare(b.date) || (a.start - b.start);
// Booking window: the desk can book up to 4 weeks ahead.
const BOOK_DAYS = 28;
const lastBookDay = () => R.addDaysIso(today(), BOOK_DAYS - 1);
const stTag = (status) => h('span', { class: 'st', style: { '--c': `var(--st-${status})` } }, has(STATUS, status) ? STATUS[status] : status);
const bAvatar = (b, cls) => h('span', { class: ['avatar', cls], style: { '--av': b ? b.color : '#555' }, 'aria-hidden': 'true' }, initials(b ? b.name : '؟'));
const loyaltyOf = (custId) => R.loyaltyState(D().sales, custId, int(D().settings.loyaltyEvery, 2, 20));
function dots(n, need) {
  const box = h('span', { class: 'dots', role: 'img', 'aria-label': `${num(Math.min(n, need))} من ${num(need)} حلاقات` });
  for (let i = 0; i < need; i++) box.appendChild(h('i', { class: i < n ? 'f' : '' }));
  return box;
}
const todaysVisits = (date = today()) => D().visits.filter((v) => v.date === date);
const queueNow = () => todaysVisits().filter((v) => v.status === 'waiting').sort((a, b) => a.arrived - b.arrived);
const plan = (extra) => R.queuePlan({ barbers: activeBarbers(), visits: D().visits, hours: hrs(), nowMs: now(), extra });
const upcomingFor = (bId, date = today()) => {
  const m = nowMinOn(date);
  return D().visits.filter((v) => v.barber === bId && v.date === date && (v.status === 'booked' || v.status === 'pending') && v.start + v.dur > m).sort((a, b) => a.start - b.start);
};
function chairState(b) {
  const d = today(); const m = nowMinOn(d);
  const sh = R.shiftOn(b, d, hrs());
  const inChair = D().visits.find((v) => v.barber === b.id && v.date === d && v.status === 'chair');
  const next = upcomingFor(b.id, d)[0] || null;
  if (inChair) return { kind: 'busy', v: inChair, ends: inChair.start + inChair.dur, next, sh };
  if (!sh) return { kind: 'off', next: null, sh };
  if (m < sh.from) return { kind: 'later', next, sh };
  if (m >= sh.to) return { kind: 'gone', next: null, sh };
  if (sh.brk && m >= sh.brk[0] && m < sh.brk[1]) return { kind: 'break', next, sh };
  return { kind: 'free', next, sh };
}
const salesOn = (date) => D().sales.filter((s) => s.date === date);
const WHY = table({
  off: 'الحلاق ده مش شغال اليوم ده', gone: 'شيفته خلص', shift: 'الميعاد برا شيفت الحلاق', break: 'الميعاد بيقع في بريك الحلاق', past: 'الوقت ده فات',
  clash: 'الحلاق عنده زبون في الوقت ده', grid: 'المواعيد بتبدأ كل ربع ساعة', bad: 'اختار خدمة على الأقل', busy: 'الحلاق مع زبون دلوقتي',
  nofit: 'مفيش حد في الطابور يلحق يخلص قبل الميعاد الجاي', empty: 'الطابور فاضي',
});
const why = (k) => (has(WHY, k) ? WHY[k] : 'مش متاح');

// ---------- actions
function startVisit(v, bId) {
  const b = barber(bId);
  if (!b) { toast('اختار الحلاق', 'bad'); return false; }
  if (!biz().open) { toast('المحل مقفول دلوقتي', 'warn'); return false; }
  const chk = R.canStartNow({ barber: b, v, visits: D().visits, hours: hrs(), nowMs: now() });
  if (!chk.ok) {
    const extra = chk.why === 'clash' && chk.with ? `: عنده ${vName(chk.with)} الساعة ${R.fmtMin(chk.with.start)}` : '';
    toast(`مينفعش يبدأ مع ${b.name} دلوقتي، ${why(chk.why)}${extra}`, 'warn');
    return false;
  }
  const d = today();
  if (v.kind === 'appt' && v.date === d && fin(v.start)) v.plan = v.start;
  v.date = d;
  v.barber = b.id;
  v.start = Math.floor(nowMinOn(d));
  v.startedAt = now();
  v.status = 'chair';
  save();
  toast(`${vName(v)} قعد على كرسي ${b.name}`);
  return true;
}
function finishVisit(v) {
  if (v.status !== 'chair') return;
  const m = Math.ceil(nowMinOn(v.date));
  v.end = Math.max(v.start + 1, m);
  v.endedAt = now();
  v.status = 'done';
  save();
  toast(`${vName(v)} خلص، مستني الحساب`);
}
async function cancelVisit(v) {
  const msg = v.status === 'waiting' ? `${vName(v)} هيتشال من الطابور.` : `ميعاد ${vName(v)} ${whenText(v.date, v.start)} هيتلغي والوقت يفضى.`;
  if (!(await confirmBox(v.status === 'waiting' ? 'شيل من الطابور' : 'إلغاء الميعاد', msg, { ok: v.status === 'waiting' ? 'شيله' : 'الغي الميعاد', danger: true }))) return;
  const cur = visit(v.id);
  if (!cur || !['waiting', 'booked', 'pending'].includes(cur.status)) return;
  cur.status = 'cancel';
  save();
  toast(cur.kind === 'walk' ? 'اتشال من الطابور' : 'الميعاد اتلغى');
}
function noShow(v) {
  if (v.status !== 'booked' && v.status !== 'pending') return;
  v.status = 'noshow';
  save();
  toast(`${vName(v)} اتسجل إنه ماجاش، والوقت فضي`);
}
function confirmVisit(v) {
  if (v.status !== 'pending') return false;
  const b = barber(v.barber);
  const chk = b ? R.canPlace({ barber: b, date: v.date, start: v.start, dur: v.dur, visits: D().visits, hours: hrs(), nowMs: now(), ignoreId: v.id }) : { ok: false, why: 'off' };
  if (!chk.ok) { toast(`مينفعش يتأكد كده: ${why(chk.why)}. غيّر الميعاد الأول.`, 'warn'); return false; }
  v.status = 'booked';
  save();
  toast('الحجز اتأكد، كلم العميل على الواتساب يعرف');
  return true;
}

// ------------------------------------------------------------------ shell
const app = $('#app');
const NAV = [
  ['today', 'لوحة اليوم', 'اليوم', I.today],
  ['appts', 'المواعيد', 'المواعيد', I.cal],
  ['queue', 'الطابور', 'الطابور', I.queue],
  ['pos', 'الكاشير', 'الكاشير', I.till],
  ['customers', 'العملاء', 'العملاء', I.people],
  ['barbers', 'الحلاقين والعمولات', 'الحلاقين', I.scissors],
  ['services', 'الخدمات والأسعار', 'الأسعار', I.tag],
  ['close', 'تقفيل اليوم', 'التقفيل', I.lock],
];
const TABS = ['today', 'appts', 'queue', 'pos', 'more'];
let main;
let topTitle;
let clockPill;

function navCount(k) {
  if (k === 'queue') return queueNow().length;
  if (k === 'appts') return D().visits.filter((v) => v.status === 'pending' && v.date >= today()).length;
  if (k === 'pos') return todaysVisits().filter((v) => v.status === 'done').length;
  return 0;
}
function shell(route) {
  const navLinks = (list, tab) => list.map(([k, l, s, ic]) => {
    const n = tab ? 0 : navCount(k);
    return h('a', { href: `#/${k}`, 'aria-current': k === route || (route === 'checkout' && k === 'pos') ? 'page' : null }, icon(ic), tab ? s : l,
      n ? h('span', { class: 'nav-n', 'aria-label': n === 1 ? 'واحد مستني' : n === 2 ? 'اتنين مستنيين' : `${num(n)} مستنيين` }, num(n)) : null);
  });
  const brand = () => h('a', { class: 'brand', href: '#/today' }, h('span', { class: 'brand-mark' }, svg(MARK)), h('span', { class: 'brand-name' }, BIZ, h('span', { class: 'brand-sub' }, BIZ_SUB)));
  main = h('main', { id: 'main', class: 'content', tabindex: '-1' });
  topTitle = h('span', { class: 'top-title' });
  clockPill = h('span', { class: 'open-pill', role: 'status' });
  paintClock();
  const tabs = [...NAV.filter((n) => TABS.includes(n[0])), ['more', 'كل الأقسام', 'المزيد', I.more]];
  mount(app,
    demoBanner(store, 'كل الأسماء والأرقام هنا وهمية، وأي تعديل بيتحفظ في متصفحك بس.'),
    h('div', { class: 'shell' },
      h('aside', { class: 'side', 'aria-label': 'القايمة' },
        brand(),
        h('nav', { class: 'nav', 'aria-label': 'أقسام النظام' }, navLinks(NAV)),
        h('a', { class: 'btn btn-sm', href: '#/client' }, icon(I.ext, 'ic-sm'), 'صفحة حجز العميل'),
        h('div', { class: 'side-foot' }, h('span', null, 'نسخة تجريبية للعرض'), h('span', null, 'البيانات محفوظة في المتصفح ده بس'))),
      h('div', { class: 'main' },
        h('header', { class: 'topbar' }, brand(), topTitle,
          h('div', { class: 'top-tools' }, clockPill,
            ['today', 'queue'].includes(route) ? null : h('button', { type: 'button', class: 'btn btn-primary btn-sm', 'data-fk': 'top-walkin', onclick: () => walkInDialog() }, icon(I.userPlus, 'ic-sm'), 'زبون جديد'))),
        main)),
    h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, navLinks(tabs.filter((n) => TABS.includes(n[0])), true)));
}
// Real local time of a moment, as 7:05 م.
const realClock = (ms) => { const x = new Date(ms); return R.fmtMin(x.getHours() * 60 + x.getMinutes()); };
function simReason() {
  const at = realClock(CLOCK.at);
  if (CLOCK.why === 'early') return `لما فتحت العرض الساعة ${at} كان الصالون لسه هادي في أول اليوم`;
  if (CLOCK.why === 'late') return `لما فتحت العرض الساعة ${at} كان الصالون قرب يقفل، فالعرض بيوري يوم الشغل اللي بعده`;
  return `لما فتحت العرض الساعة ${at} كان الصالون مقفول${CLOCK.day === R.isoOf(new Date(CLOCK.at)) ? '' : '، فالعرض بيوري يوم الشغل الجاي'}`;
}
function simLine() {
  const start = R.fmtMin(R.minOf(CLOCK.day, CLOCK.as));
  const stop = R.fmtMin(R.minOf(CLOCK.day, CLOCK.cap));
  return simStopped()
    ? `${simReason()}، فالعرض ماشي على ساعة تجريبية بدأت ${start} ووقفت ${stop}، قبل ما المحل يقفل بنص ساعة. المواعيد والطابور والحسابات محسوبة عليها.`
    : `${simReason()}، فالعرض ماشي على ساعة تجريبية بدأت ${start} وبتمشي مع الوقت لحد ${stop}. المواعيد والطابور والحسابات محسوبة عليها.`;
}
function paintClock() {
  if (!clockPill) return;
  const b = biz();
  const hr = R.hoursOn(b.date, hrs());
  const t = R.fmtMin(b.min);
  if (SIM) {
    mount(clockPill, h('span', { class: ['dot', b.open ? 'is-open' : 'is-closed'] }), h('span', null, `ساعة العرض ${t}`), h('span', { class: 't muted' }, simStopped() ? 'واقفة' : b.open ? 'مفتوح' : 'مقفول'));
    clockPill.title = simLine();
  } else {
    mount(clockPill, h('span', { class: ['dot', b.open ? 'is-open' : 'is-closed'] }), h('span', null, b.open ? 'مفتوح' : 'مقفول'),
      h('span', { class: 't muted' }, b.open && hr ? `لحد ${hr[1] % 1440 === 0 ? 'نص الليل' : R.fmtMin(hr[1])}` : t));
    clockPill.title = '';
  }
}
function page(route, title, kicker, actions, ...body) {
  if (!main || !document.contains(main) || app.dataset.route !== route) { shell(route); app.dataset.route = route; }
  title = cleanText(title);
  document.title = `${title} | ${BIZ} (نسخة تجريبية)`;
  topTitle.textContent = title;
  mount(main, h('div', { class: 'phead' }, h('div', null, kicker ? h('span', { class: 'kicker' }, kicker) : null, h('h1', null, title)), actions ? h('div', { class: 'actions' }, actions) : null), ...body);
}
function chairSub(free, brk) {
  const f = free === 0 ? 'مفيش حد فاضي' : free === 1 ? 'واحد فاضي' : free === 2 ? 'اتنين فاضيين' : `${num(free)} فاضيين`;
  return brk ? `${f}، ${brk === 1 ? 'واحد' : num(brk)} في البريك` : f;
}
function stat(ic, l, v, s) { return h('div', { class: 'stat' }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), l), h('div', { class: 'v' }, v), s ? h('div', { class: 's' }, s) : null); }
function cardHead(id, title, ...right) { return h('div', { class: 'card-head' }, h('h2', { id }, title), right.length ? h('div', { class: 'row-actions' }, right) : null); }
function simNote(cls = 'notice') {
  if (!SIM) return null;
  return h('p', { class: cls }, h('b', null, `ساعة العرض ${R.fmtMin(biz().min)}${simStopped() ? ' (واقفة)' : ''}: `), simLine());
}

// ------------------------------------------------------------------ shared pieces
function chairCard(b, s, { tv = false } = {}) {
  const d = today(); const m = nowMinOn(d);
  const sub = s.sh ? `${R.fmtMin(s.sh.from)} لـ ${R.fmtMin(s.sh.to)}` : 'إجازة النهارده';
  const label = { busy: ['مع زبون', 'acc'], free: ['فاضي', 'ok'], break: ['بريك', 'warn'], later: ['لسه مجاش', 'neutral'], gone: ['خلص شيفته', 'neutral'], off: ['إجازة', 'neutral'] }[s.kind];
  const head = h('div', { class: 'hd' }, bAvatar(b), h('div', { class: 'grow' }, h('div', { class: 'who ellip' }, b.name), h('div', { class: 'sub' }, sub)), badge(label[0], label[1]));
  const body = [];
  if (s.kind === 'busy') {
    const v = s.v;
    const real = R.visitSpan(v, now());
    const ends = v.start + v.dur;
    const over = m > ends;
    const pct = Math.max(4, Math.min(100, ((m - v.start) / Math.max(1, v.dur)) * 100));
    body.push(h('div', { class: 'cust ellip' }, tv ? tvName(v) : vName(v)), h('div', { class: 'svcs ellip' }, svcNames(v.svcs)),
      h('div', { class: ['meter', over && 'over'], role: 'img', 'aria-label': over ? `عدّى الوقت المتوقع بـ ${durText(m - ends)}` : `فاضل ${durText(ends - m)}` }, h('i', { style: { width: `${pct}%` } })),
      h('div', { class: 'foot' }, h('span', null, over ? `متأخر ${durText(m - ends)}` : `يخلص ${R.fmtMin(ends)}`), real && !tv && !over ? h('span', null, `فاضل ${durText(Math.max(0, ends - m))}`) : null));
    if (!tv) body.push(h('div', { class: 'row-actions' }, h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `fin-${v.id}`, onclick: () => finishVisit(v) }, icon(I.check, 'ic-sm'), 'خلص'),
      h('a', { class: 'btn btn-sm btn-ghost', href: `#/checkout/${v.id}` }, 'حاسب')));
  } else if (s.kind === 'free') {
    body.push(h('div', { class: 'cust' }, 'الكرسي فاضي'),
      h('div', { class: 'svcs' }, s.next ? `الميعاد الجاي ${R.fmtMin(s.next.start)}${tv ? '' : ` مع ${vName(s.next)}`}` : 'مفيش مواعيد تانية النهارده'));
    if (!tv) body.push(h('div', { class: 'row-actions' }, h('button', { type: 'button', class: 'btn btn-sm btn-primary', 'data-fk': `call-${b.id}`, onclick: () => callNext(b) }, icon(I.bell, 'ic-sm'), 'نادي اللي عليه الدور')));
  } else if (s.kind === 'break') {
    body.push(h('div', { class: 'cust' }, `في البريك لحد ${R.fmtMin(s.sh.brk[1])}`), h('div', { class: 'svcs' }, s.next ? `الميعاد الجاي ${R.fmtMin(s.next.start)}` : 'مفيش مواعيد تانية النهارده'));
  } else if (s.kind === 'later') {
    body.push(h('div', { class: 'cust' }, `الشيفت بيبدأ ${R.fmtMin(s.sh.from)}`), h('div', { class: 'svcs' }, s.next ? `أول ميعاد ${R.fmtMin(s.next.start)}` : 'مفيش مواعيد لسه'));
  } else {
    body.push(h('div', { class: 'svcs' }, s.kind === 'off' ? 'إجازته الأسبوعية النهارده' : 'شيفته خلص النهارده'));
  }
  return h('article', { class: ['glass2', 'chairc', s.kind === 'busy' && 'busy', s.kind === 'free' && 'free'], 'aria-label': `كرسي ${b.name}` }, head, body);
}
function callNext(b) {
  const r = R.nextForBarber({ barber: b, visits: D().visits, hours: hrs(), nowMs: now() });
  if (!r.v) {
    const nx = upcomingFor(b.id)[0];
    toast(r.why === 'nofit' && nx ? `مفيش حد في الطابور يلحق يخلص قبل ميعاد ${R.fmtMin(nx.start)}` : why(r.why), 'warn');
    return;
  }
  startVisit(r.v, b.id);
}
function cashBox(date) {
  const day = salesOn(date);
  const t = day.map(R.saleTotals);
  const total = sum(t, (x) => x.total);
  const c = R.dayClose(D().sales, D().expenses, date, int(D().settings.float, 0, 1e6));
  const mx = Math.max(1, ...Object.values(c.by));
  return {
    total, served: day.filter((s) => s.lines.length).length, count: day.length,
    parts: h('div', { class: 'cash-parts' },
      h('div', null, h('b', { class: 'num' }, money(sum(t, (x) => x.svcNet))), h('span', null, 'خدمات')),
      h('div', null, h('b', { class: 'num' }, money(sum(t, (x) => x.prodSub))), h('span', null, 'منتجات')),
      h('div', null, h('b', { class: 'num' }, money(sum(t, (x) => x.tip))), h('span', null, 'بقشيش للحلاقين'))),
    split: h('div', { class: 'split' }, R.METHODS.map((k) => h('div', { class: 'split-row' }, h('span', null, PAY[k]),
      h('span', { class: 'split-bar', role: 'presentation' }, h('i', { style: { width: `${(c.by[k] / mx) * 100}%` } })), h('b', { class: 'num' }, money(c.by[k]))))),
  };
}

// ------------------------------------------------------------------ screen: dashboard
function viewToday() {
  const d = today(); const b = biz();
  const m = b.min;
  const states = activeBarbers().map((x) => ({ b: x, s: chairState(x) }));
  const shown = states.filter((x) => x.s.kind !== 'off');
  const q = queueNow();
  const p = plan().plan;
  const pending = D().visits.filter((v) => v.status === 'pending' && v.date >= d);
  const low = D().products.filter((x) => x.stock <= x.low);
  const atTill = todaysVisits().filter((v) => v.status === 'done');
  const upcoming = todaysVisits().filter((v) => (v.status === 'booked' || v.status === 'pending') && v.start + v.dur > m).sort((x, y) => x.start - y.start);
  const cash = cashBox(d);
  const busy = states.filter((x) => x.s.kind === 'busy').length;
  const firstWait = q.length && p[q[0].id] && p[q[0].id].start !== null ? R.roundWait(p[q[0].id].wait) : null;

  const chairs = h('section', { class: 'card', 'aria-labelledby': 'ch-h' },
    cardHead('ch-h', 'الكراسي دلوقتي', h('span', { class: 'muted' }, `${num(busy)} من ${num(shown.filter((x) => ['busy', 'free', 'break'].includes(x.s.kind)).length)} شغالين`)),
    shown.length ? h('div', { class: 'chairs' }, shown.map((x) => chairCard(x.b, x.s))) : empty(CHAIR, 'مفيش حلاقين النهارده', 'كل الحلاقين إجازة حسب الشيفتات.'));
  const cashCard = h('section', { class: 'card', 'aria-labelledby': 'cash-h' },
    cardHead('cash-h', 'اتحصّل النهارده لحد دلوقتي', h('a', { class: 'btn btn-sm btn-ghost', href: '#/close' }, 'تقفيل اليوم')),
    h('div', { class: 'card-pad', style: { paddingBottom: '10px' } }, h('div', { class: 'cash-big num' }, money(cash.total)),
      h('p', { class: 'muted' }, `${pl(cash.served, ['زبون', 'زبونين', 'زباين'], 'لسه مفيش زباين')} اتحاسبوا${cash.served ? `، متوسط الفاتورة ${money(Math.round(cash.total / Math.max(1, cash.count)))}` : ''}`)),
    cash.parts, h('span', { class: 'kick', style: { padding: '12px 18px 0' } }, 'حسب طريقة الدفع'), cash.split);

  const qCard = h('section', { class: 'card', 'aria-labelledby': 'q-h' },
    cardHead('q-h', 'الطابور', h('a', { class: 'btn btn-sm btn-ghost', href: '#/queue' }, 'الطابور كله')),
    q.length ? h('ul', { class: 'list' }, q.slice(0, 5).map((v) => {
      const e = p[v.id];
      return h('li', null, h('span', { class: 'qn num' }, String(v.qn)),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, vName(v)), h('div', { class: 'sub ellip' }, `${svcNames(v.svcs)}${v.pref ? `، عايز ${firstName(bName(v.pref))}` : ''}`)),
        e && e.start !== null ? h('span', { class: 'nowrap sub' }, e.wait < 1 ? 'دوره دلوقتي' : `بعد ${durText(R.roundWait(e.wait))}`) : badge('مفيش مكان', 'bad'));
    })) : empty(null, 'مفيش حد مستني', 'أي زبون يدخل من غير ميعاد ضيفه من زرار "زبون جديد".'));
  const apCard = h('section', { class: 'card', 'aria-labelledby': 'ap-h' },
    cardHead('ap-h', 'المواعيد الجاية النهارده', h('a', { class: 'btn btn-sm btn-ghost', href: `#/appts/${d}` }, 'جدول اليوم')),
    upcoming.length ? h('ul', { class: 'list' }, upcoming.slice(0, 6).map((v) => h('li', null,
      h('span', { class: 'tm' }, R.fmtMin(v.start)),
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, vName(v)), h('div', { class: 'sub ellip' }, `${firstName(bName(v.barber))}، ${svcNames(v.svcs)}`)),
      v.status === 'pending' ? badge('مستني تأكيد', 'warn') : v.start < m ? badge('متأخر', 'bad') : null,
      h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `uv-${v.id}`, 'aria-label': `افتح ميعاد ${vName(v)}`, onclick: () => visitDialog(v.id) }, 'افتح')))) : empty(null, 'مفيش مواعيد تانية النهارده', null));
  const crewCard = h('section', { class: 'card', 'aria-labelledby': 'crew-h' },
    cardHead('crew-h', 'الحلاقين النهارده', h('a', { class: 'btn btn-sm btn-ghost', href: '#/barbers' }, 'العمولات')),
    h('ul', { class: 'list' }, states.map(({ b: x, s }) => {
      const r = R.barberReport(D().sales, [], x.id, d, d);
      return h('li', null, bAvatar(x),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, x.name), h('div', { class: 'sub' }, s.sh ? `${R.fmtMin(s.sh.from)} لـ ${R.fmtMin(s.sh.to)}${s.sh.brk ? `، بريك ${R.fmtMin(s.sh.brk[0])}` : ''}` : 'إجازة النهارده')),
        h('span', { class: 'sub nowrap' }, s.sh ? pl(r.visits, ['زبون', 'زبونين', 'زباين'], 'لسه') : ''));
    })));

  const notes = [simNote(),
    pending.length ? h('p', { class: 'notice warn' }, `${plural(pending.length, ['حجز أونلاين', 'حجزين أونلاين', 'حجوزات أونلاين'])} ${pending.length === 1 ? 'مستني' : 'مستنيين'} تأكيد. `, h('a', { href: '#/appts/pending' }, pending.length === 1 ? 'شوفه وأكّده' : 'شوفهم وأكّدهم')) : null,
    low.length ? h('p', { class: 'notice' }, `مخزون قرب يخلص: ${low.map((x) => `${x.name} (${num(x.stock)})`).join('، ')}. `, h('a', { href: '#/services' }, 'المنتجات')) : null];

  page('today', 'لوحة اليوم', `${dayName(toDate(d))} ${fmtDate(d, { year: true })}${b.open ? '' : '، المحل مقفول دلوقتي'}`,
    [h('button', { type: 'button', class: 'btn', 'data-fk': 'act-book', onclick: () => bookDialog({ date: d }) }, icon(I.calPlus), 'حجز ميعاد'),
      h('button', { type: 'button', class: 'btn btn-primary', 'data-fk': 'act-walkin', onclick: () => walkInDialog() }, icon(I.userPlus), 'زبون جديد')],
    notes.some(Boolean) ? h('div', { class: 'notes' }, notes) : null,
    h('div', { class: 'stats' },
      stat(I.queue, 'في الطابور', num(q.length), q.length ? (firstWait === null ? 'مفيش مكان لحد النهارده' : firstWait === 0 ? 'أول واحد دوره دلوقتي' : `أول واحد يقعد بعد ${durText(firstWait)}`) : 'مفيش حد مستني'),
      stat(I.cal, 'مواعيد فاضلة النهارده', num(upcoming.length), upcoming.length ? `الجاي ${R.fmtMin(upcoming[0].start)} مع ${firstName(bName(upcoming[0].barber))}` : 'خلصت مواعيد النهارده'),
      stat(I.chair, 'على الكراسي دلوقتي', `${num(busy)} من ${num(states.filter((x) => ['busy', 'free', 'break'].includes(x.s.kind)).length)}`, chairSub(states.filter((x) => x.s.kind === 'free').length, states.filter((x) => x.s.kind === 'break').length)),
      stat(I.till, 'مستني الحساب', num(atTill.length), atTill.length ? atTill.map((v) => firstName(vName(v))).join('، ') : 'مفيش حد عند الكاشير')),
    h('div', { class: 'dash-top' }, chairs, cashCard),
    h('div', { class: 'dash-grid' }, qCard, apCard, crewCard));
}

// ------------------------------------------------------------------ screen: appointments
const ui = { apDate: null, apBarber: null, custQ: '', rep: 'today', closeDate: null, posQ: '' };
// Rows of the day grid are 44 px on touch and narrow screens, so every 15 minute slot is a full tap
// target; phones show one barber's column at a time (picked from a row of buttons above the grid).
const mq = (q) => !!(window.matchMedia && window.matchMedia(q).matches);
const narrowGrid = () => mq('(max-width:760px)');
const slotPx = () => (mq('(pointer:coarse)') || narrowGrid() ? 44 : 22);
function viewAppts(arg, who) {
  if (R.isIso(arg)) ui.apDate = arg;
  if (str(who) && barber(who)) ui.apBarber = who;
  if (!ui.apDate || !R.isIso(ui.apDate)) ui.apDate = today();
  const d = ui.apDate;
  const ws = R.weekStart(d);
  const days = Array.from({ length: 7 }, (_, i) => R.addDaysIso(ws, i));
  const go = (x) => { ui.apDate = x; history.replaceState(null, '', `#/appts/${x}`); viewAppts(x); const f = document.querySelector(`[data-fk="day-${x}"]`); if (f) f.focus(); };
  const pend = D().visits.filter((v) => v.status === 'pending' && v.date >= today()).sort(byWhen);
  const pendCard = pend.length ? h('section', { class: 'card mb', id: 'pending', 'aria-labelledby': 'pend-h' },
    cardHead('pend-h', 'حجوزات أونلاين مستنية تأكيد', h('span', { class: 'muted' }, 'جت من صفحة الحجز')),
    h('ul', { class: 'list' }, pend.map((v) => h('li', null,
      h('span', { class: 'tm' }, R.fmtMin(v.start), v.start >= R.DAY ? h('small', { class: 'sub' }, 'بعد نص الليل') : null),
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, vName(v)), h('div', { class: 'sub ellip' }, `${dayWord(v.date)}، ${v.any ? 'أي حلاق (اتحط مع ' + firstName(bName(v.barber)) + ')' : bName(v.barber)}، ${svcNames(v.svcs)}`)),
      h('button', { type: 'button', class: 'btn btn-sm btn-primary', 'data-fk': `pc-${v.id}`, onclick: () => confirmVisit(v) }, 'أكّد'),
      h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `po-${v.id}`, onclick: () => visitDialog(v.id) }, 'افتح'))))) : null;

  const week = h('div', { class: 'weekbar' },
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'الأسبوع اللي فات', 'data-fk': 'wk-prev', onclick: () => go(R.addDaysIso(d, -7)) }, icon(I.arrowR)),
    h('div', { class: 'daypick', role: 'group', 'aria-label': 'أيام الأسبوع' }, days.map((x) => {
      const n = D().visits.filter((v) => v.date === x && v.kind === 'appt' && BLOCK_SHOWN.includes(v.status)).length;
      return h('button', { type: 'button', class: x === today() ? 'is-today' : '', 'data-fk': `day-${x}`, 'aria-pressed': String(x === d), onclick: () => go(x) },
        h('span', null, x === today() ? 'النهارده' : dayName(toDate(x))), h('b', { class: 'num' }, String(R.dateOf(x).getDate())),
        h('span', null, R.hoursOn(x, hrs()) ? (n ? pl(n, ['ميعاد', 'ميعادين', 'مواعيد']) : 'فاضي') : 'مقفول'));
    })),
    h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'الأسبوع الجاي', 'data-fk': 'wk-next', onclick: () => go(R.addDaysIso(d, 7)) }, icon(I.arrowL)),
    d !== today() ? h('button', { type: 'button', class: 'btn btn-sm', onclick: () => go(today()) }, 'النهارده') : null);

  const legend = h('div', { class: 'legend', 'aria-hidden': 'true' }, ['booked', 'pending', 'chair', 'done', 'paid'].map((k) => h('span', null, h('i', { class: 'sdot', style: { '--c': `var(--st-${k})` } }), STATUS[k])));
  page('appts', 'المواعيد', `${dayWord(d)}${dayDiff(today(), d) > 1 || dayDiff(today(), d) < -1 ? '' : `، ${fmtDate(d)}`}`,
    [h('a', { class: 'btn', href: '#/client' }, icon(I.ext), 'صفحة الحجز للعميل'), h('button', { type: 'button', class: 'btn btn-primary', 'data-fk': 'act-book', onclick: () => bookDialog({ date: d >= today() && d <= lastBookDay() ? d : today() }) }, icon(I.calPlus), 'حجز ميعاد')],
    pendCard, week, dayGrid(d, legend));
  if (arg === 'pending') { const pc = document.getElementById('pending'); if (pc) { pc.scrollIntoView({ block: 'start' }); const f = pc.querySelector('button'); if (f) f.focus(); } }
  const g = document.querySelector('.dg');
  const nl = g && g.querySelector('.nowline');
  if (g && nl) g.scrollTop = Math.max(0, nl.offsetTop - 140);
}
const BLOCK_SHOWN = ['pending', 'booked', 'chair', 'done', 'paid'];
function dayGrid(d, legend) {
  const hr = R.hoursOn(d, hrs());
  if (!hr) return h('section', { class: 'card' }, empty(CHAIR, `${dayName(toDate(d))} المحل مقفول`, 'غيّر ساعات المحل من صفحة الخدمات والأسعار لو عايز تفتح اليوم ده.', h('a', { class: 'btn', href: '#/services' }, 'ساعات المحل')));
  const SLOT_PX = slotPx();
  const touch = SLOT_PX >= 44;
  const [open, close] = hr;
  const rows = (close - open) / R.SLOT;
  const H = rows * SLOT_PX;
  const y = (m) => ((m - open) / R.SLOT) * SLOT_PX;
  const isToday = d === today();
  const nowM = nowMinOn(d);
  const canBook = d <= lastBookDay();
  const all = activeBarbers();
  // phones: one barber at a time (the one asked for, else the first who works that day)
  const one = narrowGrid() && all.length > 1;
  if (one && !all.some((b) => b.id === ui.apBarber)) ui.apBarber = (all.find((b) => R.shiftOn(b, d, hrs())) || all[0]).id;
  const bs = one ? all.filter((b) => b.id === ui.apBarber) : all;
  const times = h('div', { class: 'dg-times', style: { height: `${H}px` } });
  for (let m = open; m < close; m += 60) times.appendChild(h('span', { style: { height: `${Math.min(60, close - m) / R.SLOT * SLOT_PX}px` } }, R.fmtMin(m)));
  const cols = bs.map((b) => {
    const sh = R.shiftOn(b, d, hrs());
    const col = h('div', { class: ['dg-col', !one && ui.apBarber === b.id && 'hl'], style: { height: `${H}px` }, role: 'group', 'aria-label': `مواعيد ${b.name}` });
    const off = (a, z, label, cls) => { if (z > a) col.appendChild(h('div', { class: ['dg-off', cls], style: { top: `${y(a)}px`, height: `${y(z) - y(a)}px` } }, label)); };
    if (!sh) off(open, close, 'إجازة');
    else {
      off(open, sh.from, 'برا الشيفت');
      off(sh.to, close, 'برا الشيفت');
      if (sh.brk) off(sh.brk[0], sh.brk[1], 'بريك', 'dg-brk');
      if (canBook) {
        for (let m = sh.from; m < sh.to; m += R.SLOT) {
          if (!R.canPlace({ barber: b, date: d, start: m, dur: R.SLOT, visits: D().visits, hours: hrs(), nowMs: now() }).ok) continue;
          col.appendChild(h('button', { type: 'button', class: 'slot-add', 'data-fk': `sa-${b.id}-${m}`, style: { top: `${y(m) + 1}px`, height: `${SLOT_PX - 2}px` }, 'aria-label': `احجز مع ${b.name} ${whenText(d, m)}`, onclick: () => bookDialog({ date: d, start: m, who: b.id }) }, `+ ${R.fmtMin(m)}`));
        }
      }
    }
    for (const v of D().visits) {
      if (v.date !== d || v.barber !== b.id || !BLOCK_SHOWN.includes(v.status)) continue;
      const sp = R.visitSpan(v, now());
      if (!sp) continue;
      const hh = Math.max(SLOT_PX - 2, y(Math.min(sp[1], close)) - y(sp[0]) - 2);
      const short = hh < (touch ? 60 : SLOT_PX * 2);
      const label = v.status === 'booked' ? svcNames(v.svcs) : v.status === 'pending' ? 'مستني تأكيد' : STATUS[v.status];
      col.appendChild(h('button', { type: 'button', class: ['ap', `s-${v.status}`, short && 'short'], style: { top: `${y(sp[0]) + 1}px`, height: `${hh}px`, '--c': `var(--st-${v.status})` }, 'data-fk': `ap-${v.id}`,
        'aria-label': `${vName(v)}، ${R.fmtMin(sp[0])} لـ ${R.fmtMin(sp[1])}، ${svcNames(v.svcs)}، ${STATUS[v.status]}`, onclick: () => visitDialog(v.id) },
      h('b', null, vName(v)), h('span', { class: 't' }, short ? R.fmtMin(sp[0]) : `${R.fmtMin(sp[0])} لـ ${R.fmtMin(sp[1])}`),
      !short ? h('span', { class: 's' }, label) : null,
      !short && hh > SLOT_PX * 3 && v.status === 'booked' ? h('span', { class: 's' }, v.src === 'online' ? 'حجز أونلاين' : 'حجز من المحل') : null));
    }
    if (isToday && nowM >= open && nowM < close) col.appendChild(h('div', { class: 'nowline', style: { top: `${y(nowM)}px` }, 'aria-hidden': 'true' }));
    return col;
  });
  const heads = bs.map((b) => {
    const sh = R.shiftOn(b, d, hrs());
    return h('div', { class: ['dg-h', !one && ui.apBarber === b.id && 'hl'] }, bAvatar(b), h('div', { class: 'grow' }, h('div', { class: 'nm ellip' }, b.name), h('div', { class: 'sb' }, sh ? `${R.fmtMin(sh.from)} لـ ${R.fmtMin(sh.to)}` : 'إجازة')));
  });
  const gone = D().visits.filter((v) => v.date === d && (v.status === 'cancel' || v.status === 'noshow'));
  const n = bs.length;
  const pickRow = one ? h('div', { class: 'dg-pick' }, seg('dgb', all.map((b) => [b.id, firstName(b.name)]), ui.apBarber, (v) => { ui.apBarber = v; refreshKeepFocus(); }, 'جدول مين')) : null;
  return h('section', { class: 'card card-pad', 'aria-label': `جدول ${dayWord(d)}` },
    h('p', { class: 'mini', style: { marginBottom: '8px' } }, `المحل فاتح من ${R.fmtMin(open)} لـ ${R.fmtMin(close)}${close > R.DAY ? ' (بعد نص الليل)' : ''}. `,
      canBook ? `دوس على أي خانة مكتوب فيها الساعة عشان تحجز، أو على الميعاد عشان تفتحه. كل خانة ربع ساعة، والميعاد طوله على قد خدماته.` : `الحجز متاح لحد 4 أسابيع قدام (آخر يوم ${fmtDate(lastBookDay())})، فاليوم ده للعرض بس.`),
    legend, pickRow,
    h('div', { class: ['dg', touch && 'touch'], style: { '--n': String(n), '--slot-h': `${SLOT_PX}px` } },
      h('div', { class: 'dg-in' }, h('div', { class: 'dg-h corner' }, h('span', { class: 'sb muted' }, 'الساعة')), heads, times, cols)),
    gone.length ? h('p', { class: 'mini mt' }, `اتلغى أو ماجاش: ${gone.map((v) => `${vName(v)} ${R.fmtMin(v.start || 0)} (${STATUS[v.status]})`).join('، ')}`) : null);
}

// ---------- booking: new or move
function svcPicker(selected, onChange) {
  const box = h('div', { class: 'picks', role: 'group', 'aria-label': 'الخدمات' });
  const paint = () => mount(box, D().services.filter((s) => s.on || selected.has(s.k)).map((s) => h('button', {
    type: 'button', class: 'pick', 'aria-pressed': String(selected.has(s.k)),
    onclick: () => { if (selected.has(s.k)) selected.delete(s.k); else selected.add(s.k); paint(); onChange(); },
  }, s.name, h('small', { class: 'num' }, `${num(s.price)} ج، ${num(s.dur)} د`))));
  paint();
  return box;
}
function bookDialog(pre = {}, editV = null) {
  const moving = !!editV;
  const sel = new Set(moving ? editV.svcs : pre.svcs || []);
  const dateOpts = [];
  const dLabel = (x, i) => `${dayWord(x)}${i > 1 ? '' : ` ${fmtDate(x)}`}`;
  for (let i = 0; i < BOOK_DAYS; i++) { const x = R.addDaysIso(today(), i); if (R.hoursOn(x, hrs())) dateOpts.push([x, dLabel(x, i)]); }
  const startDate = moving ? editV.date : pre.date;
  // A booking being moved (or a day picked on the grid) outside the list still shows as its own day.
  if (R.isIso(startDate) && startDate >= today() && R.hoursOn(startDate, hrs()) && !dateOpts.some((o) => o[0] === startDate)) {
    dateOpts.push([startDate, dLabel(startDate, dayDiff(today(), startDate))]);
    dateOpts.sort((a, b) => a[0].localeCompare(b[0]));
  }
  const custF = field({ label: 'العميل', name: 'cust', type: 'select', required: true, value: pre.cust || '', options: [['', 'اختار عميل'], ['__new', 'عميل جديد'], ...D().customers.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar')).map((c) => [c.id, `${c.name}، ${fmtPhone(c.phone)}`])] });
  const nName = field({ label: 'اسم العميل', name: 'nn', attrs: { maxlength: '60', autocomplete: 'off' } });
  const nPhone = field({ label: 'موبايله', name: 'np', type: 'tel', attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'off', placeholder: '01xxxxxxxxx' }, hint: 'رقم مصري 11 رقم يبدأ بـ 01' });
  const newBox = h('div', { class: 'form cols wide', hidden: true }, nName, nPhone);
  custF.input.addEventListener('change', () => { newBox.hidden = custF.input.value !== '__new'; if (!newBox.hidden) nName.input.focus(); });
  const whoF = field({ label: 'الحلاق', name: 'who', type: 'select', value: moving ? (editV.any ? 'any' : editV.barber) : pre.who || 'any', options: [['any', 'أي حلاق فاضي'], ...activeBarbers().map((b) => [b.id, b.name])] });
  const dateF = field({ label: 'اليوم', name: 'date', type: 'select', options: dateOpts, value: dateOpts.some((o) => o[0] === startDate) ? startDate : (dateOpts[0] || [''])[0] });
  const timeF = field({ label: 'الساعة', name: 'time', type: 'select', required: true, options: [] });
  const noteF = field({ label: 'ملاحظة', name: 'note', type: 'textarea', rows: 2, wide: true, value: moving ? editV.note : '', attrs: { maxlength: '160' } });
  const sumLine = h('p', { class: 'sumline' });
  const avail = h('div', { 'aria-live': 'polite' });
  const svcErr = h('p', { class: 'err neg', 'aria-live': 'polite' });
  const dur = () => R.blockLen(durOfKeys([...sel]));
  function fillTimes(keep) {
    const d = dateF.input.value;
    const hr = R.hoursOn(d, hrs());
    const opts = [];
    if (hr) for (let m = hr[0]; m + R.SLOT <= hr[1]; m += R.SLOT) if (R.tsOf(d, m) >= now()) opts.push(h('option', { value: String(m), selected: m === keep }, R.fmtMin(m)));
    mount(timeF.input, opts.length ? [h('option', { value: '' }, 'اختار الساعة'), ...opts] : [h('option', { value: '' }, 'مفيش وقت فاضل في اليوم ده')]);
  }
  function check() {
    const keys = [...sel];
    mount(sumLine, keys.length ? [h('span', null, 'الخدمات: ', h('b', null, svcNames(keys))), h('span', null, 'السعر: ', h('b', { class: 'num' }, money(priceOfKeys(keys)))), h('span', null, 'المدة: ', h('b', null, `${durText(durOfKeys(keys))}، بتحجز ${durText(dur())}`))] : h('span', null, 'اختار خدمة أو أكتر'));
    const d = dateF.input.value; const t = Number(timeF.input.value);
    if (!keys.length || !timeF.input.value || !R.isIso(d)) { mount(avail); return null; }
    const res = slotCheck(keys, whoF.input.value, d, t, moving ? editV.id : null);
    if (res.ok) {
      mount(avail, h('p', { class: 'notice' }, h('b', { class: 'pos' }, 'متاح: '), `${bName(res.barber)} فاضي ${whenText(d, t)} لحد ${R.fmtMin(t + res.dur)}.`));
    } else {
      const visitsX = D().visits.filter((v) => !moving || v.id !== editV.id);
      const c2 = { visits: visitsX, hours: hrs(), nowMs: now() };
      const who = whoF.input.value;
      const mine = who === 'any' ? [] : R.nextFree(c2, activeBarbers(), who, d, dur(), { from: t, limit: 4 });
      const any = R.nextFree(c2, activeBarbers(), 'any', d, dur(), { from: t, limit: 4 });
      const chip = (o) => h('button', { type: 'button', class: 'pick', onclick: () => { whoF.input.value = who === 'any' ? 'any' : o.barber; dateF.input.value = o.date; fillTimes(o.start); check(); timeF.input.focus(); } },
        `${o.date === d ? '' : dayWord(o.date) + ' '}${R.fmtMin(o.start)}`, who === 'any' || o.barber !== who ? h('small', null, firstName(bName(o.barber))) : null);
      mount(avail, h('div', { class: 'notice warn' }, h('b', null, 'الميعاد ده مش متاح: '), res.text),
        who !== 'any' ? h('div', { class: 'mt' }, h('span', { class: 'kick' }, `أقرب مواعيد فاضية لـ ${bName(who)}`), mine.length ? h('div', { class: 'picks' }, mine.map(chip)) : h('p', { class: 'mini' }, 'مفيش مواعيد فاضية ليه الأسبوع ده')) : null,
        h('div', { class: 'mt' }, h('span', { class: 'kick' }, 'أقرب مواعيد مع أي حلاق'), any.length ? h('div', { class: 'picks' }, any.map(chip)) : h('p', { class: 'mini' }, 'مفيش مواعيد فاضية الأسبوع ده')));
    }
    return res;
  }
  const picker = svcPicker(sel, () => { svcErr.textContent = ''; check(); });
  whoF.input.addEventListener('change', check);
  dateF.input.addEventListener('change', () => { fillTimes(Number(timeF.input.value)); check(); });
  timeF.input.addEventListener('change', check);
  fillTimes(moving ? editV.start : pre.start);
  if (!moving && Number.isFinite(pre.start) && R.isIso(pre.date) && timeF.input.value === '' && R.tsOf(pre.date, pre.start) < now()) toast('الوقت ده فات، اختار ساعة تانية', 'warn');
  const form = h('form', { class: 'form cols', id: 'bkf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    [custF, nName, nPhone, timeF].forEach((f) => setError(f, ''));
    let bad = null;
    let custId = moving ? editV.cust : custF.input.value;
    let newCust = null;
    if (!moving) {
      if (custF.input.value === '__new') {
        const nm = cleanText(nName.input.value).trim().slice(0, 60);
        const ph = R.normPhone(nPhone.input.value);
        if (!hasLetters(nm)) { setError(nName, 'اكتب الاسم'); bad = bad || nName.input; }
        if (!ph) { setError(nPhone, 'اكتب رقم موبايل مصري صح، 11 رقم يبدأ بـ 01'); bad = bad || nPhone.input; }
        else if (D().customers.some((c) => c.phone === ph)) { setError(nPhone, `الرقم ده متسجل باسم ${D().customers.find((c) => c.phone === ph).name}، اختاره من القايمة`); bad = bad || nPhone.input; }
        if (!bad) newCust = { id: uid('c'), name: nm, phone: ph, fav: '', note: '', since: today() };
      } else if (!cust(custId)) { setError(custF, 'اختار العميل أو "عميل جديد"'); bad = bad || custF.input; }
    }
    if (!sel.size) { svcErr.textContent = 'اختار خدمة على الأقل'; bad = bad || picker.querySelector('button'); }
    const res = check();
    if (!timeF.input.value) { setError(timeF, 'اختار الساعة'); bad = bad || timeF.input; }
    else if (res && !res.ok) { setError(timeF, 'الميعاد ده مش متاح، اختار من المواعيد الفاضية تحت'); bad = bad || timeF.input; }
    if (bad || !res) { if (bad) bad.focus(); return; }
    if (newCust) { D().customers.push(newCust); custId = newCust.id; }
    const keys = [...sel];
    const d = dateF.input.value; const t = Number(timeF.input.value);
    const note = cleanText(noteF.input.value).trim().slice(0, 160);
    if (moving) {
      const v = visit(editV.id);
      if (!v || !['booked', 'pending'].includes(v.status)) { dlg.close('x'); return; }
      Object.assign(v, { date: d, start: t, dur: res.dur, svcs: keys, barber: res.barber, any: whoF.input.value === 'any', note });
      save(); dlg.close('ok');
      toast(`الميعاد اتنقل لـ ${whenText(d, t)} مع ${bName(res.barber)}`);
      return;
    }
    const c = cust(custId);
    D().visits.push({ id: uid('v'), kind: 'appt', src: 'desk', any: whoF.input.value === 'any', pref: null, cust: custId, name: c ? c.name : '', note, date: d, start: t, dur: res.dur, svcs: keys, barber: res.barber, status: 'booked', created: now(), arrived: null, startedAt: null, endedAt: null, end: null, sale: null, qn: 0 });
    save(); dlg.close('ok');
    toast(`اتحجز ${whenText(d, t)} مع ${bName(res.barber)}`);
  } },
  moving ? h('p', { class: 'wide' }, h('b', null, vName(editV)), h('span', { class: 'muted' }, `، الميعاد دلوقتي ${whenText(editV.date, editV.start)} مع ${bName(editV.barber)}`)) : custF,
  newBox,
  h('div', { class: 'field wide' }, h('span', { class: 'kick' }, 'الخدمات'), picker, svcErr, sumLine),
  whoF, dateF, timeF, h('div', { class: 'wide' }, avail), noteF);
  const dlg = openDialog({ title: moving ? 'غيّر الميعاد' : 'حجز ميعاد', size: 'lg', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: moving ? 'انقل الميعاد' : 'احجز', kind: 'primary', submit: true, form: 'bkf', close: false }] });
  check();
}
// Is this time free? For "any barber" the barber with the lightest day who is free is chosen.
function slotCheck(keys, who, date, start, ignoreId) {
  const dur = R.blockLen(durOfKeys(keys));
  const base = { date, start, dur, visits: D().visits, hours: hrs(), nowMs: now(), ignoreId };
  if (who === 'any') {
    const ok = activeBarbers().filter((b) => R.canPlace({ ...base, barber: b }).ok).sort((a, b) => R.bookedMinutes(D().visits, a.id, date) - R.bookedMinutes(D().visits, b.id, date));
    return ok.length ? { ok: true, barber: ok[0].id, dur } : { ok: false, dur, text: 'كل الحلاقين مشغولين أو برا الشيفت في الوقت ده.' };
  }
  const b = barber(who);
  if (!b) return { ok: false, dur, text: 'اختار الحلاق' };
  const r = R.canPlace({ ...base, barber: b });
  if (r.ok) return { ok: true, barber: b.id, dur };
  let text = `${why(r.why)}.`;
  if (r.why === 'clash' && r.with) text = `${b.name} عنده ${vName(r.with)} من ${R.fmtMin(r.with.start)} لـ ${R.fmtMin(R.visitSpan(r.with, now())[1])}، والخدمات دي محتاجة ${durText(dur)}.`;
  else if (r.why === 'shift' && r.sh) text = `شيفت ${b.name} اليوم ده من ${R.fmtMin(r.sh.from)} لـ ${R.fmtMin(r.sh.to)}، والميعاد هيخلص ${R.fmtMin(start + dur)}.`;
  else if (r.why === 'break' && r.sh) text = `${b.name} في البريك من ${R.fmtMin(r.sh.brk[0])} لـ ${R.fmtMin(r.sh.brk[1])}.`;
  else if (r.why === 'off') text = `${b.name} إجازة اليوم ده.`;
  return { ok: false, dur, text, why: r.why };
}

// ---------- one visit
function visitDialog(id) {
  const v = visit(id);
  if (!v) { toast('الزيارة دي مش موجودة', 'bad'); return; }
  const c = cust(v.cust);
  const lo = c ? loyaltyOf(c.id) : null;
  const d = today();
  const m = nowMinOn(v.date);
  const body = [
    h('div', { class: 'row-actions', style: { marginBottom: '10px' } }, stTag(v.status), badge(v.kind === 'walk' ? 'من غير ميعاد' : v.src === 'online' ? 'حجز أونلاين' : 'حجز من المحل', v.src === 'online' ? 'info' : 'neutral'), v.any ? badge('أي حلاق', 'neutral') : null),
    h('div', { class: 'grid g2' },
      h('div', { class: 'glass2', style: { padding: '12px 14px' } }, h('span', { class: 'kick' }, 'العميل'), h('b', null, vName(v)),
        c ? h('div', { class: 'sub num ltr' }, fmtPhone(c.phone)) : v.phone ? h('div', { class: 'sub' }, h('span', { class: 'num ltr' }, fmtPhone(v.phone)), '، الاسم والرقم زي ما اتكتبوا في الحجز') : h('div', { class: 'sub' }, 'مش متسجل في العملاء'),
        c && c.note ? h('p', { class: 'mini', style: { marginTop: '4px' } }, `ملاحظة: ${c.note}`) : null,
        lo ? h('div', { class: 'row-actions', style: { marginTop: '6px' } }, dots(lo.count, lo.need), h('span', { class: 'mini' }, lo.eligible ? 'الحلاقة الجاية بنص التمن' : `${num(lo.count)} من ${num(lo.need)} حلاقات`)) : null),
      h('div', { class: 'glass2', style: { padding: '12px 14px' } }, h('span', { class: 'kick' }, v.status === 'waiting' ? 'وصل' : 'الميعاد'),
        h('b', null, v.status === 'waiting' ? `${R.fmtMin(R.minOf(v.date, v.arrived))}، بقاله ${durText((now() - v.arrived) / MIN)}` : `${whenText(v.date, v.start)} لـ ${R.fmtMin(v.start + v.dur)}`),
        h('div', { class: 'sub' }, v.barber ? `مع ${bName(v.barber)}` : v.pref ? `عايز ${bName(v.pref)}` : 'أي حلاق'),
        v.status === 'booked' && v.date === d && m > v.start + 5 ? badge(`متأخر ${durText(m - v.start)}`, 'bad') : null)),
    h('div', { class: 'totals mt' },
      v.svcs.map((k) => { const s = svcOf(k); return h('div', null, h('span', null, s ? s.name : 'خدمة'), h('span', { class: 'num' }, money(s ? s.price : 0))); }),
      h('div', { class: 'grand' }, h('span', null, `الإجمالي (${durText(durOfKeys(v.svcs))})`), h('span', { class: 'num' }, money(priceOfKeys(v.svcs))))),
    v.note ? h('p', { class: 'notice mt' }, h('b', null, 'ملاحظة الحجز: '), v.note) : null,
  ];
  const acts = [];
  const later = (fn) => () => { setTimeout(fn, 0); };
  if (v.status === 'pending') {
    acts.push({ label: 'الغي', kind: 'ghost', onClick: later(() => cancelVisit(v)) });
    acts.push({ label: 'غيّر الميعاد', onClick: later(() => bookDialog({}, v)) });
    acts.push({ label: 'أكّد الحجز', kind: 'primary', onClick: () => confirmVisit(v) });
  } else if (v.status === 'booked') {
    acts.push({ label: 'الغي', kind: 'ghost', onClick: later(() => cancelVisit(v)) });
    if (v.date === d && m >= v.start) acts.push({ label: 'ماجاش', kind: 'ghost', icon: I.flag, onClick: () => noShow(v) });
    acts.push({ label: 'غيّر الميعاد', icon: I.move, onClick: later(() => bookDialog({}, v)) });
    if (v.date === d && biz().open) acts.push({ label: 'وصل، ابدأ', kind: 'primary', icon: I.play, onClick: () => startVisit(v, v.barber) });
  } else if (v.status === 'waiting') {
    acts.push({ label: 'شيل من الطابور', kind: 'ghost', onClick: later(() => cancelVisit(v)) });
    acts.push({ label: 'ابدأ مع حلاق', kind: 'primary', icon: I.play, onClick: later(() => startWithDialog(v)) });
  } else if (v.status === 'chair') {
    acts.push({ label: 'خلص', onClick: () => finishVisit(v) });
    acts.push({ label: 'خلص وحاسب', kind: 'primary', onClick: later(() => router.go('checkout', v.id)) });
  } else if (v.status === 'done') {
    acts.push({ label: 'حاسب', kind: 'primary', icon: I.till, onClick: later(() => router.go('checkout', v.id)) });
  } else if (v.status === 'paid') {
    const s = saleById(v.sale);
    if (s) acts.push({ label: 'اطبع الإيصال', icon: I.print, onClick: () => { printSale(s); return false; }, close: false });
  }
  if (c) acts.unshift({ label: 'ملف العميل', kind: 'ghost', onClick: later(() => customerDialog(c.id)) });
  // An online booking keeps the typed name and number; only the desk links it to a customer's file.
  if (!c && v.phone && !['cancel', 'noshow'].includes(v.status)) {
    const same = D().customers.find((x) => x.phone === v.phone);
    body.push(h('p', { class: 'notice mt' }, same ? `الرقم ده متسجل في العملاء باسم ${same.name}. لو هو نفس الشخص، اربط الحجز بملفه عشان زياراته ونقط الولاء تتحسب.` : 'الرقم ده مش متسجل في العملاء. تقدر تفتحله ملف بالاسم والرقم اللي كتبهم.'));
    acts.unshift(same
      ? { label: `اربطه بملف ${firstName(same.name)}`, kind: 'ghost', onClick: () => { const cur = visit(v.id); if (cur && !cur.cust) { cur.cust = same.id; cur.name = same.name; save(); toast(`الحجز اتربط بملف ${same.name}`); } } }
      : { label: 'افتحله ملف عميل', kind: 'ghost', onClick: () => { const cur = visit(v.id); if (!cur || cur.cust || D().customers.some((x) => x.phone === v.phone)) return; const nc = { id: uid('c'), name: cur.name, phone: cur.phone, fav: cur.any ? '' : cur.barber || '', note: '', since: today() }; D().customers.push(nc); cur.cust = nc.id; save(); toast(`${nc.name} اتضاف للعملاء`); } });
  }
  openDialog({ title: `${vName(v)}، ${svcNames(v.svcs)}`, size: 'lg', body, actions: acts.length ? acts : [{ label: 'تمام', kind: 'primary' }] });
}
function startWithDialog(v) {
  const p = plan().plan[v.id];
  const opts = activeBarbers().map((b) => ({ b, chk: R.canStartNow({ barber: b, v, visits: D().visits, hours: hrs(), nowMs: now() }) }));
  const body = h('div', { class: 'form' },
    h('p', { class: 'muted' }, `${vName(v)}، ${svcNames(v.svcs)} (${durText(v.dur)}).${v.pref ? ` طالب ${bName(v.pref)}.` : ''}${p && p.barber ? ` حسب الطابور هيقعد مع ${bName(p.barber)} ${R.fmtMin(p.start)}.` : ''}`),
    h('ul', { class: 'list glass2' }, opts.map(({ b, chk }) => h('li', null, bAvatar(b),
      h('div', { class: 'grow' }, h('div', null, b.name), h('div', { class: 'sub' }, chk.ok ? 'فاضي ويلحق يخلص قبل ميعاده الجاي' : chk.why === 'clash' && chk.with ? `عنده ميعاد ${R.fmtMin(chk.with.start)}، مش هيلحق` : why(chk.why))),
      h('button', { type: 'button', class: chk.ok ? 'btn btn-sm btn-primary' : 'btn btn-sm', disabled: !chk.ok, onclick: () => { if (startVisit(v, b.id)) dlg.close('ok'); } }, 'ابدأ')))));
  const dlg = openDialog({ title: 'يقعد مع مين؟', body, actions: [{ label: 'رجوع', kind: 'ghost' }] });
}

// ------------------------------------------------------------------ walk-ins
function walkInDialog(pre = {}) {
  const sel = new Set(pre.svcs || ['cut']);
  const custF = field({ label: 'عميل متسجل (اختياري)', name: 'cust', type: 'select', value: pre.cust || '', options: [['', 'زبون جديد أو مش متسجل'], ...D().customers.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar')).map((c) => [c.id, `${c.name}، ${fmtPhone(c.phone)}`])] });
  const nameF = field({ label: 'اسمه', name: 'name', attrs: { maxlength: '40', autocomplete: 'off' }, hint: 'عشان نناديه لما دوره ييجي' });
  const prefF = field({ label: 'عايز حلاق معين؟', name: 'pref', type: 'select', value: pre.pref || '', options: [['', 'أي حلاق فاضي'], ...activeBarbers().filter((b) => R.shiftOn(b, today(), hrs())).map((b) => [b.id, b.name])] });
  const preview = h('div', { 'aria-live': 'polite' });
  const svcErr = h('p', { class: 'err neg', 'aria-live': 'polite' });
  custF.input.addEventListener('change', () => {
    const c = cust(custF.input.value);
    nameF.hidden = !!c;
    if (!prefF.input.dataset.touched) {
      const fav = c && barber(c.fav) && R.shiftOn(barber(c.fav), today(), hrs()) ? c.fav : '';
      prefF.input.value = fav;
      prefF.input.dataset.auto = fav ? '1' : '';
    }
    paint();
  });
  prefF.input.addEventListener('change', () => { prefF.input.dataset.touched = '1'; prefF.input.dataset.auto = ''; paint(); });
  function paint() {
    const keys = [...sel];
    if (!keys.length) { mount(preview, h('p', { class: 'mini' }, 'اختار الخدمة عشان نحسب وقت الانتظار')); return; }
    if (!biz().open) { mount(preview, h('p', { class: 'notice warn' }, 'المحل مقفول دلوقتي، مينفعش حد يدخل الطابور.')); return; }
    // a walk-in holds the chair for the real service time; only bookings snap to the 15 minute grid
    const dur = durOfKeys(keys);
    const ex = { id: '__new', dur, pref: prefF.input.value || null };
    const r = plan(ex).plan.__new;
    const c = cust(custF.input.value);
    const lo = c ? loyaltyOf(c.id) : null;
    // The favourite barber was filled in for him: if another barber takes him much sooner, say so.
    let sooner = null;
    if (ex.pref && prefF.input.dataset.auto === '1') {
      const any = plan({ ...ex, pref: null }).plan.__new;
      if (any && any.start !== null && (!r || r.start === null || r.wait - any.wait > 15)) sooner = any;
    }
    mount(preview,
      r && r.start !== null
        ? h('div', { class: 'notice acc' }, h('b', null, r.wait < 1 ? 'يقعد على طول' : `يستنى حوالي ${durText(R.roundWait(r.wait))}`),
          `، يقعد ${R.fmtMin(r.start)} مع ${bName(r.barber)} ويخلص ${R.fmtMin(r.start + dur)}. ${pl(queueNow().length, ['زبون', 'زبونين', 'زباين'], 'مفيش حد')} قبله في الطابور.`)
        : h('div', { class: 'notice warn' }, prefF.input.value ? `${bName(prefF.input.value)} مش هيلحق ياخده النهارده قبل ما شيفته يخلص. اعرض عليه حلاق تاني أو ميعاد بكرة.` : 'مفيش حلاق هيلحق ياخده النهارده قبل ما الشيفتات تخلص. اعرض عليه ميعاد بكرة.'),
      sooner ? h('div', { class: 'notice mt' }, `حلاقه المفضل اتحط لوحده. لو مش فارق معاه: يقعد ${sooner.wait < 1 ? 'دلوقتي' : `بعد ${durText(R.roundWait(sooner.wait))}`} مع ${bName(sooner.barber)}. `,
        h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { prefF.input.value = ''; prefF.input.dataset.touched = '1'; prefF.input.dataset.auto = ''; paint(); } }, 'خليه مع أي حلاق')) : null,
      lo && lo.eligible ? h('p', { class: 'mini mt' }, 'الزيارة دي عليها خصم الولاء: نص تمن قص الشعر، وهيتحسب لوحده في الحساب.') : null);
  }
  const picker = svcPicker(sel, () => { svcErr.textContent = ''; paint(); });
  const form = h('form', { class: 'form', id: 'wif', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    setError(nameF, '');
    const c = cust(custF.input.value);
    const nm = c ? c.name : cleanText(nameF.input.value).trim().slice(0, 40);
    let bad = null;
    if (!biz().open) { toast('المحل مقفول دلوقتي', 'warn'); return; }
    if (!sel.size) { svcErr.textContent = 'اختار خدمة على الأقل'; bad = bad || picker.querySelector('button'); }
    if (!c && !hasLetters(nm)) { setError(nameF, 'اكتب اسمه عشان نناديه'); bad = bad || nameF.input; }
    if (bad) { bad.focus(); return; }
    if (c && queueNow().some((v) => v.cust === c.id)) { toast(`${c.name} في الطابور خلاص`, 'warn'); return; }
    const d = today();
    const qn = Math.max(0, ...todaysVisits(d).filter((v) => v.kind === 'walk').map((v) => int(v.qn, 0, 1e6))) + 1;
    const pref = barber(prefF.input.value) ? prefF.input.value : null;
    const v = { id: uid('v'), kind: 'walk', src: 'walk', any: !pref, pref, cust: c ? c.id : null, name: nm, note: '', date: d, start: null, dur: Math.max(5, durOfKeys([...sel])), svcs: [...sel], barber: null, status: 'waiting', created: now(), arrived: now(), startedAt: null, endedAt: null, end: null, sale: null, qn };
    D().visits.push(v);
    save();
    dlg.close('ok');
    const r = plan().plan[v.id];
    toast(r && r.start !== null ? `${nm} رقم ${num(qn)} في الطابور، يقعد حوالي ${R.fmtMin(r.start)}` : `${nm} اتضاف للطابور، بس مفيش مكان النهارده غالبا`);
  } }, custF, nameF, h('div', { class: 'field' }, h('span', { class: 'kick' }, 'هيعمل إيه'), picker, svcErr), prefF, preview);
  const dlg = openDialog({ title: 'زبون جديد في الطابور', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'ضيفه للطابور', kind: 'primary', submit: true, form: 'wif', close: false }] });
  paint();
}

// ------------------------------------------------------------------ screen: queue
function queueRows(q, p, { tv = false } = {}) {
  return q.map((v, i) => {
    const e = p[v.id];
    const fits = e && e.start !== null;
    const waited = (now() - v.arrived) / MIN;
    const b = fits ? barber(e.barber) : null;
    const canNow = fits && e.wait < 1 && b && R.canStartNow({ barber: b, v, visits: D().visits, hours: hrs(), nowMs: now() }).ok;
    return h('li', { class: ['glass2', 'qrow', i === 0 && 'first'] },
      h('span', { class: 'qno num', 'aria-label': `رقم ${v.qn}` }, String(v.qn)),
      h('div', { style: { minWidth: '0' } }, h('div', { class: 'big ellip' }, tv ? tvName(v) : vName(v)),
        h('div', { class: 'sub' }, tv ? (fits ? `مع ${firstName(bName(e.barber))}` : 'هنبلغك') : `${svcNames(v.svcs)}، ${durText(durOfKeys(v.svcs))}${v.pref ? `، عايز ${bName(v.pref)}` : ''}، مستني بقاله ${durText(waited)}`)),
      h('div', { class: 'wait' }, fits ? [h('b', null, e.wait < 1 ? 'دلوقتي' : durText(R.roundWait(e.wait))), h('span', { class: 'sub' }, `حوالي ${R.fmtMin(e.start)}${tv ? '' : ` مع ${firstName(bName(e.barber))}`}`)]
        : [h('b', null, 'مفيش مكان'), h('span', { class: 'sub' }, tv ? 'كلم الكاشير' : 'الشيفتات مش هتلحقه النهارده')]),
      tv ? null : h('div', { class: 'acts' },
        canNow ? h('button', { type: 'button', class: 'btn btn-sm btn-primary', 'data-fk': `qs-${v.id}`, onclick: () => startVisit(v, b.id) }, icon(I.play, 'ic-sm'), `ابدأ مع ${firstName(b.name)}`) : null,
        h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `qw-${v.id}`, onclick: () => startWithDialog(v) }, canNow ? 'حلاق تاني' : 'ابدأ مع حلاق'),
        h('button', { type: 'button', class: 'btn btn-sm btn-ghost', 'data-fk': `qx-${v.id}`, onclick: () => cancelVisit(v) }, 'شيل من الطابور')));
  });
}
function viewQueue() {
  const q = queueNow();
  const p = plan().plan;
  const states = activeBarbers().map((b) => ({ b, s: chairState(b) })).filter((x) => ['busy', 'free', 'break', 'later'].includes(x.s.kind));
  page('queue', 'الطابور', `${pl(q.length, ['زبون', 'زبونين', 'زباين'], 'مفيش حد')} ${q.length > 1 ? 'مستنيين' : 'مستني'} دلوقتي`,
    [h('a', { class: 'btn', href: '#/tv' }, icon(I.tv), 'شاشة التلفزيون'), h('button', { type: 'button', class: 'btn btn-primary', 'data-fk': 'act-walkin', onclick: () => walkInDialog() }, icon(I.userPlus), 'زبون جديد')],
    simNote('notice mb'),
    h('div', { class: 'q-grid' },
      h('section', { class: 'card', 'aria-labelledby': 'ql-h' }, cardHead('ql-h', 'الدور', h('span', { class: 'muted' }, 'بالترتيب اللي وصلوا بيه')),
        q.length ? h('ol', { class: 'qlist' }, queueRows(q, p)) : empty(CHAIR, 'مفيش حد في الطابور', biz().open ? 'أول ما زبون يدخل من غير ميعاد ضيفه هنا، والنظام يحسب هيستنى قد إيه.' : 'المحل مقفول دلوقتي.', biz().open ? h('button', { type: 'button', class: 'btn btn-primary', onclick: () => walkInDialog() }, 'زبون جديد') : null)),
      h('div', { class: 'stack' },
        h('section', { class: 'card', 'aria-labelledby': 'qc-h' }, cardHead('qc-h', 'الكراسي'), states.length ? h('div', { class: 'chairs', style: { gridTemplateColumns: '1fr' } }, states.map((x) => chairCard(x.b, x.s))) : empty(null, 'مفيش حلاقين في الشيفت دلوقتي', null)),
        h('section', { class: 'card card-pad', 'aria-labelledby': 'qh-h' }, h('h2', { id: 'qh-h', style: { fontSize: '16px', marginBottom: '6px' } }, 'وقت الانتظار بيتحسب إزاي'),
          h('ul', { class: 'mini', style: { display: 'grid', gap: '4px', listStyle: 'disc', paddingInlineStart: '18px' } },
            h('li', null, 'كل حلاق بيفضى لما الزبون اللي على كرسيه يخلص، حسب مدة خدماته.'),
            h('li', null, 'المواعيد المحجوزة والبريك ثابتين: الزبون اللي من غير ميعاد يدخل قبل ميعاد بس لو خدمته هتخلص قبله.'),
            h('li', null, 'اللي طالب حلاق معين بيستناه هو بس، والباقي بياخدوا أول حلاق يفضى.'),
            h('li', null, 'الدور بيمشي بترتيب الوصول على كل كرسي، والوقت بيتقرّب لأقرب 5 دقايق.'))))));
}

// ------------------------------------------------------------------ TV screen for the waiting area
function viewTv() {
  app.dataset.route = 'tv';
  main = null;
  document.title = `الدور | ${BIZ} (نسخة تجريبية)`;
  const q = queueNow();
  const p = plan().plan;
  const states = activeBarbers().map((b) => ({ b, s: chairState(b) })).filter((x) => ['busy', 'free', 'break'].includes(x.s.kind));
  mount(app, demoBanner(store, 'دي شاشة الانتظار اللي بتتعرض على تلفزيون الصالون. الأسماء وهمية، وبيظهر الاسم الأول وحرف بس.'),
    h('main', { id: 'main', class: 'tv', tabindex: '-1' },
      h('header', { class: 'tv-head' }, h('span', { class: 'brand-mark' }, svg(MARK)), h('div', null, h('span', { class: 'kick' }, BIZ), h('h1', null, 'الدور')),
        h('span', { class: 'tv-clock' }, h('b', { class: 'num' }, R.fmtMin(biz().min)), SIM ? h('small', { title: simLine() }, simStopped() ? 'ساعة العرض (واقفة)' : 'ساعة العرض') : null), h('a', { class: 'btn btn-sm', href: '#/queue' }, 'رجوع للنظام')),
      h('div', { class: 'tv-grid' },
        h('section', { class: 'card', 'aria-label': 'الدور' }, q.length ? h('ol', { class: 'qlist' }, queueRows(q.slice(0, 8), p, { tv: true })) : empty(CHAIR, 'مفيش حد مستني', 'اتفضل، فيه كرسي فاضي.')),
        h('section', { class: 'card', 'aria-label': 'الكراسي' }, h('div', { class: 'chairs' }, states.map((x) => chairCard(x.b, x.s, { tv: true })))))));
}

// ------------------------------------------------------------------ screen: cashier
function viewPos() {
  const d = today();
  const waiting = todaysVisits().filter((v) => v.status === 'done' || v.status === 'chair').sort((a, b) => (a.status === 'done' ? 0 : 1) - (b.status === 'done' ? 0 : 1) || a.start - b.start);
  const holder = h('div');
  const paint = () => {
    const list = salesOn(d).filter((s) => matches(ui.posQ, s.name, String(s.no), bName(s.barber))).sort((a, b) => (b.at - a.at) || (b.no - a.no));
    mount(holder, list.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['الإيصال', 'الوقت', 'العميل', 'الحلاق', 'الإجمالي', 'الدفع', ''].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, list.map((s) => {
        const t = R.saleTotals(s);
        return h('tr', null,
          h('td', { class: 't-main', 'data-l': 'الإيصال' }, h('span', { class: 'num' }, `رقم ${s.no}`)),
          h('td', { 'data-l': 'الوقت' }, R.fmtMin(R.minOf(s.date, s.at))),
          h('td', { 'data-l': 'العميل' }, s.name || 'زبون', s.reward ? h('span', { class: 'sub' }, ' (خصم ولاء)') : null),
          h('td', { 'data-l': 'الحلاق' }, s.barber ? firstName(bName(s.barber)) : 'بيع منتجات'),
          h('td', { 'data-l': 'الإجمالي', class: 'num' }, money(t.total)),
          h('td', { 'data-l': 'الدفع' }, PAY[s.pay]),
          h('td', { 'data-l': '' }, h('button', { type: 'button', class: 'btn btn-sm', 'aria-label': `اطبع إيصال رقم ${s.no}`, onclick: () => printSale(s) }, icon(I.print, 'ic-sm'), 'اطبع')));
      })))) : empty(null, ui.posQ ? 'مفيش إيصال بالبحث ده' : 'لسه مفيش حسابات النهارده', null));
  };
  const cash = cashBox(d);
  page('pos', 'الكاشير', (() => { const n = waiting.filter((v) => v.status === 'done').length; return `${pl(n, ['زبون', 'زبونين', 'زباين'], 'مفيش حد')} ${n > 1 ? 'مستنيين يحاسبوا' : 'مستني يحاسب'}`; })(),
    [h('a', { class: 'btn', href: '#/checkout/new' }, icon(I.box), 'بيع منتجات بس'), h('a', { class: 'btn btn-primary', href: '#/close' }, icon(I.lock), 'تقفيل اليوم')],
    h('div', { class: 'grid g-side-l mb' },
      h('section', { class: 'card', 'aria-labelledby': 'wp-h' }, cardHead('wp-h', 'مستنيين الحساب'),
        waiting.length ? h('ul', { class: 'list wl' }, waiting.map((v) => h('li', null, bAvatar(barber(v.barber)),
          h('div', { class: 'grow' }, h('div', { class: 'ellip' }, vName(v)), h('div', { class: 'sub ellip' }, `${firstName(bName(v.barber))}، ${svcNames(v.svcs)}`)),
          v.status === 'chair' ? badge('لسه على الكرسي', 'neutral') : badge('خلص', 'warn'),
          h('span', { class: 'num nowrap' }, money(priceOfKeys(v.svcs))),
          h('a', { class: v.status === 'done' ? 'btn btn-sm btn-primary' : 'btn btn-sm', href: `#/checkout/${v.id}` }, 'حاسب')))) : empty(CHAIR, 'مفيش حد مستني يحاسب', 'أول ما حلاق يدوس "خلص" الزبون بيظهر هنا.')),
      h('section', { class: 'card', 'aria-labelledby': 'pc-h' }, cardHead('pc-h', 'اتحصّل النهارده'),
        h('div', { class: 'card-pad', style: { paddingBottom: '8px' } }, h('div', { class: 'cash-big num' }, money(cash.total)), h('p', { class: 'muted' }, `${pl(cash.count, ['إيصال', 'إيصالين', 'إيصالات'], 'مفيش إيصالات')}`)), cash.parts, cash.split)),
    h('section', { class: 'card', 'aria-labelledby': 'sl-h' }, cardHead('sl-h', 'إيصالات النهارده'),
      h('div', { class: 'card-pad', style: { paddingBottom: '0' } }, h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', placeholder: 'دوّر برقم الإيصال أو اسم العميل أو الحلاق', 'aria-label': 'بحث في الإيصالات', value: ui.posQ, 'data-fk': 'pos-q', maxlength: '40', oninput: debounce((e) => { ui.posQ = e.target.value; paint(); }) })))),
      holder));
  paint();
}

// ------------------------------------------------------------------ screen: checkout
function viewCheckout(id) {
  const v = id && id !== 'new' ? visit(id) : null;
  if (id !== 'new' && (!v || !['chair', 'done'].includes(v.status))) {
    page('checkout', 'الحساب', null, null, h('section', { class: 'card' }, empty(CHAIR, v && v.status === 'paid' ? 'الزيارة دي اتحاسبت خلاص' : 'مفيش زيارة مستنية حساب بالرقم ده', null, h('a', { class: 'btn btn-primary', href: '#/pos' }, 'رجوع للكاشير'))));
    return;
  }
  const st = { lines: v ? v.svcs.filter((k) => svcOf(k)) : [], prods: new Map(), barber: v ? v.barber : '', cust: v ? v.cust || '' : '', loyalOn: true, pay: 'cash' };
  const linesBox = h('div', { class: 'lines' });
  const prodBox = h('div', { class: 'lines' });
  const prodPicks = h('div', { class: 'picks', role: 'group', 'aria-label': 'ضيف منتج' });
  const loyBox = h('div');
  const totBox = h('div');
  const payBox = h('div', { class: 'paym', role: 'group', 'aria-label': 'طريقة الدفع' });
  const errBox = h('p', { class: 'err neg', 'aria-live': 'assertive' });
  const discF = field({ label: 'خصم على الخدمات (جنيه)', name: 'disc', type: 'number', value: 0, attrs: { min: '0', max: '10000', step: '1', inputmode: 'numeric' } });
  const tipF = field({ label: 'بقشيش للحلاق (جنيه)', name: 'tip', type: 'number', value: 0, attrs: { min: '0', max: '5000', step: '1', inputmode: 'numeric' }, hint: 'بيروح للحلاق كله، من 0 لـ 5,000' });
  const custF = field({ label: 'العميل', name: 'cust', type: 'select', value: st.cust, options: [['', v ? `${v.name || 'زبون'} (مش متسجل)` : 'زبون مش متسجل'], ...D().customers.slice().sort((a, b) => a.name.localeCompare(b.name, 'ar')).map((c) => [c.id, `${c.name}، ${fmtPhone(c.phone)}`])] });
  const barberF = field({ label: 'الحلاق', name: 'barber', type: 'select', value: st.barber, options: [['', 'من غير حلاق (بيع منتجات)'], ...D().barbers.map((b) => [b.id, b.name])] });
  if (v && v.cust) custF.input.disabled = true;
  // Invalid amounts are refused with a message (never rounded or capped quietly); the totals count them as 0 meanwhile.
  const discRaw = () => wholeIn(discF.input.value, 0, 10000, 0);
  const tipRaw = () => wholeIn(tipF.input.value, 0, 5000, 0);
  const disc = () => discRaw() ?? 0;
  const tip = () => tipRaw() ?? 0;
  function checkMoney() {
    const svcLeft = R.saleTotals({ ...draft0(), disc: 0, tip: 0 });
    const room = svcLeft.svcGross - svcLeft.loyalty;
    const dv = discRaw(); const tv = tipRaw();
    setError(discF, dv === null ? 'الخصم رقم صحيح بالجنيه من 0 لـ 10,000' : dv > room ? `الخصم أكبر من تمن الخدمات (${money(room)})` : '');
    setError(tipF, tv === null ? 'البقشيش رقم صحيح بالجنيه من 0 لـ 5,000' : '');
    return dv !== null && dv <= room && tv !== null;
  }
  const lineObjs = () => st.lines.map((k) => { const s = svcOf(k); return { k, name: s.name, price: s.price, cut: s.cut }; });
  const loyalty = () => {
    const c = cust(st.cust);
    if (!c) return { st: null, amt: 0 };
    const ls = loyaltyOf(c.id);
    const amt = ls.eligible ? R.loyaltyAmount(lineObjs(), cutPrice(), int(D().settings.loyaltyPct, 0, 100)) : 0;
    return { st: ls, amt, on: ls.eligible && amt > 0 && st.loyalOn };
  };
  const draft0 = () => { const L = loyalty(); return { lines: lineObjs(), prods: [...st.prods].map(([k, q]) => { const p = prodOf(k); return { k, name: p.name, price: p.price, q }; }), loyalty: L.on ? L.amt : 0 }; };
  const draft = () => ({ ...draft0(), disc: disc(), tip: tip() });
  function paintLines() {
    mount(linesBox, st.lines.length ? st.lines.map((k, i) => { const s = svcOf(k); return h('div', { class: 'line' }, h('span', { class: 'nm' }, s.name, s.cut ? h('span', { class: 'mini' }, '  (بتتحسب حلاقة)') : null), h('span', { class: 'num' }, money(s.price)),
      h('button', { type: 'button', class: 'icon-btn', 'aria-label': `شيل ${s.name}`, onclick: () => { st.lines.splice(i, 1); paintAll(); } }, icon(I.x))); }) : h('p', { class: 'mini' }, 'مفيش خدمات، لو ده بيع منتجات بس سيبها فاضية.'));
  }
  const svcAdd = h('div', { class: 'picks', role: 'group', 'aria-label': 'ضيف خدمة' }, D().services.filter((s) => s.on).map((s) => h('button', { type: 'button', class: 'pick', onclick: () => { st.lines.push(s.k); paintAll(); } }, icon(I.plus, 'ic-sm'), s.name, h('small', { class: 'num' }, num(s.price)))));
  function paintProds() {
    mount(prodPicks, D().products.map((p) => h('button', { type: 'button', class: 'pick', disabled: p.stock <= (st.prods.get(p.k) || 0), onclick: () => { st.prods.set(p.k, (st.prods.get(p.k) || 0) + 1); paintAll(); } },
      icon(I.plus, 'ic-sm'), p.name, h('small', null, p.stock <= 0 ? 'خلص' : `${num(p.price)} ج، فاضل ${num(p.stock)}`))));
    mount(prodBox, st.prods.size ? [...st.prods].map(([k, q]) => {
      const p = prodOf(k);
      return h('div', { class: 'line' }, h('span', { class: 'nm' }, p.name, h('span', { class: 'mini' }, `  ${num(p.price)} ج للواحدة`)),
        h('span', { class: 'qty' },
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': `قلل ${p.name}`, onclick: () => { if (q <= 1) st.prods.delete(k); else st.prods.set(k, q - 1); paintAll(); } }, icon(I.minus, 'ic-sm')),
          h('b', { class: 'num', 'aria-live': 'polite' }, String(q)),
          h('button', { type: 'button', class: 'icon-btn', 'aria-label': `زوّد ${p.name}`, disabled: q >= p.stock, onclick: () => { st.prods.set(k, q + 1); paintAll(); } }, icon(I.plus, 'ic-sm'))),
        h('span', { class: 'num' }, money(p.price * q)));
    }) : h('p', { class: 'mini' }, 'اختار من فوق لو الزبون اشترى حاجة.'));
  }
  function paintLoyalty() {
    const L = loyalty();
    if (!L.st) { mount(loyBox, h('p', { class: 'mini' }, `اختار العميل من القايمة لو متسجل، عشان حلاقاته تتحسب في نظام الولاء: كل حلاقة رقم ${num(D().settings.loyaltyEvery)} بنص تمن قص الشعر.`)); return; }
    const c = cust(st.cust);
    mount(loyBox, h('div', { class: ['loy', L.on && 'on'] }, dots(L.st.count, L.st.need),
      h('div', { class: 'grow' }, h('b', null, L.st.eligible ? (L.amt ? (L.on ? `خصم الولاء اتحسب: ${money(L.amt)}` : 'خصم الولاء متشال من الحساب ده') : 'عليه خصم ولاء، بس مفيش حلاقة في الحساب ده') : `${num(L.st.count)} من ${num(L.st.need)} حلاقات`),
        h('div', { class: 'sub' }, L.st.eligible ? (L.on ? `دي حلاقة ${c.name} رقم ${num(L.st.need + 1)}، فعليها نص تمن قص الشعر.` : 'هيفضل ليه الخصم في الزيارة الجاية.') : `فاضل ${pl(L.st.need - L.st.count, ['حلاقة', 'حلاقتين', 'حلاقات'])} وياخد الحلاقة اللي بعدها بنص التمن.`)),
      L.st.eligible && L.amt ? h('button', { type: 'button', class: 'btn btn-sm', 'aria-pressed': String(!st.loyalOn), onclick: () => { st.loyalOn = !st.loyalOn; paintAll(); } }, st.loyalOn ? 'شيل الخصم' : 'رجّع الخصم') : null));
  }
  function paintPay() {
    mount(payBox, R.METHODS.map((k) => h('button', { type: 'button', class: 'pick', 'aria-pressed': String(st.pay === k), onclick: () => { st.pay = k; paintPay(); } }, PAY[k])));
  }
  function paintTotals() {
    const t = R.saleTotals(draft());
    const b = barber(barberF.input.value);
    const sh = b ? R.saleShare({ ...draft(), svcPct: b.svcPct, prodPct: b.prodPct }) : null;
    mount(totBox, h('div', { class: 'totals' },
      h('div', null, h('span', null, 'الخدمات'), h('span', { class: 'num' }, money(t.svcGross))),
      t.loyalty ? h('div', null, h('span', null, 'خصم الولاء'), h('span', { class: 'num pos' }, `- ${money(t.loyalty)}`)) : null,
      t.disc ? h('div', null, h('span', null, 'خصم'), h('span', { class: 'num pos' }, `- ${money(t.disc)}`)) : null,
      t.prodSub ? h('div', null, h('span', null, 'المنتجات'), h('span', { class: 'num' }, money(t.prodSub))) : null,
      t.tip ? h('div', null, h('span', null, 'بقشيش للحلاق'), h('span', { class: 'num' }, money(t.tip))) : null,
      h('div', { class: 'grand' }, h('span', null, 'المطلوب'), h('span', { class: 'num' }, money(t.total)))),
    sh && (sh.svc || sh.prod || sh.tip) ? h('p', { class: 'mini mt' }, `نصيب ${b.name} من الحساب ده: ${money2(sh.svc + sh.prod + sh.tip)} (${num(b.svcPct)}% من الخدمات بعد الخصم، ${num(b.prodPct)}% من المنتجات، والبقشيش كله).`) : null);
  }
  function paintAll() { paintLines(); paintProds(); paintLoyalty(); paintTotals(); paintTipPicks(); }
  const onMoney = () => { checkMoney(); paintTotals(); paintTipPicks(); };
  discF.input.addEventListener('input', onMoney);
  tipF.input.addEventListener('input', onMoney);
  barberF.input.addEventListener('change', () => { if (barber(barberF.input.value)) setError(barberF, ''); paintTotals(); });
  custF.input.addEventListener('change', () => { st.cust = custF.input.value; st.loyalOn = true; paintAll(); });
  const quickTip = h('div', { class: 'picks', role: 'group', 'aria-label': 'بقشيش سريع' });
  function paintTipPicks() {
    const cur = tipRaw();
    mount(quickTip, [0, 10, 20, 50].map((n) => h('button', { type: 'button', class: 'pick', 'aria-pressed': String(cur === n), onclick: () => { tipF.input.value = String(n); onMoney(); } }, n ? money(n) : 'من غير')));
  }
  function pay(print) {
    errBox.textContent = '';
    const cur = v ? visit(v.id) : null;
    if (v && (!cur || !['chair', 'done'].includes(cur.status))) { errBox.textContent = 'الزيارة دي اتحاسبت من صفحة تانية'; return; }
    if (!checkMoney()) { errBox.textContent = 'صحّح الخصم أو البقشيش الأول'; (discRaw() === null || discF.classList.contains('has-err') ? discF : tipF).input.focus(); return; }
    const dr = draft();
    if (!dr.lines.length && !dr.prods.length) { errBox.textContent = 'ضيف خدمة أو منتج الأول'; return; }
    const b = barber(barberF.input.value);
    if (!b && (dr.lines.length || dr.tip > 0)) {
      const msg = dr.lines.length ? 'اختار الحلاق اللي عمل الخدمات، عشان عمولته' : 'اختار الحلاق اللي هياخد البقشيش';
      errBox.textContent = msg; setError(barberF, msg); barberF.input.focus(); return;
    }
    for (const p of dr.prods) { const pr = prodOf(p.k); if (!pr || p.q > pr.stock) { errBox.textContent = `${p.name}: المخزون مش كفاية`; return; } }
    const t = R.saleTotals(dr);
    const c = cust(st.cust);
    const s = { id: uid('s'), no: int(D().nextSale, 1, 1e9), visit: v ? v.id : null, cust: c ? c.id : null, name: c ? c.name : v ? (v.name || 'زبون') : 'زبون', barber: b ? b.id : null, date: today(), at: now(),
      lines: dr.lines, prods: dr.prods, loyalty: t.loyalty, reward: t.loyalty > 0, disc: t.disc, tip: t.tip, pay: has(PAY, st.pay) ? st.pay : 'cash', svcPct: b ? b.svcPct : 0, prodPct: b ? b.prodPct : 0 };
    D().nextSale = s.no + 1;
    D().sales.push(s);
    const lowNow = [];
    for (const p of dr.prods) { const pr = prodOf(p.k); pr.stock = Math.max(0, pr.stock - p.q); if (pr.stock <= pr.low) lowNow.push(`${pr.name} فاضل منه ${num(pr.stock)}`); }
    if (cur) {
      if (cur.status === 'chair') { cur.end = Math.max(cur.start + 1, Math.ceil(nowMinOn(cur.date))); cur.endedAt = now(); }
      cur.status = 'paid'; cur.sale = s.id; cur.svcs = dr.lines.map((l) => l.k);
      if (!cur.cust && c) { cur.cust = c.id; cur.name = c.name; }
      if (b) cur.barber = b.id;
    }
    save();
    toast(`اتحاسب ${money(t.total)} ${PAY[s.pay]}، إيصال رقم ${s.no}`);
    if (lowNow.length) setTimeout(() => toast(`المخزون قرب يخلص: ${lowNow.join('، ')}`, 'warn'), 400);
    if (print) printSale(s);
    router.go('pos');
  }
  page('checkout', v ? `حساب ${vName(v)}` : 'بيع منتجات', v ? `${bName(v.barber)}، ${v.status === 'chair' ? 'لسه على الكرسي' : 'خلص'}` : 'من غير خدمة',
    [h('a', { class: 'btn', href: '#/pos' }, 'رجوع للكاشير')],
    h('div', { class: 'co' },
      h('div', { class: 'stack' },
        h('section', { class: 'card card-pad', 'aria-labelledby': 'co-s' }, h('h2', { id: 'co-s', style: { fontSize: '16px', marginBottom: '10px' } }, 'الخدمات اللي اتعملت'), linesBox, h('span', { class: 'kick mt' }, 'ضيف خدمة'), svcAdd),
        h('section', { class: 'card card-pad', 'aria-labelledby': 'co-p' }, h('h2', { id: 'co-p', style: { fontSize: '16px', marginBottom: '10px' } }, 'منتجات'), prodPicks, h('div', { class: 'mt' }, prodBox)),
        h('section', { class: 'card card-pad', 'aria-labelledby': 'co-l' }, h('h2', { id: 'co-l', style: { fontSize: '16px', marginBottom: '10px' } }, 'نظام الولاء'), loyBox)),
      h('section', { class: 'card card-pad', 'aria-labelledby': 'co-t' }, h('h2', { id: 'co-t', style: { fontSize: '16px', marginBottom: '10px' } }, 'الحساب'),
        h('div', { class: 'form' }, h('div', { class: 'inline-f' }, custF, barberF), h('div', { class: 'inline-f' }, discF, h('div', null, tipF, quickTip)),
          h('div', null, h('span', { class: 'kick' }, 'طريقة الدفع'), payBox), totBox, errBox,
          h('div', { class: 'row-actions' }, h('button', { type: 'button', class: 'btn btn-primary btn-lg', onclick: () => pay(true) }, icon(I.print), 'اقبض واطبع الإيصال'),
            h('button', { type: 'button', class: 'btn', onclick: () => pay(false) }, 'اقبض من غير طباعة'))))));
  paintAll(); paintPay();
}

function printSale(s) {
  const t = R.saleTotals(s);
  const tr = (a, b) => h('tr', null, h('td', null, a), h('td', { class: 'r' }, b));
  const r = h('div', { class: 'receipt' },
    h('h2', null, BIZ), h('p', { class: 'c' }, `${BIZ_SUB}، ${BIZ_ADDR}`), h('p', { class: 'c' }, 'تليفون ', h('span', { class: 'ltr' }, BIZ_PHONE)),
    h('hr'), h('p', null, `إيصال رقم ${s.no}`), h('p', null, `${fmtDate(new Date(s.at), { day: true, year: true })}، ${realClock(s.at)}`),
    h('p', null, `العميل: ${s.name || 'زبون'}`), s.barber ? h('p', null, `الحلاق: ${bName(s.barber)}`) : null,
    h('table', null, h('tbody', null,
      s.lines.map((l) => tr(l.name, money(l.price))),
      s.prods.map((p) => tr(`${p.name} × ${num(p.q)}`, money(p.price * p.q))),
      t.loyalty ? tr('خصم الولاء (الحلاقة السادسة)', `- ${money(t.loyalty)}`) : null,
      t.disc ? tr('خصم', `- ${money(t.disc)}`) : null,
      t.tip ? tr('بقشيش للحلاق', money(t.tip)) : null,
      h('tr', { class: 'tot' }, h('td', null, 'الإجمالي'), h('td', { class: 'r' }, money(t.total))))),
    h('p', null, `اتدفع: ${PAY[s.pay]}`),
    h('hr'), h('p', { class: 'c' }, 'نورتنا، مستنيينك المرة الجاية'), h('p', { class: 'c' }, 'نسخة تجريبية ببيانات وهمية'));
  document.querySelectorAll('.receipt').forEach((x) => x.remove());
  document.body.appendChild(r);
  const done = () => { r.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
}

// ------------------------------------------------------------------ screen: customers
function custStats(c) {
  const ss = D().sales.filter((s) => s.cust === c.id);
  const last = ss.reduce((m, s) => (s.at > m.at ? s : m), { at: 0 });
  const counts = {};
  for (const s of ss) if (s.barber) counts[s.barber] = (counts[s.barber] || 0) + 1;
  const most = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || '';
  return { n: ss.length, last: last.at ? last : null, most, spent: sum(ss, (s) => R.saleTotals(s).total) };
}
function viewCustomers() {
  const holder = h('div');
  function paint() {
    const qd = latinDigits(ui.custQ).replace(/\D/g, '');
    const list = D().customers.filter((c) => matches(ui.custQ, c.name, c.phone, c.note) || (qd.length >= 4 && c.phone.includes(qd))).map((c) => ({ c, s: custStats(c), l: loyaltyOf(c.id) }))
      .sort((a, b) => (b.s.last ? b.s.last.at : 0) - (a.s.last ? a.s.last.at : 0));
    mount(holder, h('div', { class: 'card' }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['العميل', 'الموبايل', 'الزيارات', 'آخر زيارة', 'حلاقه المفضل', 'الولاء', 'ملاحظة'].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, list.length ? list.map(({ c, s, l }) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'العميل' }, h('button', { type: 'button', class: 'linkish', 'data-fk': `c-${c.id}`, onclick: () => customerDialog(c.id) }, c.name)),
        h('td', { 'data-l': 'الموبايل', class: 'num ltr' }, fmtPhone(c.phone)),
        h('td', { 'data-l': 'الزيارات', class: 'num' }, num(s.n)),
        h('td', { 'data-l': 'آخر زيارة' }, s.last ? `${dayWord(s.last.date)}، ${s.last.lines.length ? s.last.lines.map((x) => x.name).join(' + ') : 'منتجات'}` : 'لسه'),
        h('td', { 'data-l': 'حلاقه المفضل' }, c.fav ? firstName(bName(c.fav)) : s.most ? `${firstName(bName(s.most))} (أكتر واحد)` : 'مش محدد'),
        h('td', { 'data-l': 'الولاء' }, h('span', { class: 'row-actions' }, dots(l.count, l.need), l.eligible ? badge('الجاية بنص التمن', 'acc') : null)),
        c.note ? h('td', { 'data-l': 'ملاحظة', class: 'sub' }, c.note) : h('td', { class: 'sub hide-stack' }))) : h('tr', null, h('td', { colspan: '7' }, empty(CHAIR, 'مفيش عميل بالبحث ده', 'جرّب اسم تاني أو رقم الموبايل.'))))))));
  }
  page('customers', 'العملاء', `${cnt(D().customers.length, 'عميل واحد', 'عميلين', 'عملاء', 'عميل', 'مفيش عملاء')} متسجل`,
    [h('button', { type: 'button', class: 'btn btn-primary', 'data-fk': 'act-newcust', onclick: () => customerEdit(null) }, icon(I.userPlus), 'عميل جديد')],
    h('p', { class: 'notice mb' }, h('b', null, 'نظام الولاء: '), `كل حلاقة رقم ${num(D().settings.loyaltyEvery)} بنص تمن قص الشعر (${money(Math.round(cutPrice() * int(D().settings.loyaltyPct, 0, 100) / 100))} خصم دلوقتي). الحلاقات بتتعد لوحدها من الحسابات، والخصم بيتحط أوتوماتيك في الكاشير ويتشال لو حبيت.`),
    h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', placeholder: 'دوّر بالاسم أو الموبايل أو الملاحظة', 'aria-label': 'بحث في العملاء', value: ui.custQ, maxlength: '40', 'data-fk': 'cust-q', oninput: debounce((e) => { ui.custQ = e.target.value; paint(); }) }))), holder);
  paint();
}
function customerDialog(id) {
  const c = cust(id);
  if (!c) return;
  const s = custStats(c);
  const l = loyaltyOf(c.id);
  const hist = D().sales.filter((x) => x.cust === c.id).sort((a, b) => b.at - a.at);
  const next = D().visits.filter((v) => v.cust === c.id && (v.status === 'booked' || v.status === 'pending') && v.date >= today()).sort(byWhen);
  openDialog({ title: c.name, size: 'lg', body: [
    h('p', { class: 'muted' }, h('span', { class: 'num ltr' }, fmtPhone(c.phone)), `، عميل من ${fmtDate(c.since, { year: true })}`),
    c.note ? h('p', { class: 'notice mt' }, h('b', null, 'ملاحظة للحلاق: '), c.note) : null,
    h('div', { class: 'stats mt' },
      stat(I.chair, 'الزيارات', num(s.n)), stat(I.money, 'دفع لحد دلوقتي', money(s.spent)),
      stat(I.scissors, 'حلاقه المفضل', c.fav ? firstName(bName(c.fav)) : 'مش محدد', s.most ? `أكتر واحد قعد عنده: ${firstName(bName(s.most))}` : null),
      stat(I.stamp, 'الولاء', `${num(Math.min(l.count, l.need))} من ${num(l.need)}`, l.eligible ? 'الحلاقة الجاية بنص التمن' : `فاضل ${pl(l.need - l.count, ['حلاقة', 'حلاقتين', 'حلاقات'])}`)),
    next.length ? h('p', { class: 'notice' }, `مواعيده الجاية: ${next.map((v) => `${whenText(v.date, v.start)} مع ${firstName(bName(v.barber))}`).join('، ')}`) : null,
    h('h3', { style: { fontSize: '15px', margin: '14px 0 6px' } }, 'الزيارات'),
    hist.length ? h('ul', { class: 'list glass2' }, hist.slice(0, 15).map((x) => h('li', null,
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, x.lines.length ? x.lines.map((y) => y.name).join(' + ') : x.prods.map((y) => y.name).join(' + ')),
        h('div', { class: 'sub' }, `${fmtDate(x.date)}${x.barber ? `، مع ${firstName(bName(x.barber))}` : ''}${x.reward ? '، بخصم الولاء' : ''}`)),
      h('span', { class: 'num' }, money(R.saleTotals(x).total))))) : empty(null, 'لسه مفيش زيارات', null),
  ], actions: [
    { label: 'امسح العميل', kind: 'ghost', icon: I.trash, onClick: () => { setTimeout(async () => {
      if (await confirmBox('مسح العميل', `${c.name} هيتمسح من العملاء. الإيصالات القديمة هتفضل باسمه في الحسابات، ومواعيده الجاية هتفضل محجوزة باسمه.`, { ok: 'امسحه', danger: true })) {
        D().visits.forEach((v) => { if (v.cust === c.id) { v.name = c.name; v.cust = null; } });
        D().sales.forEach((x) => { if (x.cust === c.id) x.cust = null; });
        D().customers = D().customers.filter((x) => x.id !== c.id);
        save(); toast('العميل اتمسح');
      }
    }, 0); } },
    { label: 'عدّل', icon: I.edit, onClick: () => { setTimeout(() => customerEdit(c), 0); } },
    { label: 'احجزله ميعاد', kind: 'primary', icon: I.calPlus, onClick: () => { setTimeout(() => bookDialog({ cust: c.id, who: c.fav || 'any', date: today() }), 0); } },
  ] });
}
function customerEdit(c) {
  const name = field({ label: 'الاسم', name: 'name', required: true, value: c ? c.name : '', attrs: { maxlength: '60', autocomplete: 'off' } });
  const phone = field({ label: 'الموبايل', name: 'phone', type: 'tel', required: true, value: c ? c.phone : '', attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'off', placeholder: '01xxxxxxxxx' }, hint: 'رقم مصري 11 رقم يبدأ بـ 01' });
  const fav = field({ label: 'حلاقه المفضل', name: 'fav', type: 'select', value: c ? c.fav : '', options: [['', 'مش محدد'], ...D().barbers.map((b) => [b.id, b.name])] });
  const note = field({ label: 'ملاحظة للحلاق', name: 'note', type: 'textarea', rows: 2, wide: true, value: c ? c.note : '', attrs: { maxlength: '160' }, hint: 'مثلا: درجة 2 على الجناب، أو بشرته حساسة' });
  const form = h('form', { class: 'form cols', id: 'cef', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const nm = cleanText(name.input.value).trim().slice(0, 60);
    const ph = R.normPhone(phone.input.value);
    const dup = ph && D().customers.find((x) => x.phone === ph && (!c || x.id !== c.id));
    setError(name, !hasLetters(nm) ? 'اكتب الاسم' : '');
    setError(phone, !ph ? 'اكتب رقم موبايل مصري صح، 11 رقم يبدأ بـ 01' : dup ? `الرقم ده متسجل باسم ${dup.name}` : '');
    if (!hasLetters(nm) || !ph || dup) { (!hasLetters(nm) ? name : phone).input.focus(); return; }
    const f = barber(fav.input.value) ? fav.input.value : '';
    const nt = cleanText(note.input.value).trim().slice(0, 160);
    if (c) { const cur = cust(c.id); if (!cur) { dlg.close('x'); return; } Object.assign(cur, { name: nm, phone: ph, fav: f, note: nt }); }
    else D().customers.push({ id: uid('c'), name: nm, phone: ph, fav: f, note: nt, since: today() });
    save(); dlg.close('ok'); toast(c ? 'البيانات اتعدلت' : 'العميل اتضاف');
  } }, name, phone, fav, note);
  const dlg = openDialog({ title: c ? `تعديل ${c.name}` : 'عميل جديد', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', submit: true, form: 'cef', close: false }] });
}

// ------------------------------------------------------------------ screen: barbers and commission
function periodRange(k) {
  const d = today();
  if (k === 'week') return [R.weekStart(d), d, 'الأسبوع ده (من السبت)'];
  if (k === 'month') return [R.monthStart(d), d, 'الشهر ده'];
  return [d, d, 'النهارده'];
}
function viewBarbers() {
  const [from, to, label] = periodRange(ui.rep);
  const rows = D().barbers.map((b) => ({ b, r: R.barberReport(D().sales, D().expenses, b.id, from, to) }));
  const tot = rows.reduce((a, { r }) => { for (const k of Object.keys(r)) a[k] = (a[k] || 0) + r[k]; return a; }, { visits: 0, services: 0, svcNet: 0, prodSub: 0, tips: 0, svcCom: 0, prodCom: 0, paidOut: 0, due: 0 });
  const td = (l, ...k) => h('td', { 'data-l': l, class: 'num' }, h('span', null, ...k));
  const report = h('section', { class: 'card mb', 'aria-labelledby': 'rep-h' },
    cardHead('rep-h', `حساب الحلاقين: ${label}`, h('span', { class: 'muted' }, from === to ? fmtDate(from) : `${fmtDate(from)} لـ ${fmtDate(to)}`)),
    h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack rep' },
      h('thead', null, h('tr', null, ['الحلاق', 'المستحق', 'زباين', 'خدمات', 'إيراد الخدمات', 'عمولة الخدمات', 'مبيعات منتجات', 'عمولة المنتجات', 'بقشيش', 'اتصرف له'].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, rows.map(({ b, r }) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'الحلاق' }, h('span', { class: 'row-actions' }, bAvatar(b), h('span', null, b.name, b.active ? null : h('span', { class: 'sub' }, ' (موقوف)')))),
        td('المستحق', h('b', { class: r.due < 0 ? 'neg' : '' }, money2(r.due))),
        td('زباين', num(r.visits)), td('خدمات', num(r.services)), td('إيراد الخدمات', money(r.svcNet)),
        td('عمولة الخدمات', money2(r.svcCom), h('span', { class: 'sub' }, ` ${num(b.svcPct)}%`)), td('مبيعات منتجات', money(r.prodSub)),
        td('عمولة المنتجات', money2(r.prodCom), h('span', { class: 'sub' }, ` ${num(b.prodPct)}%`)), td('بقشيش', money(r.tips)),
        td('اتصرف له', r.paidOut ? `- ${money2(r.paidOut)}` : money(0)))),
      h('tr', { class: 'total-row' }, h('td', { class: 't-main', 'data-l': '' }, 'الإجمالي'), td('المستحق', h('b', null, money2(tot.due))), td('زباين', num(tot.visits)), td('خدمات', num(tot.services)), td('إيراد الخدمات', money(tot.svcNet)),
        td('عمولة الخدمات', money2(tot.svcCom)), td('مبيعات منتجات', money(tot.prodSub)), td('عمولة المنتجات', money2(tot.prodCom)), td('بقشيش', money(tot.tips)), td('اتصرف له', tot.paidOut ? `- ${money2(tot.paidOut)}` : money(0)))))),
    h('p', { class: 'mini card-pad', style: { paddingTop: '10px' } }, 'العمولة على اللي الزبون دفعه فعلا في الخدمات بعد خصم الولاء وأي خصم تاني. البقشيش للحلاق كله. "اتصرف له" هو اللي اتدفع من الدرج تحت الحساب في نفس الفترة، والمستحق = العمولات + البقشيش ناقص اللي اتصرف.'));
  const cards = h('div', { class: 'cards' }, D().barbers.map((b) => {
    const s = chairState(b);
    return h('article', { class: 'card pcard', 'aria-label': b.name },
      h('div', { class: 'row' }, bAvatar(b, 'av-lg'), h('div', { class: 'grow' }, h('h3', { style: { fontSize: '16px' } }, b.name), h('div', { class: 'sub' }, b.note || '')),
        b.active ? badge({ busy: 'مع زبون', free: 'فاضي', break: 'بريك', later: 'لسه مجاش', gone: 'خلص شيفته', off: 'إجازة' }[s.kind], s.kind === 'busy' ? 'acc' : s.kind === 'free' ? 'ok' : 'neutral') : badge('موقوف', 'bad')),
      h('dl', { class: 'kv' },
        h('dt', null, 'الشيفت'), h('dd', null, `${R.fmtMin(b.from)} لـ ${R.fmtMin(b.to)}`),
        h('dt', null, 'البريك'), h('dd', null, b.brk[1] ? `${R.fmtMin(b.brk[0])}، ${durText(b.brk[1])}` : 'من غير بريك'),
        h('dt', null, 'الإجازة'), h('dd', null, b.off.length ? WEEK.filter((x) => b.off.includes(x)).map((x) => WD[x]).join('، ') : 'مفيش'),
        h('dt', null, 'العمولة'), h('dd', null, `${num(b.svcPct)}% خدمات، ${num(b.prodPct)}% منتجات`),
        h('dt', null, 'الموبايل'), h('dd', { class: 'num ltr' }, fmtPhone(b.phone))),
      h('div', { class: 'row-actions' }, h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `be-${b.id}`, onclick: () => barberEdit(b) }, icon(I.edit, 'ic-sm'), 'عدّل'),
        h('a', { class: 'btn btn-sm btn-ghost', href: `#/appts/${today()}/${encodeURIComponent(b.id)}` }, 'جدوله النهارده')));
  }));
  page('barbers', 'الحلاقين والعمولات', `${num(activeBarbers().length)} حلاقين شغالين`,
    [seg('rp', [['today', 'النهارده'], ['week', 'الأسبوع ده'], ['month', 'الشهر ده']], ui.rep, (v) => { ui.rep = v; refreshKeepFocus(); }, 'الفترة'),
      h('button', { type: 'button', class: 'btn btn-primary', 'data-fk': 'act-newbarber', onclick: () => barberEdit(null) }, icon(I.plus), 'حلاق جديد')],
    report, cards);
}
const timeOpts = (from, to) => { const o = []; for (let m = from; m <= to; m += 30) o.push([String(m), `${R.fmtMin(m)}${m >= R.DAY ? ' (بعد نص الليل)' : ''}`]); return o; };
function barberEdit(b) {
  const name = field({ label: 'الاسم', name: 'name', required: true, value: b ? b.name : '', attrs: { maxlength: '40', autocomplete: 'off' } });
  const phone = field({ label: 'الموبايل', name: 'phone', type: 'tel', value: b ? b.phone : '', attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'off' } });
  const from = field({ label: 'الشيفت من', name: 'from', type: 'select', value: String(b ? b.from : 720), options: timeOpts(600, 1200) });
  const to = field({ label: 'لحد', name: 'to', type: 'select', value: String(b ? b.to : 1200), options: timeOpts(900, 1560) });
  const bs = field({ label: 'البريك الساعة', name: 'bs', type: 'select', value: String(b ? b.brk[0] : 960), options: timeOpts(660, 1500) });
  const bl = field({ label: 'مدة البريك', name: 'bl', type: 'select', value: String(b ? b.brk[1] : 30), options: [['0', 'من غير بريك'], ['15', 'ربع ساعة'], ['30', 'نص ساعة'], ['45', '45 دقيقة'], ['60', 'ساعة']] });
  const svcPct = field({ label: 'عمولة الخدمات %', name: 'sp', type: 'number', value: b ? b.svcPct : 40, attrs: { min: '0', max: '100', inputmode: 'numeric' } });
  const prodPct = field({ label: 'عمولة المنتجات %', name: 'pp', type: 'number', value: b ? b.prodPct : 10, attrs: { min: '0', max: '100', inputmode: 'numeric' } });
  const note = field({ label: 'شاطر في', name: 'note', value: b ? b.note : '', attrs: { maxlength: '60' }, wide: true });
  const offBox = h('fieldset', { class: 'wide', style: { border: '0', padding: '0', margin: '0' } }, h('legend', { class: 'kick' }, 'أيام الإجازة'),
    h('div', { class: 'days7' }, WEEK.map((x) => h('label', null, h('input', { type: 'checkbox', name: 'off', value: String(x), checked: b ? b.off.includes(x) : false }), WD[x]))));
  const active = h('input', { type: 'checkbox', checked: b ? b.active : true, id: 'b-act' });
  const form = h('form', { class: 'form cols', id: 'bef', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const nm = cleanText(name.input.value).trim().slice(0, 40);
    const ph = phone.input.value.trim() ? R.normPhone(phone.input.value) : '';
    const f = int(from.input.value, 0, 1560); const t = int(to.input.value, 0, 1560);
    const sp = Number(latinDigits(svcPct.input.value)); const pp = Number(latinDigits(prodPct.input.value));
    setError(name, !hasLetters(nm) ? 'اكتب الاسم' : '');
    setError(phone, ph === null ? 'رقم موبايل مصري 11 رقم يبدأ بـ 01' : '');
    setError(to, t - f < 120 ? 'الشيفت لازم يبقى ساعتين على الأقل' : '');
    setError(svcPct, !(Number.isInteger(sp) && sp >= 0 && sp <= 100) ? 'رقم صحيح من 0 لـ 100' : '');
    setError(prodPct, !(Number.isInteger(pp) && pp >= 0 && pp <= 100) ? 'رقم صحيح من 0 لـ 100' : '');
    if (!hasLetters(nm) || ph === null || t - f < 120 || !(Number.isInteger(sp) && sp >= 0 && sp <= 100) || !(Number.isInteger(pp) && pp >= 0 && pp <= 100)) return;
    const brk = [int(bs.input.value, 0, 1560), int(bl.input.value, 0, 60)];
    if (brk[1] && (brk[0] < f || brk[0] + brk[1] > t)) { setError(bl, 'البريك لازم يبقى جوه الشيفت'); return; }
    setError(bl, '');
    const off = [...form.querySelectorAll('input[name=off]:checked')].map((x) => int(x.value, 0, 6));
    const rec = { name: nm, phone: ph || '', from: f, to: t, brk, off, svcPct: sp, prodPct: pp, note: cleanText(note.input.value).trim().slice(0, 60), active: active.checked };
    let target;
    if (b) { target = barber(b.id); if (!target) { dlg.close('x'); return; } Object.assign(target, rec); }
    else { target = { id: uid('b'), color: COLORS[D().barbers.length % COLORS.length], ...rec }; D().barbers.push(target); }
    // Bookings already made that now fall outside the new shift stay, and get listed so the desk can move them.
    const out = D().visits.filter((v) => v.barber === target.id && (v.status === 'booked' || v.status === 'pending') && v.date >= today()).filter((v) => {
      const sh = R.shiftOn(target, v.date, hrs());
      return !sh || v.start < sh.from || v.start + v.dur > sh.to || (sh.brk && v.start < sh.brk[1] && v.start + v.dur > sh.brk[0]);
    });
    save(); dlg.close('ok');
    toast(b ? 'بيانات الحلاق اتعدلت' : 'الحلاق اتضاف');
    if (out.length) setTimeout(() => toast(`فيه ${pl(out.length, ['ميعاد', 'ميعادين', 'مواعيد'])} لـ ${nm} برا الشيفت الجديد: ${out.slice(0, 3).map((v) => whenText(v.date, v.start)).join('، ')}. انقلهم من صفحة المواعيد.`, 'warn'), 500);
  } }, name, phone, from, to, bs, bl, svcPct, prodPct, offBox, note,
  h('label', { class: 'check wide', for: 'b-act' }, active, 'شغال (لو اتشال مش هيظهر في الحجز والطابور)'),
  h('p', { class: 'mini wide' }, 'الشيفت بيتقص على ساعات المحل: لو الشيفت لحد 1 بالليل والمحل بيقفل 12، هيخلص 12.'));
  const dlg = openDialog({ title: b ? `تعديل ${b.name}` : 'حلاق جديد', size: 'lg', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', submit: true, form: 'bef', close: false }] });
}

// ------------------------------------------------------------------ screen: services, prices, products, hours
function viewServices() {
  const svcTable = h('section', { class: 'card mb', 'aria-labelledby': 'sv-h' },
    cardHead('sv-h', 'الخدمات', h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': 'act-newsvc', onclick: () => serviceEdit(null) }, icon(I.plus, 'ic-sm'), 'خدمة جديدة')),
    h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['الخدمة', 'السعر', 'المدة', 'بتتحسب حلاقة', 'الحالة', ''].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, D().services.map((s) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'الخدمة' }, s.name),
        h('td', { 'data-l': 'السعر', class: 'num' }, money(s.price)),
        h('td', { 'data-l': 'المدة' }, `${durText(s.dur)}${R.blockLen(s.dur) !== s.dur ? ` (بتحجز ${durText(R.blockLen(s.dur))})` : ''}`),
        h('td', { 'data-l': 'بتتحسب حلاقة' }, s.cut ? 'أيوه' : 'لأ'),
        h('td', { 'data-l': 'الحالة' }, s.on ? badge('متاحة', 'ok') : badge('موقوفة', 'neutral')),
        h('td', { 'data-l': '' }, h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `se-${s.k}`, 'aria-label': `عدّل ${s.name}`, onclick: () => serviceEdit(s) }, icon(I.edit, 'ic-sm'), 'عدّل'))))))),
    h('p', { class: 'mini card-pad', style: { paddingTop: '10px' } }, 'تغيير السعر بيسري على الحسابات الجديدة بس، والإيصالات القديمة بتفضل بسعرها. المواعيد بتتحجز بالربع ساعة، فخدمة 20 دقيقة بتاخد نص ساعة في الجدول.'));
  const prods = h('section', { class: 'card mb', 'aria-labelledby': 'pr-h' },
    cardHead('pr-h', 'المنتجات والمخزون', h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': 'act-newprod', onclick: () => productEdit(null) }, icon(I.plus, 'ic-sm'), 'منتج جديد')),
    h('div', { class: 'cards card-pad' }, D().products.map((p) => {
      const lvl = p.stock <= 0 ? 'out' : p.stock <= p.low ? 'low' : '';
      return h('article', { class: 'glass2 pcard', 'aria-label': p.name },
        h('div', { class: 'row' }, h('div', { class: 'grow' }, h('b', null, p.name), h('div', { class: 'sub' }, money(p.price))),
          lvl === 'out' ? badge('خلص', 'bad') : lvl === 'low' ? badge('قرب يخلص', 'warn') : badge('متوفر', 'ok')),
        h('div', null, h('div', { class: 'sumline' }, h('span', null, 'في المخزن: ', h('b', { class: 'num' }, num(p.stock))), h('span', null, 'تنبيه عند: ', h('b', { class: 'num' }, num(p.low)))),
          h('div', { class: ['stock-bar', lvl], role: 'img', 'aria-label': `${num(p.stock)} في المخزن` }, h('i', { style: { width: `${Math.min(100, (p.stock / Math.max(1, p.low * 3)) * 100)}%` } }))),
        h('div', { class: 'row-actions' }, h('button', { type: 'button', class: 'btn btn-sm btn-primary', 'data-fk': `pr-${p.k}`, onclick: () => restockDialog(p) }, icon(I.plus, 'ic-sm'), 'زوّد المخزون'),
          h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `pe-${p.k}`, onclick: () => productEdit(p) }, icon(I.edit, 'ic-sm'), 'عدّل')));
    })));
  const hoursCard = h('section', { class: 'card', 'aria-labelledby': 'hr-h' },
    cardHead('hr-h', 'ساعات المحل', h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': 'act-hours', onclick: hoursDialog }, icon(I.edit, 'ic-sm'), 'عدّل')),
    h('ul', { class: 'list' }, WEEK.map((x) => { const hr = hrs()[x]; return h('li', null, h('span', { class: 'grow' }, WD[x]), h('span', null, hr ? `${R.fmtMin(hr[0])} لـ ${R.fmtMin(hr[1])}${hr[1] > R.DAY ? ' (بعد نص الليل)' : ''}` : 'مقفول')); })));
  const loyCard = h('section', { class: 'card card-pad', 'aria-labelledby': 'ly-h' },
    h('h2', { id: 'ly-h', style: { fontSize: '16px', marginBottom: '8px' } }, 'نظام الولاء'),
    h('p', null, `كل حلاقة رقم ${num(D().settings.loyaltyEvery)} بـ ${num(D().settings.loyaltyPct)}% خصم من تمن قص الشعر.`),
    h('ul', { class: 'mini', style: { display: 'grid', gap: '4px', listStyle: 'disc', paddingInlineStart: '18px', marginTop: '8px' } },
      h('li', null, `الخدمات اللي "بتتحسب حلاقة": ${D().services.filter((s) => s.cut).map((s) => s.name).join('، ')}.`),
      h('li', null, `الخصم ${money(Math.round(cutPrice() * D().settings.loyaltyPct / 100))} على قص الشعر، أو نص تمن الخدمة لو أرخص (زي حلاقة الأطفال).`),
      h('li', null, 'بيتحط لوحده في الكاشير للعميل المتسجل، والكاشير يقدر يشيله، ووقتها بيفضل للزيارة الجاية.')));
  page('services', 'الخدمات والأسعار', 'الأسعار والمدد والمنتجات وساعات المحل', null,
    svcTable, prods, h('div', { class: 'grid g2' }, hoursCard, loyCard));
}
function serviceEdit(s) {
  const name = field({ label: 'اسم الخدمة', name: 'name', required: true, value: s ? s.name : '', attrs: { maxlength: '40' } });
  const price = field({ label: 'السعر (جنيه)', name: 'price', type: 'number', required: true, value: s ? s.price : '', attrs: { min: '10', max: '10000', inputmode: 'numeric' } });
  const dur = field({ label: 'المدة (دقيقة)', name: 'dur', type: 'number', required: true, value: s ? s.dur : 30, attrs: { min: '5', max: '240', step: '5', inputmode: 'numeric' }, hint: 'من 5 لـ 240، بمضاعفات الـ 5' });
  const cut = h('input', { type: 'checkbox', id: 'sv-cut', checked: s ? s.cut : false });
  const on = h('input', { type: 'checkbox', id: 'sv-on', checked: s ? s.on : true });
  const form = h('form', { class: 'form cols', id: 'sef', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const nm = cleanText(name.input.value).trim().slice(0, 40);
    const p = Number(latinDigits(price.input.value)); const dd = Number(latinDigits(dur.input.value));
    const pOk = Number.isInteger(p) && p >= 10 && p <= 10000; const dOk = Number.isInteger(dd) && dd >= 5 && dd <= 240 && dd % 5 === 0;
    setError(name, !hasLetters(nm) ? 'اكتب اسم الخدمة' : D().services.some((x) => x.name === nm && x !== s) ? 'فيه خدمة بنفس الاسم' : '');
    setError(price, pOk ? '' : 'سعر من 10 لـ 10,000 جنيه');
    setError(dur, dOk ? '' : 'مدة من 5 لـ 240 دقيقة، بمضاعفات الـ 5');
    if (!hasLetters(nm) || !pOk || !dOk || D().services.some((x) => x.name === nm && x !== s)) return;
    if (s) { const cur = D().services.find((x) => x.k === s.k); if (!cur) { dlg.close('x'); return; } Object.assign(cur, { name: nm, price: p, dur: dd, cut: cut.checked, on: cur.k === 'cut' ? true : on.checked }); }
    else D().services.push({ k: uid('x'), name: nm, price: p, dur: dd, cut: cut.checked, on: on.checked });
    save(); dlg.close('ok'); toast(s ? 'الخدمة اتعدلت' : 'الخدمة اتضافت');
  } }, name, price, dur,
  h('label', { class: 'check wide', for: 'sv-cut' }, cut, 'بتتحسب حلاقة في نظام الولاء'),
  s && s.k === 'cut' ? h('p', { class: 'mini wide' }, 'قص الشعر الأساسي مينفعش يتوقف، لأن خصم الولاء محسوب على سعره.') : h('label', { class: 'check wide', for: 'sv-on' }, on, 'متاحة للحجز والكاشير'),
  h('p', { class: 'mini wide' }, 'المواعيد اللي اتحجزت قبل كده بتفضل بمدتها القديمة.'));
  const dlg = openDialog({ title: s ? `تعديل ${s.name}` : 'خدمة جديدة', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', submit: true, form: 'sef', close: false }] });
}
function productEdit(p) {
  const name = field({ label: 'اسم المنتج', name: 'name', required: true, value: p ? p.name : '', attrs: { maxlength: '40' } });
  const price = field({ label: 'السعر (جنيه)', name: 'price', type: 'number', required: true, value: p ? p.price : '', attrs: { min: '1', max: '10000', inputmode: 'numeric' } });
  const stock = field({ label: 'في المخزن', name: 'stock', type: 'number', value: p ? p.stock : 0, attrs: { min: '0', max: '9999', inputmode: 'numeric' } });
  const low = field({ label: 'نبهني لما يوصل لـ', name: 'low', type: 'number', value: p ? p.low : 5, attrs: { min: '0', max: '999', inputmode: 'numeric' } });
  const form = h('form', { class: 'form cols', id: 'pef', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const nm = cleanText(name.input.value).trim().slice(0, 40);
    const pr = Number(latinDigits(price.input.value)); const sk = Number(latinDigits(stock.input.value)); const lw = Number(latinDigits(low.input.value));
    const ok = [Number.isInteger(pr) && pr >= 1 && pr <= 10000, Number.isInteger(sk) && sk >= 0 && sk <= 9999, Number.isInteger(lw) && lw >= 0 && lw <= 999];
    setError(name, !hasLetters(nm) ? 'اكتب اسم المنتج' : '');
    setError(price, ok[0] ? '' : 'سعر من 1 لـ 10,000 جنيه');
    setError(stock, ok[1] ? '' : 'رقم صحيح من 0 لـ 9,999');
    setError(low, ok[2] ? '' : 'رقم صحيح من 0 لـ 999');
    if (!hasLetters(nm) || ok.includes(false)) return;
    if (p) { const cur = prodOf(p.k); if (!cur) { dlg.close('x'); return; } Object.assign(cur, { name: nm, price: pr, stock: sk, low: lw }); }
    else D().products.push({ k: uid('p'), name: nm, price: pr, stock: sk, low: lw });
    save(); dlg.close('ok'); toast(p ? 'المنتج اتعدل' : 'المنتج اتضاف');
  } }, name, price, stock, low);
  const dlg = openDialog({ title: p ? `تعديل ${p.name}` : 'منتج جديد', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', submit: true, form: 'pef', close: false }] });
}
function restockDialog(p) {
  const q = field({ label: 'وصل كام قطعة؟', name: 'q', type: 'number', required: true, value: 6, attrs: { min: '1', max: '999', inputmode: 'numeric' } });
  const form = h('form', { class: 'form', id: 'rsf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const n = Number(latinDigits(q.input.value));
    setError(q, Number.isInteger(n) && n >= 1 && n <= 999 ? '' : 'رقم صحيح من 1 لـ 999');
    if (!(Number.isInteger(n) && n >= 1 && n <= 999)) return;
    const cur = prodOf(p.k); if (!cur) { dlg.close('x'); return; }
    cur.stock = Math.min(9999, cur.stock + n);
    save(); dlg.close('ok'); toast(`${cur.name}: بقى في المخزن ${num(cur.stock)}`);
  } }, h('p', { class: 'muted' }, `${p.name}، في المخزن دلوقتي ${num(p.stock)}.`), q);
  const dlg = openDialog({ title: 'زوّد المخزون', size: 'sm', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'ضيف', kind: 'primary', submit: true, form: 'rsf', close: false }] });
}
function hoursDialog() {
  const rows = WEEK.map((x) => {
    const hr = hrs()[x];
    const open = h('input', { type: 'checkbox', checked: !!hr, id: `ho-${x}`, 'aria-label': `${WD[x]} فاتح` });
    const a = field({ label: 'من', name: `a${x}`, type: 'select', value: String(hr ? hr[0] : 720), options: timeOpts(480, 1080) });
    const z = field({ label: 'لحد', name: `z${x}`, type: 'select', value: String(hr ? hr[1] : 1440), options: timeOpts(1080, 1560) });
    return { x, open, a, z, el: h('div', { class: 'glass2', style: { padding: '10px 12px', display: 'grid', gap: '8px' } }, h('label', { class: 'check', for: `ho-${x}` }, open, h('b', null, WD[x])), h('div', { class: 'inline-f' }, a, z)) };
  });
  const err = h('p', { class: 'err neg', 'aria-live': 'polite' });
  const form = h('form', { class: 'form', id: 'hof', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const next = [null, null, null, null, null, null, null];
    for (const r of rows) {
      if (!r.open.checked) continue;
      const a = int(r.a.input.value, 0, 1560); const z = int(r.z.input.value, 0, 1560);
      if (z - a < 120) { err.textContent = `${WD[r.x]}: لازم المحل يفتح ساعتين على الأقل`; return; }
      next[r.x] = [a, z];
    }
    if (!next.some(Boolean)) { err.textContent = 'لازم يوم واحد على الأقل يبقى فاتح'; return; }
    D().settings.hours = next;
    save(); dlg.close('ok'); toast('ساعات المحل اتعدلت، والمواعيد اللي برا الساعات الجديدة بتفضل في الجدول لحد ما تنقلها');
  } }, h('p', { class: 'mini' }, 'تقدر تقفل بعد نص الليل لحد 2 الصبح، والوقت ده بيتحسب على نفس يوم الشغل.'), rows.map((r) => r.el), err);
  const dlg = openDialog({ title: 'ساعات المحل', size: 'lg', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', submit: true, form: 'hof', close: false }] });
}

// ------------------------------------------------------------------ screen: closing the day
function viewClose(arg) {
  if (R.isIso(arg) && arg <= today()) ui.closeDate = arg;
  if (!ui.closeDate || ui.closeDate > today()) ui.closeDate = today();
  const d = ui.closeDate;
  const closed = D().closes.find((c) => c.date === d);
  const fl = closed ? closed.float : int(D().settings.float, 0, 1e6);
  const c = R.dayClose(D().sales, D().expenses, d, fl);
  const exps = D().expenses.filter((e) => e.date === d).sort((a, b) => a.at - b.at);
  const dateOpts = []; for (let i = 0; i < 31; i++) { const x = R.addDaysIso(today(), -i); dateOpts.push([x, i === 0 ? `النهارده، ${fmtDate(x)}` : `${dayWord(x)}${i > 1 ? '' : ` ${fmtDate(x)}`}`]); }
  const dateSel = h('select', { 'aria-label': 'اليوم', 'data-fk': 'close-day', onchange: (e) => { ui.closeDate = e.target.value; history.replaceState(null, '', `#/close/${e.target.value}`); refreshKeepFocus(); } },
    dateOpts.map(([v, l]) => h('option', { value: v, selected: v === d }, l)));
  const byCard = h('section', { class: 'card', 'aria-labelledby': 'by-h' }, cardHead('by-h', 'الفلوس اللي دخلت حسب طريقة الدفع'),
    h('div', { class: 'card-pad' }, h('div', { class: 'cash-big num' }, money(c.total)), h('p', { class: 'muted' }, `${pl(c.count, ['إيصال', 'إيصالين', 'إيصالات'], 'مفيش إيصالات')}، منهم ${money(c.tips)} بقشيش للحلاقين`)),
    h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('tbody', null, R.METHODS.map((k) => h('tr', null, h('td', null, PAY[k]), h('td', { class: 'num t-end' }, money(c.by[k])))),
      h('tr', { class: 'total-row' }, h('td', null, 'الإجمالي'), h('td', { class: 'num t-end' }, money(c.total)))))),
    h('p', { class: 'mini card-pad', style: { paddingTop: '8px' } }, 'الفيزا وفودافون كاش وإنستاباي مش بيدخلوا الدرج، بيتراجعوا على كشف الحساب والموبايل.'));
  const expCard = h('section', { class: 'card', 'aria-labelledby': 'ex-h' }, cardHead('ex-h', 'اتصرف من الدرج', h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': 'act-expense', onclick: () => expenseDialog(d) }, icon(I.plus, 'ic-sm'), 'مصروف')),
    exps.length ? h('ul', { class: 'list' }, exps.map((e) => h('li', null,
      h('div', { class: 'grow' }, h('div', null, e.cat, e.barber ? `: ${bName(e.barber)}` : ''), e.note ? h('div', { class: 'sub' }, e.note) : null),
      h('span', { class: 'num' }, money(e.a)),
      closed ? null : h('button', { type: 'button', class: 'icon-btn', 'aria-label': `امسح ${e.cat} ${money(e.a)}`, onclick: async () => {
        if (await confirmBox('مسح المصروف', `هيتمسح ${e.cat} بمبلغ ${money(e.a)}.`, { ok: 'امسح', danger: true })) { D().expenses = D().expenses.filter((x) => x.id !== e.id); save(); toast('المصروف اتمسح'); }
      } }, icon(I.trash))))) : empty(null, 'مفيش مصروفات من الدرج اليوم ده', null),
    h('p', { class: 'mini card-pad', style: { paddingTop: '8px' } }, `الإجمالي: ${money(c.out)}`));
  const counted = field({ label: 'الكاش اللي في الدرج فعلا (جنيه)', name: 'cnt', type: 'number', attrs: { min: '0', max: '10000000', step: '1', inputmode: 'numeric' } });
  const floatF = field({ label: 'فكة أول اليوم (جنيه)', name: 'fl', type: 'number', value: fl, attrs: { min: '0', max: '100000', step: '1', inputmode: 'numeric' } });
  const cnote = field({ label: 'ملاحظة', name: 'cn', attrs: { maxlength: '120' } });
  const live = h('div', { 'aria-live': 'polite' });
  // Amounts are whole pounds in range, or refused with a message (never rounded or capped quietly).
  const flv = () => wholeIn(floatF.input.value, 0, 100000);
  const cnv = () => wholeIn(counted.input.value, 0, 1e7);
  const exp = () => (flv() ?? 0) + c.cashIn - c.out;
  const paintLive = () => {
    const raw = counted.input.value.trim();
    setError(floatF, flv() === null ? 'الفكة رقم صحيح بالجنيه من 0 لـ 100,000' : '');
    setError(counted, raw !== '' && cnv() === null ? 'اكتب المبلغ بالجنيه، رقم صحيح من 0 لـ 10,000,000' : '');
    const e = exp();
    const diff = raw === '' || cnv() === null || flv() === null ? null : R.drawerDiff(cnv(), e);
    mount(live, h('div', { class: 'totals' },
      h('div', null, h('span', null, 'فكة أول اليوم'), h('span', { class: 'num' }, flv() === null ? 'مش مظبوطة' : money(flv()))),
      h('div', null, h('span', null, 'كاش دخل'), h('span', { class: 'num pos' }, `+ ${money(c.cashIn)}`)),
      h('div', null, h('span', null, 'اتصرف من الدرج'), h('span', { class: 'num neg' }, `- ${money(c.out)}`)),
      h('div', { class: 'grand' }, h('span', null, 'المفروض في الدرج'), h('span', { class: 'num' }, money(e))),
      diff === null ? null : h('div', null, h('span', null, 'الفرق'), h('b', { class: ['num', diff === 0 ? 'pos' : 'neg'] }, diff === 0 ? 'مظبوط' : diff > 0 ? `زيادة ${money(diff)}` : `ناقص ${money(-diff)}`))));
  };
  counted.input.addEventListener('input', paintLive);
  floatF.input.addEventListener('input', paintLive);
  const drawer = h('section', { class: 'card card-pad', 'aria-labelledby': 'dr-h' }, h('h2', { id: 'dr-h', style: { fontSize: '16px', marginBottom: '10px' } }, 'الدرج'),
    closed ? [h('div', { class: 'totals' },
      h('div', null, h('span', null, 'فكة أول اليوم'), h('span', { class: 'num' }, money(closed.float))),
      h('div', null, h('span', null, 'المفروض كان'), h('span', { class: 'num' }, money(closed.expected))),
      h('div', null, h('span', null, 'اتعد'), h('span', { class: 'num' }, money(closed.counted))),
      h('div', { class: 'grand' }, h('span', null, 'الفرق'), h('span', { class: ['num', closed.counted === closed.expected ? 'pos' : 'neg'] }, closed.counted === closed.expected ? 'مظبوط' : closed.counted > closed.expected ? `زيادة ${money(closed.counted - closed.expected)}` : `ناقص ${money(closed.expected - closed.counted)}`))),
    h('p', { class: closed.expected === c.expected ? 'notice mt' : 'notice warn mt' }, `اتقفل ${R.fmtMin(R.minOf(d, closed.at))}${closed.note ? `، ${closed.note}` : ''}.${closed.expected !== c.expected ? ` من ساعتها دخل أو اتصرف كاش، والمفروض دلوقتي ${money(c.expected)}.` : ''}`),
    h('button', { type: 'button', class: 'btn mt', 'data-fk': 'act-reopen', onclick: async () => { if (await confirmBox('افتح التقفيل تاني', 'التقفيل ده هيتلغي وتقدر تعد الدرج من الأول.', { ok: 'افتحه' })) { D().closes = D().closes.filter((x) => x.date !== d); save(); toast('التقفيل اتلغى، اعد الدرج تاني'); } } }, 'اعد الدرج تاني')]
      : h('form', { class: 'form', novalidate: true, onsubmit: async (e) => {
        e.preventDefault();
        const v = counted.input.value.trim();
        paintLive();
        if (flv() === null) { floatF.input.focus(); return; }
        if (v === '') { setError(counted, 'اكتب المبلغ اللي اتعد'); counted.input.focus(); return; }
        if (cnv() === null) { counted.input.focus(); return; }
        // Guests still in the chair or at the till would be paid after the drawer is closed.
        const open = d === today() ? todaysVisits(d).filter((x) => x.status === 'chair' || x.status === 'done').length : 0;
        if (open && !(await confirmBox('تقفل اليوم؟', `فيه ${pl(open, ['زبون', 'زبونين', 'زباين'])} لسه ${open === 1 ? 'محاسبش' : 'محاسبوش'} (على الكرسي أو عند الكاشير). لو قفلت دلوقتي، حسابهم هيدخل على يوم اتقفل.`, { ok: 'قفّل برضه' }))) return;
        if (D().closes.some((x) => x.date === d)) return;
        D().closes.push({ date: d, float: flv(), expected: exp(), counted: cnv(), note: cleanText(cnote.input.value).trim().slice(0, 120), at: now() });
        save(); toast('اليوم اتقفل');
      } }, h('div', { class: 'inline-f' }, floatF, counted), live, cnote, h('button', { type: 'submit', class: 'btn btn-primary' }, icon(I.lock), 'قفّل اليوم')));
  const hist = D().closes.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14);
  const histCard = h('section', { class: 'card', 'aria-labelledby': 'hi-h' }, cardHead('hi-h', 'آخر التقفيلات'),
    hist.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['اليوم', 'المفروض', 'اتعد', 'الفرق'].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, hist.map((x) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'اليوم' }, h('a', { href: `#/close/${x.date}` }, `${dayName(toDate(x.date))} ${fmtDate(x.date)}`)),
        h('td', { 'data-l': 'المفروض', class: 'num' }, money(x.expected)), h('td', { 'data-l': 'اتعد', class: 'num' }, money(x.counted)),
        h('td', { 'data-l': 'الفرق' }, x.counted === x.expected ? badge('مظبوط', 'ok') : badge(x.counted > x.expected ? `زيادة ${money(x.counted - x.expected)}` : `ناقص ${money(x.expected - x.counted)}`, 'warn'))))))) : empty(null, 'لسه مفيش تقفيلات', null));
  page('close', 'تقفيل اليوم', d === today() ? 'النهارده' : `${dayName(toDate(d))} ${fmtDate(d, { year: true })}`, [dateSel],
    d === today() && biz().open ? h('p', { class: 'notice mb' }, 'المحل لسه فاتح، والأرقام دي لحد دلوقتي. التقفيل بيتعمل آخر الليل بعد آخر زبون.') : null,
    h('div', { class: 'grid g-side-l mb' }, byCard, drawer), h('div', { class: 'grid g2' }, expCard, histCard));
  paintLive();
}
function expenseDialog(d) {
  const cat = field({ label: 'البند', name: 'cat', type: 'select', options: EXP_CATS });
  const who = field({ label: 'الحلاق', name: 'who', type: 'select', options: [['', 'اختار الحلاق'], ...D().barbers.map((b) => [b.id, b.name])] });
  const amt = field({ label: 'المبلغ (جنيه)', name: 'a', type: 'number', required: true, attrs: { min: '1', max: '100000', inputmode: 'numeric' } });
  const note = field({ label: 'تفاصيل', name: 'note', wide: true, attrs: { maxlength: '120' } });
  const sync = () => { who.hidden = cat.input.value !== ADVANCE; };
  cat.input.addEventListener('change', sync); sync();
  const form = h('form', { class: 'form cols', id: 'exf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const a = Number(latinDigits(amt.input.value));
    const okA = Number.isInteger(a) && a >= 1 && a <= 100000;
    const isAdv = cat.input.value === ADVANCE;
    setError(amt, okA ? '' : 'مبلغ من 1 لـ 100,000 جنيه');
    setError(who, isAdv && !barber(who.input.value) ? 'اختار الحلاق اللي استلم' : '');
    if (!okA || (isAdv && !barber(who.input.value))) return;
    if (D().closes.some((x) => x.date === d)) { toast('اليوم ده اتقفل، افتح التقفيل الأول', 'warn'); return; }
    const at = d === today() ? now() : R.tsOf(d, (R.hoursOn(d, hrs()) || [720, 1440])[1] - 30);
    D().expenses.push({ id: uid('e'), date: d, at, cat: EXP_CATS.includes(cat.input.value) ? cat.input.value : 'تانية', a, barber: isAdv ? who.input.value : null, note: cleanText(note.input.value).trim().slice(0, 120) });
    save(); dlg.close('ok'); toast('المصروف اتسجل');
  } }, cat, who, amt, note);
  const dlg = openDialog({ title: `مصروف من الدرج، ${dayWord(d)}`, body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل', kind: 'primary', submit: true, form: 'exf', close: false }] });
}

// ------------------------------------------------------------------ phones: every section
function viewMore() {
  page('more', 'كل الأقسام', BIZ, null,
    h('nav', { class: 'more-grid', 'aria-label': 'كل الأقسام' },
      [...NAV, ['client', 'صفحة الحجز اللي العميل بيشوفها', '', I.ext], ['tv', 'شاشة الطابور للتلفزيون', '', I.tv]].map(([k, l, , ic]) => h('a', { class: 'card', href: `#/${k}` }, icon(ic), h('span', null, l)))));
}

// ------------------------------------------------------------------ customer booking page
// "بنفتح كل يوم 12:00 م، ما عدا الجمعة 2:00 م" built from the hours table.
function openingText() {
  const hs = hrs();
  const starts = WEEK.filter((x) => hs[x]).map((x) => hs[x][0]);
  if (!starts.length) return '';
  const cnt = {}; for (const m of starts) cnt[m] = (cnt[m] || 0) + 1;
  const main0 = Number(Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a] || a - b)[0]);
  const ex = WEEK.filter((x) => !hs[x] || hs[x][0] !== main0).map((x) => (hs[x] ? `${WD[x]} ${R.fmtMin(hs[x][0])}` : `${WD[x]} مقفول`));
  return `بنفتح كل يوم ${R.fmtMin(main0)}${ex.length ? `، ما عدا ${ex.join(' و')}` : ''}.`;
}
function viewClient() {
  app.dataset.route = 'client';
  main = null;
  document.title = `احجز في ${BIZ} (نسخة تجريبية)`;
  const st = { sel: new Set(['cut']), who: 'any', date: null, start: null };
  const bs = activeBarbers();
  const soon = () => now() + 30 * MIN;
  const days = [];
  for (let i = 0; i < 10 && days.length < 7; i++) { const x = R.addDaysIso(today(), i); const hr = R.hoursOn(x, hrs()); if (hr && R.tsOf(x, hr[1] - 30) > soon()) days.push(x); }
  const svcBox = h('div', { class: 'opts', role: 'group', 'aria-label': 'الخدمات' });
  const whoBox = h('div', { class: 'opts', role: 'group', 'aria-label': 'الحلاق' });
  const dayBox = h('div', { class: 'daypick', role: 'group', 'aria-label': 'اليوم' });
  const timeBox = h('div', { 'aria-label': 'الساعة', role: 'group' });
  const sumBox = h('p', { class: 'sumline' });
  const timeErr = h('p', { class: 'err neg', 'aria-live': 'assertive' });
  const svcErr = h('p', { class: 'err neg', 'aria-live': 'polite' });
  const name = field({ label: 'الاسم', name: 'name', required: true, attrs: { maxlength: '60', autocomplete: 'name' } });
  const phone = field({ label: 'رقم الموبايل (واتساب)', name: 'phone', type: 'tel', required: true, attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'tel', placeholder: '01xxxxxxxxx' }, hint: 'رقم مصري 11 رقم يبدأ بـ 01' });
  const note = field({ label: 'عايز تقولنا حاجة؟', name: 'note', type: 'textarea', rows: 2, wide: true, attrs: { maxlength: '160' }, hint: 'مثلا: درجة 2 على الجناب، أو جاي مع ابني' });
  const consent = h('input', { type: 'checkbox', id: 'cons' });
  const consentErr = h('p', { class: 'err neg', 'aria-live': 'polite' });
  const dur = () => R.blockLen(durOfKeys([...st.sel]));
  const slotsFor = (d) => {
    if (!st.sel.size || !d) return [];
    const c = { visits: D().visits, hours: hrs(), nowMs: soon() };
    const from = d === today() ? Math.ceil(R.minOf(d, soon())) : 0;
    return st.who === 'any' ? R.anySlots(c, bs, d, dur(), { from }) : (barber(st.who) ? R.freeSlots(c, barber(st.who), d, dur(), { from }).map((s) => ({ start: s, barber: st.who })) : []);
  };
  function paintSvcs() {
    mount(svcBox, D().services.filter((s) => s.on).map((s) => h('button', { type: 'button', class: 'opt', 'aria-pressed': String(st.sel.has(s.k)), onclick: () => { if (st.sel.has(s.k)) st.sel.delete(s.k); else st.sel.add(s.k); svcErr.textContent = ''; st.start = null; paintSvcs(); paintTimes(); } },
      h('b', null, s.name), h('span', { class: 'num' }, `${money(s.price)}، ${durText(s.dur)}`))));
    const keys = [...st.sel];
    mount(sumBox, keys.length ? [h('span', null, 'الإجمالي: ', h('b', { class: 'num' }, money(priceOfKeys(keys)))), h('span', null, 'المدة: ', h('b', null, durText(durOfKeys(keys))))] : h('span', null, 'اختار خدمة واحدة على الأقل'));
  }
  function paintWho() {
    mount(whoBox, [['any', 'أي حلاق فاضي', 'أقرب ميعاد مع أي حد في الصالون'], ...bs.map((b) => [b.id, b.name, `${b.note || 'حلاق'}${b.off.length ? `، إجازته ${WEEK.filter((x) => b.off.includes(x)).map((x) => WD[x]).join(' و')}` : ''}`])].map(([k, l, s]) =>
      h('button', { type: 'button', class: 'opt', 'aria-pressed': String(st.who === k), onclick: () => { st.who = k; st.start = null; paintWho(); paintTimes(); } }, h('b', null, l), h('span', null, s))));
  }
  function paintDays() {
    mount(dayBox, days.length ? days.map((x) => h('button', { type: 'button', 'aria-pressed': String(st.date === x), onclick: () => { st.date = x; st.start = null; paintDays(); paintTimes(); } },
      h('span', null, x === today() ? 'النهارده' : dayName(toDate(x))), h('b', { class: 'num' }, String(R.dateOf(x).getDate())), h('span', null, fmtDate(x).split(' ')[1]))) : h('p', { class: 'muted' }, 'مفيش أيام متاحة للحجز دلوقتي.'));
  }
  function paintTimes() {
    if (!st.sel.size) { mount(timeBox, h('p', { class: 'muted' }, 'اختار الخدمة الأول عشان نوريك المواعيد اللي تكفيها.')); return; }
    const opts = slotsFor(st.date);
    if (!opts.length) {
      const alt = days.find((x) => x > st.date && slotsFor(x).length);
      mount(timeBox, h('p', { class: 'muted' }, st.who === 'any' ? 'اليوم ده اتملى للخدمات دي.' : `${bName(st.who)} مش فاضي اليوم ده للخدمات دي، جرّب "أي حلاق" أو يوم تاني.`),
        alt ? h('button', { type: 'button', class: 'btn btn-sm mt', onclick: () => { st.date = alt; paintDays(); paintTimes(); } }, `أقرب يوم فيه مكان: ${dayWord(alt)}`) : null);
      return;
    }
    const groups = [['بعد الضهر', (m) => m < 1020], ['بالليل', (m) => m >= 1020 && m < R.DAY], ['بعد نص الليل', (m) => m >= R.DAY]];
    mount(timeBox, groups.map(([l, f]) => {
      const g = opts.filter((o) => f(o.start));
      return g.length ? h('div', { class: 'tgroup' }, h('span', null, l), h('div', { class: 'times' }, g.map((o) => h('button', { type: 'button', class: 'num', 'aria-pressed': String(st.start === o.start), onclick: () => { st.start = o.start; timeErr.textContent = ''; paintTimes(); } }, R.fmtMin(o.start))))) : null;
    }));
  }
  const wrap = h('div', { class: 'client-in' });
  const head = () => h('header', { class: 'client-head' }, h('span', { class: 'brand-mark' }, svg(MARK)), h('div', null, h('span', { class: 'kick' }, `${BIZ}، ${BIZ_SUB}`), h('h1', null, 'احجز ميعادك'),
    h('p', { class: 'mini' }, `${BIZ_ADDR}، تليفون `, h('span', { class: 'ltr num' }, BIZ_PHONE))));
  const formCard = h('form', { class: 'card form', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    let bad = null;
    const nm = cleanText(name.input.value).trim().slice(0, 60);
    const ph = R.normPhone(phone.input.value);
    setError(name, !hasLetters(nm) ? 'اكتب اسمك' : ''); if (!hasLetters(nm)) bad = bad || name.input;
    setError(phone, ph ? '' : 'اكتب رقم موبايل مصري صح، 11 رقم يبدأ بـ 01'); if (!ph) bad = bad || phone.input;
    if (!st.sel.size) { svcErr.textContent = 'اختار خدمة واحدة على الأقل'; bad = bad || svcBox.querySelector('button'); }
    const opt = st.start === null ? null : slotsFor(st.date).find((o) => o.start === st.start);
    if (st.sel.size && st.start === null) { timeErr.textContent = 'اختار اليوم والساعة'; bad = bad || timeBox; }
    else if (st.sel.size && !opt) { timeErr.textContent = 'الميعاد ده اتحجز حالا، اختار ميعاد تاني'; st.start = null; paintTimes(); bad = bad || timeBox; }
    consentErr.textContent = consent.checked ? '' : 'لازم توافق عشان نقدر نكلمك بخصوص الحجز';
    if (!consent.checked) bad = bad || consent;
    if (bad) { if (bad === timeBox) timeBox.scrollIntoView({ block: 'center' }); else bad.focus(); return; }
    // The public page never looks a customer up by phone: the booking keeps the name and number that
    // were typed, and the desk links it to a customer's file (or opens one) when it confirms.
    const dd = dur();
    const code = int(D().nextCode, 1, 1e9);
    D().nextCode = code + 1;
    const userNote = cleanText(note.input.value).trim().slice(0, 160);
    D().visits.push({ id: uid('v'), kind: 'appt', src: 'online', any: st.who === 'any', pref: null, cust: null, name: nm, phone: ph, consentAt: now(), note: userNote, date: st.date, start: st.start, dur: dd, svcs: [...st.sel], barber: opt.barber, status: 'pending', created: now(), arrived: null, startedAt: null, endedAt: null, end: null, sale: null, qn: 0, code });
    save();
    mount(wrap, head(), h('section', { class: 'card done-box', role: 'status' },
      svg(MARK, 'brand-mark'),
      h('h2', { tabindex: '-1', id: 'done-h' }, 'حجزك وصل'), h('p', { class: 'ticket num' }, `رقم ${code}`),
      h('p', { class: 'muted' }, `${svcNames([...st.sel])} مع ${bName(opt.barber)}، ${whenText(st.date, st.start)}. الصالون هيكلمك على الواتساب يأكد الميعاد.`),
      h('p', { class: 'mini' }, 'دي نسخة تجريبية، فمفيش رسالة هتتبعت فعلا. الحجز ظاهر دلوقتي في صفحة المواعيد عند الصالون على إنه "حجز أونلاين مستني تأكيد".'),
      h('div', { class: 'row-actions' }, h('a', { class: 'btn', href: `#/appts/${st.date}` }, 'شوف الحجز من ناحية الصالون'), h('button', { type: 'button', class: 'btn btn-ghost', onclick: () => viewClient() }, 'احجز تاني'))));
    const dh = document.getElementById('done-h'); if (dh) dh.focus();
  } },
  h('div', null, h('h2', { class: 'step' }, '1. هتعمل إيه؟'), svcBox, svcErr, sumBox),
  h('div', null, h('h2', { class: 'step' }, '2. مع مين؟'), whoBox),
  h('div', null, h('h2', { class: 'step' }, '3. اختار اليوم والساعة'), dayBox, timeBox, timeErr),
  h('div', null, h('h2', { class: 'step' }, '4. بياناتك'), h('div', { class: 'form cols' }, name, phone, note)),
  h('div', null, h('label', { class: 'check', for: 'cons' }, consent, 'موافق إن الصالون يستخدم اسمي ورقمي عشان الحجز ده بس.'),
    h('button', { type: 'button', class: 'linkish mini', 'aria-haspopup': 'dialog', onclick: () => openDialog({ title: 'إزاي بنتعامل مع بياناتك', body: privacySections(), actions: [{ label: 'تمام، رجوع للحجز', kind: 'primary' }] }) }, 'إزاي بنتعامل مع بياناتك'), consentErr),
  h('button', { type: 'submit', class: 'btn btn-primary btn-lg' }, 'احجز الميعاد'));
  mount(wrap, head(), h('p', { class: 'notice' }, `الحجز بيتأكد على الواتساب. لو اتأخرت أكتر من 10 دقايق ممكن الميعاد يروح لحد تاني. ${openingText()}`),
    SIM ? h('p', { class: 'notice warn' }, `النسخة التجريبية شغالة على ساعة عرض (${R.fmtMin(biz().min)} ${dayWord(today())})، فالأيام والمواعيد المتاحة هنا محسوبة عليها مش على ساعتك.`) : null, formCard);
  st.date = days.find((x) => slotsFor(x).length) || days[0] || null;
  paintSvcs(); paintWho(); paintDays(); paintTimes();
  mount(app, demoBanner(store, 'دي الصفحة اللي العميل بيحجز منها. الأسماء والمواعيد وهمية، ومفيش رسايل بتتبعت.'),
    h('main', { id: 'main', class: 'client', tabindex: '-1' }, h('a', { class: 'back-sys', href: '#/appts' }, 'رجوع للنظام (شاشة الصالون)'), wrap));
}
function privacySections() {
  const sec = (t, ...p) => h('section', null, h('h2', { style: { fontSize: '17px', margin: '14px 0 6px' } }, t), p.map((x) => h('p', { class: 'muted' }, x)));
  return [
    sec('بناخد إيه', 'الاسم ورقم الموبايل، والخدمة والميعاد اللي اخترتهم، وأي ملاحظة بتكتبها.'),
    sec('ليه', 'عشان نأكد معاك الميعاد على الواتساب، والحلاق يعرف هتعمل إيه. مش بنستخدمها في إعلانات ومش بنبيعها لحد.'),
    sec('لحد إمتى', 'بنحتفظ بيها طول ما انت بتتعامل معانا، وتقدر تطلب نمسحها في أي وقت.'),
    sec('عايز نمسح بياناتك؟', `كلم الصالون على ${BIZ_PHONE} أو ابعتله على الواتساب، وهنمسحها.`),
    sec('النسخة دي', 'دي نسخة تجريبية. اللي بتكتبه هنا بيتحفظ في متصفحك بس ومش بيتبعت لأي حد.'),
  ];
}
function viewPrivacy() {
  app.dataset.route = 'privacy';
  main = null;
  document.title = `بياناتك مع ${BIZ} (نسخة تجريبية)`;
  mount(app, demoBanner(store, 'ده نص تجريبي. الصالون الحقيقي بيكتب بياناته وطريقة التواصل معاه هنا.'),
    h('main', { id: 'main', class: 'client', tabindex: '-1' }, h('div', { class: 'client-in' },
      h('a', { class: 'back-sys', href: '#/client' }, 'رجوع لصفحة الحجز'),
      h('article', { class: 'card' }, h('h1', { style: { fontSize: '24px' } }, 'إزاي بنتعامل مع بياناتك'), privacySections()))));
}

// ------------------------------------------------------------------ boot
const router = createRouter({
  today: viewToday, appts: viewAppts, queue: viewQueue, pos: viewPos, checkout: viewCheckout, customers: viewCustomers, barbers: viewBarbers,
  services: viewServices, close: viewClose, more: viewMore, client: viewClient, privacy: viewPrivacy, tv: viewTv,
}, 'today', STORE_KEY);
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
const NO_AUTO = ['client', 'privacy', 'checkout'];
store.onChange(() => {
  if (document.querySelector('dialog.dlg[open]')) return;
  const r = router.current && router.current.name;
  if (NO_AUTO.includes(r)) return;
  refreshKeepFocus();
});
document.addEventListener('close', (e) => {
  if (e.target instanceof HTMLDialogElement && e.target.returnValue !== 'nav') {
    const r = router.current && router.current.name;
    if (r && !NO_AUTO.includes(r) && !document.querySelector('dialog.dlg[open]')) setTimeout(() => { if (!document.querySelector('dialog.dlg[open]')) refreshKeepFocus(); }, 0);
  }
}, true);
// The clock moves: chairs, waits and the cash so far are redrawn every 30 seconds on the live screens,
// unless the visitor is typing or has a dialog open.
setInterval(() => {
  paintClock();
  const r = router.current && router.current.name;
  if (!['today', 'queue', 'tv', 'pos'].includes(r) || document.querySelector('dialog.dlg[open]')) return;
  const a = document.activeElement;
  if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return;
  refreshKeepFocus();
}, 30000);
router.start();
// The day grid switches between one column (phones) and all barbers when the window crosses 760 px.
if (window.matchMedia) window.matchMedia('(max-width:760px)').addEventListener('change', () => { if (router.current && router.current.name === 'appts' && !document.querySelector('dialog.dlg[open]')) refreshKeepFocus(); });
if (!store.persistent) toast('المتصفح مش سامح بالحفظ، التعديلات هتفضل لحد ما تقفل الصفحة بس.', 'warn');
// Screenshot mode for the portfolio preview images (?shot=1&y=N): no fixed bars, page scrolled to y.
if (/[?&]shot=1\b/.test(location.search)) {
  document.documentElement.classList.add('shot');
  const y = Number((/[?&]y=(\d{1,5})\b/.exec(location.search) || [])[1] || 0);
  setTimeout(() => { window.scrollTo(0, y); document.title = `H=${document.documentElement.scrollHeight} Y=${Math.round(window.scrollY)}`; }, 600);
}
