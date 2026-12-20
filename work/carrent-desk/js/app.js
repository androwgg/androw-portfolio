import {
  $, h, mount, svg, icon, num, money, fmtDate, fmtTime, toDate, iso, addDays, today, dayName,
  latinDigits, normPhone, fmtPhone, matches, uid, sum, rng, plural, createStore, createRouter, toast, openDialog,
  confirmBox, field, setError, badge, empty, seg, demoBanner, cleanText, visibleText,
} from './core.js?v=20261220z';
import { I, MARK, CARTOP, PARKED } from './art.js?v=20261220z';
import {
  MIN, HOUR, DAY, rentalDays, quote, findConflict, nextFreeStart, lateHoursFrom, hourlyLate, settle, busyMs, oilDue, dateDue, dayDiff, wallMs,
} from './rules.js?v=20261220z';

// ------------------------------------------------------------------ reference data
// Every name, phone number, plate and record here is invented for the demo.
// Lookup tables have no prototype, so a key read from storage such as "__proto__" finds nothing.
const STORE_KEY = 'masar-carrent-demo';
const VERSION = 2;
const BIZ = 'مسار لتأجير السيارات';
const BIZ_S = 'مسار';
const BIZ_SUB = 'مكتب تأجير عربيات';
const TS_MAX = 4e12;
const table = (o) => Object.freeze(Object.assign(Object.create(null), o));
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const toMin = (t) => { const m = /^(\d{2}):(\d{2})$/.exec(String(t || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
const at = (dateIso, t) => { const d = toDate(dateIso); const m = toMin(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60).getTime(); };
const isTime = (t) => { if (typeof t !== 'string') return false; const m = toMin(t); return Number.isFinite(m) && m >= 0 && m < 1440; };
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toDate(s).getTime());
const okTs = (n) => typeof n === 'number' && Number.isFinite(n) && n > 0 && n < TS_MAX;
const int = (v, lo = 0, hi = 1e7) => { const n = Math.round(Number(latinDigits(v))); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
const intOrNaN = (v) => { const s = latinDigits(String(v ?? '')).trim(); if (!/^-?\d+$/.test(s)) return NaN; return Number(s); };
const q15 = (ms) => Math.round(ms / (15 * MIN)) * 15 * MIN;
const dayStartMs = (ms) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const nextDayMs = (ms) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime(); };
const monthStart = (ms, back = 0) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth() - back, 1).getTime(); };
const isTodayMs = (ms) => iso(new Date(ms)) === today();
const fix1 = (n) => { const r = Math.round(n * 10) / 10; return Number.isInteger(r) ? num(r) : r.toFixed(1); };
// Every date a form accepts stays inside a sane window, so nothing typed can ever be refused by the
// stored-data checks on the next visit (a typo such as 2205 for 2025 is stopped at the form).
const BOOK_AHEAD = 365 * DAY; // bookings and their changes: up to a year ahead
const MAINT_BACK = 365 * DAY; const MAINT_AHEAD = 365 * DAY; const MAINT_MAX = 90 * DAY;
const MAX_RENT = 60 * DAY;
const EXP_BACK = 2 * 365 * DAY; const EXP_AHEAD = 5 * 366 * DAY; // car license and insurance expiry dates
const HAND_EARLY = 2 * HOUR; // a booked car can be handed over at most this long before its pickup time
const inWin = (ms, back, ahead, now = Date.now()) => Number.isFinite(ms) && ms >= now - back && ms <= now + ahead;
const isoIn = (deltaMs) => iso(new Date(Date.now() + deltaMs));
const dateAttrs = (back, ahead) => ({ min: isoIn(-back), max: isoIn(ahead) });
// Reasons typed by staff often end with a full stop; strip it before a sentence is added after them.
const reasonT = (s) => String(s || '').replace(/[.\u06D4\s]+$/, '');

const CATS = table({
  eco: table({ l: 'اقتصادي', dep: 5000, km: 3 }),
  sedan: table({ l: 'سيدان متوسطة', dep: 7000, km: 4 }),
  suv: table({ l: 'كروس أوفر', dep: 10000, km: 5 }),
  family: table({ l: 'عائلي 7 راكب', dep: 9000, km: 5 }),
  van: table({ l: 'ميني فان', dep: 9000, km: 6 }),
});
const CAT_KEYS = Object.keys(CATS);
const FUELS = table({ 92: 'بنزين 92', 95: 'بنزين 95', diesel: 'سولار' });
const FUEL_KEYS = ['92', '95', 'diesel'];
const EXTRAS = [['seat', 'كرسي أطفال'], ['driver2', 'سواق إضافي'], ['ins', 'تأمين شامل']];
const EXTRA_L = table(Object.fromEntries(EXTRAS));
const P_OUT = table({ office: 'يستلمها من المكتب', delivery: 'نوصّلها لعنوانه' });
const P_IN = table({ office: 'يرجّعها للمكتب', delivery: 'نستلمها من عنده' });
const PAY = ['كاش', 'فيزا', 'إنستاباي', 'فودافون كاش'];
const MTYPES = table({ oil: 'تغيير زيت وفلاتر', brakes: 'فرامل', tires: 'كاوتش', check: 'كشف دوري', body: 'سمكرة ودهان', ac: 'تكييف', license: 'تجديد الرخصة', insurance: 'تجديد التأمين', other: 'تانية' });
const AREAS = ['وسط البلد', 'حي الجامعة', 'المنطقة الجديدة', 'حي المحطة', 'الكورنيش', 'الحي السكني', 'المنطقة الصناعية'];
// Damage zones on the top view drawing: key, label, x%, y% (front of the car at the top, driver side on the left).
const ZONES = [
  ['fb', 'الصدام الأمامي', 50, 4.5], ['hood', 'الكبوت', 50, 20], ['ws', 'الزجاج الأمامي', 50, 34], ['roof', 'السقف', 50, 52],
  ['rw', 'الزجاج الخلفي', 50, 69], ['trunk', 'الشنطة', 50, 83], ['rb', 'الصدام الخلفي', 50, 96],
  ['flf', 'الرفرف الأمامي الشمال', 17, 22], ['frf', 'الرفرف الأمامي اليمين', 83, 22], ['fld', 'الباب الأمامي الشمال', 17, 43], ['frd', 'الباب الأمامي اليمين', 83, 43],
  ['rld', 'الباب الخلفي الشمال', 17, 60], ['rrd', 'الباب الخلفي اليمين', 83, 60], ['rlf', 'الرفرف الخلفي الشمال', 17, 78], ['rrf', 'الرفرف الخلفي اليمين', 83, 78],
];
const ZONE = table(Object.fromEntries(ZONES.map(([k, l, x, y], i) => [k, table({ k, l, x, y, n: i + 1 })])));

const FIRST_M = ['محمد', 'أحمد', 'محمود', 'مصطفى', 'كريم', 'عمرو', 'شريف', 'طارق', 'مينا', 'بيشوي', 'جورج', 'وائل', 'ياسر', 'حسام', 'تامر', 'أيمن', 'خالد', 'رامي', 'هاني', 'إسلام'];
const FIRST_F = ['منى', 'دينا', 'ريهام', 'سارة', 'مريم', 'هبة', 'إيمان', 'مارينا', 'ياسمين', 'نيرمين'];
const LAST = ['عبد العزيز', 'السيد', 'فهمي', 'حنا', 'إبراهيم', 'جرجس', 'منصور', 'رمضان', 'نبيل', 'شحاتة', 'لطفي', 'عزت', 'زكي', 'سليمان', 'يوسف', 'بدوي', 'عبد الملك', 'الشافعي'];

// model, category, year, color, plate letters, plate digits, daily, weekly, fuel, tank litres, seats
const CAR_SEED = [
  ['هيونداي أكسنت RB', 'eco', 2023, 'أبيض', 'ب ط ع', '4271', 1300, 7800, '92', 43, 5],
  ['هيونداي أكسنت RB', 'eco', 2022, 'فضي', 'س ن ق', '3189', 1250, 7500, '92', 43, 5],
  ['نيسان صني', 'eco', 2024, 'أبيض', 'ر ف هـ', '5602', 1300, 7800, '92', 41, 5],
  ['نيسان صني', 'eco', 2023, 'رمادي', 'م ج د', '2947', 1250, 7500, '92', 41, 5],
  ['كيا بيجاس', 'eco', 2024, 'أحمر', 'ق ل ي', '7710', 1200, 7200, '92', 45, 5],
  ['هيونداي إلنترا AD', 'sedan', 2023, 'أسود', 'ع و ص', '6138', 1600, 9600, '92', 50, 5],
  ['هيونداي إلنترا CN7', 'sedan', 2024, 'أبيض', 'ط ب ن', '1825', 1750, 10500, '95', 47, 5],
  ['كيا سيراتو', 'sedan', 2023, 'فضي', 'هـ س ر', '9364', 1600, 9600, '92', 50, 5],
  ['تويوتا كورولا', 'sedan', 2024, 'رمادي', 'د ق م', '4459', 1800, 10800, '95', 50, 5],
  ['تويوتا كورولا', 'sedan', 2022, 'أبيض', 'ل ع ج', '8203', 1650, 9900, '95', 50, 5],
  ['إم جي ZS', 'suv', 2024, 'أزرق', 'ف ص ب', '3571', 2300, 13800, '95', 48, 5],
  ['شيري تيجو 7 برو', 'suv', 2024, 'رمادي', 'ن هـ ط', '6694', 2600, 15600, '95', 51, 5],
  ['شيري تيجو 4 برو', 'suv', 2023, 'أبيض', 'ج ر و', '2018', 2200, 13200, '95', 51, 5],
  ['هيونداي توسان', 'suv', 2023, 'أسود', 'ص م ق', '7346', 3000, 18000, '95', 54, 5],
  ['ميتسوبيشي إكسباندر', 'family', 2023, 'فضي', 'ب ي ل', '5187', 2500, 15000, '92', 45, 7],
  ['هيونداي H1', 'van', 2022, 'أبيض', 'و د ف', '9032', 2800, 16800, '92', 75, 9],
];

// Keeps the rates used for a contract with the contract, so changing prices later never rewrites old contracts.
function snapQ(q, car, st) {
  return {
    days: q.days, base: q.base, mode: q.mode, weeks: q.weeks, restDays: q.restDays, lines: q.lines.map((l) => ({ k: l.k, perDay: l.perDay, days: l.days, amount: l.amount })),
    xTotal: q.xTotal, legs: q.legs, delivery: q.delivery, total: q.total, kmAllow: q.kmAllow,
    daily: car.daily, weekly: car.weekly, kmPrice: has(CATS, car.cat) ? CATS[car.cat].km : 4, hourly: hourlyLate(car.daily, st.latePct), perDay: st.kmPerDay,
    fuelP: st.fuel[car.fuel] || 0, fuelFee: st.fuelFee, tank: car.tank, xp: { seat: st.x.seat, driver2: st.x.driver2, ins: st.x.ins }, dFee: st.deliveryFee, grace: st.grace,
  };
}
const maskDigits = (s, keep = 2) => { const d = latinDigits(String(s || '')).replace(/\D/g, ''); if (d.length <= keep * 2) return d ? 'x'.repeat(d.length) : ''; return d.slice(0, keep) + 'x'.repeat(d.length - keep * 2) + d.slice(-keep); };

// ------------------------------------------------------------------ seed
function seed() {
  const r = rng(73);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const ri = (a, b) => a + Math.floor(r() * (b - a + 1));
  const now = Date.now();
  const settings = DEF_SETTINGS();
  const buf = settings.buffer * HOUR;
  const cars = CAR_SEED.map(([model, cat, year, color, pl, pn, daily, weekly, fuel, tank, seats], i) => ({
    id: 'v' + (i + 1), model, cat, year, color, pl, pn, daily, weekly, fuel, tank, seats, km: 0, oilKm: 0,
    licExp: iso(addDays(new Date(), ri(70, 330))), insExp: iso(addDays(new Date(), ri(45, 300))), dmg: [], note: '',
  }));
  cars[11].licExp = iso(addDays(new Date(), 12));
  cars[15].insExp = iso(addDays(new Date(), 9));
  cars[1].dmg = ['rb']; cars[4].dmg = ['frd', 'fb']; cars[12].dmg = ['trunk']; cars[15].dmg = ['rld'];
  cars[15].note = 'كراسي التالت صف بتتشال لو العميل محتاج شنط كتير.';

  const customers = [];
  const usedNames = new Set();
  for (let g = 0; customers.length < 30 && g < 600; g++) {
    const f = r() < 0.3;
    const name = `${pick(f ? FIRST_F : FIRST_M)} ${pick(LAST)}`;
    if (usedNames.has(name)) continue;
    usedNames.add(name);
    const k = customers.length;
    customers.push({
      id: 'c' + (k + 1), name, phone: '0100000' + String(3100 + k * 29), area: pick(AREAS),
      lic: `${ri(1, 9)}${ri(0, 9)}xxxx${ri(0, 9)}${ri(0, 9)}`, nid: `${pick(['29', '30'])}xxxxxxxxxx${ri(10, 99)}`,
      since: iso(addDays(new Date(), -ri(70, 600))), note: '', blocked: '', blockedAt: 0,
    });
  }
  customers[2].note = 'بيفضّل العربيات الأوتوماتيك، وبيأجر آخر كل شهر تقريبا.';
  customers[5].note = 'شغله في شركة، بيطلب الفاتورة باسم الشركة.';
  customers[7].blocked = 'رجّع العربية متأخر 3 أيام من غير ما يبلّغ، وموبايله كان مقفول.';
  customers[7].blockedAt = now - 34 * DAY;
  customers[19].blocked = 'فيه خبطة في الباب اتصلحت على حسابنا، والفرق اللي عليه ماندفعش.';
  customers[19].blockedAt = now - 12 * DAY;
  const okCust = customers.filter((c) => !c.blocked);

  // Sample records happen in office hours (08:00 to 22:00): nothing paid or handed over at 4 in the morning.
  const office = (ms) => {
    const d = new Date(ms); const hr = d.getHours();
    if (hr >= 8 && hr < 22) return ms;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate(), hr < 8 ? 8 : 21, 15 * Math.floor(d.getMinutes() / 15)).getTime();
  };
  const TIMES = ['09:00', '09:30', '10:00', '11:00', '12:00', '13:00', '14:00', '15:30', '17:00', '18:00', '19:00', '20:00'];
  const LENS = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 5, 6, 7, 7, 8, 10, 14];
  const rentals = [];
  const maint = [];
  const custBusy = new Map();
  const freeCust = (pool, s, e) => {
    const free = (c, gap) => !(custBusy.get(c.id) || []).some(([a, b]) => s < b + gap && a < e + gap);
    let cu = pick(pool);
    for (let g = 0; g < 40 && !free(cu, DAY); g++) cu = pick(pool);
    // Random tries can all miss in a busy stretch: then take the first customer who is really free.
    if (!free(cu, DAY)) cu = pool.find((c) => free(c, DAY)) || pool.find((c) => free(c, 0)) || cu;
    custBusy.set(cu.id, [...(custBusy.get(cu.id) || []), [s, e]]);
    return cu;
  };
  const mk = (car, pickMs, retMs, status, c) => {
    const cu = c || freeCust(okCust, pickMs, retMs);
    const x = { seat: r() < 0.12, driver2: r() < 0.15, ins: r() < 0.35 };
    const pOut = r() < 0.18 ? 'delivery' : 'office';
    const pIn = pOut === 'delivery' && r() < 0.7 ? 'delivery' : 'office';
    const q = quote({ pick: pickMs, ret: retMs, grace: settings.grace, daily: car.daily, weekly: car.weekly, extras: x, prices: settings.x, deliveryOut: pOut === 'delivery', deliveryIn: pIn === 'delivery', deliveryFee: settings.deliveryFee, kmPerDay: settings.kmPerDay });
    return {
      id: uid('r'), no: 0, car: car.id, cust: cu.id, status, pick: pickMs, ret: retMs, pOut, pIn,
      addr: pOut === 'delivery' || pIn === 'delivery' ? `${cu.area}، عمارة ${ri(2, 60)}، الدور ${ri(1, 9)}` : '',
      x, q: snapQ(q, car, settings), depA: CATS[car.cat].dep, dep: null, pays: [], kmOut: null, fuelOut: null, dmgOut: [], out: null, back: null,
      created: Math.min(office(pickMs - ri(2, 96) * HOUR), pickMs - 15 * MIN), note: '',
    };
  };
  const PLAN = { 0: 'late', 1: 'dueA', 2: 'dueB', 3: 'act', 4: 'act', 5: 'act', 9: 'act', 13: 'act', 6: 'pickA', 7: 'pickB', 8: 'maint', 10: 'back' };
  const busy = [0.9, 0.85, 0.8, 0.9, 0.75, 0.95, 0.85, 0.7, 0.9, 0.8, 0.85, 0.6, 0.55, 0.75, 0.7, 0.5];

  cars.forEach((car, i) => {
    const plan = PLAN[i] || 'free';
    const items = []; // [pick, ret, status, extra]
    let cs = null; let ce = null;
    if (plan === 'late') { cs = office(q15(now - (3 * DAY + ri(2, 6) * HOUR))); ce = q15(now - 5 * HOUR); items.push([cs, ce, 'active']); }
    else if (plan === 'dueA') { cs = office(q15(now - 2 * DAY - 3 * HOUR)); ce = q15(now + 90 * MIN); items.push([cs, ce, 'active']); }
    else if (plan === 'dueB') { cs = office(q15(now - 4 * DAY + 2 * HOUR)); ce = q15(now + 4 * HOUR); items.push([cs, ce, 'active']); }
    else if (plan === 'act') { cs = office(q15(now - ri(1, 5) * DAY - ri(0, 8) * HOUR)); ce = office(q15(now + ri(1, 6) * DAY + ri(1, 6) * HOUR)); items.push([cs, ce, 'active']); }
    else if (plan === 'pickA') { cs = q15(now + 2 * HOUR); ce = cs + ri(2, 4) * DAY; items.push([cs, ce, 'booked']); }
    else if (plan === 'pickB') { cs = q15(now + 5 * HOUR); ce = cs + ri(3, 7) * DAY + 2 * HOUR; items.push([cs, ce, 'booked']); }
    else if (plan === 'back') { cs = office(q15(now - 3 * DAY - 2 * HOUR)); ce = q15(now - 2 * HOUR); items.push([cs, ce, 'closed', { backAt: q15(now - 60 * MIN) }]); }
    else if (plan === 'maint') {
      cs = dayStartMs(now - DAY); ce = nextDayMs(now + DAY);
      maint.push({ id: uid('m'), car: car.id, type: 'brakes', start: cs, end: ce, cost: 2800, km: 0, note: 'تغيير تيل وطنابير قدام، والكشف على العفشة', open: true });
    }
    const gapFor = () => (r() < busy[i] ? ri(3, 26) * HOUR : ri(1, 4) * DAY);
    // History before the current block.
    let cursor = (cs !== null ? cs : now - ri(2, 30) * HOUR) - buf - gapFor();
    for (let g = 0; g < 60; g++) {
      const len = pick(LENS);
      let ret = at(iso(new Date(cursor)), pick(TIMES));
      if (ret > cursor) ret -= DAY;
      const pk = at(iso(addDays(new Date(ret), -len)), pick(TIMES));
      if (pk < now - 62 * DAY) break;
      items.push([pk, ret, r() < 0.04 ? 'cancel' : 'closed']);
      cursor = pk - buf - gapFor();
    }
    // Bookings after it.
    let fwd = (ce !== null ? ce : now + ri(3, 40) * HOUR) + buf + (r() < 0.6 ? ri(2, 20) * HOUR : ri(1, 3) * DAY);
    for (let g = 0; g < 20; g++) {
      let pk = at(iso(new Date(fwd)), pick(TIMES));
      if (pk < fwd) pk += DAY;
      if (pk > now + 14 * DAY) break;
      const ret = at(iso(addDays(new Date(pk), pick(LENS))), pick(TIMES));
      if (ret - pk < 12 * HOUR) { fwd = pk + DAY; continue; }
      items.push([pk, ret, 'booked']);
      fwd = ret + buf + (r() < busy[i] ? ri(3, 30) * HOUR : ri(2, 5) * DAY);
    }
    // A planned check-up for one car next week keeps its bookings clear of it.
    if (i === 11) {
      const ms = dayStartMs(now + 8 * DAY); const me = nextDayMs(ms);
      maint.push({ id: uid('m'), car: car.id, type: 'check', start: ms, end: me, cost: 900, km: 0, note: 'كشف 40 ألف في التوكيل', open: true });
      for (let k = items.length - 1; k >= 0; k--) if (items[k][2] === 'booked' && items[k][0] < me && ms < items[k][1] + buf) items.splice(k, 1);
    }

    items.sort((a, b) => a[0] - b[0]);
    let km = ri(18, 95) * 1000 + ri(0, 999);
    items.forEach(([pk, ret, status, extra], idx) => {
      const rr = mk(car, pk, ret, status);
      // The next contract on this car (not a cancelled one): a late return must still leave the cleaning time before it.
      const nextIt = items.slice(idx + 1).find((it) => it[2] !== 'cancel');
      if (status === 'closed' || status === 'active') {
        rr.out = pk; rr.kmOut = km; rr.fuelOut = r() < 0.85 ? 8 : ri(5, 7); rr.dmgOut = car.dmg.slice();
        rr.dep = { a: rr.depA, m: pick(['كاش', 'كاش', 'فيزا', 'إنستاباي']), at: pk };
        if (r() < 0.86) rr.pays.push({ k: 'rent', a: rr.q.total, m: pick(PAY), at: pk });
        else rr.pays.push({ k: 'rent', a: Math.round(rr.q.total / 2 / 50) * 50, m: 'كاش', at: rr.created });
      } else if (status === 'booked' && r() < 0.45) {
        rr.pays.push({ k: 'rent', a: car.daily, m: pick(PAY), at: Math.min(now - HOUR, rr.created) });
        rr.created = Math.min(now - HOUR, rr.created);
      }
      if (rr.created > now) { rr.created = office(now - ri(1, 48) * HOUR); if (rr.created > now) rr.created -= DAY; }
      if (status === 'closed') {
        const lateCase = r();
        let backAt = extra && extra.backAt ? extra.backAt : lateCase < 0.8 ? ret - ri(0, 6) * 15 * MIN : lateCase < 0.95 ? office(ret + ri(2, 9) * HOUR) : ret + ri(65, 110) * MIN;
        if (!(extra && extra.backAt)) backAt = office(backAt);
        if (nextIt && backAt > nextIt[0] - buf - 30 * MIN) { backAt = q15(nextIt[0] - buf - 30 * MIN); if (backAt < ret - 30 * MIN || office(backAt) !== backAt) backAt = ret - 30 * MIN; }
        const days = rr.q.days;
        const driven = r() < 0.15 ? rr.q.kmAllow + ri(5, 40) * 10 : days * ri(70, 230);
        const kmIn = km + driven;
        const fuelIn = r() < 0.75 ? rr.fuelOut : Math.max(0, rr.fuelOut - ri(1, 3));
        const dmg = r() < 0.06 ? [{ z: pick(ZONES)[0], note: pick(['خدش في الدهان', 'خبطة خفيفة', 'شرخ صغير']), cost: ri(6, 30) * 100 }] : [];
        const lateH = lateHoursFrom(ret, backAt, settings.grace);
        rr.back = { at: backAt, kmIn, fuelIn, lateH, dmg, s: null, refM: rr.dep.m, got: 0 };
        rr.back.s = settleOf(rr, rr.back);
        if (rr.back.s.owe > 0) { rr.pays.push({ k: 'extra', a: rr.back.s.owe, m: 'كاش', at: backAt }); rr.back.got = rr.back.s.owe; }
        km = kmIn;
      } else if (status === 'active') {
        car.km = km;
      }
      rentals.push(rr);
    });
    if (!car.km) car.km = km;
  });

  // One closed contract left a debt and is why that customer is flagged.
  const debtR = rentals.filter((x) => x.car === 'v2' && x.status === 'closed').sort((a, b) => b.pick - a.pick)[1];
  if (debtR) {
    debtR.cust = customers[19].id;
    debtR.back.dmg = [{ z: 'fld', note: 'خبطة في الباب الأمامي ومحتاج دهان', cost: 7400 }];
    debtR.pays = debtR.pays.filter((p) => p.k !== 'extra');
    debtR.back.s = settleOf(debtR, debtR.back);
    debtR.back.got = 0;
    customers[19].blockedAt = debtR.back.at + DAY;
  }
  // The customer flagged for "returned 3 days late without a word" gets a contract that really came back
  // 3 days late: an old one with room after it on that car, so the late return clashes with nothing.
  const nextOn = (x) => rentals.filter((y) => y.car === x.car && y.status !== 'cancel' && y.pick > x.pick).sort((a, b) => a.pick - b.pick)[0];
  const oldR = rentals.filter((x) => x.status === 'closed' && x !== debtR && x.ret < now - 20 * DAY && x.back.at <= x.ret)
    .sort((a, b) => a.pick - b.pick).find((x) => { const nx = nextOn(x); return !nx || nx.pick > x.ret + 3 * DAY + 9 * HOUR + buf; });
  if (oldR) {
    oldR.cust = customers[7].id;
    oldR.back.at = office(q15(oldR.ret + 3 * DAY + ri(2, 5) * HOUR));
    oldR.back.lateH = lateHoursFrom(oldR.ret, oldR.back.at, settings.grace);
    oldR.pays = oldR.pays.filter((p) => p.k !== 'extra');
    oldR.back.s = settleOf(oldR, oldR.back);
    oldR.back.got = 0;
    if (oldR.back.s.owe > 0) { oldR.pays.push({ k: 'extra', a: oldR.back.s.owe, m: 'كاش', at: oldR.back.at }); oldR.back.got = oldR.back.s.owe; }
    customers[7].blockedAt = oldR.back.at + DAY;
  } else customers[7].blocked = 'اتأخر في رجوع العربية من غير ما يبلّغ، وموبايله كان مقفول.';

  // Service history (second pass, once every contract is final): each job sits in a free gap of its car,
  // never while the car was out with a customer or inside the cleaning time around a rental.
  const busyIv = (carId) => [
    ...rentals.filter((x) => x.car === carId && x.status !== 'cancel').map((x) => [(x.out || x.pick) - buf, (x.back ? x.back.at : x.status === 'active' ? Math.max(x.ret, now) : x.ret) + buf]),
    ...maint.filter((m) => m.car === carId).map((m) => [m.start, m.end]),
  ];
  const freeSlot = (carId, daysBack, hour, len) => {
    const iv = busyIv(carId);
    for (let k = 0; k < 120; k++) {
      const off = k % 2 ? -Math.ceil(k / 2) : Math.ceil(k / 2);
      const db = daysBack + off;
      if (db < 2) continue;
      const st = dayStartMs(now - db * DAY) + hour * HOUR;
      if (!iv.some(([a, b]) => st < b && a < st + len)) return st;
    }
    return dayStartMs(now - (70 + ri(0, 15)) * DAY) + hour * HOUR; // before the oldest contract in the sample
  };
  cars.forEach((car, i) => {
    // Service history: the last oil change and a couple of other jobs.
    const target = i === 12 ? 10300 : i === 4 ? 9350 : i === 14 ? 9100 : ri(15, 85) * 100;
    const oilAt = freeSlot(car.id, ri(10, 55), 10, 4 * HOUR);
    car.oilKm = Math.max(0, car.km - target);
    maint.push({ id: uid('m'), car: car.id, type: 'oil', start: oilAt, end: oilAt + 4 * HOUR, cost: car.cat === 'eco' ? 1100 : car.cat === 'sedan' ? 1350 : 1600, km: car.oilKm, note: 'زيت 5W-30 وفلتر زيت وهوا', open: false });
    if (r() < 0.6) {
      const t = pick(['tires', 'ac', 'check', 'brakes']);
      const s = freeSlot(car.id, ri(5, 58), 11, 5 * HOUR);
      maint.push({ id: uid('m'), car: car.id, type: t, start: s, end: s + 5 * HOUR, cost: t === 'tires' ? 9600 : t === 'ac' ? 850 : t === 'brakes' ? 2200 : 700, km: Math.max(0, car.oilKm + ri(0, 2000)), note: t === 'tires' ? '4 كاوتش جداد مقاس 205/55' : '', open: false });
    }
  });

  rentals.sort((a, b) => a.pick - b.pick);
  rentals.forEach((x, k) => { x.no = 3001 + k; });
  return { settings, cars, customers, rentals, maint, nextNo: 3001 + rentals.length };
}

// The settlement for a returned car, from the rates frozen in the contract.
function settleOf(r, b) {
  return settle({
    total: r.q.total, rentPaid: sum(r.pays.filter((p) => p.k === 'rent'), (p) => p.a) - sum(r.pays.filter((p) => p.k === 'refund'), (p) => p.a),
    deposit: r.dep ? r.dep.a : 0, kmOut: r.kmOut, kmIn: b.kmIn, kmAllow: r.q.kmAllow, kmPerDay: r.q.perDay, kmPrice: r.q.kmPrice,
    lateHours: b.lateH, hourly: r.q.hourly, daily: r.q.daily, fuelOut: r.fuelOut, fuelIn: b.fuelIn, tank: r.q.tank, literPrice: r.q.fuelP, fuelFee: r.q.fuelFee,
    damages: b.dmg,
  });
}

// ------------------------------------------------------------------ stored data checks
// Each record has its own check, so a single bad record can be dropped on load (repair) instead of
// throwing away everything the visitor added.
const str = (x) => typeof x === 'string';
const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const nn = (x) => fin(x) && x >= 0;
const DEF_SETTINGS = () => ({
  buffer: 2, grace: 60, kmPerDay: 250, latePct: 15, fuelFee: 50, deliveryFee: 300,
  x: { seat: 100, driver2: 150, ins: 250 }, fuel: { 92: 21, 95: 23, diesel: 19 }, oilEvery: 10000, soonKm: 1000, soonDays: 30,
});
function settingsOk(s) {
  if (!s || typeof s !== 'object' || !s.x || typeof s.x !== 'object' || !s.fuel || typeof s.fuel !== 'object') return false;
  if (![s.buffer, s.grace, s.kmPerDay, s.latePct, s.fuelFee, s.deliveryFee, s.oilEvery, s.soonKm, s.soonDays, s.x.seat, s.x.driver2, s.x.ins].every(nn)) return false;
  if (!FUEL_KEYS.every((k) => nn(s.fuel[k]))) return false;
  return !(s.buffer > 24 || s.grace > 240 || s.kmPerDay > 5000 || s.latePct > 100);
}
function carOk(c) {
  if (!c || typeof c !== 'object' || !str(c.id) || !str(c.model) || !has(CATS, c.cat) || !has(FUELS, c.fuel) || !str(c.pl) || !str(c.pn) || !str(c.color)) return false;
  return [c.year, c.daily, c.weekly, c.km, c.oilKm, c.tank, c.seats].every(nn) && isDate(c.licExp) && isDate(c.insExp) && Array.isArray(c.dmg) && c.dmg.every((z) => has(ZONE, z)) && str(c.note);
}
function custOk(c) {
  return !!c && typeof c === 'object' && str(c.id) && str(c.name) && str(c.phone) && str(c.area) && str(c.lic) && str(c.nid) && isDate(c.since) && str(c.note) && str(c.blocked) && fin(c.blockedAt);
}
const STATUSES = ['booked', 'active', 'closed', 'cancel'];
const okQ = (q) => !!q && ['days', 'base', 'xTotal', 'legs', 'delivery', 'total', 'kmAllow', 'daily', 'weekly', 'kmPrice', 'hourly', 'perDay', 'fuelP', 'fuelFee', 'tank', 'dFee', 'grace'].every((k) => nn(q[k]))
  && Array.isArray(q.lines) && q.lines.every((l) => l && has(EXTRA_L, l.k) && nn(l.perDay) && nn(l.days) && nn(l.amount)) && !!q.xp && nn(q.xp.seat) && nn(q.xp.driver2) && nn(q.xp.ins) && str(q.mode);
function rentOk(x, carIds, custIds) {
  if (!x || typeof x !== 'object' || !str(x.id) || !nn(x.no) || !carIds.has(x.car) || !custIds.has(x.cust) || !STATUSES.includes(x.status)) return false;
  if (!okTs(x.pick) || !okTs(x.ret) || x.ret <= x.pick || !has(P_OUT, x.pOut) || !has(P_IN, x.pIn) || !str(x.addr) || !str(x.note) || !okTs(x.created)) return false;
  if (!x.x || typeof x.x !== 'object' || !okQ(x.q) || !nn(x.depA) || !Array.isArray(x.pays) || !Array.isArray(x.dmgOut) || !x.dmgOut.every((z) => has(ZONE, z))) return false;
  if (!x.pays.every((p) => p && ['rent', 'extra', 'refund'].includes(p.k) && nn(p.a) && str(p.m) && okTs(p.at))) return false;
  if (x.dep !== null && !(x.dep && nn(x.dep.a) && str(x.dep.m) && okTs(x.dep.at))) return false;
  if (x.status === 'active' || x.status === 'closed') { if (!okTs(x.out) || !nn(x.kmOut) || !nn(x.fuelOut) || x.fuelOut > 8 || !x.dep) return false; }
  if (x.status === 'closed') {
    const b = x.back;
    if (!b || !okTs(b.at) || !nn(b.kmIn) || !nn(b.fuelIn) || b.fuelIn > 8 || !nn(b.lateH) || !nn(b.got) || !str(b.refM) || !Array.isArray(b.dmg) || !b.dmg.every((z) => z && has(ZONE, z.z) && str(z.note) && nn(z.cost))) return false;
    if (b.refRent !== undefined && !nn(b.refRent)) return false;
    if (!b.s || !['charges', 'refund', 'owe', 'extra', 'applied', 'deposit', 'kmCharge', 'lateFee', 'fuelCharge', 'damageCharge', 'rentDue'].every((k) => nn(b.s[k]))) return false;
  } else if (x.back !== null) return false;
  return true;
}
const maintOk = (m, carIds) => !!m && typeof m === 'object' && str(m.id) && carIds.has(m.car) && has(MTYPES, m.type) && okTs(m.start) && okTs(m.end) && m.end >= m.start && nn(m.cost) && nn(m.km) && str(m.note) && typeof m.open === 'boolean';
function validate(d) {
  if (!['cars', 'customers', 'rentals', 'maint'].every((k) => Array.isArray(d[k]))) return false;
  if (!settingsOk(d.settings) || !nn(d.nextNo)) return false;
  if (!d.cars.every(carOk) || !d.customers.every(custOk)) return false;
  const carIds = new Set(d.cars.map((c) => c.id));
  const custIds = new Set(d.customers.map((c) => c.id));
  return d.rentals.every((x) => rentOk(x, carIds, custIds)) && d.maint.every((m) => maintOk(m, carIds));
}
// Keeps every good record and drops only the broken ones (a contract whose car or customer is gone goes too).
function repair(d) {
  if (!['cars', 'customers', 'rentals', 'maint'].every((k) => Array.isArray(d[k]))) return null;
  const out = { ...d };
  if (!settingsOk(out.settings)) out.settings = DEF_SETTINGS();
  out.cars = d.cars.filter(carOk);
  out.customers = d.customers.filter(custOk);
  const carIds = new Set(out.cars.map((c) => c.id));
  const custIds = new Set(out.customers.map((c) => c.id));
  out.rentals = d.rentals.filter((x) => rentOk(x, carIds, custIds));
  out.maint = d.maint.filter((m) => maintOk(m, carIds));
  if (!nn(out.nextNo)) out.nextNo = 3001 + out.rentals.length;
  out.nextNo = Math.max(out.nextNo, 1 + Math.max(3000, ...out.rentals.map((x) => x.no)));
  if (!out.cars.length) return null;
  return out;
}

const store = createStore(STORE_KEY, VERSION, seed, validate, { repair });
// Saves, and says whether the change is kept. A change the stored-data checks would refuse is undone by
// the store (with a message), so the caller must stop instead of carrying on as if it was saved.
const persist = () => { store.save(); return !store.rejected; };
const D = () => store.data;
const S = () => D().settings;

// ------------------------------------------------------------------ domain helpers
const GONE = { id: '', name: 'عميل محذوف', phone: '', area: '', lic: '', nid: '', blocked: '', note: '' };
const carOf = (id) => D().cars.find((c) => c.id === id);
const custOf = (id) => D().customers.find((c) => c.id === id) || GONE;
const rentOf = (id) => D().rentals.find((x) => x.id === id);
const bufMs = () => int(S().buffer, 0, 24) * HOUR;
// Car names mix Arabic and Latin trims (أكسنت RB, إلنترا AD). In right-to-left text a number written
// after a Latin word sticks to it and the parts show in the wrong order (أكسنت 2023 RB). On screen the Latin
// part goes in its own isolated left-to-right span; in plain text (tab title, labels, toasts) the word
// "موديل" sits between the name and the year, which keeps the order right without any control characters.
const LATIN_RUN = /([A-Za-z][A-Za-z0-9./+-]*(?:\s+[A-Za-z0-9][A-Za-z0-9./+-]*)*)/;
const bx = (str) => String(str ?? '').split(LATIN_RUN).filter((p) => p !== '').map((p) => (/^[A-Za-z]/.test(p) ? h('span', { class: 'lat', dir: 'ltr' }, p) : p));
const carName = (c) => (c ? `${c.model} موديل ${c.year}` : 'عربية اتشالت');
const modelEl = (c) => (c ? h('span', { class: 'cn' }, bx(c.model)) : 'عربية اتشالت');
const carEl = (c) => (c ? h('span', { class: 'cn' }, bx(c.model), ' ', h('span', { class: 'yr' }, String(c.year))) : 'عربية اتشالت');
const plateTxt = (c) => (c ? `${c.pl} ${c.pn}` : '');
const plate = (c) => (c ? h('span', { class: 'plate', title: 'النمرة' }, h('span', null, c.pl), h('span', { class: 'pd' }, c.pn)) : null);
const conNo = (x) => `عقد ${int(x.no, 0, 1e9)}`;
const paidK = (x, k) => sum(x.pays.filter((p) => p.k === k), (p) => p.a);
const rentPaid = (x) => paidK(x, 'rent') - paidK(x, 'refund');
const rentDue = (x) => Math.max(0, x.q.total - rentPaid(x));
const debtOf = (x) => (x.status === 'closed' && x.back ? Math.max(0, x.back.s.owe - paidK(x, 'extra')) : 0);
// Of the refund at return, the part that was rent paid above a shortened contract (recorded as a refund
// payment) and the part that is the deposit coming back.
const refRentOf = (x) => (x.back ? Math.max(0, Number(x.back.refRent) || 0) : 0);
const depRefundOf = (x) => (x.back ? Math.max(0, x.back.s.refund - refRentOf(x)) : 0);
const depKeptOf = (x) => (x.back ? Math.max(0, x.back.s.deposit - depRefundOf(x)) : 0);
const revenueOf = (x) => (x.status === 'active' || x.status === 'closed' ? x.q.total + (x.back ? x.back.s.extra : 0) : 0);
const isLate = (x, now = Date.now()) => x.status === 'active' && x.ret < now;
const ONE = table({ 'ساعة': 'ساعة واحدة', 'يوم': 'يوم واحد', 'عربية': 'عربية واحدة', 'عقد': 'عقد واحد', 'حجز': 'حجز واحد', 'مرة': 'مرة واحدة', 'خدش': 'خدش واحد' });
const pl = (n, forms, zero) => (Math.round(Number(n) || 0) === 1 && has(ONE, forms[0]) ? ONE[forms[0]] : plural(n, forms, zero));
const cnt = (n, one, two, many, single, zero) => { const k = Math.abs(Math.round(Number(n) || 0)); return k === 0 && zero ? zero : k === 1 ? one : k === 2 ? two : k <= 10 ? `${num(k)} ${many}` : `${num(k)} ${single}`; };
const hrsT = (n) => pl(n, ['ساعة', 'ساعتين', 'ساعات']);
const daysT = (n) => pl(n, ['يوم', 'يومين', 'أيام']);
const carsT = (n, zero) => pl(n, ['عربية', 'عربيتين', 'عربيات'], zero);
function when(ms) {
  const d = iso(new Date(ms));
  const t = fmtTime(hhmm(ms));
  const n = dayDiff(today(), d);
  if (n === 0) return `النهارده ${t}`;
  if (n === 1) return `بكرة ${t}`;
  if (n === -1) return `امبارح ${t}`;
  return `${dayName(d)} ${fmtDate(d)}، ${t}`;
}
function shortWhen(ms) { const d = iso(new Date(ms)); const n = dayDiff(today(), d); return `${n === 0 ? 'النهارده' : n === 1 ? 'بكرة' : n === -1 ? 'امبارح' : fmtDate(d)} ${fmtTime(hhmm(ms))}`; }
function dayWhen(isoD) { const n = dayDiff(today(), isoD); return n === 0 ? 'النهارده' : n === 1 ? 'بكرة' : n === -1 ? 'امبارح' : `${dayName(isoD)} ${fmtDate(isoD)}`; }
const graceT = (m) => (m % 60 === 0 ? (m ? hrsT(m / 60) : 'من غير سماح') : `${num(m)} دقيقة`);
const minsT = (n) => plural(n, ['دقيقة', 'دقيقتين', 'دقايق']);
// A length of time, never rounded up (3 days and 1 minute must not read as 3 days and 2 hours).
// exact: also the leftover minutes, for the wizard where a few minutes decide an extra day.
function spanT(ms, exact = false) {
  const m = Math.max(0, Math.floor(ms / MIN));
  if (m < 60) return m ? minsT(m) : 'أقل من دقيقة';
  const d = Math.floor(m / 1440); const hh = Math.floor((m % 1440) / 60); const mm = m % 60;
  const parts = [];
  if (d) parts.push(daysT(d));
  if (hh) parts.push(hrsT(hh));
  if (mm && (exact || !d)) parts.push(minsT(mm));
  return parts.join(' و');
}

// Maintenance blocks whole days: show them as days, not as midnight times.
function maintSpan(m, now = Date.now()) {
  const end = m.open && m.start <= now ? Math.max(m.end, now) : m.end;
  const dayish = (ms) => ms === dayStartMs(ms);
  const sTxt = dayish(m.start) ? dayWhen(iso(new Date(m.start))) : when(m.start);
  const lastDay = dayish(end) ? iso(new Date(end - 1)) : null;
  return `من ${sTxt} لحد ${lastDay ? `آخر ${dayWhen(lastDay)}` : when(end)}`;
}
function blocksFor(carId, now = Date.now()) {
  const buf = bufMs();
  const out = [];
  for (const x of D().rentals) {
    if (x.car !== carId) continue;
    if (x.status === 'booked') out.push({ id: x.id, kind: 'rent', start: x.pick, end: x.ret, r: x });
    else if (x.status === 'active') out.push({ id: x.id, kind: 'rent', start: x.out || x.pick, end: Math.max(x.ret, now), r: x });
    else if (x.status === 'closed' && x.back && x.back.at + buf > now) out.push({ id: x.id, kind: 'rent', start: x.out || x.pick, end: x.back.at, r: x });
  }
  for (const m of D().maint) if (m.car === carId && m.open) out.push({ id: m.id, kind: 'maint', start: m.start, end: m.start <= now ? Math.max(m.end, now) : m.end, m });
  return out;
}
function blockText(b, now = Date.now()) {
  if (b.kind === 'maint') return `العربية في الصيانة (${MTYPES[b.m.type] || 'صيانة'}) ${maintSpan(b.m)}.`;
  const x = b.r;
  const who = custOf(x.cust).name;
  if (x.status === 'active' && x.ret < now) return `العربية لسه برة مع ${who} (${conNo(x)}) ومتأخرة عن ميعاد رجوعها ${when(x.ret)}، فمينفعش تتحجز قبل ما ترجع.`;
  if (x.status === 'closed') return `العربية لسه راجعة ${when(x.back.at)}، ومحتاجة ${hrsT(int(S().buffer, 0, 24))} تنظيف قبل أي تسليم.`;
  return `محجوزة لـ ${who} (${conNo(x)}) من ${when(b.start)} لحد ${when(b.end)}، وبعد الرجوع لازم ${hrsT(int(S().buffer, 0, 24))} تنظيف وتجهيز.`;
}
// Can this car be rented from pick to ret? Returns {ok, msg, next}.
function checkSlot(carId, pick, ret, ignoreId) {
  const blocks = blocksFor(carId);
  const b = findConflict(blocks, pick, ret, bufMs(), ignoreId);
  if (!b) return { ok: true };
  const nx = nextFreeStart(blocks, Math.max(pick, Date.now()), ret - pick, bufMs(), ignoreId);
  return { ok: false, b, msg: blockText(b), next: nx };
}
function carState(car, now = Date.now()) {
  const act = D().rentals.find((x) => x.car === car.id && x.status === 'active');
  if (act) return act.ret < now ? { k: 'out', late: true, r: act, l: 'برة ومتأخرة', s: `متأخرة ${spanT(now - act.ret)}` } : { k: 'out', r: act, l: 'برة مع عميل', s: `ترجع ${when(act.ret)}` };
  const m = D().maint.find((x) => x.car === car.id && x.open && x.start <= now);
  if (m) return { k: 'maint', m, l: 'في الصيانة', s: maintSpan(m, now) };
  const prep = D().rentals.filter((x) => x.car === car.id && x.status === 'closed' && x.back && x.back.at + bufMs() > now).sort((a, b) => b.back.at - a.back.at)[0];
  if (prep) return { k: 'prep', l: 'بتتنضف', s: `جاهزة ${when(prep.back.at + bufMs())}` };
  const nx = D().rentals.filter((x) => x.car === car.id && x.status === 'booked' && x.pick > now).sort((a, b) => a.pick - b.pick)[0];
  return { k: 'free', l: 'متاحة', s: nx ? `محجوزة ${when(nx.pick)}` : 'مفيش حجز جاي', next: nx };
}
// An overdue car shows in the "late" red everywhere (tile, card, calendar, badges), with the word too.
const stK = (st) => (st.late ? 'late' : st.k);
const stTag = (st) => h('span', { class: `st st-${stK(st)}` }, h('span', { class: 'dot' }), st.l);
const statusBadge = (x) => (x.status === 'booked' ? badge('حجز لسه ماستلمش', 'info') : x.status === 'active' ? (isLate(x) ? badge('برة ومتأخر', 'bad') : badge('العربية معاه', 'warn')) : x.status === 'closed' ? (debtOf(x) ? badge('اتقفل وعليه فلوس', 'bad') : badge('اتقفل', 'ok')) : badge('اتلغى', 'neutral'));

function maintDue(now = Date.now()) {
  const st = S();
  const out = [];
  for (const c of D().cars) {
    const o = oilDue(c.km, c.oilKm, int(st.oilEvery, 1000, 50000), int(st.soonKm, 0, 10000));
    out.push({ car: c, k: 'oil', state: o.state, sort: o.state === 'over' ? -1e6 + o.left : o.left * 3, text: o.left <= 0 ? `غيار الزيت عدّى ميعاده بـ ${num(-o.left)} كم` : `غيار الزيت فاضله ${num(o.left)} كم`, short: o.left <= 0 ? `عدّى بـ ${num(-o.left)} كم` : `فاضل ${num(o.left)} كم` });
    for (const [k, d, l] of [['license', c.licExp, 'الرخصة'], ['insurance', c.insExp, 'التأمين']]) {
      const x = dateDue(d, today(), int(st.soonDays, 0, 365));
      out.push({ car: c, k, state: x.state, sort: x.left * 100, text: x.left < 0 ? `${l} خلصت من ${daysT(-x.left)}` : x.left === 0 ? `${l} بتخلص النهارده` : `${l} بتخلص بعد ${daysT(x.left)}`, short: x.left < 0 ? `خلصت من ${daysT(-x.left)}` : `فاضل ${daysT(x.left)}` });
    }
  }
  return out;
}
const dueTone = (s) => (s === 'over' ? 'bad' : s === 'soon' ? 'warn' : 'ok');
const dueWord = (s) => (s === 'over' ? 'متأخر' : s === 'soon' ? 'قرب' : 'تمام');

// ------------------------------------------------------------------ shell
const app = $('#app');
const NAV = [
  ['dash', 'لوحة اليوم', 'اللوحة', I.dash],
  ['fleet', 'الأسطول', 'الأسطول', I.car],
  ['cal', 'التقويم', 'التقويم', I.gantt],
  ['new', 'عقد جديد', 'عقد', I.doc],
  ['desk', 'الاستلام والتسليم', 'التسليم', I.swap],
  ['customers', 'العملاء', 'العملاء', I.people],
  ['maint', 'الصيانة', 'الصيانة', I.wrench],
  ['reports', 'التقارير', 'التقارير', I.chart],
];
const TABS = ['dash', 'cal', 'desk', 'fleet'];
let main; let topTitle; let pill; let navKey = ''; let shellLate = -1;

function shell(key) {
  navKey = key;
  const lateN = D().rentals.filter((x) => isLate(x)).length;
  shellLate = lateN;
  const navLinks = (list, tab) => list.map(([k, l, s, ic]) => h('a', { href: `#/${k}`, 'aria-current': k === key ? 'page' : null }, icon(ic), tab ? s : l,
    !tab && k === 'desk' && lateN ? h('span', { class: 'nav-n', 'aria-label': `${carsT(lateN)} متأخرة` }, num(lateN)) : null));
  const brand = (short) => h('a', { class: 'brand', href: '#/dash' }, h('span', { class: 'brand-mark' }, svg(MARK)), h('span', { class: 'brand-name' }, short ? BIZ_S : BIZ, h('span', { class: 'brand-sub' }, BIZ_SUB)));
  main = h('main', { id: 'main', class: 'content', tabindex: '-1' });
  topTitle = h('span', { class: 'top-title' });
  pill = h('span', { class: 'top-pill' });
  paintPill();
  mount(app,
    demoBanner(store, 'كل الأسماء والأرقام هنا وهمية، وأي تعديل بيتحفظ في متصفحك بس.'),
    h('div', { class: 'shell' },
      h('aside', { class: 'side', 'aria-label': 'القايمة' }, brand(),
        h('nav', { class: 'nav', 'aria-label': 'أقسام النظام' }, navLinks(NAV, false)),
        h('button', { type: 'button', class: 'btn btn-sm', onclick: settingsDialog }, icon(I.gauge, 'ic-sm'), 'الأسعار وقواعد الحجز'),
        h('div', { class: 'side-foot' }, h('span', null, 'نسخة تجريبية للعرض'), h('span', null, 'البيانات محفوظة في المتصفح ده بس'))),
      h('div', { class: 'main' },
        h('header', { class: 'topbar' }, brand(true), topTitle,
          h('div', { class: 'top-tools' }, pill, h('a', { class: 'btn btn-primary btn-sm', href: '#/new' }, icon(I.plus, 'ic-sm'), 'عقد جديد'))),
        main)),
    h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, navLinks(NAV.filter((n) => TABS.includes(n[0])), true),
      h('button', { type: 'button', onclick: moreMenu, 'aria-haspopup': 'dialog' }, icon(I.menu), 'المزيد')));
}
function paintPill() {
  if (!pill) return;
  const now = Date.now();
  const out = D().rentals.filter((x) => x.status === 'active');
  const late = out.filter((x) => x.ret < now).length;
  mount(pill, h('span', { class: 'dot', style: { color: late ? 'var(--bad-ink)' : 'var(--st-out)' } }), h('span', null, `${carsT(out.length, 'مفيش عربيات')} برة`, late ? h('span', { class: 't', style: { color: 'var(--bad-ink)' } }, `، منها ${num(late)} متأخرة`) : null));
}
setInterval(paintPill, 60000);
function moreMenu() {
  openDialog({ title: 'كل الأقسام', size: 'sm', body: h('div', { class: 'more-list' }, NAV.map(([k, l, , ic]) => h('a', { href: `#/${k}`, 'aria-current': k === navKey ? 'page' : null, onclick: () => { const d = document.querySelector('dialog.dlg[open]'); if (d) d.close('nav'); } }, icon(ic), l)),
    h('button', { type: 'button', class: 'btn', onclick: () => { const d = document.querySelector('dialog.dlg[open]'); if (d) d.close('x'); setTimeout(settingsDialog, 0); } }, icon(I.gauge, 'ic-sm'), 'الأسعار وقواعد الحجز')) });
}
// title is a string, or {t: plain text for the tab, n: () => node for the page} when it holds a car name.
function page(route, key, title, kicker, actions, ...body) {
  if (!main || !document.contains(main) || navKey !== key || shellLate !== D().rentals.filter((x) => isLate(x)).length) shell(key);
  const tt = typeof title === 'string' ? title : title.t;
  const tn = () => (typeof title === 'string' ? title : title.n());
  // Stored text can hold direction control characters; the tab title and top bar never show them.
  document.title = cleanText(`${tt} | ${BIZ} (نسخة تجريبية)`);
  mount(topTitle, tn());
  paintPill();
  mount(main, h('div', { class: 'phead' }, h('div', null, kicker ? h('span', { class: 'kicker' }, kicker) : null, h('h1', { id: 'ph' }, tn())), actions ? h('div', { class: 'actions' }, actions) : null), ...body);
}
function stat(ic, l, v, s) { return h('div', { class: 'stat' }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), l), h('div', { class: 'v' }, v), s ? h('div', { class: 's' }, s) : null); }
const cardHead = (id, title, link) => h('div', { class: 'card-head' }, h('h2', { id }, title), link || null);

// ------------------------------------------------------------------ screen: dashboard
function viewDash() {
  const now = Date.now();
  const cars = D().cars;
  const states = cars.map((c) => [c, carState(c, now)]);
  const nOut = states.filter(([, s]) => s.k === 'out').length;
  const nMaint = states.filter(([, s]) => s.k === 'maint').length;
  const nPrep = states.filter(([, s]) => s.k === 'prep').length;
  const nFree = cars.length - nOut - nMaint;
  const active = D().rentals.filter((x) => x.status === 'active');
  const late = active.filter((x) => x.ret < now).sort((a, b) => a.ret - b.ret);
  const ms = monthStart(now);
  const monthRev = sum(D().rentals.filter((x) => x.pick >= ms && x.pick <= now), revenueOf);
  const prevFrom = monthStart(now, 1);
  const prevTo = Math.min(ms, prevFrom + (now - ms));
  const prevRev = sum(D().rentals.filter((x) => x.pick >= prevFrom && x.pick < prevTo), revenueOf);
  const depHeld = sum(active, (x) => (x.dep ? x.dep.a : 0));
  const due = maintDue(now).filter((x) => x.state !== 'ok').sort((a, b) => a.sort - b.sort);

  const fleet = h('section', { class: 'card fleetnow', 'aria-labelledby': 'fl-h' },
    h('div', { class: 'split' }, h('div', null, h('span', { class: 'kick' }, 'الأسطول دلوقتي'), h('h2', { id: 'fl-h' }, `${carsT(cars.length)} في المكتب`)), h('a', { class: 'btn btn-sm btn-ghost', href: '#/cal' }, icon(I.gantt, 'ic-sm'), 'التقويم')),
    h('div', { class: 'fn-nums' },
      h('div', { class: 'fn-num' }, h('b', { class: 'st-out' }, num(nOut)), h('span', null, 'برة مع عملاء')),
      h('div', { class: 'fn-num' }, h('b', { class: 'st-free' }, num(nFree)), h('span', null, 'متاحة للتأجير'), nPrep ? h('span', { class: 'mini', style: { display: 'block' } }, `${num(nPrep)} بتتنضف`) : null),
      h('div', { class: 'fn-num' }, h('b', { class: 'st-maint' }, num(nMaint)), h('span', null, 'في الصيانة'))),
    h('div', { class: 'fn-bar', role: 'img', 'aria-label': `${num(nOut)} برة، ${num(nFree)} متاحة، ${num(nMaint)} في الصيانة` },
      [['out', nOut], ['free', nFree], ['maint', nMaint]].filter(([, n]) => n).map(([k, n]) => h('i', { style: { width: `${(n / cars.length) * 100}%`, background: `var(--st-${k})` } }))),
    h('div', { class: 'tiles' }, states.map(([c, s]) => h('a', { class: `tile t-${stK(s)}`, href: `#/car/${c.id}`, 'data-fk': `t-${c.id}` },
      h('span', { class: 'm' }, modelEl(c)), h('span', { class: 's' }, h('span', { class: `st-${stK(s)} st` }, h('span', { class: 'dot' }), s.late ? 'متأخرة' : s.l), h('span', { class: 'muted ellip' }, c.pn))))));

  const items = [];
  for (const x of D().rentals) {
    if (x.status === 'booked' && isTodayMs(x.pick)) items.push({ t: x.pick, k: 'out', x, done: false });
    if ((x.status === 'active' || x.status === 'closed') && x.out && isTodayMs(x.out)) items.push({ t: x.out, k: 'out', x, done: true });
    if (x.status === 'active' && isTodayMs(x.ret)) items.push({ t: x.ret, k: 'in', x, done: false });
    if (x.status === 'closed' && x.back && isTodayMs(x.back.at)) items.push({ t: x.back.at, k: 'in', x, done: true });
  }
  items.sort((a, b) => a.t - b.t);
  const agenda = h('section', { class: 'card', 'aria-labelledby': 'ag-h' },
    cardHead('ag-h', 'مواعيد النهارده', h('a', { href: '#/desk', class: 'btn btn-sm btn-ghost' }, 'الاستلام والتسليم')),
    items.length ? h('ul', { class: 'agenda' }, items.map((it) => {
      const c = custOf(it.x.cust); const car = carOf(it.x.car);
      const lateNow = !it.done && (it.k === 'in' ? it.t < now : it.t < now - HOUR);
      return h('li', { class: it.done ? 'done' : null }, h('span', { class: 'tm' }, fmtTime(hhmm(it.t))),
        h('span', { class: `k k-${it.k}` }, it.k === 'out' ? 'تسليم' : 'رجوع'),
        h('span', { class: 'who' }, h('b', null, c.name), h('span', null, carEl(car), `، ${plateTxt(car)}`)),
        it.done ? badge(it.k === 'out' ? 'اتسلمت' : 'رجعت', 'ok')
          : it.k === 'out' ? (it.t - now <= HAND_EARLY ? h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `ho-${it.x.id}`, onclick: () => handoutDialog(it.x) }, lateNow ? 'متأخر، سلّم' : 'سلّم')
            : h('a', { class: 'btn btn-sm btn-ghost', href: `#/contract/${it.x.id}`, title: 'التسليم بيتسجل قبل الميعاد بساعتين' }, 'العقد'))
            : h('a', { class: 'btn btn-sm', href: `#/ret/${it.x.id}` }, lateNow ? 'متأخرة، استلم' : 'استلم'));
    })) : empty(PARKED, 'مفيش تسليم ولا رجوع النهارده', 'أي عربية طالعة أو راجعة النهارده هتظهر هنا بالميعاد.'));

  const stats = h('div', { class: 'stats' },
    stat(I.money, 'إيراد الشهر لحد النهارده', money(monthRev), prevRev ? `نفس الفترة الشهر اللي فات ${money(prevRev)}` : 'من عقود الشهر ده'),
    stat(I.wallet, 'تأمينات معانا دلوقتي', money(depHeld), `من ${pl(active.length, ['عقد', 'عقدين', 'عقود'], 'مفيش عقود')} شغالة، مش إيراد`),
    stat(I.key, 'عقود شغالة', num(active.length), `${num(D().rentals.filter((x) => x.status === 'booked').length)} حجز جاي لسه ماستلمش`),
    stat(I.alert, 'متأخرين عن الرجوع', num(late.length), late.length ? `أقدمهم ${spanT(now - late[0].ret)}` : 'كله راجع في ميعاده'));

  const lateCard = h('section', { class: 'card', 'aria-labelledby': 'lt-h' },
    cardHead('lt-h', 'متأخرين عن ميعاد الرجوع'),
    late.length ? h('ul', { class: 'duelist' }, late.map((x) => {
      const c = custOf(x.cust); const car = carOf(x.car);
      return h('li', null, h('div', { class: 'grow' }, h('div', { class: 'ellip' }, h('b', null, c.name), '، ', carEl(car)),
        h('div', { class: 'sub' }, `كان المفروض ترجع ${when(x.ret)}`), c.phone ? h('div', { class: 'sub' }, 'موبايل: ', h('span', { class: 'ltr' }, fmtPhone(c.phone))) : null),
        badge(`متأخرة ${spanT(now - x.ret)}`, 'bad'), h('a', { class: 'btn btn-sm', href: `#/ret/${x.id}` }, 'استلم'));
    })) : empty(null, 'مفيش حد متأخر', 'أي عربية عدّت ميعاد رجوعها هتظهر هنا بعدد الساعات.'));

  const maintCard = h('section', { class: 'card', 'aria-labelledby': 'mt-h' },
    cardHead('mt-h', 'صيانة ومواعيد قربت', h('a', { href: '#/maint', class: 'btn btn-sm btn-ghost' }, 'الصيانة')),
    due.length ? h('ul', { class: 'duelist' }, due.slice(0, 5).map((d) => h('li', null,
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, carEl(d.car), '، ', h('span', { class: 'muted' }, d.car.pn)), h('div', { class: 'sub' }, d.text)),
      badge(dueWord(d.state), dueTone(d.state))))) : empty(null, 'مفيش حاجة مستحقة', 'الزيت كل 10,000 كم، والرخص والتأمين قبل ما يخلصوا بشهر.'));

  // Cars out on each day (at 1 PM): the last 7 days and the 7 days ahead from bookings.
  const days = [];
  for (let i = -6; i <= 7; i++) {
    const dI = iso(addDays(new Date(), i));
    const noon = at(dI, '13:00');
    const n = new Set(D().rentals.filter((x) => {
      if (x.status === 'cancel') return false;
      const s = x.out || x.pick;
      const e = x.status === 'closed' && x.back ? x.back.at : x.status === 'active' ? Math.max(x.ret, i <= 0 ? now : x.ret) : x.ret;
      return s <= noon && e > noon;
    }).map((x) => x.car)).size;
    days.push({ d: dI, v: n, fut: i > 0 });
  }
  const top = Math.max(1, cars.length);
  const revCard = h('section', { class: 'card', 'aria-labelledby': 'rv-h' },
    cardHead('rv-h', 'العربيات المتأجرة كل يوم', h('a', { href: '#/reports', class: 'btn btn-sm btn-ghost' }, 'التقارير')),
    h('div', { class: 'bars', role: 'img', 'aria-label': days.map((x) => `${dayWhen(x.d)}: ${carsT(x.v, 'ولا عربية')}${x.fut ? ' محجوزة' : ''}`).join('، ') },
      days.map((x) => h('div', { class: ['bar-col', x.d === today() && 'hi', x.fut && 'fut'], title: `${dayWhen(x.d)}: ${carsT(x.v, 'ولا عربية')} من ${num(cars.length)}` },
        h('div', { class: 'bt' }, h('b', { class: 'bv' }, num(x.v)), h('i', { style: { height: `${Math.max(x.v ? 3 : 0, (x.v / top) * 86)}%` } })), h('span', null, String(toDate(x.d).getDate()))))),
    h('p', { class: 'mini', style: { padding: '0 18px 14px' } }, `من ${carsT(cars.length)}، الساعة 1 الضهر كل يوم. الأيام الجاية من الحجوزات المتسجلة، وبتظهر بلون أفتح.`));

  page('dash', 'dash', 'لوحة اليوم', `${dayName(new Date())} ${fmtDate(new Date(), { year: true })}`,
    [h('a', { class: 'btn', href: '#/cal' }, icon(I.gantt), 'احجز من التقويم'), h('a', { class: 'btn btn-primary', href: '#/new' }, icon(I.plus), 'عقد جديد')],
    late.length ? h('p', { class: 'notice bad mb' }, `${carsT(late.length)} ${late.length === 1 ? 'عدّت' : 'عدّوا'} ميعاد الرجوع. `, h('a', { href: '#/desk' }, 'شوف مين واتصل بيه')) : null,
    h('div', { class: 'hero' }, fleet, h('div', { class: 'stack', style: { gap: '16px', alignContent: 'start' } }, agenda, lateCard)), stats,
    h('div', { class: 'grid g-side-l' }, revCard, maintCard));
}

// ------------------------------------------------------------------ screen: fleet
const ui = { fq: '', fcat: 'all', fst: 'all', calStart: null, calCat: 'all', desk: 'in', cq: '', cst: 'all', custQ: '', custF: 'all', mcar: 'all', rep: 'this' };
function viewFleet() {
  const now = Date.now();
  const list = D().cars.map((c) => [c, carState(c, now)]);
  const grid = h('div', { class: 'cars' });
  const paint = () => {
    const sh = list.filter(([c, s]) => (ui.fcat === 'all' || c.cat === ui.fcat) && (ui.fst === 'all' || s.k === ui.fst || (ui.fst === 'free' && s.k === 'prep')) && matches(ui.fq, c.model, c.pl, c.pn, c.color, CATS[c.cat].l));
    mount(grid, sh.length ? sh.map(([c, s]) => carCard(c, s)) : h('div', { class: 'card' }, empty(PARKED, 'مفيش عربيات بالشكل ده', 'غيّر البحث أو الفلتر.')));
  };
  const q = h('input', { type: 'search', value: ui.fq, placeholder: 'موديل أو نمرة أو لون', 'aria-label': 'دوّر في الأسطول', maxlength: '40', oninput: (e) => { ui.fq = cleanText(e.target.value).slice(0, 40); paint(); } });
  page('fleet', 'fleet', 'الأسطول', `${carsT(D().cars.length)}، ${num(list.filter(([, s]) => s.k === 'out').length)} برة دلوقتي`,
    [h('button', { type: 'button', class: 'btn btn-primary', onclick: () => carDialog(null) }, icon(I.plus), 'عربية جديدة')],
    h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon(I.search), q),
      seg('fst', [['all', 'الكل'], ['free', 'متاحة'], ['out', 'برة'], ['maint', 'صيانة']], ui.fst, (v) => { ui.fst = v; paint(); }, 'الحالة')),
    h('div', { class: 'toolbar' }, seg('fcat', [['all', 'كل الفئات'], ...CAT_KEYS.map((k) => [k, CATS[k].l])], ui.fcat, (v) => { ui.fcat = v; paint(); }, 'الفئة')),
    grid);
  paint();
}
function carCard(c, s) {
  return h('article', { class: 'card carc' },
    h('div', { class: 'top' }, h('span', { class: 'ico-tile' }, icon(I.car)),
      h('div', { class: 'grow' }, h('a', { class: 'cover', href: `#/car/${c.id}`, 'data-fk': `car-${c.id}` }, h('h3', null, carEl(c))), h('div', { class: 'sub row-actions', style: { gap: '8px', marginTop: '4px', alignItems: 'center' } }, plate(c), stTag(s)))),
    h('div', { class: 'facts' },
      h('span', null, 'الفئة: ', h('b', null, CATS[c.cat].l)), h('span', null, 'اللون: ', h('b', null, c.color)),
      h('span', null, 'العداد: ', h('b', { class: 'num' }, `${num(c.km)} كم`)), h('span', null, 'البنزين: ', h('b', null, FUELS[c.fuel]))),
    h('div', { class: 'rate' }, h('b', { class: 'num' }, money(c.daily)), h('span', { class: 'muted' }, 'في اليوم'), h('span', { class: 'mini', style: { marginInlineStart: 'auto' } }, `الأسبوع ${money(c.weekly)}`)),
    h('div', { class: 'mini' }, s.s));
}

function viewCar(id) {
  const c = carOf(id);
  if (!c) { page('fleet', 'fleet', 'العربية مش موجودة', null, null, h('div', { class: 'card' }, empty(PARKED, 'العربية دي مش موجودة', 'يمكن اتشالت من الأسطول.', h('a', { class: 'btn', href: '#/fleet' }, 'رجوع للأسطول')))); return; }
  const now = Date.now();
  const s = carState(c, now);
  const hist = D().rentals.filter((x) => x.car === c.id).sort((a, b) => b.pick - a.pick);
  const ms = monthStart(now);
  const iv = hist.filter((x) => x.status === 'active' || x.status === 'closed').map((x) => [x.out || x.pick, x.back ? x.back.at : x.status === 'active' ? now : x.ret]);
  const util = busyMs(iv, ms, now) / Math.max(1, now - ms);
  const rev = sum(hist.filter((x) => x.pick >= ms && x.pick <= now), revenueOf);
  const o = oilDue(c.km, c.oilKm, S().oilEvery, S().soonKm);
  const lic = dateDue(c.licExp, today(), S().soonDays);
  const ins = dateDue(c.insExp, today(), S().soonDays);
  const logs = D().maint.filter((m) => m.car === c.id).sort((a, b) => b.start - a.start);
  const kv = (l, v) => h('div', null, h('span', null, l), h('b', null, v));
  const info = h('section', { class: 'card card-pad stack', 'aria-labelledby': 'ci-h' },
    h('div', { class: 'split' }, h('h2', { id: 'ci-h' }, 'بيانات العربية'), stTag(s)),
    h('p', { class: 'muted' }, s.s),
    h('div', { class: 'kv' },
      kv('الفئة', CATS[c.cat].l), kv('اللون', c.color), kv('البنزين', `${FUELS[c.fuel]}، تانك ${num(c.tank)} لتر`), kv('عدد الركاب', num(c.seats)),
      kv('العداد', `${num(c.km)} كم`), kv('اليوم', money(c.daily)), kv('الأسبوع', money(c.weekly)), kv('التأمين اللي بيتساب', money(CATS[c.cat].dep)),
      kv('الكيلو الزيادة', money(CATS[c.cat].km)), kv('غيار الزيت الجاي', `${num(o.next)} كم`)),
    h('div', { class: 'row-actions' }, badge(o.left <= 0 ? `الزيت عدّى بـ ${num(-o.left)} كم` : `الزيت فاضله ${num(o.left)} كم`, dueTone(o.state)),
      badge(`الرخصة لحد ${fmtDate(c.licExp, { year: true })}`, dueTone(lic.state)), badge(`التأمين لحد ${fmtDate(c.insExp, { year: true })}`, dueTone(ins.state))),
    c.note ? h('p', { class: 'notice' }, h('b', null, 'ملاحظة: '), c.note) : null);
  const side = h('section', { class: 'card card-pad stack', 'aria-labelledby': 'cm-h' },
    h('h2', { id: 'cm-h' }, 'الشهر ده'),
    h('div', { class: 'kv' }, kv('الإشغال', `${num(util * 100)}%`), kv('الإيراد', money(rev)), kv('عقود', num(hist.filter((x) => x.pick >= ms && x.pick <= now && x.status !== 'cancel').length))),
    h('h3', { style: { fontSize: '15px' } }, 'خدوش موجودة على العربية'),
    c.dmg.length ? h('ul', { class: 'zlist' }, c.dmg.map((z) => h('li', null, h('span', { class: 'zn old' }, num(ZONE[z].n)), h('span', null, ZONE[z].l), h('span', { class: 'mini' }, 'موجود قبل كده')))) : h('p', { class: 'muted' }, 'مفيش خدوش متسجلة.'));
  const histTbl = h('section', { class: 'card', 'aria-labelledby': 'ch-h' },
    cardHead('ch-h', `سجل الإيجار (${pl(hist.length, ['عقد', 'عقدين', 'عقود'], 'مفيش')})`),
    hist.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['العقد', 'العميل', 'من', 'لحد', 'المدة', 'القيمة', 'الحالة'].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, hist.slice(0, 40).map((x) => h('tr', { class: 'clickable', onclick: () => { location.hash = `#/contract/${x.id}`; } },
        h('td', { class: 't-main nowrap', 'data-l': 'العقد' }, h('a', { class: 'row-link', href: `#/contract/${x.id}` }, conNo(x))),
        h('td', { 'data-l': 'العميل', class: 'nowrap' }, custOf(x.cust).name), h('td', { 'data-l': 'من', class: 'nowrap' }, shortWhen(x.out || x.pick)), h('td', { 'data-l': 'لحد', class: 'nowrap' }, shortWhen(x.back ? x.back.at : x.ret)),
        h('td', { 'data-l': 'المدة', class: 'nowrap' }, daysT(x.q.days)), h('td', { 'data-l': 'القيمة', class: 'num nowrap' }, money(x.q.total + (x.back ? x.back.s.extra : 0))), h('td', { 'data-l': 'الحالة' }, statusBadge(x))))))) : empty(PARKED, 'لسه مااتأجرتش', null));
  const logTbl = h('section', { class: 'card', 'aria-labelledby': 'cl-h' },
    cardHead('cl-h', 'سجل الصيانة', h('button', { type: 'button', class: 'btn btn-sm', onclick: () => maintDialog(c.id) }, icon(I.wrench, 'ic-sm'), 'سجّل صيانة')),
    logs.length ? h('ul', { class: 'duelist' }, logs.map((m) => h('li', null, h('div', { class: 'grow' }, h('div', null, MTYPES[m.type]), h('div', { class: 'sub' }, `${fmtDate(new Date(m.start), { year: true })}${m.km ? `، عند ${num(m.km)} كم` : ''}${m.note ? `، ${m.note}` : ''}`)),
      m.open ? badge(m.start <= now ? 'شغالة دلوقتي' : 'متسجلة جاية', m.start <= now ? 'bad' : 'info') : null, h('b', { class: 'num nowrap' }, money(m.cost))))) : empty(null, 'مفيش صيانة متسجلة', null));
  page('car', 'fleet', { t: carName(c), n: () => carEl(c) }, `${plateTxt(c)}، ${CATS[c.cat].l}`,
    [h('a', { class: 'btn', href: '#/fleet' }, icon(I.arrowR), 'الأسطول'), h('button', { type: 'button', class: 'btn', onclick: () => carDialog(c) }, icon(I.edit), 'تعديل'),
      h('a', { class: 'btn btn-primary', href: `#/new/${c.id}/${today()}` }, icon(I.plus), 'احجزها')],
    h('div', { class: 'grid g-side-l mb' }, info, side), h('div', { class: 'stack', style: { gap: '16px' } }, histTbl, logTbl));
}

function carDialog(c) {
  const isNew = !c;
  const v = c || { model: '', cat: 'eco', year: new Date().getFullYear(), color: '', pl: '', pn: '', daily: 1300, weekly: 7800, fuel: '92', tank: 45, seats: 5, km: 0, oilKm: 0, licExp: iso(addDays(new Date(), 365)), insExp: iso(addDays(new Date(), 365)), note: '' };
  const f = {
    model: field({ label: 'الموديل', name: 'model', value: v.model, required: true, attrs: { maxlength: '40' } }),
    year: field({ label: 'سنة الصنع', name: 'year', type: 'number', value: v.year, required: true, attrs: { min: '2010', max: '2027', inputmode: 'numeric' } }),
    cat: field({ label: 'الفئة', name: 'cat', type: 'select', value: v.cat, options: CAT_KEYS.map((k) => [k, CATS[k].l]) }),
    color: field({ label: 'اللون', name: 'color', value: v.color, required: true, attrs: { maxlength: '20' } }),
    pl: field({ label: 'حروف النمرة', name: 'pl', value: v.pl, required: true, attrs: { maxlength: '9' }, hint: 'حروف عربي، زي: س ط ع' }),
    pn: field({ label: 'أرقام النمرة', name: 'pn', value: v.pn, required: true, attrs: { maxlength: '4', inputmode: 'numeric' } }),
    daily: field({ label: 'سعر اليوم (ج.م)', name: 'daily', type: 'number', value: v.daily, required: true, attrs: { min: '100', max: '50000', inputmode: 'numeric' } }),
    weekly: field({ label: 'سعر الأسبوع (ج.م)', name: 'weekly', type: 'number', value: v.weekly, attrs: { min: '0', max: '300000', inputmode: 'numeric' }, hint: 'بيتطبق لو العقد 7 أيام أو أكتر وكان أرخص' }),
    fuel: field({ label: 'البنزين', name: 'fuel', type: 'select', value: v.fuel, options: FUEL_KEYS.map((k) => [k, FUELS[k]]) }),
    tank: field({ label: 'التانك (لتر)', name: 'tank', type: 'number', value: v.tank, attrs: { min: '20', max: '150', inputmode: 'numeric' } }),
    seats: field({ label: 'عدد الركاب', name: 'seats', type: 'number', value: v.seats, attrs: { min: '2', max: '15', inputmode: 'numeric' } }),
    km: field({ label: 'العداد (كم)', name: 'km', type: 'number', value: v.km, attrs: { min: '0', max: '999999', inputmode: 'numeric' } }),
    oilKm: field({ label: 'آخر غيار زيت عند (كم)', name: 'oilKm', type: 'number', value: v.oilKm, attrs: { min: '0', max: '999999', inputmode: 'numeric' } }),
    licExp: field({ label: 'الرخصة بتخلص', name: 'licExp', type: 'date', value: v.licExp, required: true, attrs: dateAttrs(EXP_BACK, EXP_AHEAD) }),
    insExp: field({ label: 'التأمين بيخلص', name: 'insExp', type: 'date', value: v.insExp, required: true, attrs: dateAttrs(EXP_BACK, EXP_AHEAD) }),
    note: field({ label: 'ملاحظة', name: 'note', type: 'textarea', value: v.note, wide: true, rows: 2, attrs: { maxlength: '200' } }),
  };
  const clearDmg = !isNew && c.dmg.length ? h('label', { class: 'check wide' }, h('input', { type: 'checkbox', name: 'clrd' }), `الخدوش القديمة اتصلحت، امسح علاماتها (${pl(c.dmg.length, ['خدش', 'خدشين', 'خدوش'])})`) : null;
  const form = h('form', { class: 'form cols', id: 'carf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    Object.values(f).forEach((x) => setError(x, ''));
    let bad = null;
    const val = (k) => cleanText(f[k].input.value).trim();
    const n = (k) => intOrNaN(f[k].input.value);
    const need = (k, ok, msg) => { if (!ok) { setError(f[k], msg); bad = bad || f[k]; } };
    need('model', visibleText(f.model.input.value).length >= 2, 'اكتب الموديل');
    need('color', visibleText(f.color.input.value).length >= 2, 'اكتب اللون');
    need('pl', /^[\u0621-\u064A\s]{1,9}$/.test(val('pl')) && val('pl').replace(/\s/g, '').length >= 1, 'حروف عربي بس');
    need('pn', /^\d{1,4}$/.test(latinDigits(val('pn'))), 'من رقم لـ 4 أرقام');
    need('year', n('year') >= 2010 && n('year') <= 2027, 'سنة بين 2010 و 2027');
    need('daily', n('daily') >= 100 && n('daily') <= 50000, 'من 100 لـ 50,000');
    need('weekly', n('weekly') >= 0 && n('weekly') <= 300000, 'من 0 لـ 300,000');
    need('tank', n('tank') >= 20 && n('tank') <= 150, 'من 20 لـ 150 لتر');
    need('seats', n('seats') >= 2 && n('seats') <= 15, 'من 2 لـ 15');
    need('km', n('km') >= 0 && n('km') <= 999999, 'رقم من 0 لـ 999,999');
    need('oilKm', n('oilKm') >= 0 && n('oilKm') <= n('km'), 'مينفعش يبقى أكبر من العداد');
    const expOk = (v) => isDate(v) && inWin(at(v, '12:00'), EXP_BACK, EXP_AHEAD);
    need('licExp', expOk(f.licExp.input.value), 'اختار تاريخ من سنتين فاتوا لحد 5 سنين جايين');
    need('insExp', expOk(f.insExp.input.value), 'اختار تاريخ من سنتين فاتوا لحد 5 سنين جايين');
    const pnv = latinDigits(val('pn'));
    if (!bad && D().cars.some((x) => x !== c && x.pl.replace(/\s/g, '') === val('pl').replace(/\s/g, '') && x.pn === pnv)) need('pn', false, 'النمرة دي متسجلة لعربية تانية');
    if (!isNew && !bad && n('km') < c.km) need('km', false, `العداد مايرجعش لورا، آخر قراءة ${num(c.km)} كم`);
    if (bad) { bad.input.focus(); return; }
    const cat = has(CATS, f.cat.input.value) ? f.cat.input.value : 'eco';
    const fuel = has(FUELS, f.fuel.input.value) ? f.fuel.input.value : '92';
    const rec = { model: visibleText(f.model.input.value).slice(0, 40), year: n('year'), cat, color: visibleText(f.color.input.value).slice(0, 20), pl: val('pl').replace(/\s+/g, ' ').slice(0, 9), pn: pnv, daily: n('daily'), weekly: n('weekly'), fuel, tank: n('tank'), seats: n('seats'), km: n('km'), oilKm: n('oilKm'), licExp: f.licExp.input.value, insExp: f.insExp.input.value, note: val('note').slice(0, 200) };
    if (isNew) { const id = uid('v'); D().cars.push({ id, ...rec, dmg: [] }); if (!persist()) { dlg.close('x'); return; } dlg.close('ok'); toast('العربية اتضافت للأسطول'); location.hash = `#/car/${id}`; return; }
    Object.assign(c, rec);
    if (clearDmg && form.elements.clrd && form.elements.clrd.checked) c.dmg = [];
    if (!persist()) { dlg.close('x'); return; } dlg.close('ok'); toast('اتحفظت بيانات العربية');
  } }, f.model, f.year, f.cat, f.color, f.pl, f.pn, f.daily, f.weekly, f.fuel, f.tank, f.seats, f.km, f.oilKm, f.licExp, f.insExp, f.note, clearDmg,
  h('p', { class: 'mini wide' }, 'تغيير الأسعار بيسري على العقود الجديدة بس، كل عقد محفوظ فيه السعر اللي اتعمل بيه.'));
  const acts = [{ label: 'رجوع', kind: 'ghost' }];
  if (!isNew) acts.unshift({ label: 'شيل من الأسطول', kind: 'ghost', icon: I.trash, close: false, onClick: () => { removeCar(c, dlg); return false; } });
  acts.push({ label: isNew ? 'ضيف العربية' : 'احفظ', kind: 'primary', submit: true, form: 'carf', close: false });
  const dlg = openDialog({ title: isNew ? 'عربية جديدة' : `تعديل ${carName(c)}`, size: 'lg', body: form, actions: acts });
}
async function removeCar(c, dlg) {
  const busyR = D().rentals.some((x) => x.car === c.id && (x.status === 'active' || x.status === 'booked'));
  if (busyR) { toast('العربية دي عليها عقد شغال أو حجز جاي، قفّلهم الأول', 'warn'); return; }
  if (D().rentals.some((x) => x.car === c.id)) { toast('العربية دي ليها سجل عقود، مينفعش تتشال عشان التقارير. عدّل بياناتها بدل كده.', 'warn'); return; }
  dlg.close('x');
  if (!await confirmBox('شيل العربية', `${carName(c)} (${plateTxt(c)}) هتتشال من الأسطول وسجل صيانتها هيتمسح.`, { ok: 'شيلها', danger: true })) return;
  D().cars = D().cars.filter((x) => x !== c);
  D().maint = D().maint.filter((m) => m.car !== c.id);
  if (!persist()) return; toast('العربية اتشالت'); location.hash = '#/fleet';
}

// ------------------------------------------------------------------ screen: calendar
const CAL_DAYS = 14;
function viewCal() {
  const now = Date.now();
  if (!ui.calStart || !isDate(ui.calStart)) ui.calStart = iso(addDays(new Date(), -1));
  const start = ui.calStart;
  const ds = [];
  for (let i = 0; i <= CAL_DAYS; i++) ds.push(toDate(iso(addDays(start, i))).getTime());
  const from = ds[0]; const to = ds[CAL_DAYS];
  const posOf = (ms) => {
    if (ms <= from) return 0;
    if (ms >= to) return CAL_DAYS;
    let i = 0;
    while (i < CAL_DAYS - 1 && ds[i + 1] <= ms) i++;
    return i + (ms - ds[i]) / (ds[i + 1] - ds[i]);
  };
  const pctOf = (p) => `${(p / CAL_DAYS) * 100}%`;
  const buf = bufMs();
  const cars = D().cars.filter((c) => ui.calCat === 'all' || c.cat === ui.calCat);
  const dayIsos = ds.slice(0, CAL_DAYS).map((ms) => iso(new Date(ms)));

  const head = [h('div', { class: 'cal-corner' }, 'العربية'),
    h('div', { class: 'cal-days', 'aria-hidden': 'true' }, dayIsos.map((d) => h('div', { class: [d === today() && 'today', toDate(d).getDay() === 5 && 'fri'] }, dayName(d), h('b', null, String(toDate(d).getDate())))))];
  const rows = cars.map((c) => {
    const st = carState(c, now);
    const track = h('div', { class: 'cal-track' });
    track.appendChild(h('div', { class: 'cal-grid' }, dayIsos.map((d) => (d < today() ? h('div', { class: ['cal-day', 'past', toDate(d).getDay() === 5 && 'fri'] }) : h('button', {
      type: 'button', class: ['cal-day', d === today() && 'today', toDate(d).getDay() === 5 && 'fri'], 'aria-label': `احجز ${carName(c)} يوم ${dayWhen(d)}`, 'data-fk': `cd-${c.id}-${d}`,
      onclick: () => { location.hash = `#/new/${c.id}/${d}`; },
    }, h('span', { 'aria-hidden': 'true' }, '+'))))));
    const bars = [];
    for (const x of D().rentals) {
      if (x.car !== c.id || x.status === 'cancel') continue;
      const s = x.out || x.pick;
      const e = x.status === 'closed' && x.back ? x.back.at : x.status === 'active' ? Math.max(x.ret, now) : x.ret;
      if (e + buf <= from || s >= to) continue;
      const lateX = isLate(x, now);
      const p1 = posOf(s); const p2 = posOf(e);
      if (p2 > p1) {
        const cu = custOf(x.cust);
        bars.push(h('button', { type: 'button', class: ['cal-bar', x.status === 'active' && 'active', lateX && 'late', x.status === 'closed' && 'closed'], style: { insetInlineStart: pctOf(p1), width: pctOf(p2 - p1) },
          title: `${conNo(x)}: ${cu.name}، ${when(s)} لحد ${when(x.status === 'closed' ? e : x.ret)}`,
          'aria-label': `${conNo(x)}، ${cu.name}، من ${when(s)} لحد ${when(x.status === 'closed' ? e : x.ret)}${lateX ? '، متأخرة' : ''}`,
          'data-fk': `cb-${x.id}`, onclick: () => { location.hash = `#/contract/${x.id}`; } }, lateX ? 'متأخرة: ' : '', cu.name));
      }
      const b1 = posOf(e); const b2 = posOf(e + buf);
      if (b2 > b1) bars.push(h('span', { class: 'cal-buf', style: { insetInlineStart: pctOf(b1), width: pctOf(b2 - b1) } }));
    }
    for (const m of D().maint) {
      if (m.car !== c.id) continue;
      const e = m.open && m.start <= now ? Math.max(m.end, now) : m.end;
      if (e <= from || m.start >= to) continue;
      const p1 = posOf(m.start); const p2 = posOf(e);
      if (p2 > p1) bars.push(h('button', { type: 'button', class: 'cal-bar maint', style: { insetInlineStart: pctOf(p1), width: pctOf(p2 - p1) }, 'aria-label': `صيانة: ${MTYPES[m.type]}، ${maintSpan(m, now)}`, title: `${MTYPES[m.type]}: ${maintSpan(m, now)}`, onclick: () => { location.hash = '#/maint'; } }, 'صيانة: ', MTYPES[m.type]));
    }
    if (now > from && now < to) bars.push(h('span', { class: 'cal-now', style: { insetInlineStart: pctOf(posOf(now)) } }));
    track.append(...bars);
    return [h('a', { class: 'cal-car', href: `#/car/${c.id}` }, h('b', null, modelEl(c)), h('span', null, h('span', { class: `dot st-${stK(st)}`, style: { background: 'currentColor' } }), h('span', { class: `st-${stK(st)}` }, st.late ? 'متأخرة' : st.l), h('span', { class: 'ltr' }, c.pn))), track];
  });
  const shift = (n) => { ui.calStart = iso(addDays(ui.calStart, n)); viewCal(); };
  const endD = dayIsos[CAL_DAYS - 1];
  page('cal', 'cal', 'التقويم', `من ${dayWhen(start)} لحد ${dayWhen(endD)}، ${carsT(cars.length)}`,
    [h('button', { type: 'button', class: 'btn', onclick: settingsDialog }, icon(I.gauge), 'قواعد الحجز'), h('a', { class: 'btn btn-primary', href: '#/new' }, icon(I.plus), 'عقد جديد')],
    h('div', { class: 'toolbar' },
      h('div', { class: 'row-actions' },
        h('button', { type: 'button', class: 'btn btn-sm', onclick: () => shift(-7), 'aria-label': 'الأسبوع اللي قبله' }, icon(I.arrowR, 'ic-sm'), 'قبل كده'),
        h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { ui.calStart = iso(addDays(new Date(), -1)); viewCal(); } }, 'الأسبوع ده'),
        h('button', { type: 'button', class: 'btn btn-sm', onclick: () => shift(7), 'aria-label': 'الأسبوع اللي بعده' }, 'بعد كده', icon(I.arrow, 'ic-sm'))),
      seg('ccat', [['all', 'كل الفئات'], ...CAT_KEYS.map((k) => [k, CATS[k].l])], ui.calCat, (v) => { ui.calCat = v; viewCal(); }, 'الفئة')),
    h('p', { class: 'mini mb' }, `دوس على أي مكان فاضي في صف العربية عشان تبدأ عقد لليوم ده. النظام مش بيقبل حجزين على نفس العربية في نفس الوقت، وبيسيب ${hrsT(int(S().buffer, 0, 24))} تنظيف بعد كل رجوع.`),
    h('section', { class: 'card', 'aria-label': 'جدول حجوزات العربيات' }, h('div', { class: 'cal-wrap' }, h('div', { class: 'cal' }, head, rows))),
    h('div', { class: 'cal-legend mt' },
      h('span', null, h('i', { class: 'lg-b' }), 'حجز جاي'), h('span', null, h('i', { class: 'lg-a' }), 'العربية مع العميل'), h('span', null, h('i', { class: 'lg-l' }), 'متأخرة عن الرجوع'),
      h('span', null, h('i', { class: 'lg-m' }), 'صيانة'), h('span', null, h('i', { class: 'lg-c' }), 'وقت التنظيف'), h('span', null, h('i', { class: 'lg-n' }), 'دلوقتي')));
}

// ------------------------------------------------------------------ fuel and damage pieces
const fuelLabel = (n) => (n === 0 ? 'فاضي' : n === 8 ? 'فل' : null);
const fuelText = (n) => (n === 0 ? 'فاضي' : n === 8 ? 'فل' : `${n}/8`);
const fuelNode = (n) => (fuelLabel(n) ? fuelLabel(n) : h('span', { class: 'ltr' }, `${n}/8`));
function fuelPicker(value, onChange, label) {
  let v = value;
  const gauge = h('div', { class: 'fuel-g', 'aria-hidden': 'true' });
  const paintG = () => mount(gauge, Array.from({ length: 8 }, (_, i) => h('i', { class: i < v ? 'on' : null })));
  const btns = [];
  const box = h('div', { class: 'fuel', role: 'group', 'aria-label': label });
  for (let i = 0; i <= 8; i++) {
    const b = h('button', { type: 'button', class: 'fuel-b', 'aria-pressed': String(i === v), 'aria-label': `${label}: ${fuelText(i)}`, onclick: () => { v = i; btns.forEach((x, k) => x.setAttribute('aria-pressed', String(k === v))); paintG(); onChange(v); } }, fuelNode(i));
    btns.push(b); box.appendChild(b);
  }
  paintG();
  return h('div', null, h('span', { class: 'kick' }, label), box, gauge);
}
// mode: 'pick' marks existing scratches, 'ret' adds new damage (old ones locked), 'view' shows only.
function diagram({ old = [], neu = [], mode = 'view', onPick }) {
  const box = h('div', { class: 'diag' }, svg(CARTOP), h('span', { class: 'front', 'aria-hidden': 'true' }, 'قدام'), h('span', { class: 'rear', 'aria-hidden': 'true' }, 'ورا'),
    h('span', { class: 'side-l', 'aria-hidden': 'true' }, 'شمال'), h('span', { class: 'side-r', 'aria-hidden': 'true' }, 'يمين'));
  for (const [k, l, x, y] of ZONES) {
    const isOld = old.includes(k); const isNew = neu.includes(k);
    const z = ZONE[k];
    const lockOld = mode === 'ret' && isOld;
    box.appendChild(h('button', {
      type: 'button', class: ['zone', isOld && 'old', isNew && 'new'], style: { left: `${x}%`, top: `${y}%` },
      'aria-label': `${z.n}. ${l}${isOld ? '، فيه خدش قديم' : ''}${isNew ? '، فيه ضرر جديد' : ''}`,
      'aria-pressed': mode === 'pick' ? String(isOld) : mode === 'ret' && !lockOld ? String(isNew) : null,
      disabled: mode === 'view' || lockOld, title: l, onclick: () => onPick && onPick(k),
    }, String(z.n)));
  }
  return box;
}

// ------------------------------------------------------------------ screen: new contract wizard
let wz = null;
function newDraft(pre = {}) {
  const now = Date.now();
  // A date from the address (#/new/<car>/<date>) is only used when it is a real day inside the booking window.
  const okPre = pre.date && isDate(pre.date) && pre.date > today() && inWin(at(pre.date, '10:00'), 0, BOOK_AHEAD - 4 * DAY, now);
  const pickMs = okPre ? at(pre.date, '10:00') : Math.ceil((now + 60 * MIN) / (30 * MIN)) * 30 * MIN;
  const retMs = pickMs + 3 * DAY;
  return {
    step: 0, cm: 'old', cust: '', q: '', n: { name: '', phone: '', area: AREAS[0], lic: '', nid: '', ok: false }, car: pre.car && carOf(pre.car) ? pre.car : '', ccat: 'all',
    pickD: iso(new Date(pickMs)), pickT: hhmm(pickMs), retD: iso(new Date(retMs)), retT: hhmm(retMs), pOut: 'office', pIn: 'office', addr: '',
    x: { seat: false, driver2: false, ins: false }, dep: null, depBad: false, pay: null, payBad: false, payM: 'كاش', depM: 'كاش', hand: false, kmOut: null, fuelOut: 8, dmg: null, note: '', from: '',
  };
}
const wzTimes = () => { if (!isDate(wz.pickD) || !isTime(wz.pickT) || !isDate(wz.retD) || !isTime(wz.retT)) return null; return { pick: at(wz.pickD, wz.pickT), ret: at(wz.retD, wz.retT) }; };
const wzCar = () => (wz.car ? carOf(wz.car) : null);
function wzQuote() {
  const t = wzTimes(); const c = wzCar();
  if (!t || !c || t.ret <= t.pick) return null;
  const st = S();
  return quote({ pick: t.pick, ret: t.ret, grace: st.grace, daily: c.daily, weekly: c.weekly, extras: wz.x, prices: st.x, deliveryOut: wz.pOut === 'delivery', deliveryIn: wz.pIn === 'delivery', deliveryFee: st.deliveryFee, kmPerDay: st.kmPerDay });
}
const wzDep = () => { const c = wzCar(); return wz.dep !== null ? wz.dep : c ? CATS[c.cat].dep : 0; };
const canHand = () => { const t = wzTimes(); return !!t && t.pick <= Date.now() + HAND_EARLY && t.pick >= Date.now() - 30 * MIN; };
function v1() {
  if (wz.cm === 'old') {
    if (!wz.cust) return 'اختار العميل من القايمة أو سجّل عميل جديد.';
    const c = D().customers.find((x) => x.id === wz.cust);
    if (!c) return 'العميل ده مش موجود.';
    if (c.blocked) return `${c.name} عليه علامة "مايتأجرلوش تاني": ${reasonT(c.blocked)}.`;
    return '';
  }
  const n = wz.n;
  if (visibleText(n.name).length < 2) return 'اكتب اسم العميل.';
  const p = normPhone(n.phone);
  if (!p) return 'اكتب رقم موبايل مصري صح، 11 رقم يبدأ بـ 01.';
  const dup = D().customers.find((c) => c.phone === p);
  if (dup) return dup.blocked ? `الرقم ده بتاع ${dup.name}، وعليه علامة "مايتأجرلوش تاني": ${reasonT(dup.blocked)}.` : `الرقم ده متسجل لـ ${dup.name}، اختاره من العملاء المسجلين.`;
  if (latinDigits(n.lic).replace(/\D/g, '').length < 6) return 'اكتب رقم الرخصة (6 أرقام على الأقل).';
  if (latinDigits(n.nid).replace(/\D/g, '').length !== 14) return 'الرقم القومي 14 رقم.';
  if (!n.ok) return 'لازم العميل يوافق على حفظ بياناته عشان العقد.';
  return '';
}
function v2() {
  const t = wzTimes();
  if (!t) return 'حدد ميعاد الاستلام وميعاد الرجوع.';
  if (t.ret <= t.pick) return 'ميعاد الرجوع لازم يبقى بعد ميعاد الاستلام.';
  if (t.pick < Date.now() - 30 * MIN) return 'ميعاد الاستلام فات، اختار وقت جاي.';
  if (!inWin(t.pick, 30 * MIN, BOOK_AHEAD)) return 'الحجز بيتسجل لحد سنة قدام بس، راجع سنة يوم الاستلام.';
  if (t.ret - t.pick > MAX_RENT) return 'أطول عقد 60 يوم، اعمل عقد جديد بعده.';
  if ((wz.pOut === 'delivery' || wz.pIn === 'delivery') && cleanText(wz.addr).trim().length < 5) return 'اكتب عنوان التوصيل أو الاستلام.';
  const c = wzCar();
  if (!c) return 'اختار العربية.';
  const chk = checkSlot(c.id, t.pick, t.ret);
  if (!chk.ok) return `${carName(c)} مش متاحة: ${chk.msg}`;
  return '';
}
function v3() { const d = wzDep(); if (wz.depBad || !(Number.isInteger(d) && d >= 0 && d <= 200000)) return 'التأمين رقم صحيح من 0 لـ 200,000 ج.م، من غير كسور.'; return ''; }
function v4() {
  const q = wzQuote();
  if (!q) return 'كمّل بيانات العربية والمواعيد.';
  const pay = wz.pay === null ? (wz.hand ? q.total : 0) : wz.pay;
  if (wz.payBad || !(Number.isInteger(pay) && pay >= 0 && pay <= q.total)) return `المدفوع دلوقتي رقم صحيح من 0 لـ ${money(q.total)}، من غير كسور.`;
  if (wz.hand) {
    if (!canHand()) return 'التسليم دلوقتي ينفع بس لو ميعاد الاستلام خلال ساعتين.';
    const c = wzCar();
    const km = wz.kmOut === null ? c.km : wz.kmOut;
    if (!(Number.isInteger(km) && km >= c.km && km <= c.km + 3000)) return `عداد التسليم لازم يبقى من ${num(c.km)} لـ ${num(c.km + 3000)} كم.`;
    // The car leaves now, not at the booked time: it must be free (and clean) from this minute.
    const t = wzTimes();
    const chk = checkSlot(c.id, Math.min(Date.now(), t.pick), t.ret);
    if (!chk.ok) return `${carName(c)} مش جاهزة تتسلم دلوقتي: ${chk.msg}`;
  }
  return '';
}
const VALS = [v1, v2, v3, v4];
const STEP_L = ['العميل', 'العربية والمواعيد', 'الإضافات والسعر', 'الدفع والتسليم'];

function viewNew(a, b) {
  if (a !== undefined) {
    const key = `${a}/${b || ''}`;
    if (!wz || wz.from !== key) { wz = newDraft({ car: a, date: b }); wz.from = key; }
  } else if (!wz) wz = newDraft();
  renderWz();
}
function renderWz(focusHead) {
  const sumBox = h('aside', { class: 'card sum-card wz-sum', 'aria-labelledby': 'sm-h' });
  const paintSum = () => mount(sumBox, wzSummary());
  const err = h('p', { class: 'notice bad', role: 'alert', hidden: true });
  const goto = (i) => {
    for (let k = 0; k < i; k++) { const m = VALS[k](); if (m) { wz.step = k; renderWz(true); setTimeout(() => { const e2 = $('#wz-err'); if (e2) { e2.textContent = m; e2.hidden = false; } }, 0); return; } }
    wz.step = i; renderWz(true);
  };
  err.id = 'wz-err';
  const stepsBar = h('div', { class: 'steps', role: 'list', 'aria-label': 'خطوات العقد' }, STEP_L.map((l, i) => h('button', {
    type: 'button', role: 'listitem', class: i < wz.step ? 'done' : null, 'aria-current': i === wz.step ? 'step' : null, onclick: () => goto(i),
  }, h('span', { class: 'n', 'aria-hidden': 'true' }, String(i + 1)), l)));
  const builders = [wzStep1, wzStep2, wzStep3, wzStep4];
  const body = builders[wz.step](paintSum);
  const nav = h('div', { class: 'wz-nav' },
    wz.step > 0 ? h('button', { type: 'button', class: 'btn', onclick: () => { wz.step--; renderWz(true); } }, icon(I.arrowR, 'ic-sm'), 'رجوع') : h('span'),
    wz.step < 3 ? h('button', { type: 'button', class: 'btn btn-primary', onclick: () => { const m = VALS[wz.step](); if (m) { err.textContent = m; err.hidden = false; err.focus(); return; } wz.step++; renderWz(true); } }, 'التالي', icon(I.arrow, 'ic-sm'))
      : h('button', { type: 'button', class: 'btn btn-primary', onclick: saveContract }, icon(I.check, 'ic-sm'), 'احفظ العقد'));
  err.setAttribute('tabindex', '-1');
  page('new', 'new', 'عقد جديد', `الخطوة ${wz.step + 1} من 4: ${STEP_L[wz.step]}`,
    [h('button', { type: 'button', class: 'btn btn-ghost', onclick: async () => { if (await confirmBox('تبدأ من الأول؟', 'كل اللي كتبته في العقد ده هيتمسح.', { ok: 'ابدأ من الأول' })) { wz = newDraft(); renderWz(true); } } }, 'ابدأ من الأول')],
    stepsBar,
    h('div', { class: 'wz' }, h('section', { class: 'card wz-body', 'aria-labelledby': 'ws-h' }, h('h2', { id: 'ws-h', tabindex: '-1' }, STEP_L[wz.step]), body, err, nav), sumBox));
  paintSum();
  if (focusHead) { const hd = $('#ws-h'); if (hd) hd.focus(); }
}
function wzSummary() {
  const q = wzQuote(); const c = wzCar(); const t = wzTimes();
  const cu = wz.cm === 'old' ? D().customers.find((x) => x.id === wz.cust) : null;
  const row = (l, v, cls) => h('div', null, h('span', null, l), h('span', { class: ['num', cls] }, v));
  const pay = wz.pay === null ? (wz.hand && q ? q.total : 0) : wz.pay;
  return [h('h2', { id: 'sm-h' }, 'ملخص العقد'),
    h('div', { class: 'stack', style: { gap: '6px', fontSize: '14px' } },
      h('div', null, h('span', { class: 'kick' }, 'العميل'), cu ? h('b', null, cu.name) : wz.cm === 'new' && wz.n.name ? h('b', null, cleanText(wz.n.name).slice(0, 60), ' (جديد)') : h('span', { class: 'muted' }, 'لسه مااخترتش')),
      h('div', null, h('span', { class: 'kick' }, 'العربية'), c ? h('span', null, h('b', null, carEl(c)), ' ', plate(c)) : h('span', { class: 'muted' }, 'لسه مااخترتش')),
      t && t.ret > t.pick ? h('div', null, h('span', { class: 'kick' }, 'المدة'), `${when(t.pick)} لحد ${when(t.ret)}`) : null),
    q ? h('div', { class: 'totals' },
      row(`الإيجار: ${daysT(q.days)}${q.mode === 'week' ? ' بسعر الأسبوع' : ''}`, money(q.base)),
      ...q.lines.map((l) => row(EXTRA_L[l.k], money(l.amount))),
      q.delivery ? row(`توصيل (${q.legs === 2 ? 'رايح وجاي' : 'مشوار واحد'})`, money(q.delivery)) : null,
      h('div', { class: 'grand' }, h('span', null, 'إجمالي العقد'), h('span', { class: 'num' }, money(q.total))),
      row('اتدفع دلوقتي', money(pay), 'pos'), row('الباقي على العميل', money(Math.max(0, q.total - pay)), q.total - pay > 0 ? 'neg' : 'pos'),
      h('div', { class: 'sep' }), row('التأمين (بيترجع)', money(wzDep())), row('الكيلومترات المسموحة', `${num(q.kmAllow)} كم`))
      : h('p', { class: 'muted' }, 'السعر هيظهر لما تختار العربية والمواعيد.')];
}
function wzStep1(paintSum) {
  const list = h('div', { class: 'picks' });
  const sel = h('div');
  const paintSel = () => {
    const c = D().customers.find((x) => x.id === wz.cust);
    mount(sel, c ? (c.blocked ? h('div', { class: 'notice bad', role: 'alert' }, h('b', null, `${c.name}: مايتأجرلوش تاني. `), `السبب: ${reasonT(c.blocked)}. مينفعش يتعمله عقد جديد إلا لو المدير شال العلامة من صفحة العملاء.`)
      : h('div', { class: 'notice ok' }, `اخترت ${c.name}، `, h('span', { class: 'ltr' }, fmtPhone(c.phone)), `. أجّر قبل كده ${pl(D().rentals.filter((x) => x.cust === c.id && x.status !== 'cancel').length, ['مرة', 'مرتين', 'مرات'], 'ولا مرة')}.`)) : null);
  };
  const paintList = () => {
    const all = D().customers.filter((c) => matches(wz.q, c.name, c.phone, c.area)).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    const found = all.slice(0, 8);
    const more = all.length - found.length;
    mount(list, found.length ? [...found.map((c) => h('button', { type: 'button', class: 'pickrow', 'aria-pressed': String(c.id === wz.cust), 'data-fk': `pc-${c.id}`, onclick: () => { wz.cust = c.id; paintList(); paintSel(); paintSum(); } },
      h('span', null, h('b', null, c.name), h('span', { class: 'sub' }, h('span', { class: 'ltr' }, fmtPhone(c.phone)), `، ${c.area}`)),
      c.blocked ? badge('مايتأجرلوش', 'bad') : c.id === wz.cust ? badge('مختار', 'ok') : null)),
    more > 0 ? h('p', { class: 'mini' }, `فيه ${pl(more, ['عميل', 'عميلين', 'عملاء'])} كمان، دوّر بالاسم أو الموبايل.`) : null] : h('p', { class: 'muted' }, 'مفيش عميل بالاسم ده. سجّله كعميل جديد.'));
  };
  const box = h('div', { class: 'stack' });
  const paintMode = () => {
    if (wz.cm === 'old') {
      const q = h('input', { type: 'search', value: wz.q, placeholder: 'الاسم أو الموبايل', 'aria-label': 'دوّر على عميل', maxlength: '40', oninput: (e) => { wz.q = cleanText(e.target.value).slice(0, 40); paintList(); } });
      mount(box, h('div', { class: 'search' }, icon(I.search), q), list, sel);
      paintList(); paintSel();
    } else {
      const n = wz.n;
      const mk = (k, o) => { const fl = field({ ...o, value: n[k] }); fl.input.addEventListener('input', () => { n[k] = cleanText(fl.input.value).slice(0, Number(o.attrs.maxlength)); paintSum(); }); return fl; };
      const area = field({ label: 'المنطقة', name: 'narea', type: 'select', value: n.area, options: AREAS });
      area.input.addEventListener('change', () => { n.area = AREAS.includes(area.input.value) ? area.input.value : AREAS[0]; });
      const ok = h('input', { type: 'checkbox', checked: n.ok, onchange: (e) => { n.ok = e.target.checked; } });
      mount(box, h('div', { class: 'form cols' },
        mk('name', { label: 'اسم العميل', name: 'nname', required: true, attrs: { maxlength: '60', autocomplete: 'off' } }),
        mk('phone', { label: 'الموبايل', name: 'nphone', type: 'tel', required: true, attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'off' }, hint: 'رقم مصري يبدأ بـ 01' }),
        area,
        mk('lic', { label: 'رقم رخصة القيادة', name: 'nlic', required: true, attrs: { maxlength: '16', inputmode: 'numeric', autocomplete: 'off' } }),
        mk('nid', { label: 'الرقم القومي', name: 'nnid', required: true, attrs: { maxlength: '14', inputmode: 'numeric', autocomplete: 'off' }, hint: '14 رقم' }),
        h('p', { class: 'notice wide' }, 'في النسخة التجريبية دي رقم الرخصة والرقم القومي بيتحفظوا مخفيين: أول رقمين وآخر رقمين بس، والباقي x. ماتكتبش بيانات حقيقية.'),
        h('label', { class: 'check wide' }, ok, 'العميل موافق إننا نحتفظ ببياناته عشان العقد والتواصل بخصوص الإيجار بس.')));
    }
  };
  paintMode();
  return [seg('cm', [['old', 'عميل مسجل'], ['new', 'عميل جديد']], wz.cm, (v) => { wz.cm = v; paintMode(); paintSum(); }, 'نوع العميل'), box];
}
function wzStep2(paintSum) {
  const cars = h('div', { class: 'carpick' });
  const info = h('div');
  const addr = field({ label: 'العنوان', name: 'addr', value: wz.addr, wide: true, attrs: { maxlength: '120' }, hint: 'المنطقة والعمارة والدور، من غير شارع حقيقي في النسخة دي' });
  addr.input.addEventListener('input', () => { wz.addr = cleanText(addr.input.value).slice(0, 120); });
  const addrBox = h('div', { class: 'wide', hidden: !(wz.pOut === 'delivery' || wz.pIn === 'delivery') }, addr);
  const paintInfo = () => {
    const t = wzTimes(); const c = wzCar();
    if (!t || t.ret <= t.pick) { mount(info, h('p', { class: 'notice warn' }, 'ميعاد الرجوع لازم يبقى بعد ميعاد الاستلام.')); return; }
    const days = rentalDays(t.pick, t.ret, S().grace);
    const parts = [h('p', { class: 'muted' }, `المدة ${spanT(wallMs(t.pick, t.ret), true)}، تتحسب ${daysT(days)}. أي 24 ساعة بدأت تتحسب يوم، بعد سماح ${graceT(S().grace)}.`)];
    if (t.pick < Date.now() - 30 * MIN) parts.push(h('p', { class: 'notice bad' }, 'ميعاد الاستلام فات، اختار وقت جاي.'));
    else if (!inWin(t.pick, 30 * MIN, BOOK_AHEAD)) parts.push(h('p', { class: 'notice bad' }, 'الحجز بيتسجل لحد سنة قدام بس، راجع سنة يوم الاستلام.'));
    if (t.ret - t.pick > MAX_RENT) parts.push(h('p', { class: 'notice bad' }, 'أطول عقد 60 يوم، اعمل عقد جديد بعده.'));
    if (c) {
      const chk = checkSlot(c.id, t.pick, t.ret);
      parts.push(chk.ok ? h('p', { class: 'notice ok' }, carEl(c), ' متاحة في المواعيد دي.') : h('div', { class: 'notice bad', role: 'alert' }, h('b', null, carEl(c), ' مش متاحة. '), chk.msg, chk.next ? h('div', null, `أقرب ميعاد تقدر تستلمها فيه بنفس المدة: ${when(chk.next)}.`) : null));
    }
    mount(info, parts);
  };
  const paintCars = () => {
    const t = wzTimes();
    const list = D().cars.filter((c) => wz.ccat === 'all' || c.cat === wz.ccat);
    const rows = list.map((c) => [c, t && t.ret > t.pick ? checkSlot(c.id, t.pick, t.ret) : { ok: true }]).sort((a, b) => (b[1].ok ? 1 : 0) - (a[1].ok ? 1 : 0));
    mount(cars, rows.map(([c, chk]) => {
      const days = t && t.ret > t.pick ? rentalDays(t.pick, t.ret, S().grace) : 0;
      return h('button', { type: 'button', class: 'opt', 'aria-pressed': String(wz.car === c.id), 'data-fk': `oc-${c.id}`, onclick: () => { wz.car = c.id; wz.dep = null; paintCars(); paintInfo(); paintSum(); } },
        h('b', null, carEl(c)), h('span', null, `${CATS[c.cat].l}، ${c.color}، ${plateTxt(c)}`),
        h('span', null, `${money(c.daily)} في اليوم${days ? `، ${daysT(days)}` : ''}`),
        chk.ok ? badge('متاحة', 'ok') : badge(chk.b && chk.b.kind === 'maint' ? 'في الصيانة' : 'محجوزة في الوقت ده', 'bad'));
    }));
  };
  const onTime = () => { paintCars(); paintInfo(); paintSum(); };
  const dt = (k, label, type) => { const fl = field({ label, name: k, type, value: wz[k], required: true, attrs: type === 'date' ? dateAttrs(0, BOOK_AHEAD + MAX_RENT) : null }); fl.input.addEventListener('change', () => { wz[k] = fl.input.value; onTime(); }); return fl; };
  const pOut = field({ label: 'الاستلام', name: 'pOut', type: 'select', value: wz.pOut, options: Object.keys(P_OUT).map((k) => [k, P_OUT[k]]) });
  const pIn = field({ label: 'الرجوع', name: 'pIn', type: 'select', value: wz.pIn, options: Object.keys(P_IN).map((k) => [k, P_IN[k]]) });
  const onPlace = () => { wz.pOut = has(P_OUT, pOut.input.value) ? pOut.input.value : 'office'; wz.pIn = has(P_IN, pIn.input.value) ? pIn.input.value : 'office'; addrBox.hidden = !(wz.pOut === 'delivery' || wz.pIn === 'delivery'); paintSum(); };
  pOut.input.addEventListener('change', onPlace); pIn.input.addEventListener('change', onPlace);
  paintCars(); paintInfo();
  return [h('div', { class: 'form cols' }, h('div', { class: 'dt2' }, dt('pickD', 'يوم الاستلام', 'date'), dt('pickT', 'ساعة الاستلام', 'time')), h('div', { class: 'dt2' }, dt('retD', 'يوم الرجوع', 'date'), dt('retT', 'ساعة الرجوع', 'time')), pOut, pIn, addrBox,
    h('p', { class: 'mini wide' }, `التوصيل أو الاستلام من عند العميل ${money(S().deliveryFee)} للمشوار.`)),
    info, h('div', { class: 'split' }, h('h3', { style: { fontSize: '15px' } }, 'اختار العربية'), seg('wcat', [['all', 'الكل'], ...CAT_KEYS.map((k) => [k, CATS[k].l])], wz.ccat, (v) => { wz.ccat = v; paintCars(); }, 'الفئة')), cars];
}
function wzStep3(paintSum) {
  const q = wzQuote();
  if (!q) return [h('p', { class: 'notice warn' }, 'ارجع للخطوة اللي قبلها واختار العربية والمواعيد.')];
  const c = wzCar(); const st = S();
  const tbox = h('div');
  const paintT = () => {
    const qq = wzQuote();
    mount(tbox, h('div', { class: 'totals' },
      h('div', null, h('span', null, qq.mode === 'week' ? `${daysT(qq.days)} بسعر الأسبوع (${pl(qq.weeks, ['أسبوع', 'أسبوعين', 'أسابيع'])}${qq.restDays ? ` و${daysT(qq.restDays)}` : ''})` : `${daysT(qq.days)} × ${money(c.daily)}`), h('span', { class: 'num' }, money(qq.base))),
      qq.mode === 'week' ? h('div', { class: 'mini' }, h('span', null, `بسعر اليوم كانت هتبقى ${money(qq.days * c.daily)}`)) : null,
      ...qq.lines.map((l) => h('div', null, h('span', null, `${EXTRA_L[l.k]}: ${money(l.perDay)} × ${daysT(l.days)}`), h('span', { class: 'num' }, money(l.amount)))),
      qq.delivery ? h('div', null, h('span', null, `توصيل: ${money(st.deliveryFee)} × ${num(qq.legs)}`), h('span', { class: 'num' }, money(qq.delivery))) : null,
      h('div', { class: 'grand' }, h('span', null, 'إجمالي العقد'), h('span', { class: 'num' }, money(qq.total)))));
  };
  const opts = h('div', { class: 'opts' }, EXTRAS.map(([k, l]) => h('button', { type: 'button', class: 'opt', 'aria-pressed': String(!!wz.x[k]), onclick: (e) => { wz.x[k] = !wz.x[k]; e.currentTarget.setAttribute('aria-pressed', String(wz.x[k])); paintT(); paintSum(); } },
    h('b', null, l), h('span', null, `${money(st.x[k])} في اليوم، ${money(st.x[k] * q.days)} للعقد`))));
  const dep = field({ label: 'التأمين اللي هيتساب (ج.م)', name: 'dep', type: 'number', value: wzDep(), attrs: { min: '0', max: '200000', inputmode: 'numeric' }, hint: `الافتراضي لفئة ${CATS[c.cat].l}. التأمين بيترجع عند التسليم بعد خصم أي رسوم، ومش بيتحسب إيراد.` });
  dep.input.addEventListener('input', () => {
    const raw = dep.input.value.trim(); const v = intOrNaN(raw);
    const okV = Number.isFinite(v) && v >= 0 && v <= 200000;
    wz.dep = raw === '' ? null : okV ? v : wz.dep; wz.depBad = raw !== '' && !okV;
    setError(dep, wz.depBad ? 'رقم صحيح من 0 لـ 200,000، من غير كسور' : ''); paintSum();
  });
  const note = field({ label: 'ملاحظة على العقد', name: 'note', type: 'textarea', rows: 2, value: wz.note, attrs: { maxlength: '200' } });
  note.input.addEventListener('input', () => { wz.note = cleanText(note.input.value).slice(0, 200); });
  paintT();
  return [h('h3', { style: { fontSize: '15px' } }, 'الإضافات'), opts, tbox,
    h('div', { class: 'kv' }, h('div', null, h('span', null, 'الكيلومترات المسموحة'), h('b', null, `${num(q.kmAllow)} كم (${num(st.kmPerDay)} في اليوم)`)),
      h('div', null, h('span', null, 'الكيلو الزيادة'), h('b', null, money(CATS[c.cat].km))), h('div', null, h('span', null, 'ساعة التأخير'), h('b', null, `${money(hourlyLate(c.daily, st.latePct))}، بحد أقصى يوم`))),
    h('div', { class: 'form cols' }, dep, note)];
}
function wzStep4(paintSum) {
  const q = wzQuote(); const c = wzCar();
  if (!q || !c) return [h('p', { class: 'notice warn' }, 'ارجع واختار العربية والمواعيد.')];
  const hand = canHand();
  if (!hand) wz.hand = false;
  const payDef = wz.pay === null ? (wz.hand ? q.total : 0) : wz.pay;
  const pay = field({ label: 'المدفوع دلوقتي (ج.م)', name: 'pay', type: 'number', value: payDef, attrs: { min: '0', max: String(q.total), inputmode: 'numeric' }, hint: `إجمالي العقد ${money(q.total)}. ممكن عربون والباقي وقت الاستلام.` });
  pay.input.addEventListener('input', () => {
    const raw = pay.input.value.trim(); const v = intOrNaN(raw);
    const okV = raw === '' || (Number.isFinite(v) && v >= 0 && v <= q.total);
    wz.pay = raw === '' ? 0 : okV ? v : wz.pay; wz.payBad = !okV;
    setError(pay, okV ? '' : `رقم صحيح من 0 لـ ${money(q.total)}، من غير كسور`); paintSum();
  });
  const payM = field({ label: 'طريقة الدفع', name: 'payM', type: 'select', value: wz.payM, options: PAY });
  payM.input.addEventListener('change', () => { wz.payM = PAY.includes(payM.input.value) ? payM.input.value : 'كاش'; });
  const handBox = h('div', { class: 'stack' });
  const paintHand = () => {
    if (!wz.hand) { mount(handBox); return; }
    if (wz.dmg === null) wz.dmg = c.dmg.slice();
    const km = field({ label: 'العداد وقت التسليم (كم)', name: 'kmOut', type: 'number', value: wz.kmOut === null ? c.km : wz.kmOut, attrs: { min: String(c.km), max: String(c.km + 3000), inputmode: 'numeric' }, hint: `آخر قراءة متسجلة ${num(c.km)} كم` });
    km.input.addEventListener('input', () => { const v = intOrNaN(km.input.value); wz.kmOut = km.input.value.trim() === '' ? null : Number.isFinite(v) ? v : NaN; });
    const depM = field({ label: 'التأمين اتدفع بـ', name: 'depM', type: 'select', value: wz.depM, options: PAY });
    depM.input.addEventListener('change', () => { wz.depM = PAY.includes(depM.input.value) ? depM.input.value : 'كاش'; });
    const dHost = h('div');
    const zl = h('ul', { class: 'zlist' });
    const paintD = () => {
      mount(dHost, diagram({ old: wz.dmg, mode: 'pick', onPick: (k) => { wz.dmg = wz.dmg.includes(k) ? wz.dmg.filter((z) => z !== k) : [...wz.dmg, k]; paintD(); const b2 = dHost.querySelector(`.zone:nth-of-type(${ZONE[k].n})`); if (b2) b2.focus(); } }));
      mount(zl, wz.dmg.length ? wz.dmg.map((z) => h('li', null, h('span', { class: 'zn old' }, num(ZONE[z].n)), h('span', null, ZONE[z].l), h('span', { class: 'mini' }, 'موجود وقت التسليم'))) : h('li', null, h('span'), h('span', { class: 'muted' }, 'مفيش خدوش، دوس على أي جزء فيه خدش.'), h('span')));
    };
    paintD();
    mount(handBox, h('div', { class: 'form cols' }, km, depM), fuelPicker(wz.fuelOut, (v) => { wz.fuelOut = v; }, 'البنزين وقت التسليم'),
      h('div', null, h('span', { class: 'kick' }, 'الخدوش الموجودة قبل التسليم'), h('div', { class: 'diag-wrap' }, dHost, zl)));
  };
  const handCb = h('input', { type: 'checkbox', checked: wz.hand, disabled: !hand, onchange: (e) => { wz.hand = e.target.checked; if (wz.pay === null) { pay.input.value = String(wz.hand ? q.total : 0); } paintHand(); paintSum(); } });
  paintHand();
  return [h('div', { class: 'form cols' }, pay, payM),
    h('label', { class: 'check' }, handCb, 'العميل بيستلم العربية دلوقتي'),
    !hand ? h('p', { class: 'notice' }, `الاستلام ${when(wzTimes().pick)}. العقد هيتسجل حجز، والتسليم والعداد والبنزين والخدوش بيتسجلوا من شاشة الاستلام والتسليم في ميعاده.`) : null,
    handBox,
    h('p', { class: 'mini' }, 'بعد الحفظ تقدر تطبع العقد على ورقة A4 فيها رسمة العربية وأماكن التوقيع.')];
}
function saveContract() {
  for (let i = 0; i < 4; i++) {
    const m = VALS[i]();
    if (m) { wz.step = i; renderWz(true); const e = $('#wz-err'); if (e) { e.textContent = m; e.hidden = false; } return; }
  }
  const now = Date.now();
  let custId = wz.cust;
  if (wz.cm === 'new') {
    custId = uid('c');
    D().customers.push({ id: custId, name: visibleText(wz.n.name).slice(0, 60), phone: normPhone(wz.n.phone), area: wz.n.area, lic: maskDigits(wz.n.lic), nid: maskDigits(wz.n.nid), since: today(), note: '', blocked: '', blockedAt: 0 });
  }
  const c = wzCar(); const t = wzTimes(); const st = S();
  const q = snapQ(wzQuote(), c, st);
  const no = int(D().nextNo, 1, 1e9) || 1;
  D().nextNo = no + 1;
  const pay = wz.pay === null ? (wz.hand ? q.total : 0) : wz.pay;
  const x = {
    id: uid('r'), no, car: c.id, cust: custId, status: wz.hand ? 'active' : 'booked', pick: t.pick, ret: t.ret, pOut: wz.pOut, pIn: wz.pIn,
    addr: wz.pOut === 'delivery' || wz.pIn === 'delivery' ? cleanText(wz.addr).trim().slice(0, 120) : '', x: { ...wz.x }, q, depA: wzDep(), dep: null, pays: [],
    kmOut: null, fuelOut: null, dmgOut: [], out: null, back: null, created: now, note: cleanText(wz.note).trim().slice(0, 200),
  };
  if (pay > 0) x.pays.push({ k: 'rent', a: pay, m: wz.payM, at: now });
  if (wz.hand) {
    x.out = now; x.kmOut = wz.kmOut === null ? c.km : wz.kmOut; x.fuelOut = wz.fuelOut; x.dmgOut = (wz.dmg || c.dmg).slice();
    x.dep = { a: x.depA, m: wz.depM, at: now };
    c.km = Math.max(c.km, x.kmOut); c.dmg = x.dmgOut.slice();
  }
  D().rentals.push(x);
  if (!persist()) return;
  wz = null;
  toast(x.status === 'active' ? `${conNo(x)} اتسجل والعربية اتسلمت` : `${conNo(x)} اتسجل كحجز`);
  location.hash = `#/contract/${x.id}`;
}

// ------------------------------------------------------------------ screen: contract
function viewContract(id) {
  const x = rentOf(id);
  if (!x) { page('contract', 'desk', 'العقد مش موجود', null, null, h('div', { class: 'card' }, empty(null, 'العقد ده مش موجود', null, h('a', { class: 'btn', href: '#/desk' }, 'الاستلام والتسليم')))); return; }
  const c = custOf(x.cust); const car = carOf(x.car);
  const row = (l, v, cls) => h('div', null, h('span', null, l), h('span', { class: ['num', cls] }, v));
  const kv = (l, v) => h('div', null, h('span', null, l), h('b', null, v));
  const debt = debtOf(x);
  const acts = [h('button', { type: 'button', class: 'btn', onclick: () => printContract(x) }, icon(I.print), 'اطبع العقد')];
  if (x.status === 'booked') acts.push(h('button', { type: 'button', class: 'btn', onclick: () => cancelRental(x) }, icon(I.x), 'إلغاء الحجز'), h('button', { type: 'button', class: 'btn', onclick: () => datesDialog(x) }, icon(I.cal), 'غيّر المواعيد'), h('button', { type: 'button', class: 'btn btn-primary', onclick: () => handoutDialog(x) }, icon(I.key), 'سلّم العربية'));
  if (x.status === 'active') acts.push(h('button', { type: 'button', class: 'btn', onclick: () => datesDialog(x) }, icon(I.cal), 'مد أو قصّر العقد'), h('a', { class: 'btn btn-primary', href: `#/ret/${x.id}` }, icon(I.back), 'استلم العربية'));
  if ((x.status === 'booked' || x.status === 'active') && rentDue(x) > 0) acts.splice(1, 0, h('button', { type: 'button', class: 'btn', onclick: () => payDialog(x, 'rent') }, icon(I.wallet), 'سجّل دفع'));
  if (debt > 0) acts.push(h('button', { type: 'button', class: 'btn btn-primary', onclick: () => payDialog(x, 'extra') }, icon(I.wallet), 'حصّل الباقي'));
  const s = x.back ? x.back.s : null;
  const body = [
    c.blocked && x.status === 'booked' ? h('p', { class: 'notice bad mb' }, `${c.name} عليه علامة "مايتأجرلوش تاني": ${reasonT(c.blocked)}.`) : null,
    h('div', { class: 'grid g-side-l mb' },
      h('section', { class: 'card card-pad stack', 'aria-labelledby': 'k1' },
        h('div', { class: 'split' }, h('h2', { id: 'k1' }, 'بيانات العقد'), statusBadge(x)),
        h('div', { class: 'kv' },
          kv('العميل', c.name), kv('الموبايل', h('span', { class: 'ltr' }, fmtPhone(c.phone))), kv('الرخصة (مخفية)', h('span', { class: 'masked' }, c.lic || '')), kv('الرقم القومي (مخفي)', h('span', { class: 'masked' }, c.nid || '')),
          kv('العربية', carEl(car)), kv('النمرة', plate(car)), kv('الاستلام', `${when(x.out || x.pick)}، ${P_OUT[x.pOut]}`), kv('الرجوع', `${when(x.ret)}، ${P_IN[x.pIn]}`),
          x.addr ? kv('العنوان', x.addr) : null, kv('الكيلومترات المسموحة', `${num(x.q.kmAllow)} كم`), kv('الكيلو الزيادة', money(x.q.kmPrice)), kv('ساعة التأخير', `${money(x.q.hourly)}، بحد أقصى ${money(x.q.daily)} في اليوم`)),
        isLate(x) ? h('p', { class: 'notice bad' }, `العربية متأخرة ${spanT(Date.now() - x.ret)} عن ميعاد رجوعها.`) : null,
        x.note ? h('p', { class: 'notice' }, h('b', null, 'ملاحظة: '), x.note) : null,
        x.kmOut !== null ? h('div', { class: 'kv' }, kv('العداد وقت التسليم', `${num(x.kmOut)} كم`), kv('البنزين وقت التسليم', fuelNode(x.fuelOut)), kv('التأمين', x.dep ? `${money(x.dep.a)}، ${x.dep.m}` : 'لسه')) : null,
        x.kmOut !== null ? h('div', { class: 'diag-wrap' }, diagram({ old: x.dmgOut, neu: x.back ? x.back.dmg.map((d) => d.z) : [], mode: 'view' }),
          h('ul', { class: 'zlist' }, [...x.dmgOut.map((z) => h('li', null, h('span', { class: 'zn old' }, num(ZONE[z].n)), h('span', null, ZONE[z].l), h('span', { class: 'mini' }, 'موجود وقت التسليم'))),
            ...(x.back ? x.back.dmg.map((d) => h('li', null, h('span', { class: 'zn new' }, num(ZONE[d.z].n)), h('span', null, `${ZONE[d.z].l}: ${d.note || 'ضرر جديد'}`), h('b', { class: 'num' }, money(d.cost)))) : []),
            !x.dmgOut.length && !(x.back && x.back.dmg.length) ? h('li', null, h('span'), h('span', { class: 'muted' }, 'مفيش خدوش متسجلة.'), h('span')) : null])) : null),
      h('section', { class: 'card card-pad stack', 'aria-labelledby': 'k2' },
        h('h2', { id: 'k2' }, 'الحساب'),
        h('div', { class: 'totals' },
          row(x.q.mode === 'week' ? `${daysT(x.q.days)} بسعر الأسبوع` : `${daysT(x.q.days)} × ${money(x.q.daily)}`, money(x.q.base)),
          ...x.q.lines.map((l) => row(`${EXTRA_L[l.k]} (${money(l.perDay)} × ${daysT(l.days)})`, money(l.amount))),
          x.q.delivery ? row('توصيل', money(x.q.delivery)) : null,
          h('div', { class: 'grand' }, h('span', null, 'إجمالي العقد'), h('span', { class: 'num' }, money(x.q.total))),
          x.status === 'cancel' ? row('اتدفع من الإيجار', money(paidK(x, 'rent')), 'pos') : row('اتدفع من الإيجار', money(rentPaid(x)), 'pos'),
          x.status === 'cancel' ? h('p', { class: 'mini' }, paidK(x, 'refund') ? `الحجز اتلغى، واترجع للعميل ${money(paidK(x, 'refund'))}.` : 'الحجز اتلغى، ومكانش فيه فلوس مدفوعة.')
            : !s ? row('الباقي', money(rentDue(x)), rentDue(x) ? 'neg' : 'pos') : null,
          !s && x.status !== 'cancel' && rentPaid(x) > x.q.total ? row('مدفوع زيادة، هيترجع وقت الاستلام', money(rentPaid(x) - x.q.total), 'pos') : null,
          h('div', { class: 'sep' }), row('التأمين المتفق عليه', money(x.dep ? x.dep.a : x.depA))),
        s ? settleBox(s, x) : null,
        s ? h('p', { class: 'mini' }, `رجعت ${when(x.back.at)}، العداد ${num(x.back.kmIn)} كم، البنزين `, fuelNode(x.back.fuelIn), '.') : null,
        x.pays.length ? h('div', null, h('span', { class: 'kick' }, 'المدفوعات'), h('ul', { class: 'zlist' }, x.pays.map((p) => h('li', null, h('span', { class: 'zn' }, p.k === 'refund' ? '-' : '+'), h('span', null, `${p.k === 'rent' ? 'إيجار' : p.k === 'extra' ? 'رسوم الرجوع' : 'مرتجع'}، ${p.m}، ${when(p.at)}`), h('b', { class: 'num' }, money(p.a)))))) : null)),
  ];
  page('contract', 'desk', `${conNo(x)}`, [`${c.name}، `, carEl(car)], acts, ...body);
}
function settleBox(s, x) {
  const row = (l, v, cls) => h('div', null, h('span', null, l), h('span', { class: ['num', cls] }, v));
  return h('div', { class: 'settle', 'aria-live': 'polite' },
    row(`الكيلومترات: مشي ${num(s.driven)} من ${num(s.allow)} مسموح`, s.overKm ? money(s.kmCharge) : money(0)),
    s.overKm ? h('div', { class: 'sub2' }, `${num(s.overKm)} كم زيادة × ${money(x.q.kmPrice)}`) : null,
    row(`التأخير: ${s.lateHours ? hrsT(s.lateHours) : 'مفيش'}`, money(s.lateFee)),
    s.lateHours ? h('div', { class: 'sub2' }, `${money(x.q.hourly)} للساعة، وأقصى حاجة ${money(x.q.daily)} لكل يوم${s.lateDays ? `، واتزود ${num(s.lateDays * x.q.perDay)} كم مسموح` : ''}`) : null,
    row(`البنزين: ناقص ${s.fuelShort ? `${num(s.fuelShort)}/8` : 'ولا حاجة'}`, money(s.fuelCharge)),
    s.fuelShort ? h('div', { class: 'sub2' }, `${num(s.fuelShort)} × ${money(Math.round((x.q.tank * x.q.fuelP) / 8))} + خدمة التفويل ${money(x.q.fuelFee)}`) : null,
    row('الخدوش الجديدة', money(s.damageCharge)),
    row('باقي الإيجار', money(s.rentDue)),
    h('div', { class: 'grand', style: { borderTop: '1px solid var(--line-soft)', paddingTop: '6px' } }, h('span', null, 'إجمالي المطلوب'), h('span', { class: 'num' }, money(s.charges))),
    row('ناقص التأمين', `- ${money(s.deposit)}`),
    s.credit ? row('ناقص إيجار مدفوع زيادة', `- ${money(s.credit)}`) : null,
    s.refund > 0 ? h('div', { class: 'big-res refund' }, 'يترجع للعميل', h('b', { class: 'num' }, money(s.refund)))
      : s.owe > 0 ? h('div', { class: 'big-res owe' }, 'العميل لسه عليه', h('b', { class: 'num' }, money(s.owe)))
        : h('div', { class: 'big-res even' }, 'خالصين', h('b', { class: 'num' }, money(0))));
}
function printContract(x) {
  const c = custOf(x.cust); const car = carOf(x.car); const st = S();
  const tr = (l, v) => h('tr', null, h('th', null, l), h('td', null, v));
  const sheet = h('div', { class: 'sheet' },
    h('div', { class: 'sh-top' }, h('div', null, h('h1', null, BIZ), h('div', null, `${BIZ_SUB}، ${AREAS[0]}`), h('div', null, 'نسخة تجريبية ببيانات وهمية')),
      h('div', { style: { textAlign: 'left' } }, h('b', null, `عقد إيجار سيارة رقم ${int(x.no, 0, 1e9)}`), h('div', null, `اتطبع ${fmtDate(new Date(), { year: true })}`))),
    h('div', { class: 'cols2' },
      h('div', null, h('h2', null, 'المستأجر'), h('table', null, h('tbody', null, tr('الاسم', c.name), tr('الموبايل', h('span', { class: 'ltr' }, fmtPhone(c.phone))), tr('رخصة القيادة', h('span', { class: 'masked' }, c.lic)), tr('الرقم القومي', h('span', { class: 'masked' }, c.nid))))),
      h('div', null, h('h2', null, 'العربية'), h('table', null, h('tbody', null, tr('الموديل', carEl(car)), tr('النمرة', plateTxt(car)), tr('اللون', car ? car.color : ''), tr('البنزين', car ? FUELS[car.fuel] : ''))))),
    h('h2', null, 'المدة والسعر'),
    h('table', null, h('tbody', null,
      tr('الاستلام', `${when(x.out || x.pick)}، ${P_OUT[x.pOut]}${x.addr ? `، ${x.addr}` : ''}`), tr('الرجوع', `${when(x.ret)}، ${P_IN[x.pIn]}`),
      tr('الإيجار', `${daysT(x.q.days)}${x.q.mode === 'week' ? ' بسعر الأسبوع' : ` × ${money(x.q.daily)}`} = ${money(x.q.base)}`),
      x.q.lines.length ? tr('الإضافات', x.q.lines.map((l) => `${EXTRA_L[l.k]} ${money(l.amount)}`).join('، ')) : null,
      x.q.delivery ? tr('التوصيل', money(x.q.delivery)) : null,
      tr('إجمالي العقد', `${money(x.q.total)}، اتدفع ${money(rentPaid(x))}، الباقي ${money(rentDue(x))}`),
      tr('التأمين', `${money(x.dep ? x.dep.a : x.depA)} بيترجع عند التسليم بعد خصم أي رسوم`),
      tr('الكيلومترات', `${num(x.q.kmAllow)} كم مسموح (${num(x.q.perDay)} في اليوم)، والكيلو الزيادة ${money(x.q.kmPrice)}`))),
    h('div', { class: 'diag-p avoid' },
      h('div', null, h('h2', null, 'حالة العربية وقت التسليم'), diagram({ old: x.kmOut !== null ? x.dmgOut : car ? car.dmg : [], mode: 'view' })),
      h('div', null, h('h2', null, 'بيانات التسليم'),
        h('table', null, h('tbody', null, tr('العداد', x.kmOut !== null ? `${num(x.kmOut)} كم` : '................ كم'), tr('البنزين', x.fuelOut !== null ? fuelText(x.fuelOut) : '........ من 8'))),
        h('p', null, 'الخدوش الموجودة: ', (x.kmOut !== null ? x.dmgOut : car ? car.dmg : []).map((z) => `${ZONE[z].n}. ${ZONE[z].l}`).join('، ') || 'مفيش'),
        h('p', null, 'أي خدش تاني يتعلّم على الرسمة ويتكتب هنا:'), h('div', { class: 'lines' }, h('span'), h('span'), h('span')))),
    h('h2', null, 'شروط مختصرة'),
    h('ol', null,
      h('li', null, `اليوم 24 ساعة من ميعاد الاستلام، وأي يوم بدأ يتحسب يوم كامل بعد سماح ${num(x.q.grace)} دقيقة.`),
      h('li', null, `التأخير بيتحسب ${money(x.q.hourly)} للساعة، بحد أقصى سعر يوم لكل 24 ساعة.`),
      h('li', null, `البنزين يرجع زي ما استلمه، والناقص بيتحسب بسعر اللتر ومعاه ${money(x.q.fuelFee)} خدمة.`),
      h('li', null, 'أي ضرر جديد بيتخصم من التأمين حسب تقدير التصليح، والباقي بيترجع للعميل.'),
      h('li', null, `المكتب بيسيب ${hrsT(int(st.buffer, 0, 24))} تنظيف بين كل عقد والتاني.`)),
    h('div', { class: 'sig avoid' }, h('div', null, 'توقيع المستأجر'), h('div', null, 'توقيع موظف المكتب'), h('div', null, 'التاريخ')),
    h('p', { class: 'note-p' }, 'رقم الرخصة والرقم القومي مخفيين في النسخة التجريبية دي، ومفيش أي بيانات حقيقية.'));
  document.querySelectorAll('.sheet').forEach((el) => el.remove());
  document.body.appendChild(sheet);
  const done = () => { sheet.remove(); window.removeEventListener('afterprint', done); };
  window.addEventListener('afterprint', done);
  window.print();
}

// ---------- contract actions
function handoutDialog(x) {
  const now = Date.now();
  const c = custOf(x.cust); const car = carOf(x.car);
  if (x.status !== 'booked') { toast('العقد ده مش حجز مستني تسليم', 'warn'); return; }
  if (c.blocked) { openDialog({ title: 'مينفعش تسلّم العربية', size: 'sm', body: h('p', { class: 'notice bad' }, `${c.name} عليه علامة "مايتأجرلوش تاني": ${reasonT(c.blocked)}. شيل العلامة من صفحة العملاء الأول لو المدير وافق.`), actions: [{ label: 'تمام', kind: 'primary' }] }); return; }
  if (x.ret <= now) { toast('ميعاد رجوع الحجز ده فات، غيّر المواعيد الأول', 'warn'); return; }
  if (x.pick - now > HAND_EARLY) { toast(`التسليم بيتسجل قبل ميعاد الاستلام بساعتين بس، والميعاد ${when(x.pick)}.`, 'warn'); return; }
  const start = Math.min(now, x.pick);
  const chk = checkSlot(x.car, start, x.ret, x.id);
  if (!chk.ok) { openDialog({ title: 'العربية مش جاهزة', size: 'sm', body: h('p', { class: 'notice bad' }, chk.msg), actions: [{ label: 'تمام', kind: 'primary' }] }); return; }
  let fuel = 8; let dmg = car.dmg.slice();
  const km = field({ label: 'العداد (كم)', name: 'km', type: 'number', value: car.km, required: true, attrs: { min: String(car.km), max: String(car.km + 3000), inputmode: 'numeric' }, hint: `آخر قراءة ${num(car.km)} كم` });
  const dep = field({ label: 'التأمين (ج.م)', name: 'dep', type: 'number', value: x.depA, attrs: { min: '0', max: '200000', inputmode: 'numeric' } });
  const depM = field({ label: 'التأمين اتدفع بـ', name: 'depM', type: 'select', options: PAY });
  const due = rentDue(x);
  const pay = field({ label: 'دفع من الإيجار دلوقتي (ج.م)', name: 'pay', type: 'number', value: due, attrs: { min: '0', max: String(due), inputmode: 'numeric' }, hint: `الباقي من الإيجار ${money(due)}` });
  const payM = field({ label: 'طريقة الدفع', name: 'payM', type: 'select', options: PAY });
  const dHost = h('div');
  const paintD = () => mount(dHost, diagram({ old: dmg, mode: 'pick', onPick: (k) => { dmg = dmg.includes(k) ? dmg.filter((z) => z !== k) : [...dmg, k]; paintD(); } }));
  paintD();
  const form = h('form', { class: 'stack', id: 'hof', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    [km, dep, pay].forEach((f) => setError(f, ''));
    const k = intOrNaN(km.input.value); const d = intOrNaN(dep.input.value); const p = intOrNaN(pay.input.value || '0');
    let bad = null;
    if (!(k >= car.km && k <= car.km + 3000)) { setError(km, `من ${num(car.km)} لـ ${num(car.km + 3000)}`); bad = bad || km; }
    if (!(d >= 0 && d <= 200000)) { setError(dep, 'رقم صحيح من 0 لـ 200,000، من غير كسور'); bad = bad || dep; }
    if (!(p >= 0 && p <= due)) { setError(pay, `رقم صحيح من 0 لـ ${money(due)}، من غير كسور`); bad = bad || pay; }
    if (bad) { bad.input.focus(); return; }
    const t = Date.now();
    x.status = 'active'; x.out = t; x.kmOut = k; x.fuelOut = fuel; x.dmgOut = dmg.slice(); x.depA = d;
    x.dep = { a: d, m: PAY.includes(depM.input.value) ? depM.input.value : 'كاش', at: t };
    if (p > 0) x.pays.push({ k: 'rent', a: p, m: PAY.includes(payM.input.value) ? payM.input.value : 'كاش', at: t });
    car.km = Math.max(car.km, k); car.dmg = dmg.slice();
    if (!persist()) { dlg.close('x'); return; } dlg.close('ok'); toast(`${carName(car)} اتسلمت لـ ${c.name}`);
  } },
  h('p', { class: 'muted' }, `${c.name}، `, carEl(car), ` (${plateTxt(car)})، يرجّعها ${when(x.ret)}.`),
  h('div', { class: 'form cols' }, km, dep, depM, pay, payM),
  fuelPicker(fuel, (v) => { fuel = v; }, 'البنزين وقت التسليم'),
  h('div', null, h('span', { class: 'kick' }, 'دوس على أي جزء فيه خدش موجود قبل التسليم'), dHost));
  const dlg = openDialog({ title: `تسليم ${conNo(x)}`, size: 'lg', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سلّم العربية', kind: 'primary', submit: true, form: 'hof', close: false }] });
}
function datesDialog(x) {
  const active = x.status === 'active';
  const pd = field({ label: 'يوم الاستلام', name: 'pd', type: 'date', value: iso(new Date(x.pick)), attrs: { disabled: active, ...dateAttrs(0, BOOK_AHEAD) } });
  const pt = field({ label: 'ساعة الاستلام', name: 'pt', type: 'time', value: hhmm(x.pick), attrs: { disabled: active } });
  const rd = field({ label: 'يوم الرجوع', name: 'rd', type: 'date', value: iso(new Date(x.ret)), required: true, attrs: dateAttrs(0, BOOK_AHEAD + MAX_RENT) });
  const rt = field({ label: 'ساعة الرجوع', name: 'rt', type: 'time', value: hhmm(x.ret), required: true });
  const out = h('div', { 'aria-live': 'polite' });
  const car = carOf(x.car);
  const calc = () => {
    const pick = active ? x.pick : isDate(pd.input.value) && isTime(pt.input.value) ? at(pd.input.value, pt.input.value) : NaN;
    const ret = isDate(rd.input.value) && isTime(rt.input.value) ? at(rd.input.value, rt.input.value) : NaN;
    if (!Number.isFinite(pick) || !Number.isFinite(ret) || ret <= pick) return { err: 'ميعاد الرجوع لازم يبقى بعد الاستلام.' };
    if (!active && pick < Date.now() - 30 * MIN) return { err: 'ميعاد الاستلام فات.' };
    if (!active && !inWin(pick, 30 * MIN, BOOK_AHEAD)) return { err: 'الحجز بيتسجل لحد سنة قدام بس، راجع سنة يوم الاستلام.' };
    if (active && ret < Date.now()) return { err: 'ميعاد الرجوع الجديد فات. لو العربية رجعت، استلمها من شاشة الاستلام.' };
    if (ret - (active ? (x.out || x.pick) : pick) > MAX_RENT) return { err: 'أطول عقد 60 يوم، اعمل عقد جديد بعده.' };
    const chk = checkSlot(x.car, active ? (x.out || x.pick) : pick, ret, x.id);
    if (!chk.ok) return { err: chk.msg + (chk.next && !active ? ` أقرب ميعاد: ${when(chk.next)}.` : '') };
    const xp = x.q.xp;
    const q = quote({ pick, ret, grace: x.q.grace, daily: x.q.daily, weekly: x.q.weekly, extras: x.x, prices: xp, deliveryOut: x.pOut === 'delivery', deliveryIn: x.pIn === 'delivery', deliveryFee: x.q.dFee, kmPerDay: x.q.perDay });
    return { pick, ret, q };
  };
  const paint = () => {
    const r2 = calc();
    const paid = rentPaid(x);
    mount(out, r2.err ? h('p', { class: 'notice bad' }, r2.err) : h('p', { class: 'notice ok' }, `${daysT(r2.q.days)}، الإجمالي الجديد ${money(r2.q.total)} (كان ${money(x.q.total)}).`,
      paid > r2.q.total ? (active ? ` المدفوع زيادة ${money(paid - r2.q.total)} هيترجع مع التأمين وقت الاستلام.` : ` المدفوع زيادة ${money(paid - r2.q.total)} هيتسجل مرتجع للعميل دلوقتي.`) : ''));
  };
  [pd, pt, rd, rt].forEach((f) => f.input.addEventListener('change', paint));
  paint();
  const form = h('form', { class: 'stack', id: 'dtf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const r2 = calc();
    if (r2.err) { paint(); return; }
    x.pick = r2.pick; x.ret = r2.ret;
    x.q = { ...x.q, days: r2.q.days, base: r2.q.base, mode: r2.q.mode, weeks: r2.q.weeks, restDays: r2.q.restDays, lines: r2.q.lines.map((l) => ({ ...l })), xTotal: r2.q.xTotal, legs: r2.q.legs, delivery: r2.q.delivery, total: r2.q.total, kmAllow: r2.q.kmAllow };
    // A booking made shorter after it was paid: the difference goes back to the customer now and is recorded.
    // (For a car that is already out, it is settled with the deposit when the car comes back.)
    const over = !active ? rentPaid(x) - x.q.total : 0;
    if (over > 0) x.pays.push({ k: 'refund', a: over, m: x.pays.filter((p) => p.k === 'rent').slice(-1).map((p) => p.m)[0] || 'كاش', at: Date.now() });
    if (!persist()) { dlg.close('x'); return; } dlg.close('ok'); toast(over > 0 ? `مواعيد ${conNo(x)} اتغيرت، ويترجع للعميل ${money(over)}` : `مواعيد ${conNo(x)} اتغيرت`);
  } }, h('div', { class: 'form cols' }, pd, pt, rd, rt), out,
  h('p', { class: 'mini' }, `السعر بيتحسب بنفس أسعار العقد وقت ما اتعمل${car ? ` (${money(x.q.daily)} لليوم)` : ''}.`));
  const dlg = openDialog({ title: active ? `مد أو قصّر ${conNo(x)}` : `مواعيد ${conNo(x)}`, body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ المواعيد', kind: 'primary', submit: true, form: 'dtf', close: false }] });
}
async function cancelRental(x) {
  const paid = rentPaid(x);
  if (!await confirmBox(`إلغاء ${conNo(x)}`, `الحجز هيتلغى والعربية تبقى فاضية في الوقت ده.${paid ? ` المدفوع ${money(paid)} هيتسجل مرتجع للعميل.` : ''}`, { ok: 'الغي الحجز', danger: true })) return;
  if (x.status !== 'booked') return;
  x.status = 'cancel';
  if (paid > 0) x.pays.push({ k: 'refund', a: paid, m: 'كاش', at: Date.now() });
  if (!persist()) return; toast(`${conNo(x)} اتلغى`);
}
function payDialog(x, kind) {
  const max = kind === 'rent' ? rentDue(x) : debtOf(x);
  if (max <= 0) { toast('مفيش فلوس باقية على العقد ده'); return; }
  const amt = field({ label: 'المبلغ (ج.م)', name: 'a', type: 'number', value: max, required: true, attrs: { min: '1', max: String(max), inputmode: 'numeric' }, hint: `الباقي ${money(max)}` });
  const m = field({ label: 'طريقة الدفع', name: 'm', type: 'select', options: PAY });
  const form = h('form', { class: 'form cols', id: 'pyf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const a = intOrNaN(amt.input.value);
    if (!(a >= 1 && a <= max)) { setError(amt, `رقم صحيح من 1 لـ ${money(max)}، من غير كسور`); amt.input.focus(); return; }
    x.pays.push({ k: kind, a, m: PAY.includes(m.input.value) ? m.input.value : 'كاش', at: Date.now() });
    if (!persist()) { dlg.close('x'); return; } dlg.close('ok'); toast(`اتسجل ${money(a)} على ${conNo(x)}`);
  } }, amt, m);
  const dlg = openDialog({ title: kind === 'rent' ? `دفع إيجار ${conNo(x)}` : `تحصيل الباقي من ${conNo(x)}`, size: 'sm', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل', kind: 'primary', submit: true, form: 'pyf', close: false }] });
}

// ------------------------------------------------------------------ screen: pickups and returns
function viewDesk() {
  const now = Date.now();
  const act = D().rentals.filter((x) => x.status === 'active').sort((a, b) => a.ret - b.ret);
  const book = D().rentals.filter((x) => x.status === 'booked').sort((a, b) => a.pick - b.pick);
  const host = h('div');
  const rowFor = (x, kind) => {
    const c = custOf(x.cust); const car = carOf(x.car);
    const late = kind === 'in' ? x.ret < now : x.pick < now - HOUR;
    return h(kind === 'in' ? 'a' : 'div', { class: ['pickrow', late && 'late'], href: kind === 'in' ? `#/ret/${x.id}` : null, 'data-fk': `dk-${x.id}` },
      h('span', null, h('b', null, `${c.name}، `, carEl(car)), h('span', { class: 'sub' }, `${conNo(x)}، ${plateTxt(car)}، `, kind === 'in' ? `ترجع ${when(x.ret)}` : `الاستلام ${when(x.pick)}`, x.pIn === 'delivery' && kind === 'in' ? '، نستلمها من عنده' : x.pOut === 'delivery' && kind === 'out' ? '، توصيل' : '')),
      kind === 'in' ? (late ? badge(`متأخرة ${spanT(now - x.ret)}`, 'bad') : badge('استلم', 'info'))
        : h('span', { class: 'row-actions' }, c.blocked ? badge('مايتأجرلوش', 'bad') : null, h('a', { class: 'btn btn-sm btn-ghost', href: `#/contract/${x.id}` }, 'العقد'), x.pick - now <= HAND_EARLY ? h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `dh-${x.id}`, onclick: () => handoutDialog(x) }, 'سلّم') : null));
  };
  const paint = () => {
    if (ui.desk === 'in') mount(host, act.length ? h('div', { class: 'picks' }, act.map((x) => rowFor(x, 'in'))) : h('div', { class: 'card' }, empty(PARKED, 'مفيش عربيات برة', 'كل العربيات في المكتب.')));
    else if (ui.desk === 'out') {
      const soon = book.filter((x) => x.pick <= now + 14 * DAY);
      mount(host, soon.length ? h('div', { class: 'picks' }, soon.map((x) => rowFor(x, 'out'))) : h('div', { class: 'card' }, empty(PARKED, 'مفيش حجوزات جاية', 'الحجوزات الجديدة هتظهر هنا لحد ما العربية تتسلم.')));
    } else paintAll();
  };
  const paintAll = () => {
    const q = h('input', { type: 'search', value: ui.cq, placeholder: 'رقم العقد أو العميل أو العربية', 'aria-label': 'دوّر في العقود', maxlength: '40' });
    const tb = h('tbody');
    const fill = () => {
      const list = D().rentals.filter((x) => (ui.cst === 'all' || x.status === ui.cst) && matches(ui.cq, String(x.no), custOf(x.cust).name, carName(carOf(x.car)), plateTxt(carOf(x.car)))).sort((a, b) => b.pick - a.pick);
      mount(tb, list.slice(0, 60).map((x) => h('tr', { class: 'clickable', onclick: () => { location.hash = `#/contract/${x.id}`; } },
        h('td', { class: 't-main', 'data-l': 'العقد' }, h('a', { class: 'row-link', href: `#/contract/${x.id}` }, conNo(x))), h('td', { 'data-l': 'العميل' }, custOf(x.cust).name),
        h('td', { 'data-l': 'العربية' }, carEl(carOf(x.car))), h('td', { 'data-l': 'من', class: 'nowrap' }, shortWhen(x.out || x.pick)), h('td', { 'data-l': 'القيمة', class: 'num nowrap' }, money(x.q.total)), h('td', { 'data-l': 'الحالة' }, statusBadge(x)))),
      list.length > 60 ? h('tr', null, h('td', { colspan: '6', class: 'muted' }, `بيظهر أحدث 60 من ${num(list.length)}، دوّر عشان توصل للباقي.`)) : null,
      !list.length ? h('tr', null, h('td', { colspan: '6', class: 'muted' }, 'مفيش عقود بالشكل ده.')) : null);
    };
    q.addEventListener('input', () => { ui.cq = cleanText(q.value).slice(0, 40); fill(); });
    fill();
    mount(host, h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon(I.search), q),
      seg('cst', [['all', 'الكل'], ['booked', 'حجز'], ['active', 'شغال'], ['closed', 'اتقفل'], ['cancel', 'اتلغى']], ui.cst, (v) => { ui.cst = v; fill(); }, 'حالة العقد')),
    h('section', { class: 'card' }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' }, h('thead', null, h('tr', null, ['العقد', 'العميل', 'العربية', 'من', 'القيمة', 'الحالة'].map((x) => h('th', { scope: 'col' }, x)))), tb))));
  };
  const lateN = act.filter((x) => x.ret < now).length;
  page('desk', 'desk', 'الاستلام والتسليم', `${carsT(act.length, 'مفيش عربيات')} برة${lateN ? `، منها ${num(lateN)} متأخرة` : ''}، و${pl(book.length, ['حجز', 'حجزين', 'حجوزات'], 'مفيش حجوزات')} مستني التسليم`,
    [h('a', { class: 'btn btn-primary', href: '#/new' }, icon(I.plus), 'عقد جديد')],
    h('div', { class: 'toolbar' }, seg('desk', [['in', 'راجعة', act.length], ['out', 'طالعة', book.filter((x) => x.pick <= now + 14 * DAY).length], ['all', 'كل العقود']], ui.desk, (v) => { ui.desk = v; paint(); }, 'نوع الشغل')),
    host);
  paint();
}

let rd = null;
function viewRet(id) {
  const x = rentOf(id);
  if (!x || x.status !== 'active') {
    page('ret', 'desk', 'استلام العربية', null, null, h('div', { class: 'card' }, empty(PARKED, x ? 'العقد ده مش شغال' : 'العقد مش موجود', x ? 'العربية دي مش برة دلوقتي.' : null, h('a', { class: 'btn', href: x ? `#/contract/${x.id}` : '#/desk' }, x ? 'افتح العقد' : 'الاستلام والتسليم'))));
    return;
  }
  const now = Date.now();
  if (!rd || rd.id !== x.id) rd = { id: x.id, d: iso(new Date(now)), t: hhmm(now), kmIn: '', fuelIn: x.fuelOut, lateH: null, dmg: [], got: null, gotM: 'كاش', refM: x.dep ? x.dep.m : 'كاش' };
  const c = custOf(x.cust); const car = carOf(x.car);
  const backAt = () => (isDate(rd.d) && isTime(rd.t) ? at(rd.d, rd.t) : NaN);
  const autoLate = () => { const b = backAt(); return Number.isFinite(b) ? lateHoursFrom(x.ret, b, x.q.grace) : 0; };
  // An empty late-hours field goes back to the automatic count; anything else must be a whole number 0 to 720.
  const curLate = () => (rd.lateH === null ? autoLate() : rd.lateH);
  const lateOk = () => { const v = curLate(); return Number.isInteger(v) && v >= 0 && v <= 720; };
  const kmNum = () => intOrNaN(rd.kmIn);
  const kmOk = () => { const k = kmNum(); return Number.isFinite(k) && k >= x.kmOut && k <= x.kmOut + 30000; };
  const draftS = () => settleOf(x, { kmIn: kmNum(), fuelIn: rd.fuelIn, lateH: curLate(), dmg: rd.dmg });
  const sumHost = h('div', { class: 'stack' });
  const lateF = field({ label: 'ساعات التأخير', name: 'late', type: 'number', value: curLate(), attrs: { min: '0', max: '720', inputmode: 'numeric' }, hint: `محسوبة من ميعاد الرجوع ${when(x.ret)} بعد سماح ${num(x.q.grace)} دقيقة. تقدر تعدّلها، ولو فضّيتها بترجع تتحسب لوحدها.` });
  const paintSum = () => {
    // No settlement until the odometer is typed: with no reading it would assume 0 km and show a refund that is not real.
    if (!kmOk() || !lateOk()) {
      mount(sumHost, h('h2', { id: 'st-h' }, 'التسوية'),
        h('p', { class: 'notice' }, !kmOk() ? `اكتب العداد وقت الرجوع (من ${num(x.kmOut)} كم) عشان تظهر التسوية.` : 'ساعات التأخير رقم صحيح من 0 لـ 720، أو سيب الخانة فاضية عشان تتحسب لوحدها.'),
        h('button', { type: 'button', class: 'btn btn-primary btn-block', onclick: finish }, icon(I.check, 'ic-sm'), 'قفّل العقد واستلم العربية'));
      return;
    }
    const s = draftS();
    const gotDef = rd.got === null ? s.owe : rd.got;
    const gotF = s.owe > 0 ? field({ label: 'اتحصّل منه دلوقتي (ج.م)', name: 'got', type: 'number', value: Number.isFinite(gotDef) ? gotDef : '', attrs: { min: '0', max: String(s.owe), inputmode: 'numeric' }, hint: 'الباقي بيفضل دين على العميل لحد ما يتحصّل' }) : null;
    if (gotF) gotF.input.addEventListener('input', () => { const raw = gotF.input.value.trim(); const v = intOrNaN(raw); rd.got = raw === '' ? 0 : v; setError(gotF, Number.isFinite(v) && v >= 0 && v <= s.owe || raw === '' ? '' : `رقم صحيح من 0 لـ ${money(s.owe)}`); });
    const mF = field({ label: s.refund > 0 ? 'المرتجع هيترجع بـ' : 'طريقة الدفع', name: 'pm', type: 'select', value: s.refund > 0 ? rd.refM : rd.gotM, options: PAY });
    mF.input.addEventListener('change', () => { const v = PAY.includes(mF.input.value) ? mF.input.value : 'كاش'; if (s.refund > 0) rd.refM = v; else rd.gotM = v; });
    mount(sumHost, h('h2', { id: 'st-h' }, 'التسوية'), settleBox(s, x), s.owe > 0 || s.refund > 0 ? h('div', { class: 'form' }, gotF, mF) : null,
      h('button', { type: 'button', class: 'btn btn-primary btn-block', onclick: finish }, icon(I.check, 'ic-sm'), 'قفّل العقد واستلم العربية'));
  };
  const finish = async () => {
    const b = backAt(); const k = kmNum(); const lh = curLate();
    const errs = [];
    if (!Number.isFinite(b)) errs.push('حدد يوم وساعة الرجوع.');
    else if (b < (x.out || x.pick)) errs.push('ميعاد الرجوع قبل ميعاد التسليم.');
    else if (b > Date.now() + 10 * MIN) errs.push('ميعاد الرجوع لسه مجاش.');
    if (!Number.isFinite(k)) errs.push('اكتب العداد وقت الرجوع.');
    else if (k < x.kmOut) errs.push(`العداد مايقلّش عن عداد التسليم ${num(x.kmOut)} كم.`);
    else if (k > x.kmOut + 30000) errs.push('العداد أكبر من المعقول، راجعه.');
    if (!(Number.isInteger(lh) && lh >= 0 && lh <= 720)) errs.push('ساعات التأخير رقم صحيح من 0 لـ 720.');
    if (rd.dmg.some((d) => !(d.cost >= 0 && d.cost <= 500000))) errs.push('تقدير التصليح من 0 لـ 500,000.');
    const s = errs.length ? null : settleOf(x, { kmIn: k, fuelIn: rd.fuelIn, lateH: lh, dmg: rd.dmg });
    const got = s && s.owe > 0 ? (rd.got === null ? s.owe : rd.got) : 0;
    if (s && s.owe > 0 && !(Number.isInteger(got) && got >= 0 && got <= s.owe)) errs.push(`المبلغ اللي اتحصّل رقم صحيح من 0 لـ ${money(s.owe)}.`);
    if (errs.length) { const e = $('#rt-err'); e.textContent = errs.join(' '); e.hidden = false; e.focus(); return; }
    // Rent paid above a shortened contract goes back with the deposit. It is recorded as a refund payment so
    // the paid totals, the customer's total and the deposit report all stay right.
    const refRent = Math.min(s.credit, s.refund);
    const refDep = s.refund - refRent;
    const msg = s.refund > 0 ? `هيترجع للعميل ${money(s.refund)}${refRent ? ` (${money(refDep)} من التأمين و${money(refRent)} إيجار مدفوع زيادة)` : ' من التأمين'}.` : s.owe > 0 ? `العميل عليه ${money(s.owe)}، اتحصّل ${money(got)}.` : 'التأمين غطّى كل الرسوم بالظبط.';
    if (!await confirmBox(`قفل ${conNo(x)}`, `${msg} العربية هترجع المكتب وتتجهز ${hrsT(int(S().buffer, 0, 24))} قبل أي تسليم.`, { ok: 'قفّل العقد' })) return;
    if (x.status !== 'active') return;
    x.status = 'closed';
    const t = Date.now();
    x.back = { at: b, kmIn: k, fuelIn: rd.fuelIn, lateH: lh, dmg: rd.dmg.map((d) => ({ z: d.z, note: d.note, cost: d.cost })), s, refM: rd.refM, got, refRent };
    if (got > 0) x.pays.push({ k: 'extra', a: got, m: rd.gotM, at: t });
    if (refRent > 0) x.pays.push({ k: 'refund', a: refRent, m: rd.refM, at: t });
    if (car) { car.km = Math.max(car.km, k); car.dmg = Array.from(new Set([...car.dmg, ...x.dmgOut, ...rd.dmg.map((d) => d.z)])); }
    if (!persist()) return;
    rd = null;
    toast(`${conNo(x)} اتقفل والعربية رجعت`);
    location.hash = `#/contract/${x.id}`;
  };
  const dF = field({ label: 'يوم الرجوع', name: 'bd', type: 'date', value: rd.d, required: true });
  const tF = field({ label: 'ساعة الرجوع', name: 'bt', type: 'time', value: rd.t, required: true });
  const onWhen = () => { rd.d = dF.input.value; rd.t = tF.input.value; lateF.input.placeholder = String(autoLate()); if (rd.lateH === null && lateF.input.value.trim() !== '') lateF.input.value = String(autoLate()); paintSum(); };
  dF.input.min = iso(new Date(x.out || x.pick)); dF.input.max = today();
  lateF.input.placeholder = String(autoLate());
  dF.input.addEventListener('change', onWhen); tF.input.addEventListener('change', onWhen);
  const kmF = field({ label: 'العداد وقت الرجوع (كم)', name: 'kmIn', type: 'number', value: rd.kmIn, required: true, attrs: { min: String(x.kmOut), max: String(x.kmOut + 30000), inputmode: 'numeric' }, hint: `اتسلمت على ${num(x.kmOut)} كم، والمسموح ${num(x.q.kmAllow)} كم` });
  kmF.input.addEventListener('input', () => { rd.kmIn = latinDigits(kmF.input.value).slice(0, 7); paintSum(); });
  lateF.input.addEventListener('input', () => {
    const raw = lateF.input.value.trim();
    rd.lateH = raw === '' ? null : intOrNaN(raw);
    setError(lateF, lateOk() ? '' : 'رقم صحيح من 0 لـ 720، أو سيبها فاضية تتحسب لوحدها');
    paintSum();
  });
  const dHost = h('div'); const zl = h('ul', { class: 'zlist' });
  const paintD = (focusK) => {
    mount(dHost, diagram({ old: x.dmgOut, neu: rd.dmg.map((d) => d.z), mode: 'ret', onPick: (k) => damageDialog(k) }));
    mount(zl, [...x.dmgOut.map((z) => h('li', null, h('span', { class: 'zn old' }, num(ZONE[z].n)), h('span', null, ZONE[z].l), h('span', { class: 'mini' }, 'قديم، مش بيتحسب'))),
      ...rd.dmg.map((d) => h('li', null, h('span', { class: 'zn new' }, num(ZONE[d.z].n)), h('span', null, `${ZONE[d.z].l}${d.note ? `: ${d.note}` : ''}`), h('button', { type: 'button', class: 'btn btn-sm', onclick: () => damageDialog(d.z) }, money(d.cost)))),
      !x.dmgOut.length && !rd.dmg.length ? h('li', null, h('span'), h('span', { class: 'muted' }, 'مفيش خدوش. دوس على أي جزء فيه ضرر جديد.'), h('span')) : null]);
    if (focusK) { const zb = dHost.querySelectorAll('.zone')[ZONE[focusK].n - 1]; if (zb) zb.focus(); }
  };
  const damageDialog = (k) => {
    const cur = rd.dmg.find((d) => d.z === k);
    const note = field({ label: 'وصف الضرر', name: 'dn', value: cur ? cur.note : '', attrs: { maxlength: '120' }, hint: 'زي: خدش طويل في الدهان، خبطة، شرخ' });
    const cost = field({ label: 'تقدير التصليح (ج.م)', name: 'dc', type: 'number', value: cur ? cur.cost : '', required: true, attrs: { min: '0', max: '500000', inputmode: 'numeric' } });
    const form = h('form', { class: 'form', id: 'dmf', novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const v = intOrNaN(cost.input.value);
      if (!(v >= 0 && v <= 500000)) { setError(cost, 'رقم صحيح من 0 لـ 500,000'); cost.input.focus(); return; }
      const rec = { z: k, note: cleanText(note.input.value).trim().slice(0, 120), cost: v };
      rd.dmg = [...rd.dmg.filter((d) => d.z !== k), rec];
      dlg.close('ok'); paintD(k); paintSum();
    } }, note, cost);
    const acts = [{ label: 'رجوع', kind: 'ghost' }];
    if (cur) acts.unshift({ label: 'شيل العلامة', kind: 'ghost', icon: I.trash, onClick: () => { rd.dmg = rd.dmg.filter((d) => d.z !== k); setTimeout(() => { paintD(k); paintSum(); }, 0); } });
    acts.push({ label: 'احفظ', kind: 'primary', submit: true, form: 'dmf', close: false });
    const dlg = openDialog({ title: `${ZONE[k].n}. ${ZONE[k].l}`, size: 'sm', body: form, actions: acts });
  };
  paintD();
  const err = h('p', { class: 'notice bad', id: 'rt-err', role: 'alert', tabindex: '-1', hidden: true });
  page('ret', 'desk', { t: `استلام ${carName(car)}`, n: () => ['استلام ', carEl(car)] }, `${conNo(x)}، ${c.name}، كان المفروض ترجع ${when(x.ret)}`,
    [h('a', { class: 'btn', href: `#/contract/${x.id}` }, icon(I.doc), 'العقد')],
    isLate(x) ? h('p', { class: 'notice bad mb' }, `العربية متأخرة ${spanT(now - x.ret)}. ساعات التأخير بتتحسب لوحدها من ميعاد الرجوع اللي هتكتبه.`) : null,
    h('div', { class: 'wz' },
      h('section', { class: 'card wz-body', 'aria-label': 'بيانات الرجوع' },
        h('div', { class: 'form cols' }, dF, tF, kmF, lateF),
        fuelPicker(rd.fuelIn, (v) => { rd.fuelIn = v; paintSum(); }, `البنزين وقت الرجوع (اتسلمت ${fuelText(x.fuelOut)})`),
        h('div', null, h('span', { class: 'kick' }, 'دوس على أي جزء فيه ضرر جديد، واكتب الوصف وتقدير التصليح. الأصفر خدوش قديمة من وقت التسليم.'), h('div', { class: 'diag-wrap' }, dHost, zl)),
        err),
      h('aside', { class: 'card sum-card wz-sum', 'aria-labelledby': 'st-h' }, sumHost)));
  paintSum();
}

// ------------------------------------------------------------------ screen: customers
function custStats(c) {
  const rs = D().rentals.filter((x) => x.cust === c.id);
  const done = rs.filter((x) => x.status !== 'cancel');
  // What the customer actually left with us: rent (net of refunds), charges paid, and the part of the deposit kept.
  const paid = sum(rs, (x) => rentPaid(x) + paidK(x, 'extra') + depKeptOf(x));
  const debt = sum(rs, debtOf);
  const now = Date.now();
  const last = done.filter((x) => x.pick <= now).sort((a, b) => b.pick - a.pick)[0];
  const next = done.filter((x) => x.pick > now).sort((a, b) => a.pick - b.pick)[0];
  return { rs, n: done.length, paid, debt, last, next };
}
function viewCustomers() {
  const tb = h('tbody');
  const fill = () => {
    const list = D().customers.map((c) => [c, custStats(c)]).filter(([c, s]) => matches(ui.custQ, c.name, c.phone, c.area) && (ui.custF === 'all' || (ui.custF === 'blocked' && c.blocked) || (ui.custF === 'debt' && s.debt > 0)))
      .sort((a, b) => (b[1].last ? b[1].last.pick : 0) - (a[1].last ? a[1].last.pick : 0));
    mount(tb, list.length ? list.map(([c, s]) => h('tr', { class: ['clickable', c.blocked && 'blocked'], onclick: () => custDialog(c.id) },
      h('td', { class: 't-main', 'data-l': 'العميل' }, h('button', { type: 'button', class: 'linkish row-link', 'data-fk': `cu-${c.id}`, onclick: (e) => { e.stopPropagation(); custDialog(c.id); } }, c.name)),
      h('td', { 'data-l': 'الموبايل' }, h('span', { class: 'ltr' }, fmtPhone(c.phone))), h('td', { 'data-l': 'المنطقة' }, c.area),
      h('td', { 'data-l': 'العقود', class: 'num' }, num(s.n)), h('td', { 'data-l': 'إجمالي اللي دفعه', class: 'num' }, money(s.paid)),
      h('td', { 'data-l': 'آخر مرة' }, s.last ? fmtDate(new Date(s.last.pick)) : 'لسه', s.next ? h('span', { class: 'mini', style: { display: 'block' } }, `حجز ${dayWhen(iso(new Date(s.next.pick)))}`) : null),
      h('td', { 'data-l': 'الحالة' }, c.blocked ? h('span', { class: 'flag' }, badge('مايتأجرلوش تاني', 'bad')) : s.debt ? badge(`عليه ${money(s.debt)}`, 'warn') : badge('تمام', 'ok'))))
      : h('tr', null, h('td', { colspan: '7', class: 'muted' }, 'مفيش عملاء بالشكل ده.')));
  };
  const q = h('input', { type: 'search', value: ui.custQ, placeholder: 'الاسم أو الموبايل أو المنطقة', 'aria-label': 'دوّر على عميل', maxlength: '40', oninput: (e) => { ui.custQ = cleanText(e.target.value).slice(0, 40); fill(); } });
  const nb = D().customers.filter((c) => c.blocked).length;
  page('customers', 'customers', 'العملاء', `${cnt(D().customers.length, 'عميل واحد', 'عميلين', 'عملاء', 'عميل', 'مفيش عملاء')}${nb ? `، ${nb === 1 ? 'واحد' : nb === 2 ? 'اتنين' : num(nb)} عليهم علامة مايتأجرلوش` : ''}`,
    [h('button', { type: 'button', class: 'btn btn-primary', onclick: () => custEdit(null) }, icon(I.plus), 'عميل جديد')],
    h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon(I.search), q), seg('cuf', [['all', 'الكل'], ['blocked', 'مايتأجرلوش'], ['debt', 'عليهم فلوس']], ui.custF, (v) => { ui.custF = v; fill(); }, 'فلتر العملاء')),
    h('section', { class: 'card' }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['العميل', 'الموبايل', 'المنطقة', 'العقود', 'إجمالي اللي دفعه', 'آخر مرة', 'الحالة'].map((x) => h('th', { scope: 'col' }, x)))), tb))));
  fill();
}
function custDialog(id) {
  const c = D().customers.find((x) => x.id === id);
  if (!c) { toast('العميل مش موجود', 'bad'); return; }
  const s = custStats(c);
  const kv = (l, v) => h('div', null, h('span', null, l), h('b', null, v));
  const body = [
    c.blocked ? h('div', { class: 'notice bad', role: 'alert' }, h('b', null, 'مايتأجرلوش تاني. '), `السبب: ${reasonT(c.blocked)}.`, c.blockedAt ? h('div', { class: 'mini' }, `اتعلّم عليه ${fmtDate(new Date(c.blockedAt), { year: true })}`) : null) : null,
    h('div', { class: 'kv mt' }, kv('الموبايل', h('span', { class: 'ltr' }, fmtPhone(c.phone))), kv('المنطقة', c.area), kv('الرخصة (مخفية)', h('span', { class: 'masked' }, c.lic)), kv('الرقم القومي (مخفي)', h('span', { class: 'masked' }, c.nid)),
      kv('عميل من', fmtDate(c.since, { year: true })), kv('عقود', num(s.n)), kv('إجمالي اللي دفعه', money(s.paid)), kv('عليه', money(s.debt))),
    c.note ? h('p', { class: 'notice mt' }, h('b', null, 'ملاحظات: '), c.note) : null,
    h('h3', { class: 'mt', style: { fontSize: '15px' } }, 'سجل الإيجار'),
    s.rs.length ? h('ul', { class: 'zlist' }, s.rs.sort((a, b) => b.pick - a.pick).slice(0, 12).map((x) => h('li', null, h('span', { class: 'zn' }, String(x.q.days)),
      h('a', { href: `#/contract/${x.id}`, onclick: () => { const d = document.querySelector('dialog.dlg[open]'); if (d) d.close('nav'); } }, `${conNo(x)}، `, carEl(carOf(x.car)), `، ${fmtDate(new Date(x.pick))}`), statusBadge(x)))) : h('p', { class: 'muted' }, 'لسه ماأجّرش.'),
  ];
  const acts = [];
  if (!s.rs.length) acts.push({ label: 'امسح العميل', kind: 'ghost', icon: I.trash, onClick: () => { setTimeout(() => removeCust(c), 0); } });
  acts.push({ label: c.blocked ? 'شيل علامة مايتأجرلوش' : 'مايتأجرلوش تاني', kind: 'ghost', icon: I.ban, onClick: () => { setTimeout(() => blockDialog(c), 0); } });
  acts.push({ label: 'تعديل', icon: I.edit, onClick: () => { setTimeout(() => custEdit(c), 0); } });
  if (!c.blocked) acts.push({ label: 'عقد جديد ليه', kind: 'primary', onClick: () => { wz = newDraft(); wz.cust = c.id; wz.from = ''; location.hash = '#/new'; } });
  openDialog({ title: c.name, size: 'lg', body, actions: acts });
}
function blockDialog(c) {
  if (c.blocked) {
    confirmBox('شيل علامة مايتأجرلوش', `${c.name} هيقدر يأجر تاني. السبب اللي كان مكتوب: ${reasonT(c.blocked)}.`, { ok: 'شيل العلامة' }).then((ok) => {
      if (!ok) return; c.blocked = ''; c.blockedAt = 0; if (!persist()) return; toast(`${c.name} يقدر يأجر تاني`);
    });
    return;
  }
  const reason = field({ label: 'السبب', name: 'reason', type: 'textarea', rows: 3, required: true, attrs: { maxlength: '200' }, hint: 'السبب هيظهر لأي موظف يحاول يعمل له عقد' });
  const form = h('form', { class: 'form', id: 'blf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const v = visibleText(reason.input.value);
    if (v.length < 5) { setError(reason, 'اكتب السبب في جملة واضحة'); reason.input.focus(); return; }
    c.blocked = v.slice(0, 200); c.blockedAt = Date.now(); if (!persist()) { dlg.close('x'); return; } dlg.close('ok'); toast(`${c.name} اتعلّم عليه مايتأجرلوش تاني`);
  } }, h('p', { class: 'muted' }, `مش هيقدر حد يعمل عقد جديد لـ ${c.name} أو يسلّمه عربية لحد ما العلامة تتشال.`), reason);
  const dlg = openDialog({ title: `مايتأجرلوش تاني: ${c.name}`, size: 'sm', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'علّم عليه', kind: 'danger', submit: true, form: 'blf', close: false }] });
}
async function removeCust(c) {
  if (D().rentals.some((x) => x.cust === c.id)) { toast('العميل ده ليه عقود، مينفعش يتمسح', 'warn'); return; }
  if (!await confirmBox('مسح العميل', `${c.name} هيتمسح من النظام.`, { ok: 'امسح', danger: true })) return;
  D().customers = D().customers.filter((x) => x !== c);
  if (!persist()) return; toast('العميل اتمسح');
}
function custEdit(c) {
  const isNew = !c;
  const f = {
    name: field({ label: 'الاسم', name: 'name', value: c ? c.name : '', required: true, attrs: { maxlength: '60', autocomplete: 'off' } }),
    phone: field({ label: 'الموبايل', name: 'phone', type: 'tel', value: c ? c.phone : '', required: true, attrs: { maxlength: '16', inputmode: 'tel', autocomplete: 'off' } }),
    area: field({ label: 'المنطقة', name: 'area', type: 'select', value: c ? c.area : AREAS[0], options: AREAS }),
    lic: field({ label: 'رقم الرخصة', name: 'lic', value: '', attrs: { maxlength: '16', inputmode: 'numeric', autocomplete: 'off' }, hint: c ? `المحفوظ: ${c.lic}. سيبه فاضي لو مش هتغيّره.` : 'بيتحفظ مخفي' }),
    nid: field({ label: 'الرقم القومي', name: 'nid', value: '', attrs: { maxlength: '14', inputmode: 'numeric', autocomplete: 'off' }, hint: c ? `المحفوظ: ${c.nid}. سيبه فاضي لو مش هتغيّره.` : '14 رقم، بيتحفظ مخفي' }),
    note: field({ label: 'ملاحظات', name: 'note', type: 'textarea', rows: 2, value: c ? c.note : '', wide: true, attrs: { maxlength: '200' } }),
  };
  const consent = isNew ? h('label', { class: 'check wide' }, h('input', { type: 'checkbox', name: 'ok' }), 'العميل موافق إننا نحتفظ ببياناته عشان العقود والتواصل بخصوص الإيجار بس.') : null;
  const form = h('form', { class: 'form cols', id: 'cuf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    Object.values(f).forEach((x) => setError(x, ''));
    let bad = null;
    const nm = visibleText(f.name.input.value);
    const ph = normPhone(f.phone.input.value);
    const lic = latinDigits(f.lic.input.value).replace(/\D/g, '');
    const nid = latinDigits(f.nid.input.value).replace(/\D/g, '');
    if (nm.length < 2) { setError(f.name, 'اكتب الاسم'); bad = bad || f.name; }
    if (!ph) { setError(f.phone, 'رقم مصري 11 رقم يبدأ بـ 01'); bad = bad || f.phone; } else if (D().customers.some((x) => x !== c && x.phone === ph)) { setError(f.phone, 'الرقم ده متسجل لعميل تاني'); bad = bad || f.phone; }
    if ((isNew || lic) && lic.length < 6) { setError(f.lic, '6 أرقام على الأقل'); bad = bad || f.lic; }
    if ((isNew || nid) && nid.length !== 14) { setError(f.nid, '14 رقم'); bad = bad || f.nid; }
    if (isNew && !form.elements.ok.checked) { toast('لازم موافقة العميل على حفظ بياناته', 'warn'); bad = bad || { input: form.elements.ok }; }
    if (bad) { bad.input.focus(); return; }
    const rec = { name: nm.slice(0, 60), phone: ph, area: AREAS.includes(f.area.input.value) ? f.area.input.value : AREAS[0], note: cleanText(f.note.input.value).trim().slice(0, 200) };
    if (lic) rec.lic = maskDigits(lic);
    if (nid) rec.nid = maskDigits(nid);
    if (isNew) D().customers.push({ id: uid('c'), ...rec, lic: rec.lic, nid: rec.nid, since: today(), blocked: '', blockedAt: 0 });
    else Object.assign(c, rec);
    if (!persist()) { dlg.close('x'); return; } dlg.close('ok'); toast(isNew ? 'العميل اتسجل' : 'اتحفظت بيانات العميل');
  } }, f.name, f.phone, f.area, f.lic, f.nid, f.note,
  h('p', { class: 'notice wide' }, 'نسخة تجريبية: الرخصة والرقم القومي بيتحفظوا مخفيين (أول رقمين وآخر رقمين بس). ماتكتبش بيانات حقيقية.'), consent);
  const dlg = openDialog({ title: isNew ? 'عميل جديد' : `تعديل ${c.name}`, size: 'lg', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', submit: true, form: 'cuf', close: false }] });
}

// ------------------------------------------------------------------ screen: maintenance
function viewMaint() {
  const now = Date.now();
  const due = maintDue(now);
  const inNow = D().maint.filter((m) => m.open && m.start <= now);
  const planned = D().maint.filter((m) => m.open && m.start > now).sort((a, b) => a.start - b.start);
  const ms = monthStart(now);
  const costMonth = sum(D().maint.filter((m) => m.start >= ms && m.start <= now), (m) => m.cost);
  const bad = due.filter((d) => d.state !== 'ok');
  const byCar = D().cars.map((c) => [c, due.filter((d) => d.car === c)]).sort((a, b) => Math.min(...a[1].map((d) => d.sort)) - Math.min(...b[1].map((d) => d.sort)));
  const histHost = h('tbody');
  const fillHist = () => {
    const list = D().maint.filter((m) => !m.open && (ui.mcar === 'all' || m.car === ui.mcar)).sort((a, b) => b.start - a.start);
    mount(histHost, list.length ? list.slice(0, 40).map((m) => h('tr', null, h('td', { class: 't-main', 'data-l': 'العربية' }, carEl(carOf(m.car))), h('td', { 'data-l': 'الشغل' }, MTYPES[m.type]), h('td', { 'data-l': 'التاريخ' }, fmtDate(new Date(m.start), { year: true })),
      h('td', { 'data-l': 'العداد', class: 'num' }, m.km ? `${num(m.km)} كم` : ''), h('td', { 'data-l': 'التكلفة', class: 'num' }, money(m.cost)), h('td', { 'data-l': 'ملاحظة' }, m.note || '')))
      : h('tr', null, h('td', { colspan: '6', class: 'muted' }, 'مفيش صيانة متسجلة.')));
  };
  const cell = (d) => h('td', { 'data-l': d.k === 'oil' ? 'الزيت' : d.k === 'license' ? 'الرخصة' : 'التأمين' }, h('span', { class: 'stack', style: { gap: '2px' } }, badge(dueWord(d.state), dueTone(d.state)), h('span', { class: 'mini' }, d.short)));
  fillHist();
  page('maint', 'maint', 'الصيانة', `${pl(bad.length, ['حاجة', 'حاجتين', 'حاجات'], 'مفيش حاجة')} مستحقة أو قربت، الزيت كل ${num(S().oilEvery)} كم`,
    [h('button', { type: 'button', class: 'btn btn-primary', onclick: () => maintDialog() }, icon(I.wrench), 'سجّل صيانة')],
    h('div', { class: 'stats' },
      stat(I.wrench, 'في الصيانة دلوقتي', num(inNow.length), inNow.length ? inNow.map((m) => carOf(m.car).model).join('، ') : 'كل العربيات شغالة'),
      stat(I.cal, 'صيانة متسجلة جاية', num(planned.length), planned.length ? `أقربها ${dayWhen(iso(new Date(planned[0].start)))}` : 'مفيش'),
      stat(I.alert, 'مستحق أو قرب', num(bad.length), `${num(bad.filter((d) => d.state === 'over').length)} عدّى ميعاده`),
      stat(I.money, 'تكلفة الصيانة الشهر ده', money(costMonth), 'من أول الشهر')),
    inNow.length || planned.length ? h('section', { class: 'card mb', 'aria-labelledby': 'mn-h' }, cardHead('mn-h', 'في الصيانة أو متسجلة'),
      h('ul', { class: 'duelist' }, [...inNow, ...planned].map((m) => h('li', null, h('div', { class: 'grow' }, h('div', null, h('b', null, carEl(carOf(m.car))), `، ${MTYPES[m.type]}`), h('div', { class: 'sub' }, `${maintSpan(m, now)}${m.note ? `، ${m.note}` : ''}`)),
        m.start <= now ? badge('شغالة', 'bad') : badge('جاية', 'info'), h('button', { type: 'button', class: 'btn btn-sm', onclick: () => closeMaint(m) }, m.start <= now ? 'رجعت' : 'الغي'))))) : null,
    h('section', { class: 'card mb', 'aria-labelledby': 'md-h' }, cardHead('md-h', 'المواعيد المستحقة لكل عربية'),
      h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' }, h('thead', null, h('tr', null, ['العربية', 'غيار الزيت', 'الرخصة', 'التأمين', ''].map((x) => h('th', { scope: 'col' }, x)))),
        h('tbody', null, byCar.map(([c, ds]) => h('tr', null, h('td', { class: 't-main', 'data-l': 'العربية' }, h('a', { class: 'row-link', href: `#/car/${c.id}` }, carEl(c)), h('div', { class: 'mini' }, `${plateTxt(c)}، ${num(c.km)} كم`)),
          ...ds.map(cell), h('td', { 'data-l': '' }, h('button', { type: 'button', class: 'btn btn-sm', onclick: () => maintDialog(c.id) }, 'سجّل')))))))),
    h('section', { class: 'card', 'aria-labelledby': 'mh-h' }, cardHead('mh-h', 'سجل الصيانة اللي خلصت'),
      h('div', { class: 'card-pad', style: { paddingBottom: '0' } }, h('label', { class: 'sr', for: 'mcar' }, 'العربية'), h('select', { id: 'mcar', style: { maxWidth: '320px' }, onchange: (e) => { ui.mcar = D().cars.some((c) => c.id === e.target.value) ? e.target.value : 'all'; fillHist(); } },
        h('option', { value: 'all', selected: ui.mcar === 'all' }, 'كل العربيات'), D().cars.map((c) => h('option', { value: c.id, selected: ui.mcar === c.id }, `${carName(c)}، ${plateTxt(c)}`)))),
      h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' }, h('thead', null, h('tr', null, ['العربية', 'الشغل', 'التاريخ', 'العداد', 'التكلفة', 'ملاحظة'].map((x) => h('th', { scope: 'col' }, x)))), histHost))));
}
function maintDialog(carId) {
  const now = Date.now();
  const car0 = carId ? carOf(carId) : D().cars[0];
  const carF = field({ label: 'العربية', name: 'car', type: 'select', value: car0.id, options: D().cars.map((c) => [c.id, `${carName(c)}، ${plateTxt(c)}`]) });
  const typeF = field({ label: 'نوع الشغل', name: 'type', type: 'select', value: 'oil', options: Object.keys(MTYPES).map((k) => [k, MTYPES[k]]) });
  const sF = field({ label: 'من يوم', name: 'sd', type: 'date', value: today(), required: true, attrs: dateAttrs(MAINT_BACK, MAINT_AHEAD) });
  const eF = field({ label: 'لحد يوم (الرجوع المتوقع)', name: 'ed', type: 'date', value: today(), required: true, attrs: dateAttrs(MAINT_BACK, MAINT_AHEAD), hint: 'العربية بتتقفل في التقويم الأيام دي كلها، بحد أقصى 90 يوم' });
  const costF = field({ label: 'التكلفة (ج.م)', name: 'cost', type: 'number', value: 0, attrs: { min: '0', max: '500000', inputmode: 'numeric' } });
  const kmF = field({ label: 'العداد (كم)', name: 'km', type: 'number', value: car0.km, attrs: { min: '0', max: '999999', inputmode: 'numeric' } });
  const noteF = field({ label: 'ملاحظة', name: 'note', value: '', wide: true, attrs: { maxlength: '120' } });
  const out = h('div', { class: 'wide', 'aria-live': 'polite' });
  carF.input.addEventListener('change', () => { const c = carOf(carF.input.value); if (c) kmF.input.value = String(c.km); });
  const form = h('form', { class: 'form cols', id: 'mtf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    [sF, eF, costF, kmF].forEach((f) => setError(f, '')); mount(out);
    const c = carOf(carF.input.value);
    const type = has(MTYPES, typeF.input.value) ? typeF.input.value : 'other';
    const sd = sF.input.value; const ed = eF.input.value;
    let bad = null;
    if (!isDate(sd)) { setError(sF, 'اختار اليوم'); bad = bad || sF; }
    if (!isDate(ed)) { setError(eF, 'اختار اليوم'); bad = bad || eF; } else if (isDate(sd) && ed < sd) { setError(eF, 'لازم يبقى بعد يوم البداية أو نفسه'); bad = bad || eF; }
    // Only dates within a year back and a year ahead, so a typo in the year can never be saved.
    if (isDate(sd) && !inWin(at(sd, '12:00'), MAINT_BACK, MAINT_AHEAD)) { setError(sF, 'من سنة فاتت لحد سنة جاية بس'); bad = bad || sF; }
    if (isDate(ed) && !inWin(at(ed, '12:00'), MAINT_BACK, MAINT_AHEAD)) { setError(eF, 'من سنة فاتت لحد سنة جاية بس'); bad = bad || eF; }
    else if (isDate(sd) && isDate(ed) && ed >= sd && at(ed, '12:00') - at(sd, '12:00') > MAINT_MAX) { setError(eF, 'أطول صيانة 90 يوم'); bad = bad || eF; }
    const cost = intOrNaN(costF.input.value); const km = intOrNaN(kmF.input.value);
    if (!(cost >= 0 && cost <= 500000)) { setError(costF, 'رقم صحيح من 0 لـ 500,000'); bad = bad || costF; }
    if (!(km >= 0 && km <= 999999)) { setError(kmF, 'رقم صحيح'); bad = bad || kmF; }
    if (!c) { bad = bad || carF; }
    if (bad) { bad.input.focus(); return; }
    const past = ed < today();
    const start = sd === today() ? now : at(sd, '00:00');
    const end = nextDayMs(at(ed, '00:00'));
    if (!past) {
      const blocks = blocksFor(c.id).filter((b) => b.kind === 'rent');
      const hit = findConflict(blocks, start, end, bufMs());
      if (hit) { mount(out, h('p', { class: 'notice bad', role: 'alert' }, 'مينفعش تقفل ', carEl(c), ` الأيام دي: ${blockText(hit)} غيّر الحجز الأول أو اختار أيام تانية.`)); return; }
      if (start <= now && D().maint.some((m) => m.car === c.id && m.open && m.start <= now)) { mount(out, h('p', { class: 'notice bad', role: 'alert' }, 'العربية دي في الصيانة دلوقتي، قفّل الصيانة اللي شغالة الأول.')); return; }
    }
    const m = { id: uid('m'), car: c.id, type, start: past ? at(sd, '10:00') : start, end: past ? Math.max(at(sd, '10:00') + 4 * HOUR, at(ed, '16:00')) : end, cost, km: type === 'oil' ? km : Math.max(0, km), note: cleanText(noteF.input.value).trim().slice(0, 120), open: !past };
    D().maint.push(m);
    if (km > c.km && km <= c.km + 5000) c.km = km;
    if (type === 'oil') c.oilKm = Math.min(km, c.km);
    const yearOn = (d) => { const base = d > today() ? d : today(); const x = toDate(base); const nx = iso(new Date(x.getFullYear() + 1, x.getMonth(), x.getDate())); return inWin(at(nx, '12:00'), EXP_BACK, EXP_AHEAD) ? nx : d; };
    if (type === 'license') c.licExp = yearOn(c.licExp);
    if (type === 'insurance') c.insExp = yearOn(c.insExp);
    if (!persist()) { dlg.close('x'); return; } dlg.close('ok');
    toast(past ? 'الصيانة اتسجلت في السجل' : start <= now ? `${carName(c)} دخلت الصيانة واتقفلت في التقويم` : `الصيانة اتسجلت والعربية اتقفلت في التقويم ${dayWhen(sd)}`);
  } }, carF, typeF, sF, eF, costF, kmF, noteF, out,
  h('p', { class: 'mini wide' }, 'تغيير الزيت بيحدّث آخر غيار للعربية، وتجديد الرخصة أو التأمين بيمد التاريخ سنة. لو الأيام فاتت، الصيانة بتتسجل في السجل بس.'));
  const dlg = openDialog({ title: 'سجّل صيانة', size: 'lg', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل', kind: 'primary', submit: true, form: 'mtf', close: false }] });
}
function closeMaint(m) {
  const now = Date.now();
  const c = carOf(m.car);
  if (m.start > now) {
    confirmBox('إلغاء ميعاد الصيانة', `${MTYPES[m.type]} لـ ${carName(c)} ${dayWhen(iso(new Date(m.start)))} هيتلغى والأيام هتتفتح للحجز.`, { ok: 'الغي', danger: true }).then((ok) => {
      if (!ok) return; D().maint = D().maint.filter((x) => x !== m); if (!persist()) return; toast('ميعاد الصيانة اتلغى');
    });
    return;
  }
  const costF = field({ label: 'التكلفة النهائية (ج.م)', name: 'cost', type: 'number', value: m.cost, attrs: { min: '0', max: '500000', inputmode: 'numeric' } });
  const form = h('form', { class: 'form', id: 'cmf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const v = intOrNaN(costF.input.value);
    if (!(v >= 0 && v <= 500000)) { setError(costF, 'رقم صحيح من 0 لـ 500,000'); costF.input.focus(); return; }
    m.cost = v; m.open = false; m.end = Date.now();
    if (!persist()) { dlg.close('x'); return; } dlg.close('ok'); toast(`${carName(c)} رجعت من الصيانة وبقت متاحة`);
  } }, h('p', { class: 'muted' }, carEl(c), `، ${MTYPES[m.type]}. العربية هترجع متاحة للحجز من دلوقتي.`), costF);
  const dlg = openDialog({ title: 'العربية رجعت من الصيانة', size: 'sm', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'تمام، رجعت', kind: 'primary', submit: true, form: 'cmf', close: false }] });
}

// ------------------------------------------------------------------ screen: reports
function viewReports() {
  const now = Date.now();
  const from = ui.rep === 'last' ? monthStart(now, 1) : monthStart(now);
  const to = ui.rep === 'last' ? monthStart(now) : now;
  const span = Math.max(HOUR, to - from);
  const inP = D().rentals.filter((x) => x.pick >= from && x.pick < to && x.pick <= now && (x.status === 'active' || x.status === 'closed'));
  const ivOf = (x) => [x.out || x.pick, x.back ? x.back.at : x.status === 'active' ? now : x.ret];
  const cars = D().cars.map((c) => {
    const iv = D().rentals.filter((x) => x.car === c.id && (x.status === 'active' || x.status === 'closed')).map(ivOf);
    const busy = busyMs(iv, from, to);
    return { c, busy, u: busy / span, rev: sum(inP.filter((x) => x.car === c.id), revenueOf) };
  });
  const totalRev = sum(cars, (x) => x.rev);
  const avgU = sum(cars, (x) => x.busy) / (span * Math.max(1, cars.length));
  const xLines = { seat: 0, driver2: 0, ins: 0 };
  inP.forEach((x) => x.q.lines.forEach((l) => { if (has(xLines, l.k)) xLines[l.k] += l.amount; }));
  const deliv = sum(inP, (x) => x.q.delivery);
  const kmC = sum(inP, (x) => (x.back ? x.back.s.kmCharge : 0));
  const lateC = sum(inP, (x) => (x.back ? x.back.s.lateFee : 0));
  const fuelC = sum(inP, (x) => (x.back ? x.back.s.fuelCharge : 0));
  const dmgR = inP.filter((x) => x.back && x.back.s.damageCharge > 0);
  const dmgC = sum(dmgR, (x) => x.back.s.damageCharge);
  const extrasTotal = xLines.seat + xLines.driver2 + xLines.ins + deliv;
  const backs = D().rentals.filter((x) => x.status === 'closed' && x.back && x.back.at >= from && x.back.at < to);
  const depBack = sum(backs, (x) => x.back.s.deposit);
  const depRefund = sum(backs, depRefundOf);
  const rentRefund = sum(backs, refRentOf);
  const depApplied = sum(backs, depKeptOf);
  const depHeld = sum(D().rentals.filter((x) => x.status === 'active'), (x) => (x.dep ? x.dep.a : 0));
  const depTaken = sum(D().rentals.filter((x) => x.dep && x.dep.at >= from && x.dep.at < to), (x) => x.dep.a);
  const byCat = CAT_KEYS.map((k) => ({ k, rev: sum(cars.filter((x) => x.c.cat === k), (x) => x.rev), n: cars.filter((x) => x.c.cat === k).length, busy: sum(cars.filter((x) => x.c.cat === k), (x) => x.busy) }));
  const topCat = Math.max(1, ...byCat.map((x) => x.rev));
  const topCar = Math.max(1, ...cars.map((x) => x.rev));
  const daysSpan = span / DAY;
  // In the first hours of a month the period is shorter than a day: say it in hours, not "0 يوم".
  const spanTxt = daysSpan >= 1 ? `${fix1(daysSpan)} يوم` : hrsT(Math.max(1, Math.round(span / HOUR)));
  const utilCard = h('section', { class: 'card', 'aria-labelledby': 'u-h' }, cardHead('u-h', 'إشغال كل عربية', h('span', { class: 'muted' }, `من ${spanTxt}`)),
    h('ul', { class: 'util' }, cars.slice().sort((a, b) => b.u - a.u).map((x) => h('li', null, h('span', { class: 'nm' }, h('a', { class: 'row-link', href: `#/car/${x.c.id}` }, modelEl(x.c)), h('span', { class: 'mini' }, ` ${x.c.pn}`)),
      h('span', { class: 'meter', role: 'img', 'aria-label': `${num(x.u * 100)}% يعني ${fix1(x.busy / DAY)} يوم متأجرة` }, h('i', { style: { width: `${Math.min(100, x.u * 100)}%`, background: x.u >= 0.7 ? 'var(--st-free)' : x.u >= 0.4 ? 'var(--acc)' : 'var(--st-out)' } })),
      h('span', { class: 'num', title: `${fix1(x.busy / DAY)} يوم` }, `${num(x.u * 100)}%`)))),
    h('p', { class: 'mini', style: { padding: '0 18px 14px' } }, 'الإشغال = الأيام اللي العربية كانت فيها مع عميل ÷ أيام الفترة. الأخضر 70% أو أكتر، والبرتقاني أقل من 40%.'));
  const revCar = h('section', { class: 'card', 'aria-labelledby': 'rc-h' }, cardHead('rc-h', 'الإيراد لكل عربية'),
    h('div', null, cars.slice().sort((a, b) => b.rev - a.rev).map((x) => h('div', { class: 'hbar' }, h('span', { class: 'ellip' }, modelEl(x.c), h('span', { class: 'mini' }, ` ${x.c.pn}`)), h('span', { class: 'meter' }, h('i', { style: { width: `${(x.rev / topCar) * 100}%` } })), h('b', { class: 'num nowrap' }, money(x.rev))))));
  const revCat = h('section', { class: 'card', 'aria-labelledby': 'rk-h' }, cardHead('rk-h', 'الإيراد لكل فئة'),
    h('div', { class: 'catl' }, byCat.map((x) => h('div', { class: 'cat-r' },
      h('div', { class: 'split' }, h('span', null, CATS[x.k].l, h('span', { class: 'mini' }, ` (${carsT(x.n)})`)), h('b', { class: 'num' }, money(x.rev))),
      h('span', { class: 'meter' }, h('i', { style: { width: `${(x.rev / topCat) * 100}%` } })),
      h('span', { class: 'mini' }, 'إشغال الفئة ', h('span', { class: 'ltr' }, `${num((x.busy / (span * Math.max(1, x.n))) * 100)}%`))))));
  const row = (l, v) => h('div', null, h('span', null, l), h('span', { class: 'num' }, money(v)));
  const extras = h('section', { class: 'card card-pad stack', 'aria-labelledby': 'ex-h' }, h('h2', { id: 'ex-h' }, 'الإضافات ورسوم الرجوع'),
    h('div', { class: 'totals' }, row('كرسي أطفال', xLines.seat), row('سواق إضافي', xLines.driver2), row('تأمين شامل', xLines.ins), row('التوصيل', deliv),
      h('div', { class: 'grand' }, h('span', null, 'إجمالي الإضافات'), h('span', { class: 'num' }, money(extrasTotal))), h('div', { class: 'sep' }),
      row('كيلومترات زيادة', kmC), row('تأخير', lateC), row('بنزين ناقص', fuelC), row(`خدوش جديدة (${pl(dmgR.length, ['عقد', 'عقدين', 'عقود'], 'ولا عقد')})`, dmgC)));
  const deps = h('section', { class: 'card card-pad stack', 'aria-labelledby': 'dp-h' }, h('h2', { id: 'dp-h' }, 'التأمينات'),
    h('div', { class: 'totals' }, row('اتاخد في الفترة', depTaken), row('رجع مع العربيات في الفترة', depBack), row('اترجع للعملاء', depRefund), row('اتخصم منه رسوم', depApplied),
      rentRefund ? row('إيجار مدفوع زيادة اترجع (مش تأمين)', rentRefund) : null,
      h('div', { class: 'grand' }, h('span', null, 'معانا دلوقتي'), h('span', { class: 'num' }, money(depHeld)))),
    h('p', { class: 'mini' }, 'التأمين أمانة بترجع للعميل، مش إيراد. اللي بيتخصم منه بيدخل الإيراد كرسوم رجوع أو باقي إيجار.'));
  const label = ui.rep === 'last' ? `${fmtDate(new Date(from), { year: true })} لحد آخر الشهر` : `من أول الشهر لحد النهارده`;
  page('reports', 'reports', 'التقارير', label,
    [seg('rep', [['this', 'الشهر ده'], ['last', 'الشهر اللي فات']], ui.rep, (v) => { ui.rep = v; viewReports(); }, 'الفترة')],
    h('div', { class: 'stats' },
      stat(I.money, 'إيراد العقود', money(totalRev), `${pl(inP.length, ['عقد', 'عقدين', 'عقود'], 'مفيش عقود')} اتسلمت في الفترة`),
      stat(I.gauge, 'متوسط الإشغال', `${num(avgU * 100)}%`, `${carsT(cars.length)} × ${spanTxt}`),
      stat(I.plus, 'إيراد الإضافات', money(extrasTotal), 'كرسي وسواق وتأمين وتوصيل'),
      stat(I.alert, 'رسوم الخدوش', money(dmgC), `${pl(dmgR.length, ['عقد', 'عقدين', 'عقود'], 'مفيش عقود')} ${dmgR.length === 1 ? 'فيه' : 'فيها'} ضرر جديد`)),
    h('div', { class: 'grid g2 mb' }, utilCard, revCar),
    h('div', { class: 'grid g3' }, revCat, extras, deps));
}

// ------------------------------------------------------------------ settings
function settingsDialog() {
  const st = S();
  const n = (name, label, value, min, max, hint) => field({ label, name, type: 'number', value, attrs: { min: String(min), max: String(max), inputmode: 'numeric' }, hint });
  const f = {
    buffer: n('buffer', 'وقت التنظيف بين العقود (ساعات)', st.buffer, 0, 24, 'النظام مش هيقبل استلام قبل ما الوقت ده يعدّي بعد الرجوع'),
    grace: n('grace', 'سماح قبل حساب يوم أو ساعة زيادة (دقايق)', st.grace, 0, 240),
    kmPerDay: n('kmPerDay', 'الكيلومترات المسموحة في اليوم', st.kmPerDay, 50, 5000),
    latePct: n('latePct', 'ساعة التأخير (% من سعر اليوم)', st.latePct, 0, 100),
    fuelFee: n('fuelFee', 'خدمة التفويل (ج.م)', st.fuelFee, 0, 2000),
    deliveryFee: n('deliveryFee', 'التوصيل للمشوار (ج.م)', st.deliveryFee, 0, 5000),
    seat: n('seat', 'كرسي أطفال في اليوم', st.x.seat, 0, 5000), driver2: n('driver2', 'سواق إضافي في اليوم', st.x.driver2, 0, 5000), ins: n('ins', 'تأمين شامل في اليوم', st.x.ins, 0, 5000),
    f92: n('f92', 'لتر بنزين 92', st.fuel['92'], 0, 200), f95: n('f95', 'لتر بنزين 95', st.fuel['95'], 0, 200), fd: n('fd', 'لتر السولار', st.fuel.diesel, 0, 200),
    oilEvery: n('oilEvery', 'غيار الزيت كل (كم)', st.oilEvery, 1000, 50000),
  };
  const lim = { buffer: [0, 24], grace: [0, 240], kmPerDay: [50, 5000], latePct: [0, 100], fuelFee: [0, 2000], deliveryFee: [0, 5000], seat: [0, 5000], driver2: [0, 5000], ins: [0, 5000], f92: [0, 200], f95: [0, 200], fd: [0, 200], oilEvery: [1000, 50000] };
  const form = h('form', { class: 'form cols', id: 'stf', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    let bad = null; const v = {};
    for (const [k, fl] of Object.entries(f)) {
      setError(fl, '');
      const x = intOrNaN(fl.input.value);
      if (!(x >= lim[k][0] && x <= lim[k][1])) { setError(fl, `رقم صحيح من ${num(lim[k][0])} لـ ${num(lim[k][1])}`); bad = bad || fl; } else v[k] = x;
    }
    if (bad) { bad.input.focus(); return; }
    Object.assign(st, { buffer: v.buffer, grace: v.grace, kmPerDay: v.kmPerDay, latePct: v.latePct, fuelFee: v.fuelFee, deliveryFee: v.deliveryFee, oilEvery: v.oilEvery });
    st.x = { seat: v.seat, driver2: v.driver2, ins: v.ins };
    st.fuel = { 92: v.f92, 95: v.f95, diesel: v.fd };
    if (!persist()) { dlg.close('x'); return; } dlg.close('ok'); toast('الأسعار والقواعد اتحفظت');
  } }, ...Object.values(f), h('p', { class: 'notice wide' }, 'التغيير بيسري على العقود الجديدة. كل عقد قديم محفوظ فيه أسعاره، ووقت التنظيف بيتطبق على كل الحجوزات الجاية. أسعار البنزين هنا أرقام تجريبية.'));
  const dlg = openDialog({ title: 'الأسعار وقواعد الحجز', size: 'lg', body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', submit: true, form: 'stf', close: false }] });
}

// ------------------------------------------------------------------ boot
const router = createRouter({
  dash: viewDash, fleet: viewFleet, car: viewCar, cal: viewCal, new: viewNew, contract: viewContract, desk: viewDesk, ret: viewRet, customers: viewCustomers, maint: viewMaint, reports: viewReports,
}, 'dash', { storeKey: STORE_KEY });
const NO_AUTO = ['new', 'ret'];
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
  if (NO_AUTO.includes(r)) { shellBadges(); return; }
  refreshKeepFocus();
});
function shellBadges() { paintPill(); }
document.addEventListener('close', (e) => {
  if (e.target instanceof HTMLDialogElement && e.target.returnValue !== 'nav') {
    const r = router.current && router.current.name;
    if (r && !NO_AUTO.includes(r) && !document.querySelector('dialog.dlg[open]')) setTimeout(() => { if (!document.querySelector('dialog.dlg[open]')) refreshKeepFocus(); }, 0);
  }
}, true);
window.addEventListener('hashchange', () => { if (main && location.hash.startsWith('#/')) window.scrollTo(0, 0); });
router.start();
if (!store.persistent) toast('المتصفح مش سامح بالحفظ، التعديلات هتفضل لحد ما تقفل الصفحة بس.', 'warn');
// Screenshot mode for the portfolio preview images (?shot=1&y=N): no fixed bars, page scrolled to y.
if (/[?&]shot=1\b/.test(location.search)) {
  document.documentElement.classList.add('shot');
  const y = Number((/[?&]y=(\d{1,5})\b/.exec(location.search) || [])[1] || 0);
  setTimeout(() => { window.scrollTo(0, y); document.title = `H=${document.documentElement.scrollHeight} Y=${Math.round(window.scrollY)}`; }, 600);
}
