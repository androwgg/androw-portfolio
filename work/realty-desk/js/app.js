import {
  $, h, mount, svg, icon, num, money, fmtDate, fmtTime, toDate, iso, today, latinDigits, normPhone, fmtPhone, matches, uid, sum,
  initials, rng, dayName, plural, createStore, createRouter, toast, openDialog, confirmBox, field, setError, badge, empty, seg,
  demoBanner, debounce, cleanText, monthName, visibleLen,
} from './core.js?v=20261220z';
import { I, MARK, DOOR, floorPlan } from './art.js?v=20261220z';
import {
  toMin, fromMin, isIso, isTime, addDaysIso, diffDays, weekStart, addMonthsIso, monthKey, monthShift, daysInMonth,
  buildSchedule, scheduleTotal, itemState, daysLate, FREQ, commission, findClash, inHours, nextFree, matchUnits,
  rentFor, rentDue, rentMonths, rentArrears, STAGES, stageIndex, moveError, avgDays,
  nearestFree, viewingPhase, canRecordResult, todaySlots, endContractDate, planIsLive,
} from './rules.js?v=20261220z';

// ------------------------------------------------------------------ reference data
// Every name, phone number, place and record here is invented for the demo.
// Lookup tables have no prototype, so a key read from storage such as "__proto__" finds nothing.
const STORE_KEY = 'miftah-realty-demo';
const VERSION = 2;
const BIZ = 'مكتب مفتاح';
const BIZ_SUB = 'للتسويق العقاري';
const MIN = 60000;
const HOUR = 3600000;
const DAY = 86400000;
const table = (o) => Object.freeze(Object.assign(Object.create(null), o));
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const int = (v, lo = 0, hi = 1e9) => { const n = Math.round(Number(latinDigits(v))); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
const numOr = (v) => { const s = latinDigits(String(v ?? '')).replace(/[,\s]/g, ''); if (s === '') return NaN; const n = Number(s); return Number.isFinite(n) ? n : NaN; };

const TYPES = ['شقة', 'دوبلكس', 'فيلا', 'محل', 'مكتب', 'أرض'];
const ROOMY = ['شقة', 'دوبلكس', 'فيلا'];
const DISTRICTS = ['الحي الأول', 'الحي الثالث', 'الحي السابع', 'المنطقة الجديدة', 'حي الجامعة', 'الكورنيش'];
const FINISH = ['على الطوب', 'نص تشطيب', 'متشطبة', 'مفروشة'];
const SOURCES = ['فيسبوك', 'واتساب', 'معرفة', 'لافتة'];
const PAYM = ['كاش', 'تحويل بنكي', 'إنستاباي', 'شيك'];
const DEAL_KIND = table({ sale: 'بيع', rent: 'إيجار' });
const PAYOPT = table({ cash: 'كاش', inst: 'تقسيط' });
const LEAD_PAY = table({ any: 'كاش أو تقسيط', cash: 'كاش بس', inst: 'تقسيط بس' });
const U_STATUS = table({ avail: 'متاحة', reserved: 'محجوزة', closed: 'اتقفلت', off: 'مسحوبة', out: 'اتقفلت برا المكتب' });
const L_STATUS = table({ new: 'جديد', contacted: 'اتكلمنا', active: 'شغالين معاه', won: 'اتقفلت معاه صفقة', lost: 'مش مهتم' });
// Same labels for a woman client (the app says them next to the client's name).
const L_STATUS_F = table({ new: 'جديدة', contacted: 'اتكلمنا', active: 'شغالين معاها', won: 'اتقفلت معاها صفقة', lost: 'مش مهتمة' });
const L_TONE = table({ new: 'warn', contacted: 'info', active: 'acc', won: 'gold', lost: 'neutral' });
const STAGE_L = table({ interest: 'اهتمام', viewing: 'معاينة', nego: 'تفاوض', deposit: 'حجز بعربون', contract: 'تعاقد', closed: 'اتقفلت', lost: 'اتلغت' });
const STAGE_S = table({ interest: 'اهتمام', viewing: 'معاينة', nego: 'تفاوض', deposit: 'عربون', contract: 'تعاقد', closed: 'تقفيل' });
const STAGE_C = table({ interest: '#9aa7b4', viewing: '#78b4ff', nego: '#f0b35a', deposit: '#3cc59a', contract: '#5fd3ab', closed: '#d4b26a', lost: '#7c8691' });
const OUTCOME = table({ int: 'مهتم', no: 'مش مناسب', think: 'عايز يفكر' });
const OUTCOME_F = table({ int: 'مهتمة', no: 'مش مناسب', think: 'عايزة تفكر' });
const OUT_TONE = table({ int: 'ok', no: 'neutral', think: 'warn' });
const LOG_KIND = table({ call: 'مكالمة', wa: 'واتساب', note: 'ملاحظة', visit: 'زيارة للمكتب' });
const WEEK = [6, 0, 1, 2, 3, 4, 5]; // Saturday first
const DURS = [30, 45, 60, 90];

// ------------------------------------------------------------------ seed
function seed() {
  const r = rng(23);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const T = today();
  const now = Date.now();
  const dom = Number(T.slice(8));
  const seqs = Object.create(null);
  const sid = (p) => `${p}${(seqs[p] = (seqs[p] || 0) + 1)}`; // short, stable ids for the sample records (links stay the same after a reseed)
  const settings = {
    // index = JS weekday (0 Sunday). Friday opens in the afternoon.
    hours: [['10:00', '21:00'], ['10:00', '21:00'], ['10:00', '21:00'], ['10:00', '21:00'], ['10:00', '21:00'], ['15:00', '21:00'], ['10:00', '21:00']],
    salePct: 2.5, rentMonths: 1, buffer: 15, viewDur: 45,
  };
  const agents = [
    { id: 'g1', name: 'حسام فاروق', role: 'مدير المكتب', phone: '01000000101', color: '#2f6e5b' },
    { id: 'g2', name: 'نيرة سامح', role: 'سمسارة', phone: '01000000102', color: '#3b628c' },
    { id: 'g3', name: 'كريم عاطف', role: 'سمسار', phone: '01000000103', color: '#86592a' },
    { id: 'g4', name: 'ماجد لبيب', role: 'سمسار', phone: '01000000104', color: '#4f6d33' },
  ];
  const OWNERS = ['عبد الحميد سالم', 'فاطمة الزهيري', 'نبيل حنا', 'سعاد مرسي', 'جرجس عياد', 'محسن الطوخي', 'ليلى عبد الملاك', 'رأفت جاد', 'زينب القاضي', 'مجدي صبحي', 'عفاف لطفي', 'صلاح الدسوقي', 'ناجي إسكندر', 'وفاء الحلواني', 'أنور شلبي', 'هدى برسوم'];
  // [type, deal, district, area, rooms, baths, floor, finishing, price, pay, project]
  const U = [
    ['شقة', 'sale', 'الحي الأول', 135, 3, 2, 4, 'متشطبة', 2450000, 'inst', ''],
    ['شقة', 'sale', 'حي الجامعة', 110, 2, 1, 2, 'نص تشطيب', 1850000, 'cash', ''],
    ['شقة', 'sale', 'المنطقة الجديدة', 160, 3, 2, 6, 'متشطبة', 3200000, 'inst', 'مجمع زهرة البرتقال'],
    ['شقة', 'sale', 'الكورنيش', 180, 3, 2, 8, 'متشطبة', 4450000, 'cash', ''],
    ['دوبلكس', 'sale', 'المنطقة الجديدة', 260, 4, 3, 7, 'نص تشطيب', 5400000, 'inst', 'أبراج الرمان'],
    ['فيلا', 'sale', 'الحي السابع', 420, 5, 4, 0, 'متشطبة', 11500000, 'cash', 'مساكن السنديان'],
    ['شقة', 'sale', 'الحي الثالث', 125, 3, 1, 3, 'على الطوب', 1950000, 'cash', ''],
    ['محل', 'sale', 'الحي الأول', 48, 0, 1, 0, 'متشطبة', 2800000, 'cash', ''],
    ['مكتب', 'sale', 'حي الجامعة', 85, 3, 1, 1, 'متشطبة', 1900000, 'inst', ''],
    ['أرض', 'sale', 'المنطقة الجديدة', 300, 0, 0, -1, 'على الطوب', 3900000, 'cash', ''],
    ['شقة', 'sale', 'المنطقة الجديدة', 140, 3, 2, 5, 'نص تشطيب', 2600000, 'inst', 'مجمع زهرة البرتقال'],
    ['شقة', 'sale', 'الحي الأول', 120, 2, 2, 2, 'متشطبة', 2250000, 'cash', ''],
    ['شقة', 'sale', 'الكورنيش', 150, 3, 2, 9, 'متشطبة', 3750000, 'inst', ''],
    ['شقة', 'sale', 'حي الجامعة', 130, 3, 2, 4, 'متشطبة', 2300000, 'inst', ''],
    ['شقة', 'sale', 'الحي الأول', 140, 3, 2, 3, 'متشطبة', 2700000, 'inst', ''],
    ['شقة', 'sale', 'المنطقة الجديدة', 155, 3, 2, 6, 'متشطبة', 3050000, 'inst', 'أبراج الرمان'],
    ['شقة', 'sale', 'حي الجامعة', 115, 2, 1, 5, 'نص تشطيب', 1880000, 'inst', ''],
    ['دوبلكس', 'sale', 'الكورنيش', 240, 4, 3, 10, 'متشطبة', 6200000, 'cash', ''],
    ['محل', 'sale', 'الحي الثالث', 40, 0, 1, 0, 'نص تشطيب', 2100000, 'cash', ''],
    ['شقة', 'sale', 'الحي الثالث', 120, 3, 1, 2, 'متشطبة', 2050000, 'cash', ''],
    ['شقة', 'rent', 'الحي الأول', 120, 3, 2, 3, 'مفروشة', 15000, 'cash', ''],
    ['شقة', 'rent', 'حي الجامعة', 95, 2, 1, 2, 'متشطبة', 7500, 'cash', ''],
    ['شقة', 'rent', 'الكورنيش', 140, 3, 2, 6, 'مفروشة', 18000, 'cash', ''],
    ['مكتب', 'rent', 'الحي الأول', 70, 2, 1, 1, 'متشطبة', 9000, 'cash', ''],
    ['محل', 'rent', 'المنطقة الجديدة', 60, 0, 1, 0, 'متشطبة', 16000, 'cash', ''],
    ['شقة', 'rent', 'الحي الثالث', 110, 2, 1, 4, 'متشطبة', 8500, 'cash', ''],
    ['شقة', 'rent', 'حي الجامعة', 100, 2, 1, 3, 'مفروشة', 11000, 'cash', ''],
    ['شقة', 'rent', 'المنطقة الجديدة', 130, 3, 2, 4, 'متشطبة', 9500, 'cash', 'مجمع زهرة البرتقال'],
    ['شقة', 'rent', 'الحي الأول', 125, 3, 2, 5, 'متشطبة', 10000, 'cash', ''],
    ['محل', 'rent', 'الحي الأول', 45, 0, 1, 0, 'متشطبة', 14000, 'cash', ''],
    ['مكتب', 'rent', 'حي الجامعة', 90, 3, 1, 2, 'متشطبة', 12000, 'cash', ''],
    ['شقة', 'rent', 'الكورنيش', 135, 3, 2, 7, 'مفروشة', 16500, 'cash', ''],
  ];
  const units = U.map((x, i) => ({
    id: 'u' + (i + 1), code: (x[1] === 'sale' ? 101 : 181) + i, type: x[0], deal: x[1], district: x[2], area: x[3], rooms: x[4], baths: x[5], floor: x[6],
    finishing: x[7], price: x[8], pay: x[9], project: x[10], owner: { name: OWNERS[i % OWNERS.length], phone: '0100000' + String(3100 + i * 7) },
    status: 'avail', added: addDaysIso(T, -(70 + Math.floor(r() * 220))), note: '',
  }));
  const unit = (n) => units[n - 1];
  units[5].note = 'جنينة 150 متر وجراج لعربيتين';
  units[0].note = 'المالك موافق يقسط على 3 سنين بمقدم 25%';
  units[9].note = 'ناصية، رخصة بناء أرضي و4 أدوار';

  // [key, name, want, min, max, districts, minRooms, types, pay, source, agent, m|f]
  const LD = [
    ['L1', 'أشرف منير', 'sale', 2400000, 2800000, ['الحي الأول'], 3, ['شقة'], 'inst', 'فيسبوك', 'g2', 'm'],
    ['L2', 'هالة جورج', 'sale', 2800000, 3200000, ['المنطقة الجديدة'], 3, ['شقة'], 'inst', 'معرفة', 'g1', 'f'],
    ['L3', 'سامح عبد الرحيم', 'sale', 1700000, 2000000, ['حي الجامعة'], 2, ['شقة'], 'inst', 'واتساب', 'g3', 'm'],
    ['L4', 'عادل نصيف', 'sale', 5500000, 6500000, ['الكورنيش', 'المنطقة الجديدة'], 4, ['دوبلكس'], 'cash', 'معرفة', 'g1', 'm'],
    ['L29', 'رامي فكري', 'sale', 1800000, 2200000, ['الحي الثالث'], 0, ['محل'], 'cash', 'لافتة', 'g3', 'm'],
    ['L30', 'منى الشافعي', 'sale', 1900000, 2200000, ['الحي الثالث'], 3, ['شقة'], 'cash', 'فيسبوك', 'g4', 'f'],
    ['L7', 'يوسف مجدي', 'rent', 10000, 12000, ['حي الجامعة'], 2, ['شقة'], 'any', 'فيسبوك', 'g4', 'm'],
    ['L8', 'نادين رأفت', 'rent', 8500, 10000, ['المنطقة الجديدة'], 3, ['شقة'], 'any', 'واتساب', 'g3', 'f'],
    ['L9', 'وليد حمدي', 'rent', 10000, 13000, ['حي الجامعة'], 0, ['مكتب'], 'any', 'لافتة', 'g2', 'm'],
    ['L10', 'سلمى توفيق', 'rent', 15000, 17000, ['الكورنيش'], 3, ['شقة'], 'any', 'فيسبوك', 'g4', 'f'],
    ['L11', 'إيهاب ميخائيل', 'rent', 9000, 10500, ['الحي الأول'], 3, ['شقة'], 'any', 'معرفة', 'g2', 'm'],
    ['L12', 'محمود الجمال', 'rent', 14000, 17000, ['المنطقة الجديدة'], 0, ['محل'], 'any', 'لافتة', 'g4', 'm'],
    ['L13', 'طارق البنا', 'sale', 10000000, 12000000, ['الحي السابع'], 4, ['فيلا'], 'cash', 'معرفة', 'g1', 'm'],
    ['L14', 'ريم عصام', 'sale', 2900000, 3300000, ['المنطقة الجديدة'], 3, ['شقة'], 'inst', 'فيسبوك', 'g2', 'f'],
    ['L15', 'كريستين عماد', 'rent', 13000, 16000, ['الحي الأول', 'الكورنيش'], 3, ['شقة'], 'any', 'واتساب', 'g3', 'f'],
    ['L16', 'خالد سرور', 'sale', 3400000, 3800000, ['الكورنيش'], 3, ['شقة'], 'any', 'فيسبوك', 'g1', 'm'],
    ['L17', 'إسراء عبد الفتاح', 'sale', 2200000, 2500000, ['الحي الأول'], 3, ['شقة'], 'inst', 'واتساب', 'g2', 'f'],
    ['L18', 'باسم لويس', 'rent', 16000, 18000, ['الكورنيش'], 3, ['شقة'], 'any', 'معرفة', 'g4', 'm'],
    ['L19', 'شيرين مختار', 'sale', 2400000, 2700000, ['المنطقة الجديدة'], 3, ['شقة'], 'inst', 'فيسبوك', 'g3', 'f'],
    ['L20', 'عمر صلاح', 'rent', 7500, 9000, ['الحي الثالث', 'حي الجامعة'], 2, ['شقة'], 'any', 'لافتة', 'g2', 'm'],
    ['L21', 'نجلاء حسين', 'sale', 2100000, 2400000, ['الحي الأول'], 2, ['شقة'], 'cash', 'معرفة', 'g1', 'f'],
    ['L22', 'فؤاد يونس', 'sale', 1800000, 2000000, ['الحي الثالث'], 3, ['شقة'], 'cash', 'فيسبوك', 'g4', 'm'],
    ['L23', 'مروان شوقي', 'sale', 1800000, 2300000, ['حي الجامعة', 'الحي الأول'], 2, ['شقة'], 'inst', 'فيسبوك', 'g3', 'm'],
    ['L24', 'آية سمير', 'rent', 7000, 9000, ['حي الجامعة'], 2, ['شقة'], 'any', 'واتساب', 'g2', 'f'],
    ['L25', 'جمال رزق', 'sale', 1800000, 3000000, [], 0, ['مكتب', 'محل'], 'cash', 'لافتة', 'g1', 'm'],
    ['L26', 'دعاء فتحي', 'rent', 12000, 15000, ['الحي الأول'], 3, ['شقة'], 'any', 'فيسبوك', 'g4', 'f'],
    ['L5', 'حازم الشريف', 'sale', 2100000, 2400000, ['حي الجامعة'], 3, ['شقة'], 'inst', 'فيسبوك', 'g3', 'm'],
    ['L6', 'منة الله كمال', 'rent', 7000, 8000, ['حي الجامعة'], 2, ['شقة'], 'any', 'واتساب', 'g2', 'f'],
    ['L27', 'سيف الدين عزمي', 'sale', 1700000, 2000000, ['حي الجامعة'], 2, ['شقة'], 'cash', 'معرفة', 'g3', 'm'],
    ['L28', 'هشام بدر', 'rent', 8000, 10000, ['الحي الأول'], 0, ['مكتب'], 'any', 'لافتة', 'g4', 'm'],
    ['L31', 'نهى الشربيني', 'sale', 1900000, 2300000, ['الحي الثالث', 'حي الجامعة'], 2, ['شقة'], 'any', 'فيسبوك', 'g4', 'f'],
    ['L32', 'مصطفى جاد', 'rent', 9000, 12000, ['المنطقة الجديدة'], 3, ['شقة'], 'any', 'واتساب', 'g1', 'm'],
    ['L33', 'تامر حبيب', 'sale', 3000000, 4000000, ['المنطقة الجديدة'], 0, ['أرض'], 'cash', 'معرفة', 'g3', 'm'],
    ['L34', 'مدحت سليمان', 'sale', 2500000, 3000000, ['الحي الأول'], 0, ['محل'], 'cash', 'لافتة', 'g1', 'm'],
  ];
  const leads = LD.map((x, i) => ({
    id: x[0], name: x[1], g: x[11], phone: '0100000' + String(2100 + i * 11), want: x[2], budgetMin: x[3], budgetMax: x[4], districts: x[5], minRooms: x[6],
    types: x[7], pay: x[8], source: x[9], agent: x[10], status: 'contacted', created: now - 20 * DAY, contacted: now - 19 * DAY, log: [], note: '', consent: true,
  }));
  const lead = (k) => leads.find((l) => l.id === k);
  const gx = (l, m, f) => (l.g === 'f' ? f : m);
  const tsOf = (dIso, t = '12:00') => { const d = toDate(dIso); const m = toMin(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60).getTime(); };
  const say = (l, dIso, kind, text, t) => l.log.push({ id: sid('n'), at: Math.min(now - 5 * MIN, tsOf(dIso, t || pick(['11:20', '13:05', '16:40', '18:15']))), kind, text, by: l.agent });

  const viewings = [];
  const deals = [];
  const plans = [];
  const rentals = [];
  let dealNo = 301;
  const TIMES = ['11:00', '12:30', '13:15', '15:30', '16:15', '17:30', '18:30', '19:30'];
  // A seeded "interested" result always goes with a deal on that unit, as the app itself does.
  const outFor = (l, u) => (deals.some((d) => d.lead === l.id && d.unit === u.id && stageIndex(d.stage) >= 1) ? 'int' : pick(['think', 'no', 'think']));
  // extra.status: 'done' (needs to have ended), 'booked' (stays open even if it ended, so it asks for a result),
  // or nothing (done when it has ended).
  function view(l, u, dIso, pref, extra = {}) {
    const want = extra.status;
    const cand = { id: sid('v'), date: dIso, time: pref || pick(TIMES), dur: 45, agent: l.agent, unit: u.id, lead: l.id, status: 'booked', outcome: null, note: '', ...extra };
    if (!inHours(settings.hours, cand) || findClash(viewings, cand, settings.buffer)) {
      const t = nearestFree(viewings, cand, settings.hours, settings.buffer);
      if (!t) return null;
      cand.time = t;
    }
    const ended = tsOf(dIso, fromMin(toMin(cand.time) + cand.dur)) <= now;
    if (ended && want !== 'booked') { cand.status = 'done'; cand.outcome = extra.outcome || outFor(l, u); } else { cand.status = 'booked'; cand.outcome = null; }
    viewings.push(cand);
    return cand;
  }
  function deal(l, u, stage, o = {}) {
    const kind = u.deal;
    const d = {
      id: sid('d'), no: dealNo++, unit: u.id, lead: l.id, agent: l.agent, stage, price: o.price || u.price, pct: settings.salePct, months: settings.rentMonths,
      sides: kind === 'sale' ? 2 : 1, deposit: o.deposit || 0, created: o.created, closedAt: o.closedAt || null, log: [], note: o.note || '', lostWhy: o.lostWhy || '',
    };
    const path = stage === 'lost' ? ['interest', 'viewing', 'lost'] : STAGES.slice(0, stageIndex(stage) + 1);
    const end = o.closedAt || o.moved || addDaysIso(T, -1);
    path.forEach((s, i) => d.log.push({ s, at: addDaysIso(o.created, Math.round((diffDays(o.created, end) * i) / Math.max(1, path.length - 1))) }));
    deals.push(d);
    return d;
  }

  // ---------- closed deals over the last six months
  // [lead, unit, days ago closed, days from lead to deal, agreed price]
  // Two deals always fall inside the current month (even on its 1st) and two inside the previous one,
  // so "this month" and "last month" are never empty.
  const CLOSED = [
    ['L1', 15, 150, 26, 2650000], ['L2', 16, 95, 34, 3000000], ['L4', 18, 100, 41, 6050000], ['L29', 19, 70, 19, 2050000],
    ['L30', 20, Math.min(8, dom - 1), 23, 2000000], ['L7', 27, 140, 12, 11000], ['L8', 28, 35, 17, 9500], ['L9', 31, Math.min(14, Math.max(0, dom - 2)), 9, 12000],
    ['L10', 32, 112, 15, 16500], ['L11', 29, 330, 21, 10000], ['L34', 8, dom + 12, 15, 2750000],
  ];
  // The third sale closed the day before a month's 31st, so its installments show month-end dates.
  let d31 = addDaysIso(T, -35);
  while (!d31.endsWith('-31')) d31 = addDaysIso(d31, -1);
  CLOSED.splice(2, 0, ['L3', 17, diffDays(addDaysIso(d31, -1), T), 22, 1850000]);
  for (const [lk, un, ago, lag, price] of CLOSED) {
    const l = lead(lk); const u = unit(un);
    const closedAt = addDaysIso(T, -ago);
    const created = addDaysIso(closedAt, -lag);
    l.created = tsOf(created, '10:30'); l.contacted = tsOf(created, '12:10'); l.status = 'won';
    say(l, created, 'call', gx(l, 'كلمته وفهمت طلبه، وبعتله صور الوحدات المناسبة على الواتساب.', 'كلمتها وفهمت طلبها، وبعتلها صور الوحدات المناسبة على الواتساب.'));
    view(l, u, addDaysIso(created, Math.max(2, Math.floor(lag / 3))), null, { status: 'done', outcome: 'int', note: gx(l, 'عجبته الوحدة وسأل عن المرونة في السعر', 'عجبتها الوحدة وسألت عن المرونة في السعر') });
    const d = deal(l, u, 'closed', { created: addDaysIso(created, 1), closedAt, price, deposit: u.deal === 'sale' ? 50000 : price });
    say(l, closedAt, 'visit', `اتمضى العقد في المكتب. ${u.deal === 'sale' ? 'تم البيع' : 'تم الإيجار'}.`);
    u.status = 'closed';
    if (u.deal === 'rent') {
      const start = addDaysIso(closedAt, 3);
      const dd = Math.min(28, Number(start.slice(8)));
      rentals.push({ id: sid('r'), unit: u.id, deal: d.id, tenant: l.name, phone: l.phone, start, end: addDaysIso(addMonthsIso(start, 12), -1), rent: price, inc: 10, dueDay: dd, deposit: price, pays: [], status: 'active' });
    }
  }
  // An older shop rented two years ago through the office, before this list was kept.
  {
    const u = unit(30); u.status = 'closed';
    const start = addMonthsIso(addDaysIso(T, 32), -24);
    rentals.push({ id: sid('r'), unit: u.id, deal: null, tenant: 'عاطف المليجي', phone: '01000002999', start, end: addDaysIso(addMonthsIso(start, 24), -1), rent: 12500, inc: 12, dueDay: 1, deposit: 25000, pays: [], status: 'active' });
  }
  // Rent paid for every month that came due, except the current month of one flat.
  const owe = rentals.find((x) => x.unit === 'u28');
  for (const c of rentals) {
    for (const ym of rentMonths(c, T)) {
      if (c === owe && ym === monthKey(T)) continue;
      const due = rentDue(c, ym);
      const paidOn = addDaysIso(due, Math.floor(r() * 4) - 1);
      c.pays.push({ ym, at: paidOn > T ? T : paidOn < c.start ? c.start : paidOn, amt: rentFor(c, ym), m: pick(['كاش', 'تحويل بنكي', 'إنستاباي']) });
    }
  }
  if (owe && !rentArrears(owe, T).length) owe.pays.pop(); // its due day has not come yet this month: leave last month open instead

  // ---------- installment plans for the sales sold on installments
  const dealOf = (un) => deals.find((d) => d.unit === 'u' + un);
  const mkPlan = (d, downPct, years, freq, start, paidUpTo) => {
    const s = buildSchedule({ price: d.price, downPct, years, freq, start });
    const p = { id: sid('p'), deal: d.id, price: d.price, downPct, down: s.down, years, freq, start, downPaid: { at: d.closedAt, m: 'تحويل بنكي' }, items: s.items.map((x) => ({ ...x, paid: null })) };
    p.items.forEach((x, i) => { if (i < paidUpTo) x.paid = { at: addDaysIso(x.due, Math.floor(r() * 3)), m: pick(['تحويل بنكي', 'شيك', 'كاش']) }; });
    plans.push(p);
    return p;
  };
  const p1 = mkPlan(dealOf(15), 25, 3, 'm', addMonthsIso(addDaysIso(T, -12), -4), 3);
  mkPlan(dealOf(16), 30, 2, 'q', addMonthsIso(addDaysIso(T, 3), -3), 1);
  mkPlan(dealOf(17), 20, 2, 'm', d31, 1);
  // One late installment was paid this month (so the month's collection is never empty).
  { const x = p1.items[3]; const at = [addDaysIso(T, -3), `${monthKey(T)}-01`].sort().pop(); if (x && x.due <= at) x.paid = { at, m: 'كاش' }; }
  for (const p of plans) for (const x of p.items) if (x.paid && x.paid.at > T) x.paid.at = T;

  // ---------- open deals on the board
  const OPEN = [
    ['L12', 25, 'interest', 3], ['L13', 6, 'interest', 6], ['L14', 3, 'viewing', 12], ['L15', 21, 'viewing', 9],
    ['L16', 13, 'nego', 21, 3550000], ['L17', 1, 'nego', 17, 2400000], ['L18', 23, 'nego', 14, 17000],
    ['L19', 11, 'deposit', 26, 2550000, 100000], ['L20', 26, 'deposit', 11, 8500, 8500], ['L21', 12, 'contract', 30, 2200000, 75000],
  ];
  for (const [lk, un, stage, age, price, dep] of OPEN) {
    const l = lead(lk); const u = unit(un);
    const created = addDaysIso(T, -age);
    l.created = tsOf(created, '11:40'); l.contacted = tsOf(created, '13:00'); l.status = 'active';
    say(l, created, 'call', 'اتكلمنا وحددنا الطلب والميزانية.');
    if (stageIndex(stage) >= 1) {
      const vd = addDaysIso(created, Math.max(1, Math.floor(age / 3)));
      view(l, u, vd, null, { status: 'done', outcome: stage === 'viewing' ? 'think' : 'int', note: stage === 'viewing' ? gx(l, 'عايز يرجع يشوفها مع مراته', 'عايزة ترجع تشوفها مع جوزها') : gx(l, 'مهتم جدا', 'مهتمة جدا') });
    }
    const d = deal(l, u, stage, { created: addDaysIso(created, 1), price, deposit: dep, moved: addDaysIso(T, -Math.max(1, Math.floor(age / 5))) });
    if (stage === 'nego') d.note = u.deal === 'sale' ? `المالك طالب ${money(u.price)} و${gx(l, 'العميل عارض', 'العميلة عارضة')} ${money(price)}` : gx(l, 'العميل طالب تخفيض ألف جنيه في الشهر', 'العميلة طالبة تخفيض ألف جنيه في الشهر');
    if (stage === 'deposit' || stage === 'contract') { u.status = 'reserved'; say(l, addDaysIso(T, -2), 'visit', `${gx(l, 'دفع', 'دفعت')} عربون ${money(dep)} في المكتب.`); }
  }
  // A deal that fell through.
  { const l = lead('L22'); l.status = 'lost'; l.created = now - 40 * DAY; l.contacted = now - 39 * DAY; const u = unit(7); view(l, u, addDaysIso(T, -33), null, { status: 'done', outcome: 'no', note: 'الشقة محتاجة تشطيب كتير' }); deal(l, u, 'lost', { created: addDaysIso(T, -38), moved: addDaysIso(T, -30), lostWhy: 'العميل لقى شقة متشطبة في مكان تاني' }); say(l, addDaysIso(T, -30), 'call', 'قال إنه اشترى من مكان تاني. نقفل معاه.'); }

  // ---------- new clients nobody called yet
  const fresh = [['L23', 1.5], ['L24', 5], ['L25', 27], ['L26', 74]];
  for (const [k, hrs] of fresh) { const l = lead(k); l.status = 'new'; l.contacted = null; l.created = now - hrs * HOUR; }
  // Called once, nothing booked yet.
  [['L31', 2, 'كلمتها وبعتلها 3 شقق في الحي الثالث على الواتساب، هترد بعد ما تشوفهم مع جوزها.'], ['L32', 4, 'عايز يدخل الشقة أول الشهر الجاي، ومش عايز دور أرضي.'], ['L33', 7, 'بيدور على أرض يبني عليها عمارة، وعايز يشوف أرض المنطقة الجديدة.']].forEach(([k, ago, txt]) => {
    const l = lead(k); l.created = now - ago * DAY - 3 * HOUR; l.contacted = l.created + 2 * HOUR; l.status = 'contacted';
    say(l, iso(new Date(l.contacted)), k === 'L31' ? 'wa' : 'call', txt);
  });
  // Clients being worked on: viewings this week.
  for (const k of ['L5', 'L6', 'L27', 'L28']) { const l = lead(k); l.status = 'active'; l.created = now - (4 + Math.floor(r() * 6)) * DAY; l.contacted = l.created + 2 * HOUR; say(l, iso(new Date(l.contacted)), 'call', gx(l, 'كلمته واتفقنا على ميعاد معاينة.', 'كلمتها واتفقنا على ميعاد معاينة.')); }

  // ---------- today's viewings, placed around the time the demo is opened
  const nowD = new Date(now);
  const nm = nowD.getHours() * 60 + nowD.getMinutes();
  const hrT = settings.hours[nowD.getDay()];
  // [lead, unit, result if it already happened, note with that result]
  const TODAY_V = [
    ['L5', 14, 'think', 'هيرد بعد ما يكلم البنك على التقسيط'], ['L13', 6, 'think', 'جه معاه المهندس بتاعه، وعايز يشوف عقد الأرض'], ['L27', 2, 'no', 'عايز شقة متشطبة، دي نص تشطيب'],
    ['L6', 22, 'think', 'عايزة تشوفها تاني بالنهار'], ['L28', 24, 'no', 'المكتب صغير على شغله'], ['L16', 4, 'no', 'السعر أعلى من ميزانيته بكتير'],
    ['L15', 23, 'think', 'عايزة تقارنها بالشقة التانية في الحي الأول'], ['L14', 3, 'int', 'عجبها الدور العالي والفيو'],
  ];
  if (hrT) {
    const slots = todaySlots(nm, toMin(hrT[0]), toMin(hrT[1]), TODAY_V.length, settings.viewDur);
    const pastN = slots.filter((s) => s.role === 'past').length;
    slots.forEach((s, i) => {
      const [k, un, out, note] = TODAY_V[i];
      const l = lead(k);
      // The last one that already ended still waits for its result (unless it is the only one that ended).
      const status = s.role === 'past' ? (pastN >= 2 && i === pastN - 1 ? 'booked' : 'done') : 'booked';
      const v = view(l, unit(un), T, s.time, { status, outcome: out });
      if (!v) return;
      if (v.status === 'done') v.note = note;
      else { v.outcome = null; if (k === 'L13') v.note = 'هييجي معاه المهندس بتاعه'; }
    });
  }
  // ---------- the rest of the week (tomorrow always has a few)
  const WEEK_V = [[-3, 'L17', 14], [-2, 'L19', 3], [-1, 'L18', 23], [-1, 'L21', 1], [1, 'L27', 7], [1, 'L12', 25], [1, 'L33', 10], [1, 'L17', 14], [2, 'L13', 6], [2, 'L20', 22], [3, 'L15', 21], [3, 'L17', 1], [4, 'L16', 13], [5, 'L21', 12], [5, 'L6', 26]];
  for (const [dd, k, un] of WEEK_V) {
    if (unit(un).status === 'closed') continue;
    const l = lead(k);
    const v = view(l, unit(un), addDaysIso(T, dd));
    if (v && dd < 0) v.note = v.outcome === 'no' ? gx(l, 'المساحة صغيرة عليه', 'المساحة صغيرة عليها') : '';
  }
  // Clients with a viewing booked have been called.
  for (const v of viewings) { const l = lead(v.lead); if (l.status === 'new') { l.status = 'contacted'; l.contacted = Math.min(now - HOUR, l.created + HOUR); } }
  for (const l of leads) if (!l.log.length && l.contacted) say(l, iso(new Date(l.contacted)), 'call', gx(l, 'اتكلمنا وسجلت طلبه.', 'اتكلمنا وسجلت طلبها.'));

  return { settings, agents, units, leads, viewings, deals, plans, rentals, nextUnit: 213, nextDeal: dealNo, seedDay: T, seedAt: now };
}

// ------------------------------------------------------------------ validation of stored data
// Every record is checked for type and range. On load a single bad record is repaired or dropped
// (repairData) instead of throwing away everything; before saving, the whole store must pass (validate).
const str = (x) => typeof x === 'string';
const fin = (x) => typeof x === 'number' && Number.isFinite(x);
const intIn = (x, lo, hi) => Number.isSafeInteger(x) && x >= lo && x <= hi;
const numIn = (x, lo, hi) => fin(x) && x >= lo && x <= hi;
const strs = (a) => Array.isArray(a) && a.length <= 20 && a.every(str);
const okDate = (s) => isIso(s) && s >= '2000-01-01' && s <= '2099-12-31';
const okTs = (x) => fin(x) && x > 0 && x < 4e12;
const sMax = (x, n) => str(x) && x.length <= n;
const okName = (x) => sMax(x, 60) && visibleLen(x) >= 1;
const CHK = {
  agents: (a) => a && sMax(a.id, 40) && okName(a.name) && str(a.color) && /^#[0-9a-f]{6}$/i.test(a.color),
  units: (u) => u && sMax(u.id, 40) && intIn(u.code, 1, 1e7) && TYPES.includes(u.type) && has(DEAL_KIND, u.deal) && sMax(u.district, 60) && intIn(u.area, 10, 5000)
    && intIn(u.rooms, 0, 10) && intIn(u.baths, 0, 6) && intIn(u.floor, -1, 40) && FINISH.includes(u.finishing) && intIn(u.price, 1000, 2e8) && has(PAYOPT, u.pay)
    && has(U_STATUS, u.status) && u.owner && okName(u.owner.name) && sMax(u.owner.phone, 20) && okDate(u.added) && sMax(u.note, 400) && sMax(u.project, 60)
    && (u.offWhy === undefined || sMax(u.offWhy, 200)) && (u.offAt === undefined || okDate(u.offAt)),
  leads: (l) => l && sMax(l.id, 40) && okName(l.name) && (l.g === 'm' || l.g === 'f') && sMax(l.phone, 20) && has(DEAL_KIND, l.want)
    && intIn(l.budgetMin, 0, 5e8) && intIn(l.budgetMax, 0, 5e8) && l.budgetMin <= l.budgetMax && strs(l.districts) && strs(l.types)
    && intIn(l.minRooms, 0, 10) && has(LEAD_PAY, l.pay) && sMax(l.source, 40) && sMax(l.agent, 40) && has(L_STATUS, l.status) && okTs(l.created) && (l.contacted === null || okTs(l.contacted))
    && Array.isArray(l.log) && l.log.length <= 500 && l.log.every((x) => x && sMax(x.id, 40) && okTs(x.at) && has(LOG_KIND, x.kind) && sMax(x.text, 400)) && sMax(l.note, 400),
  viewings: (v) => v && sMax(v.id, 40) && okDate(v.date) && isTime(v.time) && DURS.includes(v.dur) && sMax(v.agent, 40) && sMax(v.unit, 40) && sMax(v.lead, 40)
    && ['booked', 'done', 'cancel'].includes(v.status) && (v.outcome === null || has(OUTCOME, v.outcome)) && sMax(v.note, 400),
  deals: (x) => x && sMax(x.id, 40) && intIn(x.no, 1, 1e9) && sMax(x.unit, 40) && sMax(x.lead, 40) && sMax(x.agent, 40) && has(STAGE_L, x.stage) && intIn(x.price, 0, 2e8)
    && numIn(x.pct, 0, 5) && numIn(x.months, 0, 3) && [1, 2].includes(x.sides) && intIn(x.deposit, 0, 2e8) && okDate(x.created)
    && (x.closedAt === null || okDate(x.closedAt)) && (x.stage !== 'closed' || okDate(x.closedAt))
    && Array.isArray(x.log) && x.log.length <= 100 && x.log.every((l) => l && has(STAGE_L, l.s) && okDate(l.at)) && sMax(x.note, 400) && sMax(x.lostWhy, 400),
  plans: (p) => {
    const paidOk = (q) => q === null || (q && okDate(q.at) && sMax(q.m, 40));
    return p && sMax(p.id, 40) && sMax(p.deal, 40) && intIn(p.price, 1, 1e9) && numIn(p.downPct, 0, 90) && intIn(p.down, 0, p.price) && intIn(p.years, 1, 10)
      && has(FREQ, p.freq) && okDate(p.start) && paidOk(p.downPaid) && Array.isArray(p.items) && p.items.length > 0 && p.items.length <= 120
      && p.items.every((x) => x && intIn(x.n, 1, 120) && okDate(x.due) && intIn(x.amt, 0, 1e9) && paidOk(x.paid));
  },
  rentals: (c) => c && sMax(c.id, 40) && sMax(c.unit, 40) && okName(c.tenant) && sMax(c.phone, 20) && okDate(c.start) && okDate(c.end) && c.end >= c.start
    && intIn(c.rent, 1, 1e6) && numIn(c.inc, 0, 50) && intIn(c.dueDay, 1, 31) && intIn(c.deposit, 0, 1e7) && ['active', 'ended'].includes(c.status)
    && Array.isArray(c.pays) && c.pays.length <= 400 && c.pays.every((p) => p && /^\d{4}-\d{2}$/.test(p.ym) && okDate(p.at) && intIn(p.amt, 0, 1e7) && sMax(p.m, 40)),
};
function shapeOk(d) {
  if (!Object.keys(CHK).every((k) => Array.isArray(d[k]))) return false;
  const st = d.settings;
  if (!st || !Array.isArray(st.hours) || st.hours.length !== 7 || !st.hours.every((x) => x === null || (Array.isArray(x) && isTime(x[0]) && isTime(x[1]) && toMin(x[0]) < toMin(x[1])))) return false;
  if (!(numIn(st.salePct, 0, 5) && numIn(st.rentMonths, 0, 3) && intIn(st.buffer, 0, 120) && DURS.includes(st.viewDur))) return false;
  if (!d.agents.length || !d.agents.every(CHK.agents)) return false;
  return intIn(d.nextUnit, 1, 1e7) && intIn(d.nextDeal, 1, 1e9) && (d.seedDay === undefined || okDate(d.seedDay)) && (d.seedAt === undefined || okTs(d.seedAt));
}
function validate(d) {
  return shapeOk(d) && Object.keys(CHK).every((k) => d[k].every(CHK[k]));
}
// Runs on stored data before validate: fixes what can be fixed and drops single records that cannot.
function repairData(d) {
  if (!shapeOk(d)) return;
  for (const l of d.leads) if (l && typeof l === 'object' && l.g !== 'f') l.g = 'm';
  for (const c of d.rentals) if (c && okDate(c.start) && okDate(c.end) && c.end < c.start) c.end = c.start;
  for (const x of d.deals) {
    if (x && x.stage === 'closed' && !okDate(x.closedAt)) {
      const lg = Array.isArray(x.log) ? x.log.filter((l) => l && l.s === 'closed' && okDate(l.at)).pop() : null;
      x.closedAt = lg ? lg.at : okDate(x.created) ? x.created : null;
    }
  }
  for (const k of Object.keys(CHK)) d[k] = d[k].filter((x) => { try { return !!CHK[k](x); } catch (e) { return false; } });
}
// The sample data is redrawn each day (only while the visitor has not changed anything), so the
// dashboard always shows today's viewings around the current time.
const staleSeed = (d) => d.seedDay !== today() || !okTs(d.seedAt) || Date.now() - d.seedAt > 3 * HOUR || Date.now() < d.seedAt;

const store = createStore(STORE_KEY, VERSION, seed, validate, { repair: repairData, stale: staleSeed });
const D = () => store.data;

// ------------------------------------------------------------------ domain helpers
const GONE_U = { id: '', code: 0, type: 'وحدة', deal: 'sale', district: '', area: 0, rooms: 0, baths: 0, floor: -1, finishing: 'متشطبة', price: 0, pay: 'cash', status: 'closed', owner: { name: '', phone: '' }, project: '', note: '', added: '2026-01-01' };
const unitOf = (id) => D().units.find((u) => u.id === id);
const U = (id) => unitOf(id) || GONE_U;
const leadOf = (id) => D().leads.find((l) => l.id === id);
const L = (id) => leadOf(id) || { id: '', name: 'عميل محذوف', phone: '', agent: '', want: 'sale', status: 'lost', log: [], districts: [], types: [] };
const agentOf = (id) => D().agents.find((a) => a.id === id) || { id: '', name: 'بدون سمسار', color: '#555b60', role: '' };
const dealOf = (id) => D().deals.find((d) => d.id === id);
const planOf = (id) => D().plans.find((p) => p.id === id && planIsLive(p, D().deals));
const rentalOf = (id) => D().rentals.find((c) => c.id === id);
// Words that change for a woman client: gx(lead, 'عايز', 'عايزة').
const gx = (l, m, f) => (l && l.g === 'f' ? f : m);
const outText = (v) => (v.outcome && has(OUTCOME, v.outcome) ? (gx(L(v.lead), OUTCOME, OUTCOME_F))[v.outcome] : 'خلصت');
const leadStatusText = (l) => (gx(l, L_STATUS, L_STATUS_F))[l.status] || '';
// Units that can still be shown and sold: not closed through the office, not withdrawn, not closed elsewhere.
const isOpenUnit = (u) => !!u && (u.status === 'avail' || u.status === 'reserved');
const livePlans = () => D().plans.filter((p) => planIsLive(p, D().deals));
const OPEN_ST = ['interest', 'viewing', 'nego', 'deposit', 'contract'];
const openDeals = () => D().deals.filter((d) => OPEN_ST.includes(d.stage));
const unitTitle = (u) => `${u.type} ${num(u.area)} م²`;
const unitLine = (u) => `${unitTitle(u)}، ${u.district}`;
const codeOf = (u) => `وحدة ${num(u.code)}`;
const priceOf = (u, p = u.price) => (u.deal === 'rent' ? `${money(p)} في الشهر` : money(p));
const floorText = (u) => (u.floor < 0 ? 'أرض' : u.type === 'فيلا' ? 'أرضي وأول' : u.type === 'دوبلكس' ? `الدور ${num(u.floor)} و${num(u.floor + 1)}` : u.floor === 0 ? 'الدور الأرضي' : `الدور ${num(u.floor)}`);
const statusText = (u) => (u.status === 'closed' ? (u.deal === 'rent' ? 'اتأجرت' : 'اتباعت') : u.status === 'out' ? (u.deal === 'rent' ? 'اتأجرت برا المكتب' : 'اتباعت برا المكتب') : U_STATUS[u.status]);
const statusBadge = (u) => badge(statusText(u), u.status === 'avail' ? 'ok' : u.status === 'reserved' ? 'warn' : 'neutral');
const commOf = (d) => { const u = U(d.unit); return commission({ kind: u.deal, price: d.price, pct: d.pct, months: d.months, sides: d.sides }); };
const planForDeal = (dealId) => D().plans.find((p) => p.deal === dealId);
const dealKind = (d) => U(d.unit).deal;
const budgetText = (l) => (l.want === 'rent' ? `${num(l.budgetMin)} لـ ${num(l.budgetMax)} ج.م في الشهر` : `${shortM(l.budgetMin)} لـ ${shortM(l.budgetMax)}`);
function shortM(n) { // 2450000 -> '2.45 مليون'
  if (n >= 1e6) return `${(Math.round(n / 1e4) / 100).toLocaleString('en-US')} مليون`;
  if (n >= 1e3) return `${num(Math.round(n / 1e3))} ألف`;
  return num(n);
}
const wantText = (l) => `${l.types.length ? l.types.join(' أو ') : 'أي نوع'} ${l.want === 'rent' ? 'للإيجار' : 'للبيع'}${l.minRooms && (!l.types.length || l.types.some((t) => ROOMY.includes(t))) ? `، ${cnt(l.minRooms, 'أوضة واحدة', 'أوضتين', 'أوض', 'أوضة')} على الأقل` : ''}`;
const ONE = table({ 'معاينة': 'معاينة واحدة', 'عميل': 'عميل واحد', 'صفقة': 'صفقة واحدة', 'قسط': 'قسط واحد', 'وحدة': 'وحدة واحدة', 'يوم': 'يوم واحد', 'شهر': 'شهر واحد', 'ساعة': 'ساعة واحدة', 'دقيقة': 'دقيقة واحدة', 'عقد': 'عقد واحد' });
const pl = (n, forms, zero) => (Math.round(Number(n) || 0) === 1 && has(ONE, forms[0]) ? ONE[forms[0]] : plural(n, forms, zero));
const cnt = (n, one, two, many, single, zero) => { const k = Math.abs(Math.round(Number(n) || 0)); return k === 0 && zero ? zero : k === 1 ? one : k === 2 ? two : k <= 10 ? `${num(k)} ${many}` : `${num(k)} ${single}`; };
const DAYS_F = ['يوم', 'يومين', 'أيام'];
function waited(ms) {
  const m = Math.max(0, Math.round(ms / MIN));
  if (m < 60) return `من ${pl(m, ['دقيقة', 'دقيقتين', 'دقايق'])}`;
  const hr = Math.round(m / 60);
  if (hr < 24) return `من ${pl(hr, ['ساعة', 'ساعتين', 'ساعات'])}`;
  return `من ${pl(Math.round(hr / 24), DAYS_F)}`;
}
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const vEnd = (v) => fromMin(toMin(v.time) + v.dur);
const vPast = (v) => v.status === 'booked' && viewingPhase(v, today(), nowMin()) === 'past';
const vNow = (v) => v.status === 'booked' && viewingPhase(v, today(), nowMin()) === 'now';
const vStarted = (v) => canRecordResult(v, today(), nowMin());
function relDay(dIso) {
  const n = diffDays(today(), dIso);
  if (n === 0) return 'النهارده';
  if (n === 1) return 'بكرة';
  if (n === -1) return 'امبارح';
  if (n > 1 && n < 7) return dayName(dIso);
  return fmtDate(dIso);
}
const whenText = (dIso) => { const n = diffDays(today(), dIso); return n >= -1 && n <= 1 ? relDay(dIso) : `${dayName(dIso)} ${fmtDate(dIso)}`; };
function syncUnit(u) {
  if (!u || !isOpenUnit(u)) return;
  u.status = D().deals.some((d) => d.unit === u.id && (d.stage === 'deposit' || d.stage === 'contract')) ? 'reserved' : 'avail';
}
function touchLead(l, to = 'active') {
  if (!l || !l.id) return;
  if (!l.contacted) l.contacted = Date.now();
  if (l.status === 'new' || l.status === 'contacted' || (to === 'active' && l.status === 'lost')) l.status = to;
}
// installments
function planRows() {
  const T = today();
  const out = [];
  for (const p of livePlans()) {
    const d = dealOf(p.deal);
    for (const x of p.items) out.push({ p, d, x, st: itemState(x, T), late: daysLate(x, T) });
  }
  return out;
}
const planPaid = (p) => (p.downPaid ? p.down : 0) + sum(p.items.filter((x) => x.paid), (x) => x.amt);
// rent
const activeRentals = () => D().rentals.filter((c) => c.status === 'active');
const rentNow = (c) => rentFor(c, monthKey(today()));
function monthState(c) {
  const ym = monthKey(today());
  const due = rentDue(c, ym);
  const inside = due >= c.start && due <= c.end;
  const paid = c.pays.some((p) => p.ym === ym);
  return { ym, due, inside, paid, amt: rentFor(c, ym) };
}
const dealsClosedIn = (ym) => D().deals.filter((d) => d.stage === 'closed' && d.closedAt && monthKey(d.closedAt) === ym);
const monthLabel = (ym) => { const [y, m] = ym.split('-').map(Number); return `${monthName(m - 1)} ${y}`; };

// ------------------------------------------------------------------ shell
const app = $('#app');
const NAV = [
  ['today', 'لوحة اليوم', 'اليوم', I.today],
  ['units', 'الوحدات', 'الوحدات', I.units],
  ['leads', 'العملاء', 'العملاء', I.leads],
  ['viewings', 'المعاينات', 'المعاينات', I.eye],
  ['deals', 'الصفقات', 'الصفقات', I.deals],
  ['inst', 'الأقساط', 'الأقساط', I.inst],
  ['rentals', 'الإيجارات', 'الإيجارات', I.key],
  ['reports', 'التقارير', 'التقارير', I.chart],
];
const TABS = ['today', 'units', 'leads', 'viewings', 'deals'];
const NAV_OF = table({ unit: 'units', lead: 'leads', plan: 'inst', print: 'inst' });
let main;
let topTitle;
let curNav = '';

function navCount(k) {
  if (k === 'leads') return D().leads.filter((l) => l.status === 'new').length;
  if (k === 'inst') return planRows().filter((r) => r.st === 'overdue').length;
  return 0;
}
function shell(route) {
  curNav = route;
  const navLinks = (list) => list.map(([k, l, , ic]) => h('a', { href: `#/${k}`, 'aria-current': k === route ? 'page' : null, 'data-nav': k }, icon(ic), l, h('span', { class: 'nav-n', hidden: true })));
  const tabs = NAV.filter((n) => TABS.includes(n[0])).map(([k, , s, ic]) => h('a', { href: `#/${k}`, 'aria-current': k === route ? 'page' : null }, icon(ic), s));
  const moreOn = !TABS.includes(route);
  tabs.push(h('button', { type: 'button', 'aria-current': moreOn ? 'page' : null, onclick: moreMenu }, icon(I.menu), 'المزيد'));
  const brand = () => h('a', { class: 'brand', href: '#/today' }, h('span', { class: 'brand-mark' }, svg(MARK)), h('span', { class: 'brand-name' }, BIZ, h('span', { class: 'brand-sub' }, BIZ_SUB)));
  main = h('main', { id: 'main', class: 'content', tabindex: '-1' });
  topTitle = h('span', { class: 'top-title' });
  mount(app,
    demoBanner(store, 'كل الأسماء والأرقام هنا وهمية، وأي تعديل بيتحفظ في متصفحك بس.'),
    h('div', { class: 'shell' },
      h('aside', { class: 'side', 'aria-label': 'القايمة' }, brand(),
        h('nav', { class: 'nav', 'aria-label': 'أقسام النظام' }, navLinks(NAV)),
        h('div', { class: 'side-foot' }, h('span', null, 'نسخة تجريبية للعرض'), h('span', null, 'البيانات محفوظة في المتصفح ده بس'))),
      h('div', { class: 'main' },
        h('header', { class: 'topbar' }, brand(), topTitle,
          h('div', { class: 'top-tools' }, officePill(),
            h('button', { type: 'button', class: 'btn btn-primary btn-sm', onclick: () => bookDialog({}) }, icon(I.plus, 'ic-sm'), 'معاينة جديدة'))),
        main)),
    h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, tabs));
}
function moreMenu() {
  openDialog({ title: 'كل الأقسام', size: 'sm', body: h('nav', { class: 'more-nav', 'aria-label': 'كل الأقسام' }, NAV.map(([k, l, , ic]) => h('a', { href: `#/${k}`, 'aria-current': k === curNav ? 'page' : null }, icon(ic), l))) });
}
function officePill() {
  const hr = D().settings.hours[new Date().getDay()];
  const m = nowMin();
  const open = hr && m >= toMin(hr[0]) && m < toMin(hr[1]);
  return h('span', { class: 'open-pill' }, h('span', { class: ['dot', open ? 'is-open' : 'is-closed'] }), h('span', null, open ? 'المكتب فاتح' : 'المكتب مقفول'),
    h('span', { class: 't muted' }, open ? `لحد ${fmtTime(hr[1])}` : hr && m < toMin(hr[0]) ? `بيفتح ${fmtTime(hr[0])}` : ''));
}
function page(route, title, kicker, actions, ...body) {
  const nav = has(NAV_OF, route) ? NAV_OF[route] : route;
  if (!main || !document.contains(main) || app.dataset.route !== nav) { shell(nav); app.dataset.route = nav; }
  const t = cleanText(title);
  document.title = `${t} | ${BIZ} (نسخة تجريبية)`;
  topTitle.textContent = t;
  for (const a of app.querySelectorAll('a[data-nav]')) {
    const n = navCount(a.dataset.nav);
    const b = a.querySelector('.nav-n');
    b.textContent = n ? num(n) : '';
    b.hidden = !n;
    if (n) b.setAttribute('aria-label', a.dataset.nav === 'leads' ? cnt(n, 'عميل جديد واحد', 'عميلين جداد', 'عملاء جداد', 'عميل جديد') : cnt(n, 'قسط متأخر واحد', 'قسطين متأخرين', 'أقساط متأخرة', 'قسط متأخر')); else b.removeAttribute('aria-label');
  }
  mount(main, h('div', { class: 'phead' }, h('div', null, kicker ? h('span', { class: 'kicker' }, kicker) : null, h('h1', null, title)), actions ? h('div', { class: 'actions' }, actions) : null), ...body);
}

// ------------------------------------------------------------------ shared pieces
const stat = (ic, l, v, s, cls) => h('div', { class: ['stat', cls] }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), l), h('div', { class: 'v' }, v), s ? h('div', { class: 's' }, s) : null);
const who = (id) => { const a = agentOf(id); return h('span', { class: 'who', style: { '--ag': a.color } }, h('i', { 'aria-hidden': 'true' }), a.name); };
const avatar = (a) => h('span', { class: 'avatar', style: { '--av': a.color }, 'aria-hidden': 'true' }, initials(a.name));
const stageBadge = (s) => (s === 'closed' ? badge('اتقفلت', 'gold') : h('span', { class: 'badge b-neutral' }, h('span', { class: 'dot', style: { color: STAGE_C[s] } }), STAGE_L[s]));
const leadBadge = (l) => badge(leadStatusText(l), L_TONE[l.status]);
const cardHead = (ic, title, id, link) => h('div', { class: 'card-head' }, h('h2', { id }, icon(ic), title), link || null);
const phoneLink = (p) => (p ? h('span', { class: 'num ltr' }, fmtPhone(p)) : null);
const sel = (o) => field({ ...o, type: 'select' });
function fact(ic, text) { return h('span', null, icon(ic, 'ic-sm'), text); }
function unitFacts(u) {
  const f = [fact(I.area, `${num(u.area)} م²`)];
  if (ROOMY.includes(u.type) || u.type === 'مكتب') f.push(fact(I.bed, u.type === 'مكتب' ? pl(u.rooms, ['أوضة', 'أوضتين', 'أوض']) : pl(u.rooms, ['أوضة نوم', 'أوضتين نوم', 'أوض نوم'])));
  if (u.baths) f.push(fact(I.bath, pl(u.baths, ['حمام', 'حمامين', 'حمامات'])));
  if (u.floor >= 0) f.push(fact(I.stairs, floorText(u)));
  return h('div', { class: 'facts' }, f);
}

// ------------------------------------------------------------------ screen: today
function viewToday() {
  const T = today();
  const now = Date.now();
  const nm = nowMin();
  const T1 = addDaysIso(T, 1);
  const todays = D().viewings.filter((v) => v.date === T && v.status !== 'cancel').sort((a, b) => a.time.localeCompare(b.time));
  const phase = (v) => viewingPhase(v, T, nm);
  const running = todays.filter((v) => phase(v) === 'now');
  const upcoming = todays.filter((v) => phase(v) === 'later');
  const nextV = upcoming[0];
  const tomorrow = D().viewings.filter((v) => v.date === T1 && v.status === 'booked').sort((a, b) => a.time.localeCompare(b.time));
  const showTomorrow = tomorrow.length > 0 && upcoming.length <= 1;
  const fresh = D().leads.filter((l) => l.status === 'new').sort((a, b) => a.created - b.created);
  const rows = planRows();
  const overdue = rows.filter((x) => x.st === 'overdue').sort((a, b) => b.late - a.late);
  const week = rows.filter((x) => x.st === 'week').sort((a, b) => a.x.due.localeCompare(b.x.due));
  const nego = D().deals.filter((d) => d.stage === 'nego');
  const ending = activeRentals().map((c) => ({ c, left: diffDays(T, c.end) })).filter((x) => x.left >= 0 && x.left <= 60).sort((a, b) => a.left - b.left);
  const ym = monthKey(T);
  const closedNow = dealsClosedIn(ym);
  const commNow = sum(closedNow, (d) => commOf(d).total);
  const VIEW_F = ['معاينة', 'معاينتين', 'معاينات'];

  let vSub;
  if (running.length) vSub = `شغالة دلوقتي مع ${agentOf(running[0].agent).name}${nextV ? `، والجاية ${fmtTime(nextV.time)}` : ''}`;
  else if (nextV) vSub = `الجاية ${fmtTime(nextV.time)} مع ${agentOf(nextV.agent).name}`;
  else if (todays.length) vSub = tomorrow.length ? `خلصت كلها، وبكرة ${pl(tomorrow.length, VIEW_F)}` : 'خلصت معاينات النهارده';
  else vSub = tomorrow.length ? `مفيش النهارده، وبكرة ${pl(tomorrow.length, VIEW_F)}` : 'مفيش معاينات النهارده';
  const stats = h('div', { class: 'stats' },
    stat(I.eye, 'معاينات النهارده', num(todays.length), vSub),
    stat(I.phone, 'عملاء محدش كلمهم', num(fresh.length), fresh.length ? `أقدم واحد مستني ${waited(now - fresh[0].created)}` : 'كله اتكلم', fresh.some((l) => now - l.created > DAY) ? 'alert' : ''),
    stat(I.alert, 'أقساط متأخرة', num(overdue.length), overdue.length ? `${money(sum(overdue, (x) => x.x.amt))}، و${pl(week.length, ['قسط', 'قسطين', 'أقساط'], 'مفيش أقساط')} الأسبوع ده` : `${pl(week.length, ['قسط', 'قسطين', 'أقساط'], 'مفيش أقساط')} مستحقة الأسبوع ده`, overdue.length ? 'alert' : ''),
    stat(I.money, 'عمولة الشهر ده', money(commNow), closedNow.length ? `من ${pl(closedNow.length, ['صفقة', 'صفقتين', 'صفقات'])} اتقفلت في ${monthName(Number(ym.slice(5)) - 1)}` : 'لسه مفيش صفقة اتقفلت الشهر ده', 'gold'));

  // The sample viewings follow the clock only while the visitor has not edited anything.
  const staleNote = store.edited && D().seedDay && D().seedDay !== T
    ? h('p', { class: 'notice sec-gap' }, `البيانات التجريبية دي اتعملت يوم ${fmtDate(D().seedDay, { year: true })}، ولأنك عدلت فيها مواعيد المعاينات مش بتتحرك لوحدها. `,
      h('button', { type: 'button', class: 'linkish', onclick: async () => { if (await confirmBox('ترجيع البيانات التجريبية', 'هيتمسح أي تعديل عملته وترجع البيانات بمواعيد النهارده.', { ok: 'رجّع البيانات', danger: true })) { store.reset(); toast('رجعت البيانات التجريبية'); } } }, 'رجّع البيانات الأصلية'))
    : null;

  // timeline of today's viewings per agent
  const hr = D().settings.hours[new Date().getDay()] || ['10:00', '21:00'];
  const a0 = toMin(hr[0]); const a1 = toMin(hr[1]);
  const pos = (m) => `${((m - a0) / (a1 - a0)) * 100}%`;
  const ticks = [];
  for (let m = Math.ceil(a0 / 120) * 120; m <= a1; m += 120) ticks.push(m);
  const blkCls = (v) => { const p = phase(v); return p === 'done' ? 'done' : p === 'now' ? 'now' : p === 'past' ? 'need' : v === nextV ? 'next' : ''; };
  const tl = h('div', { class: 'tl-scroll' }, h('div', { class: 'tl', 'aria-hidden': 'true' },
    h('div', { class: 'tl-axis' }, h('span'), h('div', { class: 'ticks' }, ticks.map((m) => h('span', { style: { insetInlineStart: pos(m) } }, fmtTime(fromMin(m)).replace(':00', ''))))),
    D().agents.map((a) => h('div', { class: 'tl-row' },
      h('div', { class: 'tl-name' }, avatar(a), h('span', { class: 'ellip' }, a.name)),
      h('div', { class: 'tl-track' },
        ticks.map((m) => h('i', { class: 'grid-l', style: { insetInlineStart: pos(m) } })),
        nm > a0 && nm < a1 ? h('i', { class: 'tl-now', style: { insetInlineStart: pos(nm) } }) : null,
        todays.filter((v) => v.agent === a.id).map((v) => h('button', {
          type: 'button', tabindex: '-1', class: ['tl-blk', blkCls(v)], title: `${fmtTime(v.time)}، ${L(v.lead).name}، ${codeOf(U(v.unit))}`,
          style: { insetInlineStart: pos(toMin(v.time)), width: `calc(${((v.dur) / (a1 - a0)) * 100}% - 3px)` }, onclick: () => viewingDialog(v.id),
        }, h('b', null, fmtTime(v.time)), h('span', { class: 'num' }, num(U(v.unit).code)))))))));
  const vBadge = (v) => { const p = phase(v); return p === 'done' ? badge(outText(v), OUT_TONE[v.outcome] || 'ok') : p === 'past' ? badge('محتاجة نتيجة', 'warn') : p === 'now' ? badge('دلوقتي', 'acc') : v === nextV ? badge('الجاية', 'info') : null; };
  const vItem = (v, extra) => {
    const u = U(v.unit);
    return h('li', null, h('span', { class: 'vtime' }, fmtTime(v.time)),
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, h('b', { style: { fontWeight: 500 } }, L(v.lead).name), `، ${unitLine(u)}`), h('div', { class: 'sub' }, who(v.agent), `، ${codeOf(u)}`)),
      extra || vBadge(v),
      h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `tv-${v.id}`, onclick: () => viewingDialog(v.id) }, 'افتح'));
  };
  const vList = todays.length ? h('ul', { class: 'list vlist' }, todays.map((v) => vItem(v))) : empty(DOOR, 'مفيش معاينات النهارده', 'احجز معاينة من صفحة العميل أو الوحدة.');
  const tmrw = showTomorrow ? h('div', { class: 'tmrw' },
    h('h3', null, `بكرة، ${dayName(T1)} ${fmtDate(T1)}`, h('span', { class: 'mini' }, pl(tomorrow.length, VIEW_F))),
    h('ul', { class: 'list vlist' }, tomorrow.map((v) => vItem(v, badge('بكرة', 'neutral'))))) : null;
  const tlCard = todays.length ? h('section', { class: 'card tl-card', 'aria-labelledby': 'tl-h' },
    cardHead(I.clock, 'السماسرة النهارده', 'tl-h', h('span', { class: 'mini' }, `${fmtTime(hr[0])} لـ ${fmtTime(hr[1])}`)),
    tl,
    h('div', { class: 'tl-legend', 'aria-hidden': 'true' }, h('span', null, h('i', { class: 'lg-now-b' }), 'شغالة دلوقتي'), h('span', null, h('i', { class: 'lg-next' }), 'الجاية'), h('span', null, h('i', { class: 'lg-booked' }), 'محجوزة'), h('span', null, h('i', { class: 'lg-done' }), 'خلصت'), h('span', null, h('i', { class: 'lg-need' }), 'محتاجة نتيجة'), h('span', null, h('i', { class: 'lg-now' }), 'الساعة دلوقتي'))) : null;
  const vCard = h('section', { class: 'card', 'aria-labelledby': 'tv-h' },
    cardHead(I.eye, 'معاينات النهارده', 'tv-h', h('a', { href: '#/viewings', class: 'btn btn-sm btn-ghost' }, 'جدول الأسبوع')),
    vList, tmrw);

  const freshCard = h('section', { class: 'card', 'aria-labelledby': 'fr-h' },
    cardHead(I.phone, 'عملاء جداد لسه محدش كلمهم', 'fr-h', h('a', { href: '#/leads', class: 'btn btn-sm btn-ghost' }, 'كل العملاء')),
    fresh.length ? h('ul', { class: 'list' }, fresh.map((l) => {
      const age = now - l.created;
      return h('li', null, avatar(agentOf(l.agent)),
        h('div', { class: 'grow' }, h('a', { class: 'row-link ellip', href: `#/lead/${l.id}` }, l.name), h('div', { class: 'sub ellip' }, `${wantText(l)}، ${l.source}`)),
        h('span', { class: ['badge', age > DAY ? 'b-bad' : age > 2 * HOUR ? 'b-warn' : 'b-neutral', 'wait'] }, `${gx(l, 'مستني', 'مستنية')} ${waited(age)}`),
        h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `fr-${l.id}`, onclick: () => logDialog(l.id, 'call') }, 'سجّل مكالمة'));
    })) : empty(null, 'كل العملاء الجداد اتكلموا', 'أي عميل جديد من فيسبوك أو واتساب هيظهر هنا لحد ما حد يكلمه.'));

  const instCard = h('section', { class: 'card', 'aria-labelledby': 'in-h' },
    cardHead(I.inst, 'أقساط متأخرة ومستحقة الأسبوع ده', 'in-h', h('a', { href: '#/inst', class: 'btn btn-sm btn-ghost' }, 'الأقساط')),
    overdue.length + week.length ? h('ul', { class: 'list' }, [...overdue, ...week].slice(0, 6).map((row) => h('li', { class: 'tight' },
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, `${L(row.d && row.d.lead).name}، قسط ${num(row.x.n)}`), h('div', { class: 'sub' }, h('span', { class: 'num' }, money(row.x.amt)), `، ${row.st === 'overdue' ? `كان ${whenText(row.x.due)}` : `ميعاده ${whenText(row.x.due)}`}`)),
      row.st === 'overdue' ? badge(`متأخر ${pl(row.late, DAYS_F)}`, 'bad') : badge('الأسبوع ده', 'warn'),
      h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `pi-${row.p.id}-${row.x.n}`, onclick: () => payItemDialog(row.p.id, row.x.n) }, 'اتدفع')))) : empty(null, 'مفيش أقساط متأخرة', 'الأقساط اللي ميعادها الأسبوع ده أو عدى ميعادها هتظهر هنا.'));

  const negoCard = h('section', { class: 'card', 'aria-labelledby': 'ng-h' },
    cardHead(I.handshake, 'صفقات في التفاوض', 'ng-h', h('a', { href: '#/deals', class: 'btn btn-sm btn-ghost' }, 'الصفقات')),
    nego.length ? h('ul', { class: 'list' }, nego.map((d) => {
      const u = U(d.unit); const l = L(d.lead);
      const since = (d.log.filter((x) => x.s === 'nego').pop() || {}).at || d.created;
      return h('li', { class: 'tight' },
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, `${l.name}، ${codeOf(u)}`), h('div', { class: 'sub ellip' }, unitLine(u)),
          h('div', { class: 'sub' }, `${gx(l, 'عرض العميل', 'عرض العميلة')} `, h('b', { class: 'num nowrap ink' }, priceOf(u, d.price)), d.price !== u.price ? ['، المالك طالب ', h('span', { class: 'num nowrap' }, priceOf(u))] : '، نفس المعروض')),
        h('span', { class: 'mini nowrap' }, `${pl(Math.max(0, diffDays(since, T)), DAYS_F, 'النهارده')}`),
        h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `ng-${d.id}`, onclick: () => dealDialog(d.id) }, 'افتح'));
    })) : empty(null, 'مفيش صفقات في التفاوض', null));

  const endCard = h('section', { class: 'card', 'aria-labelledby': 'en-h' },
    cardHead(I.key, 'عقود إيجار بتخلص خلال 60 يوم', 'en-h', h('a', { href: '#/rentals', class: 'btn btn-sm btn-ghost' }, 'الإيجارات')),
    ending.length ? h('ul', { class: 'list' }, ending.map(({ c, left }) => h('li', { class: 'tight' },
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, c.tenant), h('div', { class: 'sub' }, `${codeOf(U(c.unit))}، بيخلص ${fmtDate(c.end, { year: true })}`),
        h('div', { class: 'sub' }, 'الإيجار دلوقتي ', h('span', { class: 'num nowrap' }, money(rentNow(c))))),
      badge(left === 0 ? 'بيخلص النهارده' : `فاضل ${pl(left, DAYS_F)}`, left <= 30 ? 'bad' : 'warn'),
      h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `en-${c.id}`, onclick: () => rentalDialog(c.id) }, 'جدد أو أنهي')))) : empty(null, 'مفيش عقود بتخلص قريب', null));

  // commission per agent this month
  const per = D().agents.map((a) => ({ a, v: sum(closedNow.filter((d) => d.agent === a.id), (d) => commOf(d).total), n: closedNow.filter((d) => d.agent === a.id).length }));
  const top = Math.max(1, ...per.map((x) => x.v));
  const monthRent = activeRentals().map(monthState).filter((x) => x.inside);
  const commCard = h('section', { class: 'card', 'aria-labelledby': 'cm-h' },
    cardHead(I.leads, 'السماسرة الشهر ده', 'cm-h', h('a', { href: '#/reports', class: 'btn btn-sm btn-ghost' }, 'التقارير')),
    h('div', { class: 'agents' }, per.map(({ a, v, n }) => {
      const op = openDeals().filter((d) => d.agent === a.id).length;
      const tv = todays.filter((x) => x.agent === a.id).length;
      return h('div', { class: 'glass2 agent' }, h('div', { class: 'tl-name' }, avatar(a), h('div', null, h('b', null, a.name), h('div', { class: 'sub' }, a.role))),
        h('div', { class: ['money-big', 'num', v && 'gold-t'] }, money(v)),
        h('div', { class: 'b', role: 'presentation' }, h('i', { style: { width: `${(v / top) * 100}%` } })),
        h('div', { class: 'sub' }, `${v ? `عمولة ${pl(n, ['صفقة', 'صفقتين', 'صفقات'])}` : 'لسه مفيش تقفيل'}، ${pl(op, ['صفقة مفتوحة', 'صفقتين مفتوحين', 'صفقات مفتوحة'], 'مفيش صفقات مفتوحة')}، ${pl(tv, VIEW_F, 'ولا معاينة')} النهارده`));
    })));
  const rentCard = h('section', { class: 'card', 'aria-labelledby': 'rm-h' },
    cardHead(I.wallet, `إيجارات ${monthName(Number(ym.slice(5)) - 1)}`, 'rm-h'),
    h('div', { class: 'card-pad', style: { display: 'grid', gap: '10px' } },
      h('p', { class: 'money-big' }, money(sum(monthRent.filter((x) => x.paid), (x) => x.amt)), h('span', { class: 'muted', style: { fontSize: '15px' } }, ` من ${money(sum(monthRent, (x) => x.amt))}`)),
      h('div', { class: 'progress', role: 'presentation' }, h('i', { style: { width: `${monthRent.length ? (monthRent.filter((x) => x.paid).length / monthRent.length) * 100 : 0}%` } })),
      h('p', { class: 'muted' }, `${pl(monthRent.filter((x) => x.paid).length, ['عقد', 'عقدين', 'عقود'], 'ولا عقد')} دفع من ${pl(monthRent.length, ['عقد', 'عقدين', 'عقود'])}. ${monthRent.filter((x) => !x.paid && x.due < T).length ? `${pl(monthRent.filter((x) => !x.paid && x.due < T).length, ['عقد', 'عقدين', 'عقود'])} عدى ميعاده.` : ''}`)));

  page('today', 'لوحة اليوم', `${dayName(T)} ${fmtDate(T, { year: true })}`,
    [h('button', { type: 'button', class: 'btn', onclick: () => leadDialog(null) }, icon(I.user), 'عميل جديد'),
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => bookDialog({}) }, icon(I.plus), 'احجز معاينة')],
    staleNote,
    stats,
    tlCard,
    h('div', { class: 'hero' }, vCard, h('div', { class: 'grid', style: { alignContent: 'start' } }, freshCard, rentCard, endCard)),
    h('div', { class: 'dash3' }, instCard, negoCard),
    commCard);
}

// ------------------------------------------------------------------ screen: units
const ui = {
  u: { q: '', deal: 'all', type: '', district: '', rooms: '', fin: '', status: 'open', pmin: '', pmax: '', showF: false },
  l: { q: '', status: 'all', agent: '', source: '' },
  v: { week: null, agent: 'all' },
  dl: { q: '', agent: '', kind: 'all', allClosed: false },
};
function unitFilter(u) {
  const f = ui.u;
  if (f.deal !== 'all' && u.deal !== f.deal) return false;
  if (f.type && u.type !== f.type) return false;
  if (f.district && u.district !== f.district) return false;
  if (f.rooms && u.rooms < Number(f.rooms)) return false;
  if (f.fin && u.finishing !== f.fin) return false;
  if (f.status === 'open' && !isOpenUnit(u)) return false;
  if (f.status === 'gone' && u.status !== 'off' && u.status !== 'out') return false;
  if (!['open', 'all', 'gone'].includes(f.status) && u.status !== f.status) return false;
  // Sale prices and monthly rents are not comparable, so the price range needs بيع or إيجار picked.
  if (f.deal !== 'all') {
    const a = numOr(f.pmin); const b = numOr(f.pmax);
    if (Number.isFinite(a) && u.price < a) return false;
    if (Number.isFinite(b) && u.price > b) return false;
  }
  return matches(f.q, u.type, u.district, u.project, String(u.code), u.owner.name, u.finishing, u.note);
}
function unitCard(u) {
  return h('a', { class: 'card ucard', href: `#/unit/${u.id}`, 'aria-label': `${codeOf(u)}، ${unitLine(u)}، ${statusText(u)}، ${priceOf(u)}` },
    h('div', { class: 'plan-box' }, h('div', { class: 'pb-top' }, statusBadge(u), h('span', { class: 'code num' }, codeOf(u))), floorPlan(u, 'fp fp-sm')),
    h('div', { class: 'ub' },
      h('h3', null, unitTitle(u), h('span', { class: 'muted', style: { fontWeight: 400 } }, `، ${u.district}`)),
      unitFacts(u),
      h('div', { class: 'chips' }, h('span', { class: 'chip' }, u.finishing), h('span', { class: 'chip' }, DEAL_KIND[u.deal]), u.deal === 'sale' ? h('span', { class: ['chip', u.pay === 'inst' && 'acc'] }, PAYOPT[u.pay]) : null, u.project ? h('span', { class: 'chip' }, u.project) : null),
      h('div', { class: 'price-row' }, h('span', { class: 'price num' }, money(u.price), u.deal === 'rent' ? h('small', null, ' في الشهر') : null))));
}
function viewUnits() {
  const f = ui.u;
  const holder = h('div');
  const count = h('p', { class: 'mini', 'aria-live': 'polite', style: { marginBottom: '10px' } });
  const paint = () => {
    const list = D().units.filter(unitFilter).sort((a, b) => (!isOpenUnit(a)) - (!isOpenUnit(b)) || a.deal.localeCompare(b.deal) * -1 || a.code - b.code);
    count.textContent = `${pl(list.length, ['وحدة', 'وحدتين', 'وحدات'], 'مفيش وحدات')} ${list.length ? 'مطابقة للفلتر' : ''}`;
    mount(holder, list.length ? h('div', { class: 'ugrid' }, list.map(unitCard)) : h('div', { class: 'card' }, empty(DOOR, 'مفيش وحدات بالفلتر ده', 'شيل فلتر أو وسّع نطاق السعر.', h('button', { type: 'button', class: 'btn', onclick: () => { ui.u = { q: '', deal: 'all', type: '', district: '', rooms: '', fin: '', status: 'open', pmin: '', pmax: '', showF: ui.u.showF }; viewUnits(); } }, 'امسح الفلاتر'))));
  };
  const opt = (arr) => [['', 'الكل'], ...arr.map((x) => [x, x])];
  const fsel = (label, key, options) => { const fl = sel({ label, value: f[key], options }); fl.input.addEventListener('change', () => { f[key] = fl.input.value; paint(); }); return fl; };
  const priceOff = f.deal === 'all';
  const fnum = (label, key, ph) => {
    const fl = field({ label, type: 'text', value: priceOff ? '' : f[key], hint: priceOff ? 'اختار بيع أو إيجار الأول' : null, attrs: { inputmode: 'numeric', maxlength: 11, placeholder: ph, dir: 'ltr', disabled: priceOff } });
    fl.input.addEventListener('input', debounce(() => { f[key] = latinDigits(fl.input.value).replace(/[^\d]/g, '').slice(0, 11); paint(); }, 250));
    return fl;
  };
  const nActive = ['type', 'district', 'rooms', 'fin'].filter((k) => f[k]).length + (f.status !== 'open' ? 1 : 0) + (f.deal !== 'all' && (f.pmin || f.pmax) ? 1 : 0);
  const search = h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', placeholder: 'دوّر برقم الوحدة أو المنطقة أو اسم المالك', 'aria-label': 'بحث في الوحدات', value: f.q, maxlength: 60, 'data-fk': 'u-q', oninput: debounce((e) => { f.q = e.target.value.slice(0, 60); paint(); }) }));
  page('units', 'الوحدات', `${pl(D().units.filter((u) => u.status === 'avail').length, ['وحدة متاحة', 'وحدتين متاحين', 'وحدات متاحة'])} للبيع والإيجار`,
    [h('button', { type: 'button', class: 'btn btn-primary', onclick: () => unitDialog(null) }, icon(I.plus), 'وحدة جديدة')],
    h('div', { class: 'toolbar' }, search, seg('ud', [['all', 'الكل'], ['sale', 'بيع'], ['rent', 'إيجار']], f.deal, (v) => {
      f.deal = v; f.pmin = ''; f.pmax = '';
      viewUnits();
      const r = document.querySelector(`input[name="ud"][value="${v}"]`); if (r) r.focus();
    }, 'بيع أو إيجار'),
    h('button', { type: 'button', class: 'btn ftoggle', 'aria-expanded': f.showF ? 'true' : 'false', 'aria-controls': 'u-filters', 'data-fk': 'u-ft', onclick: () => { f.showF = !f.showF; viewUnits(); const b = document.querySelector('[data-fk="u-ft"]'); if (b) b.focus(); } },
      icon(I.search, 'ic-sm'), `فلاتر${nActive ? ` (${num(nActive)})` : ''}`)),
    h('div', { class: ['filters', !f.showF && 'collapsed'], id: 'u-filters' },
      fsel('النوع', 'type', opt(TYPES)), fsel('المنطقة', 'district', opt(DISTRICTS)),
      fsel('أوض النوم', 'rooms', [['', 'أي عدد'], ['1', '1 أو أكتر'], ['2', '2 أو أكتر'], ['3', '3 أو أكتر'], ['4', '4 أو أكتر']]),
      fsel('التشطيب', 'fin', opt(FINISH)),
      fsel('الحالة', 'status', [['open', 'متاحة ومحجوزة'], ['avail', 'متاحة بس'], ['reserved', 'محجوزة بس'], ['closed', 'اتباعت أو اتأجرت'], ['gone', 'مسحوبة أو اتقفلت برا'], ['all', 'الكل']]),
      fnum(f.deal === 'rent' ? 'الإيجار من' : 'السعر من', 'pmin', f.deal === 'rent' ? 'مثلا 8000' : 'مثلا 1500000'), fnum(f.deal === 'rent' ? 'الإيجار لحد' : 'السعر لحد', 'pmax', f.deal === 'rent' ? 'مثلا 12000' : 'مثلا 3000000'),
      h('div', { class: 'field' }, h('span', { class: 'mini', 'aria-hidden': 'true' }, ' '), h('button', { type: 'button', class: 'btn', onclick: () => { ui.u = { q: '', deal: 'all', type: '', district: '', rooms: '', fin: '', status: 'open', pmin: '', pmax: '', showF: ui.u.showF }; viewUnits(); } }, icon(I.x, 'ic-sm'), 'امسح الفلاتر'))),
    count, holder);
  paint();
}

// ---------- unit detail
function viewUnit(id) {
  const u = unitOf(id);
  if (!u) { page('unit', 'الوحدة مش موجودة', null, [h('a', { class: 'btn', href: '#/units' }, 'رجوع للوحدات')], h('div', { class: 'card' }, empty(DOOR, 'الوحدة دي اتمسحت أو الرابط غلط', null))); return; }
  const vs = D().viewings.filter((v) => v.unit === u.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const ds = D().deals.filter((d) => d.unit === u.id);
  const rental = D().rentals.find((c) => c.unit === u.id && c.status === 'active');
  const interested = new Map();
  for (const d of ds) if (d.stage !== 'lost') interested.set(d.lead, `صفقة في مرحلة ${STAGE_L[d.stage]}`);
  for (const v of vs) if (v.status === 'done' && v.outcome !== 'no' && !interested.has(v.lead)) interested.set(v.lead, `${gx(L(v.lead), 'عاين', 'عاينت')} ${whenText(v.date)}، ${outText(v)}`);
  for (const v of vs) if (v.status === 'booked' && !interested.has(v.lead)) interested.set(v.lead, `معاينة ${whenText(v.date)} ${fmtTime(v.time)}`);
  const fits = u.status === 'avail' ? D().leads.filter((l) => !interested.has(l.id) && !vs.some((v) => v.lead === l.id) && ['new', 'contacted', 'active'].includes(l.status) && matchUnits(l, [u]).length) : [];

  const info = h('section', { class: 'card', 'aria-labelledby': 'ui-h' },
    cardHead(I.units, 'بيانات الوحدة', 'ui-h', statusBadge(u)),
    h('div', { class: 'card-pad', style: { display: 'grid', gap: '14px' } },
      h('div', { class: 'k-v' },
        kv(u.deal === 'rent' ? 'الإيجار' : 'السعر', priceOf(u)), kv('نوع الصفقة', DEAL_KIND[u.deal]), u.deal === 'sale' ? kv('طريقة الدفع', PAYOPT[u.pay]) : null,
        kv('النوع', u.type), kv('المنطقة', u.district), u.project ? kv('المشروع', u.project) : null, kv('المساحة', `${num(u.area)} م²`),
        ROOMY.includes(u.type) || u.type === 'مكتب' ? kv(u.type === 'مكتب' ? 'الأوض' : 'أوض النوم', num(u.rooms)) : null, u.baths ? kv('الحمامات', num(u.baths)) : null,
        u.floor >= 0 ? kv('الدور', floorText(u)) : null, kv('التشطيب', u.finishing), u.deal === 'sale' && u.area ? kv('سعر المتر', money(Math.round(u.price / u.area))) : null,
        kv('اتضافت', fmtDate(u.added, { year: true }))),
      u.note ? h('p', { class: 'notice' }, h('b', null, 'ملاحظة: '), u.note) : null,
      rental ? h('p', { class: 'notice ok' }, `مؤجرة لـ ${rental.tenant} لحد ${fmtDate(rental.end, { year: true })}. `, h('a', { href: '#/rentals' }, 'العقد')) : null,
      u.status === 'off' || u.status === 'out' ? h('p', { class: 'notice warn' }, `${statusText(u)}${u.offAt ? ` من ${fmtDate(u.offAt, { year: true })}` : ''}${u.offWhy ? `: ${u.offWhy}` : ''}. مش بتظهر للعملاء ولا بتتحجز عليها معاينات. تقدر ترجعها متاحة من "تعديل".`) : null));
  const owner = h('section', { class: 'card', 'aria-labelledby': 'uo-h' }, cardHead(I.user, 'المالك', 'uo-h'),
    h('ul', { class: 'list' }, h('li', null, h('span', { class: 'avatar', 'aria-hidden': 'true' }, initials(u.owner.name)), h('div', { class: 'grow' }, h('div', null, u.owner.name), h('div', { class: 'sub' }, phoneLink(u.owner.phone))))));
  const vCard = h('section', { class: 'card', 'aria-labelledby': 'uv-h' }, cardHead(I.eye, 'المعاينات على الوحدة', 'uv-h', isOpenUnit(u) ? h('button', { type: 'button', class: 'btn btn-sm', onclick: () => bookDialog({ unit: u.id }) }, icon(I.plus, 'ic-sm'), 'احجز') : null),
    vs.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['الميعاد', 'العميل', 'السمسار', 'النتيجة', ''].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, vs.map((v) => h('tr', null,
        h('td', { class: 't-main', 'data-l': 'الميعاد' }, `${whenText(v.date)}، ${fmtTime(v.time)}`),
        h('td', { 'data-l': 'العميل' }, h('a', { class: 'row-link', href: `#/lead/${v.lead}` }, L(v.lead).name)),
        h('td', { 'data-l': 'السمسار' }, who(v.agent)),
        h('td', { 'data-l': 'النتيجة' }, v.status === 'cancel' ? badge('اتلغت', 'neutral') : v.status === 'done' ? badge(outText(v), OUT_TONE[v.outcome] || 'ok') : badge('محجوزة', 'info'), v.note ? h('div', { class: 'sub' }, v.note) : null),
        h('td', { 'data-l': '' }, h('button', { type: 'button', class: 'btn btn-sm', onclick: () => viewingDialog(v.id) }, 'افتح'))))))) : empty(null, 'لسه محدش عاين الوحدة دي', null));
  const iCard = h('section', { class: 'card', 'aria-labelledby': 'ul-h' }, cardHead(I.leads, 'العملاء المهتمين', 'ul-h'),
    interested.size ? h('ul', { class: 'list' }, [...interested].map(([lid, why]) => h('li', { class: 'tight' }, avatar(agentOf(L(lid).agent)),
      h('div', { class: 'grow' }, h('a', { class: 'row-link', href: `#/lead/${lid}` }, L(lid).name), h('div', { class: 'sub' }, why))))) : h('p', { class: 'card-pad muted' }, 'مفيش عملاء مهتمين لسه.'),
    fits.length ? h('div', { style: { borderTop: '1px solid var(--line-soft)' } }, h('p', { class: 'mini', style: { padding: '10px 18px 0' } }, 'عملاء طلبهم مناسب للوحدة دي ولسه ماشافوهاش'),
      h('ul', { class: 'list' }, fits.slice(0, 6).map((l) => h('li', { class: 'tight' }, h('div', { class: 'grow' }, h('a', { class: 'row-link', href: `#/lead/${l.id}` }, l.name), h('div', { class: 'sub' }, `${budgetText(l)}، ${agentOf(l.agent).name}`)),
        h('button', { type: 'button', class: 'btn btn-sm', onclick: () => bookDialog({ unit: u.id, lead: l.id }) }, 'احجز معاينة'))))) : null);
  const plan = h('section', { class: 'card plan-big', 'aria-label': 'رسم تقريبي لتقسيم الوحدة' },
    floorPlan(u, 'fp'),
    h('div', { class: 'fp-key' }, u.type === 'أرض' ? null : [h('span', null, h('i', { class: 'k-bed' }), ROOMY.includes(u.type) ? 'أوض نوم' : u.type === 'مكتب' ? 'مكاتب' : 'مخزن'), h('span', null, h('i', { class: 'k-wet' }), u.type === 'محل' || u.type === 'مكتب' ? 'حمام' : 'حمام ومطبخ')],
      h('span', null, u.type === 'أرض' ? 'رسم توضيحي لقطعة الأرض، مش الرفع المساحي' : u.type === 'دوبلكس' || u.type === 'فيلا' ? 'الدورين جنب بعض. رسم تقريبي من عدد الأوض، مش المسقط الحقيقي' : 'رسم تقريبي من عدد الأوض، مش المسقط الحقيقي')));
  const acts = [h('a', { class: 'btn', href: '#/units' }, icon(I.back, 'ic'), 'الوحدات'), h('button', { type: 'button', class: 'btn', onclick: () => unitDialog(u.id) }, icon(I.edit), 'تعديل')];
  if (isOpenUnit(u)) acts.push(h('button', { type: 'button', class: 'btn', onclick: () => dealNewDialog({ unit: u.id }) }, icon(I.handshake), 'صفقة جديدة'), h('button', { type: 'button', class: 'btn btn-primary', onclick: () => bookDialog({ unit: u.id }) }, icon(I.plus), 'احجز معاينة'));
  page('unit', `${unitTitle(u)}، ${u.district}`, `${codeOf(u)}، ${DEAL_KIND[u.deal]}`, acts,
    h('div', { class: 'grid g-side-l', style: { marginBottom: '16px' } }, h('div', { class: 'grid' }, plan, info), h('div', { class: 'grid', style: { alignContent: 'start' } }, owner, iCard)),
    vCard);
}
// Native date boxes show the browser's own format (MM/DD/YYYY in some browsers): say the date in words under it.
function withEcho(fl) {
  const echo = h('small', { class: 'hint date-echo', 'aria-live': 'polite' });
  fl.querySelector('.err').before(echo);
  fl.echo = () => { const v = fl.input.value; echo.textContent = isIso(v) ? `${dayName(v)} ${fmtDate(v, { year: true })}` : ''; };
  fl.input.addEventListener('input', fl.echo); fl.input.addEventListener('change', fl.echo);
  fl.echo();
  return fl;
}
function kv(k, v) { return h('div', null, h('span', null, k), h('b', null, v)); }

function unitDialog(id) {
  const u = id ? unitOf(id) : null;
  if (id && !u) { toast('الوحدة دي مش موجودة', 'bad'); return; }
  const v = u || { type: 'شقة', deal: 'sale', district: DISTRICTS[0], project: '', area: '', rooms: 3, baths: 2, floor: 1, finishing: 'متشطبة', price: '', pay: 'cash', owner: { name: '', phone: '' }, note: '' };
  const fType = sel({ label: 'النوع', name: 'type', value: v.type, options: TYPES, required: true });
  const fDeal = sel({ label: 'بيع ولا إيجار', name: 'deal', value: v.deal, options: [['sale', 'بيع'], ['rent', 'إيجار']] });
  const fDist = sel({ label: 'المنطقة', name: 'district', value: v.district, options: DISTRICTS });
  const fProj = field({ label: 'المشروع أو المجمع (لو فيه)', name: 'project', value: v.project, attrs: { maxlength: 40 } });
  const fArea = field({ label: 'المساحة (م²)', name: 'area', type: 'number', value: v.area, required: true, attrs: { min: 15, max: 5000, step: 1 } });
  const fRooms = field({ label: 'عدد الأوض', name: 'rooms', type: 'number', value: v.rooms, attrs: { min: 0, max: 10, step: 1 } });
  const fBaths = field({ label: 'الحمامات', name: 'baths', type: 'number', value: v.baths, attrs: { min: 0, max: 6, step: 1 } });
  const fFloor = field({ label: 'الدور (0 أرضي)', name: 'floor', type: 'number', value: v.floor < 0 ? '' : v.floor, attrs: { min: 0, max: 40, step: 1 } });
  const fFin = sel({ label: 'التشطيب', name: 'finishing', value: v.finishing, options: FINISH });
  const fPrice = field({ label: 'السعر (ج.م)', name: 'price', type: 'number', value: v.price, required: true, hint: 'للإيجار: الإيجار في الشهر', attrs: { min: 1000, max: 200000000, step: 1000 } });
  const fPay = sel({ label: 'طريقة الدفع', name: 'pay', value: v.pay, options: [['cash', 'كاش'], ['inst', 'تقسيط']] });
  const fOwner = field({ label: 'اسم المالك', name: 'owner', value: v.owner.name, required: true, attrs: { maxlength: 50, autocomplete: 'off' } });
  const fPhone = field({ label: 'موبايل المالك', name: 'phone', type: 'tel', value: v.owner.phone, required: true, attrs: { maxlength: 16, inputmode: 'tel', autocomplete: 'off' } });
  const fNote = field({ label: 'ملاحظات', name: 'note', type: 'textarea', value: v.note, wide: true, attrs: { maxlength: 200 } });
  // A broker can take a unit off the list without deleting it (owner withdrew it, or it sold outside the office).
  const canSetStatus = u && ['avail', 'off', 'out'].includes(u.status);
  const fStatus = canSetStatus ? sel({ label: 'حالة الوحدة', name: 'ustatus', value: u.status, options: [['avail', 'متاحة'], ['off', 'مسحوبة (المالك سحبها أو متوقفة)'], ['out', u.deal === 'rent' ? 'اتأجرت برا المكتب' : 'اتباعت برا المكتب']] }) : null;
  const fWhy = canSetStatus ? field({ label: 'السبب', name: 'offwhy', value: u.offWhy || '', attrs: { maxlength: 120, placeholder: 'مثلا: المالك قرر يأجرها بنفسه' } }) : null;
  const sync = () => {
    if (fWhy) fWhy.hidden = fStatus.input.value === 'avail';
    const t = fType.input.value; const land = t === 'أرض'; const shop = t === 'محل';
    fRooms.hidden = land || shop; fBaths.hidden = land; fFloor.hidden = land || t === 'فيلا';
    fPay.hidden = fDeal.input.value !== 'sale';
    fPrice.querySelector('label').firstChild.textContent = fDeal.input.value === 'rent' ? 'الإيجار في الشهر (ج.م)' : 'السعر (ج.م)';
  };
  fType.input.addEventListener('change', sync); fDeal.input.addEventListener('change', sync);
  if (fStatus) fStatus.input.addEventListener('change', sync);
  const form = h('form', { class: 'form cols', id: 'uform', novalidate: true, onsubmit: (e) => { e.preventDefault(); save(); } },
    fType, fDeal, fDist, fProj, fArea, fRooms, fBaths, fFloor, fFin, fPrice, fPay, fOwner, fPhone, fStatus, fWhy, fNote,
    u && !canSetStatus ? h('p', { class: 'mini wide' }, `الحالة "${statusText(u)}" بتتغير من الصفقات والعقود.`) : null);
  sync();
  let dlg;
  function save() {
    let bad = null;
    const chk = (fl, msg) => { setError(fl, msg || ''); if (msg && !bad) bad = fl.input; };
    const type = TYPES.includes(fType.input.value) ? fType.input.value : 'شقة';
    const deal = fDeal.input.value === 'rent' ? 'rent' : 'sale';
    const area = numOr(fArea.input.value);
    const price = numOr(fPrice.input.value);
    const rooms = type === 'أرض' || type === 'محل' ? 0 : numOr(fRooms.input.value);
    const baths = type === 'أرض' ? 0 : numOr(fBaths.input.value);
    const floor = type === 'أرض' ? -1 : type === 'فيلا' ? 0 : numOr(fFloor.input.value);
    const ph = normPhone(fPhone.input.value);
    const on = cleanText(fOwner.input.value).trim();
    chk(fArea, Number.isInteger(area) && area >= 15 && area <= 5000 ? '' : 'اكتب المساحة بالمتر، من 15 لـ 5000');
    chk(fRooms, Number.isInteger(rooms) && rooms >= 0 && rooms <= 10 ? (ROOMY.includes(type) && rooms < 1 ? 'لازم أوضة واحدة على الأقل' : '') : 'من 0 لـ 10');
    chk(fBaths, Number.isInteger(baths) && baths >= 0 && baths <= 6 ? '' : 'من 0 لـ 6');
    chk(fFloor, Number.isInteger(floor) && floor >= -1 && floor <= 40 ? '' : 'اكتب الدور من 0 لـ 40');
    const pOk = deal === 'rent' ? price >= 1000 && price <= 500000 : price >= 100000 && price <= 200000000;
    chk(fPrice, Number.isInteger(price) && pOk ? '' : `${deal === 'rent' ? 'الإيجار رقم صحيح من 1,000 لـ 500,000 في الشهر' : 'السعر رقم صحيح من 100,000 لـ 200 مليون'}، من غير كسور`);
    chk(fOwner, visibleLen(on) >= 3 ? '' : 'اكتب اسم المالك');
    chk(fPhone, ph ? '' : 'رقم موبايل مصري، 11 رقم يبدأ بـ 01');
    if (u && deal !== u.deal && D().deals.some((d) => d.unit === u.id && d.stage !== 'lost')) chk(fDeal, 'الوحدة عليها صفقات، مينفعش تغير بيع وإيجار');
    const newSt = fStatus && ['avail', 'off', 'out'].includes(fStatus.input.value) ? fStatus.input.value : null;
    const why = fWhy ? cleanText(fWhy.input.value).trim().slice(0, 120) : '';
    if (fStatus) chk(fWhy, newSt && newSt !== 'avail' && visibleLen(why) < 3 ? 'اكتب السبب في كلمتين' : '');
    if (bad) { bad.focus(); return false; }
    const data = { type, deal, district: DISTRICTS.includes(fDist.input.value) ? fDist.input.value : DISTRICTS[0], project: cleanText(fProj.input.value).trim().slice(0, 40), area, rooms, baths, floor,
      finishing: FINISH.includes(fFin.input.value) ? fFin.input.value : 'متشطبة', price, pay: deal === 'sale' && fPay.input.value === 'inst' ? 'inst' : 'cash', owner: { name: on.slice(0, 50), phone: ph }, note: cleanText(fNote.input.value).trim().slice(0, 200) };
    if (u) {
      Object.assign(u, data);
      let extra = '';
      if (newSt && newSt !== u.status) {
        if (newSt === 'avail') { u.status = 'avail'; delete u.offWhy; delete u.offAt; extra = '، والوحدة رجعت متاحة'; }
        else {
          u.status = newSt; u.offWhy = why; u.offAt = today();
          // Early deals on it end, and viewings not done yet are cancelled.
          let nd = 0; let nv = 0;
          for (const d of D().deals) if (d.unit === u.id && ['interest', 'viewing', 'nego'].includes(d.stage)) { d.stage = 'lost'; d.lostWhy = newSt === 'off' ? `الوحدة اتسحبت: ${why}` : `الوحدة ${statusText(u)}`; d.log.push({ s: 'lost', at: today() }); nd++; }
          for (const x of D().viewings) if (x.unit === u.id && x.status === 'booked' && !vStarted(x)) { x.status = 'cancel'; nv++; }
          extra = `، و${statusText(u)}${nd ? `. ${pl(nd, ['صفقة', 'صفقتين', 'صفقات'])} اتلغت` : ''}${nv ? `. ${pl(nv, ['معاينة', 'معاينتين', 'معاينات'])} اتلغت` : ''}`;
        }
      } else if (newSt && newSt !== 'avail') u.offWhy = why;
      if (store.save()) toast(`اتحفظت التعديلات${extra}`);
      dlg.close('ok'); router.refresh(); return true;
    }
    const code = int(D().nextUnit, 100, 1e6);
    D().nextUnit = code + 1;
    const nu = { id: uid('u'), code, ...data, status: 'avail', added: today() };
    D().units.push(nu);
    store.save();
    dlg.close('ok');
    toast(`اتضافت ${codeOf(nu)}`);
    router.go('unit', nu.id);
    return true;
  }
  const actions = [{ label: 'رجوع', kind: 'ghost' }];
  if (u) actions.unshift({ label: 'امسح الوحدة', kind: 'ghost', close: false, onClick: () => { deleteUnit(u); return false; } });
  actions.push({ label: u ? 'احفظ' : 'ضيف الوحدة', kind: 'primary', close: false, onClick: () => { save(); return false; } });
  dlg = openDialog({ title: u ? `تعديل ${codeOf(u)}` : 'وحدة جديدة', size: 'lg', body: form, actions });
}
async function deleteUnit(u) {
  if (D().deals.some((d) => d.unit === u.id && d.stage !== 'lost') || D().rentals.some((c) => c.unit === u.id)) { toast('الوحدة عليها صفقات أو عقد إيجار، مينفعش تتمسح', 'bad'); return; }
  document.querySelectorAll('dialog.dlg[open]').forEach((x) => x.close('x'));
  if (!(await confirmBox('مسح الوحدة', `هتتمسح ${codeOf(u)} والمعاينات اللي عليها. متأكد؟`, { ok: 'امسح', danger: true }))) return;
  D().units = D().units.filter((x) => x.id !== u.id);
  D().viewings = D().viewings.filter((v) => v.unit !== u.id);
  D().deals = D().deals.filter((d) => d.unit !== u.id);
  store.save();
  toast('الوحدة اتمسحت');
  router.go('units');
}

// ------------------------------------------------------------------ screen: leads
function viewLeads() {
  const f = ui.l;
  const holder = h('div');
  const count = h('p', { class: 'mini', 'aria-live': 'polite', style: { marginBottom: '10px' } });
  const rank = table({ new: 0, contacted: 1, active: 2, won: 3, lost: 4 });
  const paint = () => {
    const list = D().leads.filter((l) => (f.status === 'all' || l.status === f.status) && (!f.agent || l.agent === f.agent) && (!f.source || l.source === f.source) && matches(f.q, l.name, l.phone, l.source, ...l.districts))
      .sort((a, b) => rank[a.status] - rank[b.status] || (a.status === 'new' ? a.created - b.created : b.created - a.created));
    count.textContent = pl(list.length, ['عميل', 'عميلين', 'عملاء'], 'مفيش عملاء');
    mount(holder, h('div', { class: 'card' }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['العميل', 'عايز إيه', 'الميزانية', 'المناطق', 'المصدر', 'السمسار', 'الحالة', 'وحدات مناسبة'].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, list.length ? list.map((l) => {
        const m = l.status === 'won' || l.status === 'lost' ? null : matchUnits(l, D().units).length;
        return h('tr', null,
          h('td', { class: 't-main', 'data-l': 'العميل' }, h('a', { class: 'row-link', href: `#/lead/${l.id}`, 'data-fk': `l-${l.id}` }, l.name), h('div', { class: 'sub' }, l.status === 'new' ? `جه ${waited(Date.now() - l.created)}` : phoneLink(l.phone))),
          h('td', { 'data-l': 'عايز إيه' }, wantText(l)),
          h('td', { 'data-l': 'الميزانية', class: 'nowrap' }, budgetText(l)),
          h('td', { 'data-l': 'المناطق' }, l.districts.length ? l.districts.join('، ') : 'أي منطقة'),
          h('td', { 'data-l': 'المصدر' }, l.source),
          h('td', { 'data-l': 'السمسار' }, who(l.agent)),
          h('td', { 'data-l': 'الحالة' }, leadBadge(l)),
          h('td', { 'data-l': 'وحدات مناسبة' }, m === null ? '' : m ? badge(pl(m, ['وحدة', 'وحدتين', 'وحدات']), 'acc') : h('span', { class: 'muted' }, 'مفيش دلوقتي')));
      }) : h('tr', null, h('td', { colspan: '8' }, empty(null, 'مفيش عملاء بالبحث ده', 'جرّب اسم تاني أو شيل الفلتر.'))))))));
  };
  const counts = (s) => D().leads.filter((l) => l.status === s).length;
  const fa = sel({ label: 'السمسار', value: f.agent, options: [['', 'كل السماسرة'], ...D().agents.map((a) => [a.id, a.name])] });
  fa.input.addEventListener('change', () => { f.agent = fa.input.value; paint(); });
  const fs = sel({ label: 'المصدر', value: f.source, options: [['', 'كل المصادر'], ...SOURCES.map((s) => [s, s])] });
  fs.input.addEventListener('change', () => { f.source = fs.input.value; paint(); });
  const search = h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', placeholder: 'دوّر بالاسم أو الموبايل أو المنطقة', 'aria-label': 'بحث في العملاء', value: f.q, maxlength: 60, 'data-fk': 'l-q', oninput: debounce((e) => { f.q = e.target.value.slice(0, 60); paint(); }) }));
  page('leads', 'العملاء', 'كل عميل وطلبه ومين ماسكه',
    [h('button', { type: 'button', class: 'btn btn-primary', onclick: () => leadDialog(null) }, icon(I.plus), 'عميل جديد')],
    h('div', { class: 'toolbar' }, search, seg('ls', [['all', 'الكل'], ['new', 'جداد', counts('new')], ['contacted', 'اتكلمنا', counts('contacted')], ['active', 'شغالين', counts('active')], ['won', 'اتقفلت', counts('won')], ['lost', 'مش مهتم', counts('lost')]], f.status, (v) => { f.status = v; paint(); }, 'حالة العميل')),
    h('div', { class: 'filters', style: { gridTemplateColumns: 'repeat(auto-fill,minmax(180px,240px))' } }, fa, fs),
    count, holder);
  paint();
}

// ---------- lead detail
function viewLead(id) {
  const l = leadOf(id);
  if (!l) { page('lead', 'العميل مش موجود', null, [h('a', { class: 'btn', href: '#/leads' }, 'رجوع للعملاء')], h('div', { class: 'card' }, empty(null, 'العميل ده اتمسح أو الرابط غلط', null))); return; }
  const ms = matchUnits(l, D().units);
  const vs = D().viewings.filter((v) => v.lead === l.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const ds = D().deals.filter((d) => d.lead === l.id);
  const openFor = (uid2) => ds.find((d) => d.unit === uid2 && OPEN_ST.includes(d.stage));
  const seen = (uid2) => vs.find((v) => v.unit === uid2 && v.status !== 'cancel');
  const matchCard = h('section', { class: 'card', 'aria-labelledby': 'lm-h' },
    cardHead(I.units, 'وحدات مناسبة', 'lm-h', h('span', { class: 'muted' }, l.status === 'won' ? gx(l, 'العميل قفل صفقة', 'العميلة قفلت صفقة') : pl(ms.length, ['وحدة', 'وحدتين', 'وحدات'], 'مفيش'))),
    ms.length ? h('div', null, ms.slice(0, 8).map(({ unit: u, reasons, over }) => {
      const dl = openFor(u.id); const sv = seen(u.id);
      const rival = D().deals.find((x) => x.unit === u.id && x.lead !== l.id && x.stage === 'nego');
      return h('div', { class: 'match' },
        h('a', { href: `#/unit/${u.id}`, 'aria-label': `${codeOf(u)}، ${unitLine(u)}`, class: 'glass2', style: { padding: '6px', display: 'block' } }, floorPlan(u, 'fp fp-sm')),
        h('div', { style: { minWidth: '0', display: 'grid', gap: '5px' } },
          h('div', null, h('a', { class: 'row-link', href: `#/unit/${u.id}` }, `${unitLine(u)}`), h('span', { class: 'muted' }, `، ${codeOf(u)}`)),
          h('div', null, h('b', { class: 'num' }, priceOf(u)), u.deal === 'sale' ? h('span', { class: 'muted' }, `، ${PAYOPT[u.pay]}`) : null),
          h('div', { class: 'chips' }, reasons.map((r) => h('span', { class: ['chip', r.includes('أعلى') ? '' : 'acc'] }, over && r.includes('أعلى') ? icon(I.alert, 'ic-sm') : icon(I.check, 'ic-sm'), r)),
            rival ? h('span', { class: 'chip warn' }, icon(I.alert, 'ic-sm'), 'عليها تفاوض مع عميل تاني') : null)),
        h('div', { class: 'acts' },
          sv ? badge(sv.status === 'done' ? `${gx(l, 'عاينها', 'عاينتها')}، ${outText(sv)}` : `معاينة ${relDay(sv.date)}`, 'info') : h('button', { type: 'button', class: 'btn btn-sm', onclick: () => bookDialog({ lead: l.id, unit: u.id }) }, 'احجز معاينة'),
          dl ? h('button', { type: 'button', class: 'btn btn-sm', onclick: () => dealDialog(dl.id) }, `الصفقة: ${STAGE_L[dl.stage]}`) : h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => dealNewDialog({ lead: l.id, unit: u.id }) }, 'صفقة')));
    })) : empty(DOOR, 'مفيش وحدة متاحة مطابقة دلوقتي', l.status === 'won' ? null : 'جرّب توسّع الميزانية أو المناطق من تعديل الطلب، أو ضيف وحدة جديدة.'));
  const vCard = h('section', { class: 'card', 'aria-labelledby': 'lv-h' }, cardHead(I.eye, 'المعاينات', 'lv-h'),
    vs.length ? h('ul', { class: 'list' }, vs.map((v) => h('li', { class: 'tight' },
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, `${whenText(v.date)} ${fmtTime(v.time)}، ${codeOf(U(v.unit))}`), h('div', { class: 'sub ellip' }, `${unitLine(U(v.unit))}، مع ${agentOf(v.agent).name}${v.note ? `. ${v.note}` : ''}`)),
      v.status === 'cancel' ? badge('اتلغت', 'neutral') : v.status === 'done' ? badge(outText(v), OUT_TONE[v.outcome] || 'ok') : vPast(v) ? badge('محتاجة نتيجة', 'warn') : vNow(v) ? badge('دلوقتي', 'acc') : badge('محجوزة', 'info'),
      h('button', { type: 'button', class: 'btn btn-sm', onclick: () => viewingDialog(v.id) }, 'افتح')))) : h('p', { class: 'card-pad muted' }, 'لسه مفيش معاينات.'));
  const dCard = ds.length ? h('section', { class: 'card', 'aria-labelledby': 'ld-h' }, cardHead(I.handshake, 'الصفقات', 'ld-h'),
    h('ul', { class: 'list' }, ds.map((d) => h('li', { class: 'tight' },
      h('div', { class: 'grow' }, h('div', { class: 'ellip' }, `صفقة ${num(d.no)}، ${codeOf(U(d.unit))}`), h('div', { class: 'sub' }, `${priceOf(U(d.unit), d.price)}${d.stage === 'closed' ? `، اتقفلت ${fmtDate(d.closedAt, { year: true })}` : ''}`)),
      stageBadge(d.stage), h('button', { type: 'button', class: 'btn btn-sm', onclick: () => dealDialog(d.id) }, 'افتح'))))) : null;
  const req = h('section', { class: 'card', 'aria-labelledby': 'lr-h' }, cardHead(I.note, 'الطلب', 'lr-h', h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => leadDialog(l.id) }, icon(I.edit, 'ic-sm'), 'تعديل')),
    h('div', { class: 'card-pad k-v' },
      kv('عايز', `${l.want === 'rent' ? 'إيجار' : 'شراء'}، ${l.types.length ? l.types.join(' أو ') : 'أي نوع'}`), kv('الميزانية', budgetText(l)),
      kv('المناطق', l.districts.length ? l.districts.join('، ') : 'أي منطقة'), l.minRooms ? kv('أقل عدد أوض', num(l.minRooms)) : null,
      l.want === 'sale' ? kv('الدفع', LEAD_PAY[l.pay]) : null, kv('المصدر', l.source), kv('السمسار', agentOf(l.agent).name), kv('جه', fmtDate(new Date(l.created), { year: true }))),
    l.note ? h('p', { class: 'notice', style: { margin: '0 18px 16px' } }, l.note) : null);
  const kind = h('select', { 'aria-label': 'نوع التواصل', id: 'lg-k' }, Object.entries(LOG_KIND).map(([k, v]) => h('option', { value: k }, v)));
  const txt = h('input', { type: 'text', maxlength: 200, placeholder: 'حصل إيه؟ مثلا: طالب يشوف الشقة يوم الخميس', 'aria-label': 'تفاصيل التواصل', dir: 'auto' });
  const logCard = h('section', { class: 'card', 'aria-labelledby': 'lg-h' }, cardHead(I.chat, 'المكالمات والملاحظات', 'lg-h'),
    h('form', { class: 'inline-form', novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const t = cleanText(txt.value).trim().slice(0, 200);
      if (t.length < 2) { toast('اكتب حصل إيه الأول', 'warn'); txt.focus(); return; }
      addLog(l, has(LOG_KIND, kind.value) ? kind.value : 'note', t);
      store.save(); toast('اتسجلت'); viewLead(l.id);
      const again = document.querySelector('.inline-form input'); if (again) again.focus();
    } }, h('div', { class: 'row' }, kind, txt, h('button', { type: 'submit', class: 'btn btn-primary btn-sm' }, 'سجّل'))),
    l.log.length ? h('ul', { class: 'list' }, [...l.log].sort((a, b) => b.at - a.at).map((x) => h('li', { class: 'tight', style: { alignItems: 'flex-start' } },
      icon(x.kind === 'call' ? I.phone : x.kind === 'wa' ? I.chat : x.kind === 'visit' ? I.units : I.note, 'ic'),
      h('div', { class: 'grow' }, h('div', null, x.text), h('div', { class: 'sub' }, `${LOG_KIND[x.kind]}، ${whenText(iso(new Date(x.at)))} ${fmtTime(`${String(new Date(x.at).getHours()).padStart(2, '0')}:${String(new Date(x.at).getMinutes()).padStart(2, '0')}`)}، ${agentOf(x.by).name}`))))) : h('p', { class: 'card-pad muted' }, 'لسه محدش كلم العميل ده.'));
  const stSel = h('select', { 'aria-label': gx(l, 'حالة العميل', 'حالة العميلة'), onchange: (e) => { if (has(L_STATUS, e.target.value)) { l.status = e.target.value; if (l.status !== 'new' && !l.contacted) l.contacted = Date.now(); if (l.status === 'new') l.contacted = null; if (store.save()) toast('الحالة اتغيرت'); } } },
    Object.entries(gx(l, L_STATUS, L_STATUS_F)).map(([k, v]) => h('option', { value: k, selected: k === l.status }, v)));
  page('lead', l.name, `${wantText(l)}، ${l.source}`,
    [h('a', { class: 'btn', href: '#/leads' }, icon(I.back), 'العملاء'), h('button', { type: 'button', class: 'btn', onclick: () => logDialog(l.id, 'call') }, icon(I.phone), 'سجّل مكالمة'),
      h('button', { type: 'button', class: 'btn btn-primary', onclick: () => bookDialog({ lead: l.id }) }, icon(I.plus), 'احجز معاينة')],
    l.status === 'new' ? h('p', { class: 'notice warn sec-gap' }, gx(l, `العميل ده جه ${waited(Date.now() - l.created)} ولسه محدش كلمه. ${agentOf(l.agent).name} ماسكه.`, `العميلة دي جت ${waited(Date.now() - l.created)} ولسه محدش كلمها. ${agentOf(l.agent).name} ماسكها.`)) : null,
    h('div', { class: 'grid g-side-l' },
      h('div', { class: 'grid', style: { alignContent: 'start' } }, matchCard, vCard, dCard),
      h('div', { class: 'grid', style: { alignContent: 'start' } },
        h('section', { class: 'card card-pad', 'aria-label': 'بيانات التواصل' }, h('div', { class: 'row-actions', style: { alignItems: 'center', justifyContent: 'space-between' } },
          h('div', null, h('span', { class: 'kick' }, 'الموبايل'), phoneLink(l.phone)), h('label', { class: 'field', style: { minWidth: '170px' } }, h('span', { class: 'kick' }, 'الحالة'), stSel))),
        req, logCard)));
}
// A client can ask the office to delete their data; a client with live or closed deals is kept for the records.
async function deleteLead(l) {
  if (D().deals.some((d) => d.lead === l.id && d.stage !== 'lost')) { toast(gx(l, 'العميل عليه صفقات، الغيها الأول أو سيبه في السجل', 'العميلة عليها صفقات، الغيها الأول أو سيبها في السجل'), 'bad'); return; }
  document.querySelectorAll('dialog.dlg[open]').forEach((x) => x.close('x'));
  if (!(await confirmBox('مسح العميل', gx(l, `${l.name} وبياناته ومعايناته وملاحظاته هيتمسحوا نهائي. ده اللي بيتعمل لما العميل يطلب نمسح بياناته.`, `${l.name} وبياناتها ومعايناتها وملاحظاتها هيتمسحوا نهائي. ده اللي بيتعمل لما العميلة تطلب نمسح بياناتها.`), { ok: 'امسح', danger: true }))) return;
  D().leads = D().leads.filter((x) => x.id !== l.id);
  D().viewings = D().viewings.filter((v) => v.lead !== l.id);
  D().deals = D().deals.filter((d) => d.lead !== l.id);
  store.save();
  toast('العميل اتمسح');
  router.go('leads');
}
function addLog(l, kind, text) {
  l.log.push({ id: uid('n'), at: Date.now(), kind, text, by: l.agent });
  if (kind === 'call' || kind === 'wa' || kind === 'visit') touchLead(l, 'contacted');
}
function logDialog(leadId, kind = 'call') {
  const l = leadOf(leadId);
  if (!l) return;
  const fk = sel({ label: 'نوع التواصل', value: kind, options: Object.entries(LOG_KIND) });
  const ft = field({ label: 'حصل إيه', type: 'textarea', required: true, value: '', attrs: { maxlength: 200, placeholder: 'مثلا: رد وطلب صور شقق حي الجامعة على الواتساب' } });
  openDialog({ title: `تواصل مع ${l.name}`, size: 'sm', body: h('div', { class: 'form' }, h('p', { class: 'muted' }, `${wantText(l)}، ${budgetText(l)}. الموبايل `, phoneLink(l.phone)), fk, ft),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل', kind: 'primary', onClick: () => {
      const t = cleanText(ft.input.value).trim().slice(0, 200);
      if (t.length < 2) { setError(ft, 'اكتب حصل إيه في كلمتين'); ft.input.focus(); return false; }
      addLog(l, has(LOG_KIND, fk.input.value) ? fk.input.value : 'note', t);
      store.save(); toast(`اتسجل التواصل مع ${l.name}`);
      return true;
    } }] });
}
function checks(name, options, chosen, label) {
  return h('fieldset', { class: 'field wide', style: { border: 0, padding: 0, margin: 0 } }, h('legend', { style: { fontSize: '14px', fontWeight: 500, marginBottom: '4px' } }, label),
    h('div', { class: 'chips' }, options.map((o) => { const id = uid('c'); return h('label', { class: 'check', for: id, style: { paddingTop: 0, minHeight: '40px', marginInlineEnd: '10px' } }, h('input', { type: 'checkbox', id, name, value: o, checked: chosen.includes(o) }), o); })));
}
function leadDialog(id) {
  const l = id ? leadOf(id) : null;
  const v = l || { name: '', g: 'm', phone: '', want: 'sale', budgetMin: '', budgetMax: '', districts: [], minRooms: 2, types: ['شقة'], pay: 'any', source: 'فيسبوك', agent: D().agents[0].id, note: '' };
  const fName = field({ label: 'اسم العميل', name: 'name', value: v.name, required: true, attrs: { maxlength: 50, autocomplete: 'off' } });
  const fG = sel({ label: 'نخاطبه بـ', name: 'g', value: v.g === 'f' ? 'f' : 'm', options: [['m', 'عميل (مذكر)'], ['f', 'عميلة (مؤنث)']], hint: 'عشان الكلام في النظام يطلع مظبوط' });
  const fPhone = field({ label: 'الموبايل', name: 'phone', type: 'tel', value: v.phone, required: true, attrs: { maxlength: 16, inputmode: 'tel', autocomplete: 'off' } });
  const fWant = sel({ label: 'عايز', name: 'want', value: v.want, options: [['sale', 'يشتري'], ['rent', 'يأجر']] });
  const fPay = sel({ label: 'الدفع', name: 'pay', value: v.pay, options: Object.entries(LEAD_PAY) });
  const fMin = field({ label: 'الميزانية من (ج.م)', name: 'bmin', type: 'number', value: v.budgetMin, required: true, attrs: { min: 0, max: 500000000, step: 1 } });
  const fMax = field({ label: 'الميزانية لحد (ج.م)', name: 'bmax', type: 'number', value: v.budgetMax, required: true, hint: 'للإيجار: في الشهر', attrs: { min: 0, max: 500000000, step: 1 } });
  const fRooms = sel({ label: 'أقل عدد أوض نوم', name: 'rooms', value: String(v.minRooms), options: [['0', 'مش فارق'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']] });
  const fSrc = sel({ label: 'جه منين', name: 'source', value: v.source, options: SOURCES });
  const fAg = sel({ label: 'السمسار المسؤول', name: 'agent', value: v.agent, options: D().agents.map((a) => [a.id, a.name]) });
  const fNote = field({ label: 'ملاحظات', name: 'note', type: 'textarea', value: v.note, wide: true, attrs: { maxlength: 200 } });
  const fTypes = checks('types', TYPES, v.types, 'النوع (سيبه فاضي لو أي نوع)');
  const fDist = checks('dist', DISTRICTS, v.districts, 'المناطق (سيبها فاضية لو أي منطقة)');
  const consentId = uid('cs');
  const consent = h('input', { type: 'checkbox', id: consentId, checked: !!l });
  const consentErr = h('small', { class: 'err', 'aria-live': 'polite' });
  const syncPay = () => { fPay.hidden = fWant.input.value !== 'sale'; };
  fWant.input.addEventListener('change', syncPay);
  const body = h('form', { class: 'form cols', novalidate: true, onsubmit: (e) => e.preventDefault() }, fName, fG, fPhone, fWant, fPay, fMin, fMax, fRooms, fSrc, fAg, fTypes, fDist, fNote,
    l ? null : h('div', { class: 'field wide' }, h('label', { class: 'check', for: consentId }, consent, 'العميل وافق إن المكتب يحتفظ باسمه ورقمه وطلبه عشان يكلمه بخصوص الوحدات بس.'), consentErr));
  syncPay();
  const delAct = l ? [{ label: 'امسح العميل', kind: 'ghost', close: false, onClick: () => { deleteLead(l); return false; } }] : [];
  openDialog({ title: l ? `تعديل ${l.name}` : 'عميل جديد', size: 'lg', body,
    actions: [...delAct, { label: 'رجوع', kind: 'ghost' }, { label: l ? 'احفظ' : 'ضيف العميل', kind: 'primary', onClick: () => {
      let bad = null;
      const chk = (fl, msg) => { setError(fl, msg || ''); if (msg && !bad) bad = fl.input; };
      const name = cleanText(fName.input.value).trim();
      const ph = normPhone(fPhone.input.value);
      const want = fWant.input.value === 'rent' ? 'rent' : 'sale';
      const a = numOr(fMin.input.value); const b = numOr(fMax.input.value);
      const lim = want === 'rent' ? [500, 1000000] : [50000, 500000000];
      chk(fName, visibleLen(name) >= 3 ? '' : 'اكتب اسم العميل (3 حروف على الأقل)');
      chk(fPhone, ph ? (D().leads.some((x) => x.phone === ph && x !== l) ? 'الرقم ده متسجل لعميل تاني' : '') : 'رقم موبايل مصري، 11 رقم يبدأ بـ 01');
      chk(fMin, Number.isInteger(a) && a >= 0 && a <= lim[1] ? '' : 'اكتب رقم صحيح بالجنيه من غير كسور');
      chk(fMax, Number.isInteger(b) && b >= lim[0] && b <= lim[1] ? (Number.isFinite(a) && b < a ? 'لازم تكون أكبر من أو تساوي البداية' : '') : want === 'rent' ? 'رقم صحيح من 500 لـ مليون في الشهر' : 'رقم صحيح من 50 ألف لـ 500 مليون');
      if (l && want !== l.want && D().deals.some((d) => d.lead === l.id && d.stage !== 'lost' && dealKind(d) !== want)) chk(fWant, `${gx(l, 'العميل عليه', 'العميلة عليها')} صفقات ${l.want === 'rent' ? 'إيجار' : 'بيع'}، الغيها الأول قبل ما تغيّر الطلب`);
      if (!l) { consentErr.textContent = consent.checked ? '' : 'لازم موافقة العميل قبل ما نسجل بياناته'; if (!consent.checked && !bad) bad = consent; }
      if (bad) { bad.focus(); return false; }
      const picked = (n, allowed) => [...body.querySelectorAll(`input[name="${n}"]:checked`)].map((x) => x.value).filter((x) => allowed.includes(x));
      const data = { name: name.slice(0, 50), g: fG.input.value === 'f' ? 'f' : 'm', phone: ph, want, budgetMin: a, budgetMax: b, districts: picked('dist', DISTRICTS), types: picked('types', TYPES), minRooms: int(fRooms.input.value, 0, 5),
        pay: want === 'sale' && has(LEAD_PAY, fPay.input.value) ? fPay.input.value : 'any', source: SOURCES.includes(fSrc.input.value) ? fSrc.input.value : SOURCES[0],
        agent: D().agents.some((x) => x.id === fAg.input.value) ? fAg.input.value : D().agents[0].id, note: cleanText(fNote.input.value).trim().slice(0, 200) };
      if (l) { Object.assign(l, data); if (store.save()) toast('اتحفظ'); return true; }
      const nl = { id: uid('l'), ...data, status: 'new', created: Date.now(), contacted: null, log: [], consent: true };
      D().leads.push(nl);
      if (!store.save()) return false;
      toast(`اتضاف ${nl.name}. ${pl(matchUnits(nl, D().units).length, ['وحدة مناسبة', 'وحدتين مناسبين', 'وحدات مناسبة'], 'مفيش وحدات مناسبة دلوقتي')}`);
      setTimeout(() => router.go('lead', nl.id), 0);
      return true;
    } }] });
}

// ------------------------------------------------------------------ screen: viewings
const narrow = () => window.matchMedia('(max-width: 719px)').matches;
function vButton(v, withAgent) {
  const u = U(v.unit);
  return h('button', { type: 'button', class: ['vb', v.status === 'done' && 'done', v.status === 'cancel' && 'cancel'], 'data-fk': `vb-${v.id}`, onclick: () => viewingDialog(v.id),
    'aria-label': `${fmtTime(v.time)}، ${L(v.lead).name}، ${codeOf(u)}${withAgent ? `، ${agentOf(v.agent).name}` : ''}، ${v.status === 'cancel' ? 'اتلغت' : v.status === 'done' ? outText(v) : vPast(v) ? 'محتاجة نتيجة' : 'محجوزة'}` },
  h('b', null, `${fmtTime(v.time)}`), h('span', null, L(v.lead).name), h('span', null, `${codeOf(u)}، ${u.district}`),
  withAgent ? h('span', null, agentOf(v.agent).name) : null,
  v.status === 'done' ? h('span', null, outText(v)) : v.status === 'cancel' ? h('span', null, 'اتلغت') : null);
}
function viewViewings() {
  const T = today();
  if (!ui.v.week) ui.v.week = weekStart(T);
  const ws = ui.v.week;
  const days = Array.from({ length: 7 }, (_, i) => addDaysIso(ws, i));
  const agents = D().agents.filter((a) => ui.v.agent === 'all' || a.id === ui.v.agent);
  const inWeek = D().viewings.filter((v) => v.date >= days[0] && v.date <= days[6] && (ui.v.agent === 'all' || v.agent === ui.v.agent)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const live = inWeek.filter((v) => v.status !== 'cancel');
  const hours = D().settings.hours;
  let grid;
  if (narrow()) {
    grid = h('div', { class: 'daylist' }, days.map((d) => {
      const list = inWeek.filter((v) => v.date === d);
      return h('section', { class: 'card', 'aria-label': `${dayName(d)} ${fmtDate(d)}` },
        h('div', { class: 'card-head' }, h('h2', null, `${dayName(d)} ${fmtDate(d)}`, d === T ? badge('النهارده', 'acc') : null), hours[toDate(d).getDay()] && d >= T ? h('button', { type: 'button', class: 'btn btn-sm', onclick: () => bookDialog({ date: d, agent: ui.v.agent === 'all' ? '' : ui.v.agent }) }, icon(I.plus, 'ic-sm'), 'احجز') : null),
        h('div', { style: { padding: '10px 12px' } }, list.length ? list.map((v) => vButton(v, true)) : h('p', { class: 'mini' }, hours[toDate(d).getDay()] ? 'مفيش معاينات' : 'المكتب مقفول')));
    }));
  } else {
    grid = h('div', { class: 'card', style: { padding: '8px' } }, h('div', { class: 'tbl-wrap' }, h('table', { class: 'wk' },
      h('caption', { class: 'sr' }, 'جدول معاينات الأسبوع لكل سمسار'),
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'السمسار'), days.map((d) => h('th', { scope: 'col', class: d === T ? 'today' : null }, dayName(d), h('small', null, fmtDate(d)))))),
      h('tbody', null, agents.map((a) => h('tr', null,
        h('th', { scope: 'row', class: 'ag' }, h('div', { class: 'tl-name' }, avatar(a), h('span', null, a.name, h('span', { class: 'sub', style: { display: 'block' } }, pl(live.filter((v) => v.agent === a.id).length, ['معاينة', 'معاينتين', 'معاينات'], 'ولا معاينة'))))),
        days.map((d) => {
          const open = hours[toDate(d).getDay()];
          const list = inWeek.filter((v) => v.date === d && v.agent === a.id);
          return h('td', { class: [d === T && 'today', !open && 'off'] }, list.map((v) => vButton(v, false)),
            open && d >= T ? h('button', { type: 'button', class: 'add-v', 'aria-label': `احجز معاينة مع ${a.name} ${dayName(d)} ${fmtDate(d)}`, onclick: () => bookDialog({ date: d, agent: a.id }) }, '+') : null);
        })))))));
  }
  const needResult = D().viewings.filter((v) => v.status === 'booked' && vPast(v));
  page('viewings', 'المعاينات', `من ${fmtDate(days[0])} لـ ${fmtDate(days[6], { year: true })}`,
    [h('button', { type: 'button', class: 'btn btn-primary', onclick: () => bookDialog({}) }, icon(I.plus), 'احجز معاينة')],
    needResult.length ? h('p', { class: 'notice warn sec-gap' }, `${pl(needResult.length, ['معاينة', 'معاينتين', 'معاينات'])} ميعادها عدى ولسه محدش سجل نتيجتها: `, needResult.slice(0, 4).map((v, i) => [i ? '، ' : '', h('button', { type: 'button', class: 'linkish', onclick: () => viewingDialog(v.id) }, `${L(v.lead).name} ${relDay(v.date)}`)])) : null,
    h('div', { class: 'toolbar' },
      h('div', { class: 'weeknav' },
        h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { ui.v.week = addDaysIso(ws, -7); viewViewings(); }, 'aria-label': 'الأسبوع اللي فات' }, icon(I.back, 'ic-sm'), 'اللي فات'),
        h('span', { class: 'lbl', 'aria-live': 'polite' }, ws === weekStart(T) ? 'الأسبوع ده' : `أسبوع ${fmtDate(ws)}`),
        h('button', { type: 'button', class: 'btn btn-sm', onclick: () => { ui.v.week = addDaysIso(ws, 7); viewViewings(); }, 'aria-label': 'الأسبوع الجاي' }, 'الجاي', icon(I.fwd, 'ic-sm')),
        ws !== weekStart(T) ? h('button', { type: 'button', class: 'btn btn-sm btn-ghost', onclick: () => { ui.v.week = weekStart(T); viewViewings(); } }, 'رجوع للأسبوع ده') : null),
      seg('va', [['all', 'كل السماسرة'], ...D().agents.map((a) => [a.id, a.name.split(' ')[0]])], ui.v.agent, (v) => { ui.v.agent = v; viewViewings(); }, 'السمسار')),
    h('p', { class: 'mini', style: { marginBottom: '10px' } }, `${pl(live.length, ['معاينة', 'معاينتين', 'معاينات'], 'مفيش معاينات')} الأسبوع ده. المعاينة ${num(D().settings.viewDur)} دقيقة، والنظام بيسيب ${num(D().settings.buffer)} دقيقة بين معاينتين لنفس السمسار عشان المشوار.`),
    grid);
}
let lastNarrow = null;
window.matchMedia('(max-width: 719px)').addEventListener('change', () => { const n = narrow(); if (n !== lastNarrow && router.current && router.current.name === 'viewings' && !document.querySelector('dialog.dlg[open]')) { lastNarrow = n; router.refresh(); } });

// ---------- one viewing
function viewingDialog(id) {
  const v = D().viewings.find((x) => x.id === id);
  if (!v) { toast('المعاينة دي مش موجودة', 'bad'); return; }
  const u = U(v.unit); const l = L(v.lead);
  const started = vStarted(v);
  const ph = viewingPhase(v, today(), nowMin());
  let outcome = v.outcome || 'int';
  const OUT = gx(l, OUTCOME, OUTCOME_F);
  const note = field({ label: 'ملاحظة على المعاينة', type: 'textarea', value: v.note, attrs: { maxlength: 200, placeholder: gx(l, 'مثلا: عجبه التشطيب بس شايف السعر عالي', 'مثلا: عجبها التشطيب بس شايفة السعر عالي') } });
  const outBox = h('div', { class: 'form' }, h('div', null, h('span', { class: 'kick' }, gx(l, 'العميل كان رأيه إيه؟', 'العميلة كان رأيها إيه؟')), seg(uid('o'), Object.entries(OUT), outcome, (x) => { outcome = x; }, 'نتيجة المعاينة')), note);
  const later = ph === 'later' ? h('p', { class: 'muted' }, v.note ? `${v.note}. ` : '', `المعاينة لسه ماجاش ميعادها (${whenText(v.date)} ${fmtTime(v.time)}). النتيجة بتتسجل من هنا بعد ما تبدأ.`) : null;
  const body = [
    h('div', { class: 'grid g2' },
      h('div', { class: 'glass2', style: { padding: '12px 14px' } }, h('span', { class: 'kick' }, 'الميعاد'), h('b', null, `${whenText(v.date)}، ${fmtTime(v.time)} لـ ${fmtTime(vEnd(v))}`), h('div', { class: 'sub' }, 'مع ', who(v.agent)), ph === 'now' ? badge('شغالة دلوقتي', 'acc') : ph === 'past' ? badge('محتاجة نتيجة', 'warn') : null),
      h('div', { class: 'glass2', style: { padding: '12px 14px' } }, h('span', { class: 'kick' }, gx(l, 'العميل', 'العميلة')), h('a', { class: 'row-link', href: `#/lead/${l.id}` }, l.name), h('div', { class: 'sub' }, phoneLink(l.phone)))),
    h('div', { class: 'match glass2', style: { marginTop: '12px', border: '1px solid var(--bd)' } }, floorPlan(u, 'fp fp-sm'),
      h('div', null, h('a', { class: 'row-link', href: `#/unit/${u.id}` }, `${codeOf(u)}، ${unitLine(u)}`), h('div', { class: 'sub' }, `${priceOf(u)}، ${u.finishing}، المالك ${u.owner.name}`)), statusBadge(u)),
    v.status === 'cancel' ? h('p', { class: 'notice', style: { marginTop: '12px' } }, 'المعاينة دي اتلغت.') : h('div', { style: { marginTop: '14px' } }, started ? outBox : later),
  ];
  const acts = [];
  // A finished viewing keeps its result; only one that has not happened yet (or is running) can be cancelled.
  if (v.status === 'booked') acts.push({ label: 'إلغاء المعاينة', kind: 'ghost', onClick: () => { v.status = 'cancel'; if (store.save()) toast('المعاينة اتلغت'); } });
  if (v.status === 'booked') acts.push({ label: 'غيّر الميعاد', onClick: () => { setTimeout(() => bookDialog({}, v), 0); } });
  if (started) acts.push({ label: v.status === 'done' ? 'احفظ النتيجة' : 'سجّل النتيجة', kind: 'primary', onClick: () => finishViewing(v, outcome, cleanText(note.input.value).trim().slice(0, 200)) });
  if (v.status === 'cancel') {
    acts.push({ label: 'رجّعها', kind: 'primary', onClick: () => {
      const c = { ...v, status: 'booked' };
      if (v.date < today() || (v.date === today() && toMin(v.time) <= nowMin())) { toast('ميعادها عدى، احجز ميعاد جديد بدلها', 'bad'); return false; }
      if (!inHours(D().settings.hours, c)) { toast('الميعاد ده برا مواعيد المكتب', 'bad'); return false; }
      if (!isOpenUnit(unitOf(v.unit))) { toast('الوحدة دي مش متاحة للمعاينة دلوقتي', 'bad'); return false; }
      const cl = findClash(D().viewings, c, D().settings.buffer);
      if (cl) { toast(clashText(cl), 'bad'); return false; }
      v.status = 'booked'; if (store.save()) toast('المعاينة رجعت'); return true;
    } });
  }
  openDialog({ title: `معاينة ${l.name}`, size: 'lg', body, actions: acts });
}
function finishViewing(v, outcome, note) {
  if (!has(OUTCOME, outcome)) return false;
  // Never record a result for a viewing that has not started.
  if (!vStarted(v)) { toast('المعاينة لسه ماجاش ميعادها', 'bad'); return false; }
  const first = v.status !== 'done';
  v.status = 'done'; v.outcome = outcome; v.note = note;
  const l = leadOf(v.lead); const u = unitOf(v.unit);
  let msg = 'اتسجلت نتيجة المعاينة';
  if (l && first) { addLog(l, 'note', `${gx(l, 'عاين', 'عاينت')} ${u ? codeOf(u) : 'وحدة'}: ${(gx(l, OUTCOME, OUTCOME_F))[outcome]}${note ? `. ${note}` : ''}`); touchLead(l, 'active'); }
  if (l && u && outcome === 'int' && isOpenUnit(u)) {
    const d = D().deals.find((x) => x.lead === l.id && x.unit === u.id && OPEN_ST.includes(x.stage));
    if (!d) { const nd = newDeal(l, u, 'viewing', u.price); msg = `اتسجلت، واتفتحت صفقة ${num(nd.no)} في مرحلة المعاينة`; }
    else if (d.stage === 'interest') { d.stage = 'viewing'; d.log.push({ s: 'viewing', at: today() }); msg = `اتسجلت، وصفقة ${num(d.no)} اتنقلت للمعاينة`; }
  }
  if (store.save()) toast(msg);
  return true;
}
const clashText = (c) => (c.why === 'agent'
  ? `${agentOf(c.v.agent).name} عنده معاينة ${fmtTime(c.v.time)} لـ ${fmtTime(vEnd(c.v))} (${codeOf(U(c.v.unit))}). لازم ${num(D().settings.buffer)} دقيقة بين المعاينتين للمشوار.`
  : c.why === 'lead'
    ? `${L(c.v.lead).name} ${gx(L(c.v.lead), 'عنده', 'عندها')} معاينة تانية ${fmtTime(c.v.time)} لـ ${fmtTime(vEnd(c.v))} (${codeOf(U(c.v.unit))} مع ${agentOf(c.v.agent).name}). لازم ${num(D().settings.buffer)} دقيقة بينهم.`
    : `${codeOf(U(c.v.unit))} عليها معاينة تانية ${fmtTime(c.v.time)} لـ ${fmtTime(vEnd(c.v))} مع ${L(c.v.lead).name}.`);

// ---------- book or move a viewing
function bookDialog(pre = {}, existing = null) {
  const T = today();
  const base = existing || {};
  const leadsOk = D().leads.filter((l) => l.status !== 'won' || l.id === (base.lead || pre.lead)).sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const unitsOk = D().units.filter((u) => isOpenUnit(u) || u.id === (base.unit || pre.unit)).sort((a, b) => a.code - b.code);
  if (!unitsOk.length) { toast('مفيش وحدات متاحة للمعاينة', 'warn'); return; }
  const lead0 = base.lead || pre.lead || '';
  const agent0 = base.agent || pre.agent || (leadOf(lead0) ? leadOf(lead0).agent : D().agents[0].id);
  const fLead = sel({ label: 'العميل', value: lead0, required: true, options: [['', 'اختار العميل'], ...leadsOk.map((l) => [l.id, `${l.name}، ${wantText(l)}`])] });
  const fUnit = sel({ label: 'الوحدة', value: base.unit || pre.unit || '', required: true, options: [['', 'اختار الوحدة'], ...unitsOk.map((u) => [u.id, `${num(u.code)}، ${unitLine(u)}، ${priceOf(u)}${u.status === 'reserved' ? '، محجوزة' : ''}`])] });
  const fAgent = sel({ label: 'السمسار', value: agent0, options: D().agents.map((a) => [a.id, a.name]) });
  let date0 = base.date || pre.date || T;
  if (date0 < T) date0 = T;
  const fDate = withEcho(field({ label: 'اليوم', type: 'date', value: date0, required: true, attrs: { min: T, max: addDaysIso(T, 90) } }));
  const fTime = sel({ label: 'الساعة', value: base.time || pre.time || '', options: [] });
  const fDur = sel({ label: 'المدة', value: String(base.dur || D().settings.viewDur), options: DURS.map((d) => [String(d), `${d} دقيقة`]) });
  const status = h('div', { class: 'clash', 'aria-live': 'polite' });
  const hintBox = h('div');
  function fillTimes() {
    const d = fDate.input.value;
    const hr = isIso(d) ? D().settings.hours[toDate(d).getDay()] : null;
    const keep = fTime.input.value || base.time || pre.time || '';
    const opts = [];
    if (hr) for (let m = toMin(hr[0]); m + 30 <= toMin(hr[1]); m += 15) { if (d === T && m <= nowMin()) continue; opts.push(fromMin(m)); }
    mount(fTime.input, h('option', { value: '' }, opts.length ? 'اختار الساعة' : hr ? 'مفيش مواعيد فاضلة النهارده' : 'المكتب مقفول اليوم ده'), opts.map((t) => h('option', { value: t, selected: t === keep }, fmtTime(t))));
  }
  function cand() {
    return { id: base.id || '__new', date: fDate.input.value, time: fTime.input.value, dur: int(fDur.input.value, 30, 90), agent: fAgent.input.value, unit: fUnit.input.value, lead: fLead.input.value, status: 'booked' };
  }
  function check() {
    const c = cand();
    mount(hintBox);
    const l = leadOf(c.lead); const u = unitOf(c.unit);
    if (l && u) {
      const ok = matchUnits({ ...l, districts: l.districts, types: l.types }, [{ ...u, status: 'avail' }]).length;
      if (u.deal !== l.want) mount(hintBox, h('p', { class: 'notice warn' }, `${l.name} ${gx(l, 'عايز', 'عايزة')} ${l.want === 'rent' ? gx(l, 'يأجر', 'تأجر') : gx(l, 'يشتري', 'تشتري')} والوحدة دي ${u.deal === 'rent' ? 'للإيجار' : 'للبيع'}.`));
      else if (!ok) mount(hintBox, h('p', { class: 'mini' }, `الوحدة دي برا طلب ${gx(l, 'العميل', 'العميلة')} شوية (السعر أو المنطقة أو الأوض)، تقدر تحجز عادي.`));
    }
    if (!isIso(c.date) || !c.time || !c.unit || !c.agent) { mount(status); return null; }
    if (!inHours(D().settings.hours, c)) { mount(status, h('p', { class: 'notice bad' }, 'المعاينة لازم تخلص قبل ما المكتب يقفل.')); return 'hours'; }
    const cl = findClash(D().viewings, c, D().settings.buffer);
    if (cl) {
      const nf = nearestFree(D().viewings, c, D().settings.hours, D().settings.buffer, c.date === T ? nowMin() + 1 : undefined);
      mount(status, h('div', { class: 'notice bad' }, h('p', null, clashText(cl)),
        nf ? h('button', { type: 'button', class: 'btn btn-sm', style: { marginTop: '8px' }, onclick: () => { fillTimes(); fTime.input.value = nf; check(); fTime.input.focus(); } }, `أقرب ميعاد فاضي لـ ${fmtTime(c.time)}: ${fmtTime(nf)}`) : h('p', null, 'مفيش ميعاد فاضي اليوم ده، جرّب يوم تاني.')));
      return 'clash';
    }
    mount(status, h('p', { class: 'notice ok' }, `الميعاد فاضي: ${fmtTime(c.time)} لـ ${fmtTime(fromMin(toMin(c.time) + c.dur))}، والسمسار عنده وقت يوصل.`));
    return null;
  }
  fLead.input.addEventListener('change', () => { const l = leadOf(fLead.input.value); if (l && !existing) fAgent.input.value = l.agent; check(); });
  fDate.input.addEventListener('change', () => { fillTimes(); check(); });
  [fUnit, fAgent, fTime, fDur].forEach((x) => x.input.addEventListener('change', check));
  fillTimes();
  const body = h('form', { class: 'form cols', novalidate: true, onsubmit: (e) => e.preventDefault() }, fLead, fUnit, fAgent, fDate, fTime, fDur, h('div', { class: 'wide' }, hintBox, status));
  openDialog({ title: existing ? 'تغيير ميعاد المعاينة' : 'احجز معاينة', size: 'lg', body,
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: existing ? 'احفظ الميعاد' : 'احجز', kind: 'primary', onClick: () => {
      const c = cand();
      let bad = null;
      const chk = (fl, msg) => { setError(fl, msg || ''); if (msg && !bad) bad = fl.input; };
      chk(fLead, leadOf(c.lead) ? '' : 'اختار العميل');
      chk(fUnit, isOpenUnit(unitOf(c.unit)) ? '' : 'اختار وحدة متاحة');
      chk(fDate, isIso(c.date) && c.date >= T && c.date <= addDaysIso(T, 90) ? '' : 'اختار يوم من النهارده لحد 3 شهور');
      chk(fTime, isTime(c.time) ? (c.date === T && toMin(c.time) <= nowMin() ? 'الساعة دي عدت' : '') : 'اختار الساعة');
      if (!D().agents.some((a) => a.id === c.agent)) chk(fAgent, 'اختار السمسار');
      if (bad) { bad.focus(); return false; }
      const why = check();
      if (why) { status.scrollIntoView({ block: 'nearest' }); return false; }
      if (existing) { Object.assign(existing, { date: c.date, time: c.time, dur: c.dur, agent: c.agent, unit: c.unit, lead: c.lead }); store.save(); toast(`الميعاد اتغير لـ ${whenText(c.date)} ${fmtTime(c.time)}`); return true; }
      const nv = { id: uid('v'), date: c.date, time: c.time, dur: c.dur, agent: c.agent, unit: c.unit, lead: c.lead, status: 'booked', outcome: null, note: '' };
      D().viewings.push(nv);
      const l = leadOf(c.lead); touchLead(l, 'active');
      if (store.save()) toast(`اتحجزت معاينة ${l.name} ${whenText(c.date)} ${fmtTime(c.time)} مع ${agentOf(c.agent).name}`);
      return true;
    } }] });
  if (existing || (pre.unit && pre.lead)) check();
}

// ------------------------------------------------------------------ screen: deals
function newDeal(l, u, stage, price) {
  const no = int(D().nextDeal, 1, 1e9);
  D().nextDeal = no + 1;
  const st = D().settings;
  const d = { id: uid('d'), no, unit: u.id, lead: l.id, agent: l.agent, stage, price, pct: st.salePct, months: st.rentMonths, sides: u.deal === 'sale' ? 2 : 1, deposit: 0, created: today(), closedAt: null, log: [{ s: stage, at: today() }], note: '', lostWhy: '' };
  D().deals.push(d);
  touchLead(l, 'active');
  return d;
}
function moveDeal(d, to) {
  const u = unitOf(d.unit);
  const err = moveError(d, to, D().deals, u);
  if (err) { toast(err, 'bad'); return false; }
  if (to === 'closed') { closeDialog(d); return false; }
  // Moving a signed deal back drops its installment plan (after a confirm), so the plan never outlives the contract.
  const plan = d.stage === 'contract' && to !== 'closed' ? planForDeal(d.id) : null;
  if (plan) {
    const paidN = plan.items.filter((x) => x.paid).length;
    confirmBox('رجوع من التعاقد', `الصفقة عليها جدول أقساط${paidN ? ` (${pl(paidN, ['قسط', 'قسطين', 'أقساط'])} متسجل دفعهم)` : ''}. لو رجعت للحجز الجدول هيتمسح.`, { ok: 'ارجع وامسح الجدول', danger: true }).then((ok) => {
      if (!ok || d.stage !== 'contract') return;
      D().plans = D().plans.filter((x) => x.id !== plan.id);
      d.stage = to; d.log.push({ s: to, at: today() }); syncUnit(u);
      if (store.save()) toast(`صفقة ${num(d.no)} رجعت لـ ${STAGE_L[to]}، وجدول الأقساط اتمسح`);
    });
    return false;
  }
  d.stage = to;
  d.log.push({ s: to, at: today() });
  syncUnit(u);
  if (store.save()) toast(`صفقة ${num(d.no)} اتنقلت لـ ${STAGE_L[to]}${to === 'deposit' ? '، والوحدة بقت محجوزة' : ''}`);
  return true;
}
function viewDeals() {
  const f = ui.dl;
  const T = today();
  const holder = h('div');
  const paint = () => {
    const ok = (d) => (!f.agent || d.agent === f.agent) && (f.kind === 'all' || dealKind(d) === f.kind) && matches(f.q, L(d.lead).name, String(U(d.unit).code), U(d.unit).district, String(d.no));
    const cols = STAGES.map((s, si) => {
      let list = D().deals.filter((d) => d.stage === s && ok(d));
      let note = null;
      if (s === 'closed') {
        list.sort((a, b) => (b.closedAt || '').localeCompare(a.closedAt || ''));
        if (!f.allClosed) { const all = list.length; list = list.filter((d) => isIso(d.closedAt) && diffDays(d.closedAt, T) <= 45); note = all > list.length ? h('button', { type: 'button', class: 'linkish mini', onclick: () => { f.allClosed = true; paint(); } }, `آخر 45 يوم. اعرض الكل (${num(all)})`) : null; }
      } else list.sort((a, b) => b.created.localeCompare(a.created));
      const total = sum(list, (d) => commOf(d).total);
      return h('section', { class: ['col', s === 'closed' && 'closed'], 'aria-label': STAGE_L[s] },
        h('div', { class: 'col-h' }, s === 'closed' ? icon(I.star, 'ic-sm') : h('span', { class: 'dot', style: { color: STAGE_C[s] } }), STAGE_L[s], h('span', { class: 'n' }, num(list.length))),
        list.length ? h('p', { class: 'col-sum' }, `${s === 'closed' ? 'عمولة' : 'عمولة متوقعة'} ${money(total)}`) : null,
        note ? h('div', { style: { padding: '4px 14px 0' } }, note) : null,
        h('div', { class: 'col-b' }, list.length ? list.map((d) => dealCard(d, si)) : h('p', { class: 'col-empty' }, 'مفيش صفقات هنا')));
    });
    mount(holder, h('div', { class: 'board' }, cols));
  };
  const fa = h('select', { 'aria-label': 'السمسار', style: { width: 'auto', minWidth: '160px' }, onchange: (e) => { f.agent = e.target.value; paint(); } }, h('option', { value: '' }, 'كل السماسرة'), D().agents.map((a) => h('option', { value: a.id, selected: a.id === f.agent }, a.name)));
  const search = h('div', { class: 'search' }, icon(I.search), h('input', { type: 'search', placeholder: 'دوّر باسم العميل أو رقم الوحدة', 'aria-label': 'بحث في الصفقات', value: f.q, maxlength: 60, 'data-fk': 'd-q', oninput: debounce((e) => { f.q = e.target.value.slice(0, 60); paint(); }) }));
  const open = openDeals();
  page('deals', 'الصفقات', `${pl(open.length, ['صفقة مفتوحة', 'صفقتين مفتوحين', 'صفقات مفتوحة'])}، عمولتها المتوقعة ${money(sum(open, (d) => commOf(d).total))}`,
    [h('button', { type: 'button', class: 'btn btn-primary', onclick: () => dealNewDialog({}) }, icon(I.plus), 'صفقة جديدة')],
    h('div', { class: 'toolbar' }, search, fa, seg('dk', [['all', 'الكل'], ['sale', 'بيع'], ['rent', 'إيجار']], f.kind, (v) => { f.kind = v; paint(); }, 'نوع الصفقة')),
    h('p', { class: 'mini', style: { marginBottom: '10px' } }, 'انقل الصفقة مرحلة لقدام أو لورا بالزراير اللي في الكارت. الحجز بعربون بيحجز الوحدة، والتقفيل بيعلّمها اتباعت أو اتأجرت.'),
    holder);
  paint();
}
function dealCard(d, si) {
  const u = U(d.unit); const l = L(d.lead);
  const c = commOf(d);
  const prev = d.stage !== 'closed' && si > 0 ? STAGES[si - 1] : null;
  const next = d.stage !== 'closed' && si < STAGES.length - 1 ? STAGES[si + 1] : null;
  const since = (d.log.filter((x) => x.s === d.stage).pop() || {}).at || d.created;
  return h('article', { class: ['dcard', d.stage === 'closed' && 'won'] },
    h('button', { type: 'button', class: 'open', 'data-fk': `dc-${d.id}`, onclick: () => dealDialog(d.id), 'aria-label': `صفقة ${num(d.no)}، ${l.name}، ${codeOf(u)}، افتح التفاصيل` },
      h('span', { class: 'meta' }, h('span', { class: 'num' }, `#${num(d.no)}`), h('span', null, DEAL_KIND[u.deal]), d.deposit > 0 && OPEN_ST.includes(d.stage) && stageIndex(d.stage) >= 3 ? h('span', null, `عربون ${money(d.deposit)}`) : null),
      h('span', { class: 'nm' }, l.name),
      h('span', { class: 'meta' }, `${codeOf(u)}، ${unitLine(u)}`),
      h('span', { class: 'meta' }, h('b', { class: 'num', style: { color: 'var(--ink)', fontWeight: 500 } }, priceOf(u, d.price)), h('span', { class: d.stage === 'closed' ? 'gold-t' : '' }, `عمولة ${money(c.total)}`)),
      h('span', { class: 'meta' }, who(d.agent), d.stage === 'closed' ? h('span', null, `اتقفلت ${fmtDate(d.closedAt)}`) : h('span', null, `هنا ${since === today() ? 'من النهارده' : `من ${pl(Math.max(1, diffDays(since, today())), DAYS_F)}`}`))),
    d.stage !== 'closed' ? h('div', { class: 'mvs' },
      prev ? h('button', { type: 'button', class: 'mv', 'data-fk': `mb-${d.id}`, 'aria-label': `رجّع صفقة ${l.name} لـ ${STAGE_L[prev]}`, onclick: () => moveDeal(d, prev) }, icon(I.back, 'ic-sm'), STAGE_S[prev]) : h('span'),
      next ? h('button', { type: 'button', class: 'mv fwd', 'data-fk': `mf-${d.id}`, 'aria-label': `انقل صفقة ${l.name} لـ ${STAGE_L[next]}`, onclick: () => moveDeal(d, next) }, STAGE_S[next], icon(I.fwd, 'ic-sm')) : null) : null);
}
function commBox(kind, price, pct, months, sides) {
  const c = commission({ kind, price, pct, months, sides });
  return h('div', { class: 'calc' },
    h('div', null, h('span', null, `${kind === 'rent' ? (months === 1 ? 'شهر واحد' : months === 2 ? 'شهرين' : `${months} شهر`) : `${pct}%`} ${sides === 2 ? 'من كل طرف' : kind === 'rent' ? 'من المستأجر' : 'من طرف واحد'}`), h('span', { class: 'num' }, money(c.perSide))),
    h('div', null, h('span', null, 'عدد الأطراف'), h('span', null, sides === 2 ? (kind === 'rent' ? 'المالك والمستأجر' : 'البايع والمشتري') : (kind === 'rent' ? 'المستأجر بس' : 'طرف واحد'))),
    h('div', { class: 'grand' }, h('span', null, 'عمولة المكتب'), h('span', { class: 'num' }, money(c.total))));
}
function dealFields(d, u) {
  const kind = u.deal;
  const fPrice = field({ label: kind === 'rent' ? 'الإيجار المتفق عليه في الشهر' : 'السعر المتفق عليه', type: 'number', value: d.price, required: true, attrs: { min: 1000, max: kind === 'rent' ? 500000 : 200000000, step: 1 } });
  const priceEcho = h('small', { class: 'hint num', 'aria-live': 'polite' });
  fPrice.querySelector('.err').before(priceEcho);
  const echoPrice = () => {
    const p = numOr(fPrice.input.value);
    if (!Number.isFinite(p) || p <= 0) { priceEcho.textContent = ''; return; }
    const diff = u.price ? Math.round((p / u.price - 1) * 100) : 0;
    priceEcho.textContent = `${priceOf(u, p)}${diff < 0 ? `، أقل من المعروض بـ ${-diff}%` : diff > 0 ? `، أعلى من المعروض بـ ${diff}%` : '، نفس المعروض'}`;
  };
  fPrice.input.addEventListener('input', echoPrice); echoPrice();
  const fPct = field({ label: kind === 'rent' ? 'العمولة بالشهور (من كل طرف)' : 'العمولة % (من كل طرف)', type: 'number', value: kind === 'rent' ? d.months : d.pct, attrs: { min: 0, max: kind === 'rent' ? 3 : 5, step: kind === 'rent' ? 0.5 : 0.25 } });
  const fSides = sel({ label: 'العمولة من', value: String(d.sides), options: [['2', kind === 'rent' ? 'المالك والمستأجر' : 'البايع والمشتري'], ['1', kind === 'rent' ? 'المستأجر بس' : 'طرف واحد']] });
  const fDep = field({ label: 'العربون (ج.م)', type: 'number', value: d.deposit || '', attrs: { min: 0, max: 200000000, step: 1 } });
  const fNote = field({ label: 'ملاحظات', type: 'textarea', value: d.note, wide: true, attrs: { maxlength: 200 } });
  const calc = h('div', { class: 'wide' });
  const read = () => ({ price: numOr(fPrice.input.value), p: numOr(fPct.input.value), sides: fSides.input.value === '1' ? 1 : 2, dep: fDep.input.value === '' ? 0 : numOr(fDep.input.value) });
  const paintCalc = () => { const r = read(); mount(calc, commBox(kind, Number.isFinite(r.price) ? r.price : 0, kind === 'rent' ? 0 : (Number.isFinite(r.p) ? r.p : 0), kind === 'rent' ? (Number.isFinite(r.p) ? r.p : 0) : 0, r.sides)); };
  [fPrice, fPct, fSides].forEach((x) => x.input.addEventListener('input', paintCalc));
  fSides.input.addEventListener('change', paintCalc);
  paintCalc();
  function validateInto(target) {
    const r = read(); let bad = null;
    const chk = (fl, msg) => { setError(fl, msg || ''); if (msg && !bad) bad = fl.input; };
    const lim = kind === 'rent' ? [1000, 500000] : [100000, 200000000];
    chk(fPrice, Number.isInteger(r.price) && r.price >= lim[0] && r.price <= lim[1] ? '' : `اكتب رقم صحيح بالجنيه (من غير كسور) من ${num(lim[0])} لـ ${num(lim[1])}`);
    chk(fPct, Number.isFinite(r.p) && r.p >= 0 && r.p <= (kind === 'rent' ? 3 : 5) ? '' : kind === 'rent' ? 'من 0 لـ 3 شهور' : 'من 0 لـ 5%');
    chk(fDep, Number.isInteger(r.dep) && r.dep >= 0 ? (Number.isFinite(r.price) && r.dep > r.price ? 'العربون لازم يكون أقل من السعر' : '') : 'العربون رقم صحيح بالجنيه، من غير كسور ولا سالب');
    if (bad) { bad.focus(); return false; }
    target.price = r.price; target.sides = r.sides; target.deposit = r.dep;
    if (kind === 'rent') target.months = r.p; else target.pct = r.p;
    target.note = cleanText(fNote.input.value).trim().slice(0, 200);
    return true;
  }
  return { nodes: [fPrice, fPct, fSides, fDep, fNote, calc], validateInto };
}
function dealDialog(id) {
  const d = dealOf(id);
  if (!d) { toast('الصفقة دي مش موجودة', 'bad'); return; }
  const u = U(d.unit); const l = L(d.lead);
  const si = stageIndex(d.stage);
  const plan = planForDeal(d.id);
  const editable = OPEN_ST.includes(d.stage);
  const f = editable ? dealFields(d, u) : null;
  const steps = h('div', { class: 'steps' }, h('span', { class: 'sr' }, `مرحلة الصفقة: ${STAGE_L[d.stage]}`), STAGES.map((s, i) => h('span', { 'aria-hidden': 'true', class: [d.stage === 'lost' ? '' : i < si ? 'done' : i === si ? 'now' : '', i === si && s === 'closed' && 'gold'] }, STAGE_L[s])));
  const c = commOf(d);
  const body = [
    d.stage === 'closed' ? h('div', { class: 'closed-head' }, icon(I.star), h('div', null, h('b', null, `الصفقة اتقفلت ${fmtDate(d.closedAt, { day: true, year: true })}`), h('div', null, `عمولة المكتب ${money(c.total)}`))) : steps,
    d.stage === 'lost' ? h('p', { class: 'notice', style: { marginBottom: '12px' } }, `الصفقة دي اتلغت${d.lostWhy ? `: ${d.lostWhy}` : ''}.`) : null,
    h('div', { class: 'grid g2', style: { marginBottom: '12px' } },
      h('div', { class: 'glass2', style: { padding: '12px 14px' } }, h('span', { class: 'kick' }, 'العميل'), h('a', { class: 'row-link', href: `#/lead/${l.id}` }, l.name), h('div', { class: 'sub' }, phoneLink(l.phone)), h('div', { class: 'sub' }, 'السمسار: ', who(d.agent))),
      h('div', { class: 'glass2', style: { padding: '12px 14px' } }, h('span', { class: 'kick' }, 'الوحدة'), h('a', { class: 'row-link', href: `#/unit/${u.id}` }, `${codeOf(u)}، ${unitLine(u)}`), h('div', { class: 'sub' }, `المعروض ${priceOf(u)}، المالك ${u.owner.name}`), statusBadge(u))),
    editable ? h('div', { class: 'form cols' }, f.nodes) : h('div', { class: 'k-v' }, kv(u.deal === 'rent' ? 'الإيجار' : 'السعر', priceOf(u, d.price)), kv('العربون', money(d.deposit)), kv('العمولة', money(c.total)), kv('من', c.sides === 2 ? 'الطرفين' : 'طرف واحد')),
    d.stage === 'closed' && u.deal === 'sale' && u.pay === 'inst' ? h('p', { class: 'notice', style: { marginTop: '12px' } }, plan ? h('a', { href: `#/plan/${plan.id}` }, 'افتح جدول الأقساط') : h('button', { type: 'button', class: 'linkish', onclick: () => { document.querySelectorAll('dialog.dlg[open]').forEach((x) => x.close('x')); setTimeout(() => planDialog(d.id), 0); } }, 'الوحدة دي بالتقسيط ولسه مفيش جدول أقساط. اعمل الجدول')) : null,
    h('p', { class: 'mini', style: { marginTop: '10px' } }, `اتفتحت ${fmtDate(d.created, { year: true })}. المراحل: ${d.log.map((x) => `${STAGE_L[x.s]} ${fmtDate(x.at)}`).join('، ')}`),
  ];
  const acts = [];
  if (editable) {
    acts.push({ label: 'الغي الصفقة', kind: 'ghost', close: false, onClick: () => { dlgRef.close('x'); setTimeout(() => loseDeal(d), 0); return false; } });
    if (si > 0) acts.push({ label: `رجوع لـ ${STAGE_L[STAGES[si - 1]]}`, kind: 'ghost', onClick: () => { if (!f.validateInto(d)) return false; return moveDeal(d, STAGES[si - 1]) !== false || (store.save(), true); } });
    acts.push({ label: 'احفظ', onClick: () => { if (!f.validateInto(d)) return false; store.save(); toast('اتحفظت الصفقة'); return true; } });
    const nx = STAGES[si + 1];
    acts.push({ label: nx === 'closed' ? 'قفّل الصفقة' : `انقل لـ ${STAGE_L[nx]}`, kind: nx === 'closed' ? 'gold' : 'primary', close: false, onClick: () => {
      if (!f.validateInto(d)) return false;
      const err = moveError(d, nx, D().deals, unitOf(d.unit));
      if (err) { toast(err, 'bad'); return false; }
      store.save();
      dlgRef.close('ok');
      setTimeout(() => moveDeal(d, nx), 0);
      return false;
    } });
  } else if (d.stage === 'lost') {
    acts.push({ label: 'امسح الصفقة', kind: 'ghost', close: false, onClick: async () => { dlgRef.close('x'); if (await confirmBox('مسح الصفقة', 'الصفقة الملغية هتتمسح من السجل.', { ok: 'امسح', danger: true })) { D().deals = D().deals.filter((x) => x.id !== d.id); store.save(); toast('اتمسحت'); } return false; } });
  }
  const dlgRef = openDialog({ title: `صفقة ${num(d.no)}، ${l.name}`, size: 'lg', body, actions: acts });
}
async function loseDeal(d) {
  const why = field({ label: 'ليه اتلغت؟', type: 'textarea', value: '', attrs: { maxlength: 160, placeholder: 'مثلا: العميل لقى أرخص' } });
  // A cancelled deal cannot keep an installment plan: it is deleted with the deal (and the confirm says so).
  const plan = planForDeal(d.id);
  const paidN = plan ? plan.items.filter((x) => x.paid).length : 0;
  openDialog({ title: `إلغاء صفقة ${num(d.no)}`, size: 'sm', body: h('div', { class: 'form' }, h('p', { class: 'muted' }, d.stage === 'deposit' || d.stage === 'contract' ? 'الوحدة هترجع متاحة. لو فيه عربون اتفق مع العميل والمالك عليه بره السيستم.' : 'الصفقة هتتشال من اللوحة.'),
    plan ? h('p', { class: 'notice warn' }, `الصفقة عليها جدول أقساط${paidN ? ` و${pl(paidN, ['قسط', 'قسطين', 'أقساط'])} متسجل دفعهم` : ''}. الجدول هيتمسح مع الإلغاء.`) : null, why),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: plan ? 'الغي الصفقة وامسح الجدول' : 'الغي الصفقة', kind: 'danger', onClick: () => {
      if (!OPEN_ST.includes(d.stage)) return true;
      d.stage = 'lost'; d.lostWhy = cleanText(why.input.value).trim().slice(0, 160); d.log.push({ s: 'lost', at: today() });
      if (plan) D().plans = D().plans.filter((x) => x.deal !== d.id);
      syncUnit(unitOf(d.unit));
      if (store.save()) toast(plan ? 'الصفقة اتلغت وجدول الأقساط اتمسح' : 'الصفقة اتلغت'); return true;
    } }] });
}
function dealNewDialog(pre) {
  const leadsOk = D().leads.filter((l) => l.status !== 'won' && l.status !== 'lost').sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  const unitsOk = D().units.filter(isOpenUnit).sort((a, b) => a.code - b.code);
  const fLead = sel({ label: 'العميل', value: pre.lead || '', required: true, options: [['', 'اختار العميل'], ...leadsOk.map((l) => [l.id, `${l.name}، ${wantText(l)}`])] });
  const fUnit = sel({ label: 'الوحدة', value: pre.unit || '', required: true, options: [['', 'اختار الوحدة'], ...unitsOk.map((u) => [u.id, `${num(u.code)}، ${unitLine(u)}، ${priceOf(u)}`])] });
  const fStage = sel({ label: 'تبدأ من', value: 'interest', options: [['interest', 'اهتمام'], ['viewing', 'معاينة'], ['nego', 'تفاوض']] });
  openDialog({ title: 'صفقة جديدة', body: h('div', { class: 'form' }, fLead, fUnit, fStage, h('p', { class: 'mini' }, 'السعر والعمولة بيتاخدوا من الوحدة، وتقدر تعدلهم من كارت الصفقة.')),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'افتح الصفقة', kind: 'primary', onClick: () => {
      const l = leadOf(fLead.input.value); const u = unitOf(fUnit.input.value);
      setError(fLead, l ? '' : 'اختار العميل'); setError(fUnit, isOpenUnit(u) ? '' : 'اختار الوحدة');
      if (!l) { fLead.input.focus(); return false; }
      if (!isOpenUnit(u)) { fUnit.input.focus(); return false; }
      if (D().deals.some((x) => x.lead === l.id && x.unit === u.id && OPEN_ST.includes(x.stage))) { setError(fUnit, 'فيه صفقة مفتوحة للعميل ده على الوحدة دي'); fUnit.input.focus(); return false; }
      const st = ['interest', 'viewing', 'nego'].includes(fStage.input.value) ? fStage.input.value : 'interest';
      const d = newDeal(l, u, st, u.price);
      store.save(); toast(`اتفتحت صفقة ${num(d.no)}`);
      setTimeout(() => { if (router.current && router.current.name !== 'deals') router.go('deals'); }, 0);
      return true;
    } }] });
}
// Closing: confirm the final numbers; a rental also gets its contract, an installment sale its schedule.
function closeDialog(d) {
  const u = unitOf(d.unit); const l = L(d.lead);
  if (!u) return;
  const T = today();
  const fDate = withEcho(field({ label: 'تاريخ التقفيل', type: 'date', value: T, required: true, attrs: { max: T, min: d.created } }));
  const extra = [];
  let fStart; let fMonths; let fInc; let fDue; let fDepo; let planBox;
  if (u.deal === 'rent') {
    fStart = withEcho(field({ label: 'بداية العقد', type: 'date', value: T, required: true, attrs: { min: addDaysIso(T, -60), max: addDaysIso(T, 60) } }));
    fMonths = sel({ label: 'مدة العقد', value: '12', options: [['6', '6 شهور'], ['12', 'سنة'], ['24', 'سنتين'], ['36', '3 سنين']] });
    fInc = field({ label: 'الزيادة السنوية %', type: 'number', value: 10, attrs: { min: 0, max: 50, step: 1 } });
    fDue = field({ label: 'يوم دفع الإيجار في الشهر', type: 'number', value: Math.min(28, Number(T.slice(8))), attrs: { min: 1, max: 31, step: 1 }, hint: 'لو اليوم مش موجود في الشهر (زي 31) بيبقى آخر يوم فيه' });
    fDepo = field({ label: 'التأمين (ج.م)', type: 'number', value: d.price, attrs: { min: 0, max: d.price * 6, step: 1 } });
    // The rent day follows the contract start unless someone changes it by hand.
    let dueTouched = false;
    fDue.input.addEventListener('input', () => { dueTouched = true; });
    fStart.input.addEventListener('change', () => { if (!dueTouched && isIso(fStart.input.value)) fDue.input.value = String(Math.min(28, Number(fStart.input.value.slice(8)))); });
    extra.push(fStart, fMonths, fInc, fDue, fDepo);
  } else if (u.pay === 'inst') {
    const id = uid('pl');
    planBox = h('input', { type: 'checkbox', id, checked: true });
    extra.push(h('label', { class: 'check wide', for: id }, planBox, 'اعمل جدول الأقساط بعد التقفيل'));
  }
  const c = commOf(d);
  openDialog({ title: `تقفيل صفقة ${num(d.no)}`, size: 'md',
    body: [h('div', { class: 'closed-head' }, icon(I.star), h('div', null, h('b', null, `${l.name}، ${codeOf(u)}`), h('div', null, `${priceOf(u, d.price)}، عمولة المكتب ${money(c.total)}`))),
      h('div', { class: 'form cols' }, fDate, ...extra),
      h('p', { class: 'mini', style: { marginTop: '10px' } }, `الوحدة هتتعلم ${u.deal === 'rent' ? 'اتأجرت' : 'اتباعت'}، وأي صفقة تانية مفتوحة عليها هتتلغي.`)],
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'قفّل الصفقة', kind: 'gold', onClick: () => {
      const date = fDate.input.value;
      if (!isIso(date) || date > T || date < d.created) { setError(fDate, 'التاريخ لازم يكون بين فتح الصفقة والنهارده'); fDate.input.focus(); return false; }
      setError(fDate, '');
      let contract = null;
      if (u.deal === 'rent') {
        const start = fStart.input.value; const inc = numOr(fInc.input.value); const due = numOr(fDue.input.value); const dep = numOr(fDepo.input.value);
        const months = [6, 12, 24, 36].includes(Number(fMonths.input.value)) ? Number(fMonths.input.value) : 12;
        let bad = null;
        const chk = (fl, msg) => { setError(fl, msg || ''); if (msg && !bad) bad = fl.input; };
        chk(fStart, isIso(start) && diffDays(T, start) <= 60 && diffDays(start, T) <= 60 ? '' : 'البداية لازم تكون في حدود شهرين من النهارده');
        chk(fInc, Number.isFinite(inc) && inc >= 0 && inc <= 50 ? '' : 'من 0 لـ 50');
        chk(fDue, Number.isInteger(due) && due >= 1 && due <= 31 ? '' : 'من 1 لـ 31');
        chk(fDepo, Number.isInteger(dep) && dep >= 0 && dep <= d.price * 6 ? '' : 'رقم صحيح لحد 6 شهور إيجار');
        if (bad) { bad.focus(); return false; }
        contract = { id: uid('r'), unit: u.id, deal: d.id, tenant: l.name, phone: l.phone || '', start, end: addDaysIso(addMonthsIso(start, months), -1), rent: d.price, inc, dueDay: due, deposit: dep, pays: [], status: 'active' };
      }
      d.stage = 'closed'; d.closedAt = date; d.log.push({ s: 'closed', at: date });
      u.status = 'closed';
      const ll = leadOf(d.lead); if (ll) { ll.status = 'won'; addLog(ll, 'visit', `اتقفلت صفقة ${num(d.no)} على ${codeOf(u)}.`); }
      for (const o of D().deals) if (o !== d && o.unit === u.id && OPEN_ST.includes(o.stage)) { o.stage = 'lost'; o.lostWhy = `الوحدة اتقفلت مع ${l.name}`; o.log.push({ s: 'lost', at: today() }); }
      if (contract) D().rentals.push(contract);
      store.save();
      toast(`مبروك، صفقة ${num(d.no)} اتقفلت. عمولة المكتب ${money(c.total)}`, 'gold');
      if (planBox && planBox.checked) setTimeout(() => planDialog(d.id), 0);
      return true;
    } }] });
}

// ------------------------------------------------------------------ screen: installments
const itemBadge = (x, T = today()) => { const s = itemState(x, T); return s === 'paid' ? badge(`اتدفع ${fmtDate(x.paid.at)}`, 'ok') : s === 'overdue' ? badge(`متأخر ${pl(daysLate(x, T), DAYS_F)}`, 'bad') : s === 'week' ? badge(diffDays(T, x.due) === 0 ? 'ميعاده النهارده' : `بعد ${pl(diffDays(T, x.due), DAYS_F)}`, 'warn') : badge('لسه', 'neutral'); };
function viewInst() {
  const T = today();
  const rows = planRows();
  const overdue = rows.filter((r) => r.st === 'overdue').sort((a, b) => b.late - a.late);
  const week = rows.filter((r) => r.st === 'week').sort((a, b) => a.x.due.localeCompare(b.x.due));
  const ym = monthKey(T);
  const gotMonth = sum(rows.filter((r) => r.x.paid && monthKey(r.x.paid.at) === ym), (r) => r.x.amt);
  const rowTable = (list, kind) => h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
    h('thead', null, h('tr', null, ['العميل', 'الوحدة', 'القسط', 'الميعاد', 'المبلغ', 'الحالة', ''].map((x) => h('th', { scope: 'col' }, x)))),
    h('tbody', null, list.map((r) => h('tr', null,
      h('td', { class: 't-main', 'data-l': 'العميل' }, h('a', { class: 'row-link', href: `#/plan/${r.p.id}` }, L(r.d && r.d.lead).name)),
      h('td', { 'data-l': 'الوحدة' }, r.d ? codeOf(U(r.d.unit)) : ''),
      h('td', { 'data-l': 'القسط' }, `${num(r.x.n)} من ${num(r.p.items.length)}`),
      h('td', { 'data-l': 'الميعاد' }, fmtDate(r.x.due, { year: true })),
      h('td', { 'data-l': 'المبلغ', class: 'num' }, money(r.x.amt)),
      h('td', { 'data-l': 'الحالة' }, itemBadge(r.x, T)),
      h('td', { 'data-l': '' }, h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `${kind}-${r.p.id}-${r.x.n}`, onclick: () => payItemDialog(r.p.id, r.x.n) }, icon(I.check, 'ic-sm'), 'اتدفع')))))));
  const cards = livePlans().map((p) => {
    const d = dealOf(p.deal); const paid = planPaid(p);
    const nx = p.items.find((x) => !x.paid);
    const late = p.items.filter((x) => itemState(x, T) === 'overdue').length;
    return h('a', { class: 'card pcard', href: `#/plan/${p.id}` },
      h('div', { class: 'row-actions', style: { justifyContent: 'space-between', alignItems: 'center' } }, h('b', null, L(d && d.lead).name), late ? badge(`${pl(late, ['قسط متأخر', 'قسطين متأخرين', 'أقساط متأخرة'])}`, 'bad') : nx ? badge('منتظم', 'ok') : badge('خلص', 'gold')),
      h('div', { class: 'sub' }, d ? `${codeOf(U(d.unit))}، ${unitLine(U(d.unit))}` : ''),
      h('div', { class: 'sub' }, `${money(p.price)}، مقدم ${num(p.downPct)}%، ${pl(p.items.length, ['قسط', 'قسطين', 'أقساط'])} ${FREQ[p.freq]}`),
      h('div', { class: 'prog-row' }, h('div', { class: 'progress', role: 'presentation' }, h('i', { style: { width: `${(paid / p.price) * 100}%` } })), h('span', { class: 'num' }, `${Math.floor((paid / p.price) * 100)}%`)),
      h('div', { class: 'sub' }, `اتدفع ${money(paid)}، باقي ${money(p.price - paid)}`, nx ? (itemState(nx, T) === 'overdue' ? `. متأخر من ${fmtDate(nx.due)}` : `. الجاي ${fmtDate(nx.due)}`) : ''));
  });
  page('inst', 'الأقساط', 'متابعة أقساط الوحدات اللي اتباعت بالتقسيط عن طريق المكتب',
    [h('button', { type: 'button', class: 'btn btn-primary', onclick: () => planDialog(null) }, icon(I.plus), 'جدول أقساط جديد')],
    h('div', { class: 'stats' },
      stat(I.alert, 'متأخر', money(sum(overdue, (r) => r.x.amt)), pl(overdue.length, ['قسط', 'قسطين', 'أقساط'], 'مفيش أقساط متأخرة'), overdue.length ? 'alert' : ''),
      stat(I.clock, 'مستحق الأسبوع ده', money(sum(week, (r) => r.x.amt)), pl(week.length, ['قسط', 'قسطين', 'أقساط'], 'مفيش')),
      stat(I.wallet, `اتحصّل في ${monthName(Number(ym.slice(5)) - 1)}`, money(gotMonth), 'من الأقساط'),
      stat(I.inst, 'خطط تقسيط', num(livePlans().length), `باقي عليها ${money(sum(livePlans(), (p) => p.price - planPaid(p)))}`)),
    h('div', { class: 'grid', style: { marginBottom: '16px' } },
      h('section', { class: 'card', 'aria-labelledby': 'od-h' }, cardHead(I.alert, 'أقساط متأخرة', 'od-h'), overdue.length ? rowTable(overdue, 'od') : empty(null, 'مفيش أقساط متأخرة', null)),
      h('section', { class: 'card', 'aria-labelledby': 'wk-h' }, cardHead(I.clock, 'مستحقة خلال 7 أيام', 'wk-h'), week.length ? rowTable(week, 'wk') : empty(null, 'مفيش أقساط الأسبوع ده', null))),
    h('h2', { style: { fontSize: '18px', margin: '6px 0 12px' } }, 'كل خطط التقسيط'),
    cards.length ? h('div', { class: 'plan-cards' }, cards) : h('div', { class: 'card' }, empty(null, 'مفيش خطط تقسيط لسه', 'لما صفقة بيع بالتقسيط تتقفل اعمل لها جدول من هنا.')));
}
function viewPlan(id) {
  const p = planOf(id);
  if (!p) { page('plan', 'الجدول مش موجود', null, [h('a', { class: 'btn', href: '#/inst' }, 'الأقساط')], h('div', { class: 'card' }, empty(null, 'الجدول ده اتمسح أو الرابط غلط', null))); return; }
  const T = today();
  const d = dealOf(p.deal); const l = L(d && d.lead); const u = U(d && d.unit);
  const paid = planPaid(p);
  const last = p.items[p.items.length - 1];
  page('plan', `أقساط ${l.name}`, `${codeOf(u)}، ${unitLine(u)}`,
    [h('a', { class: 'btn', href: '#/inst' }, icon(I.back), 'الأقساط'), h('a', { class: 'btn', href: `#/print/${p.id}` }, icon(I.print), 'اطبع الجدول'),
      h('button', { type: 'button', class: 'btn btn-ghost', onclick: async () => { if (await confirmBox('مسح جدول الأقساط', 'الجدول والمدفوعات المسجلة عليه هيتمسحوا.', { ok: 'امسح', danger: true })) { D().plans = D().plans.filter((x) => x.id !== p.id); store.save(); toast('الجدول اتمسح'); router.go('inst'); } } }, icon(I.trash), 'امسح')],
    h('div', { class: 'stats' },
      stat(I.money, 'السعر', money(p.price), `${pl(p.years, ['سنة', 'سنتين', 'سنين'])}، ${FREQ[p.freq]}`),
      stat(I.wallet, `المقدم ${num(p.downPct)}%`, money(p.down), p.downPaid ? `اتدفع ${fmtDate(p.downPaid.at, { year: true })}` : 'لسه ماتدفعش'),
      stat(I.inst, 'القسط', money(p.items[0].amt), last.amt !== p.items[0].amt ? `الأخير ${money(last.amt)} (فرق التقريب)` : `${pl(p.items.length, ['قسط', 'قسطين', 'أقساط'])}`),
      stat(I.check, 'اتدفع لحد دلوقتي', money(paid), `باقي ${money(p.price - paid)}`)),
    h('section', { class: 'card', 'aria-labelledby': 'sc-h' }, cardHead(I.inst, 'الجدول', 'sc-h', h('span', { class: 'mini' }, `المجموع ${money(scheduleTotal(p))} = السعر`)),
      h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack sched' },
        h('thead', null, h('tr', null, ['#', 'الميعاد', 'المبلغ', 'الحالة', 'اتدفع بـ', ''].map((x) => h('th', { scope: 'col' }, x)))),
        h('tbody', null,
          h('tr', null, h('td', { class: 't-main', 'data-l': '#' }, 'المقدم'), h('td', { 'data-l': 'الميعاد' }, d && d.closedAt ? fmtDate(d.closedAt, { year: true }) : ''), h('td', { 'data-l': 'المبلغ', class: 'num' }, money(p.down)),
            h('td', { 'data-l': 'الحالة' }, p.downPaid ? badge(`اتدفع ${fmtDate(p.downPaid.at)}`, 'ok') : badge('لسه', 'warn')), h('td', { 'data-l': 'اتدفع بـ' }, p.downPaid ? p.downPaid.m : ''),
            h('td', { 'data-l': '' }, p.downPaid ? null : h('button', { type: 'button', class: 'btn btn-sm', onclick: () => payItemDialog(p.id, 0) }, 'اتدفع'))),
          p.items.map((x) => h('tr', null,
            h('td', { class: ['t-main', x.paid && 'paid'], 'data-l': '#' }, `قسط ${num(x.n)}`),
            h('td', { 'data-l': 'الميعاد', class: x.paid ? 'paid' : null }, `${dayName(x.due)} ${fmtDate(x.due, { year: true })}`),
            h('td', { 'data-l': 'المبلغ', class: ['num', x.paid && 'paid'] }, money(x.amt)),
            h('td', { 'data-l': 'الحالة' }, itemBadge(x, T)),
            h('td', { 'data-l': 'اتدفع بـ' }, x.paid ? x.paid.m : ''),
            h('td', { 'data-l': '' }, x.paid ? h('button', { type: 'button', class: 'btn btn-sm btn-ghost', 'data-fk': `un-${x.n}`, onclick: async () => { if (await confirmBox('شيل الدفع', `قسط ${num(x.n)} هيرجع مش مدفوع.`, { ok: 'شيل الدفع' })) { x.paid = null; store.save(); toast('اتشال الدفع'); } } }, 'شيل الدفع')
              : h('button', { type: 'button', class: 'btn btn-sm', 'data-fk': `pay-${x.n}`, onclick: () => payItemDialog(p.id, x.n) }, icon(I.check, 'ic-sm'), 'اتدفع')))))))));
}
function payItemDialog(planId, n) {
  const p = planOf(planId);
  if (!p) return;
  const x = n === 0 ? null : p.items.find((i) => i.n === n);
  if (n !== 0 && (!x || x.paid)) { toast('القسط ده اتدفع خلاص', 'warn'); return; }
  const T = today();
  const fDate = withEcho(field({ label: 'اتدفع يوم', type: 'date', value: T, required: true, attrs: { max: T, min: addDaysIso(T, -400) } }));
  const fM = sel({ label: 'طريقة الدفع', value: PAYM[1], options: PAYM });
  const d = dealOf(p.deal);
  openDialog({ title: n === 0 ? 'تسجيل دفع المقدم' : `تسجيل دفع قسط ${num(n)}`, size: 'sm',
    body: h('div', { class: 'form' }, h('div', { class: 'calc' }, h('div', null, h('span', null, L(d && d.lead).name), h('span', null, d ? codeOf(U(d.unit)) : '')), h('div', { class: 'grand' }, h('span', null, 'المبلغ'), h('span', { class: 'num' }, money(x ? x.amt : p.down))), x ? h('div', null, h('span', null, 'ميعاده'), h('span', null, fmtDate(x.due, { year: true }))) : null), fDate, fM,
      h('p', { class: 'mini' }, 'القسط بيتسجل كامل. لو العميل دفع جزء، سجله لما يكمّل.')),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل الدفع', kind: 'primary', onClick: () => {
      const dt = fDate.input.value;
      if (!isIso(dt) || dt > T || dt < addDaysIso(T, -400)) { setError(fDate, 'اختار تاريخ صحيح لحد النهارده'); fDate.input.focus(); return false; }
      const pay = { at: dt, m: PAYM.includes(fM.input.value) ? fM.input.value : PAYM[0] };
      if (x) x.paid = pay; else p.downPaid = pay;
      if (store.save()) toast(`اتسجل دفع ${money(x ? x.amt : p.down)}`);
      return true;
    } }] });
}
function planDialog(dealId) {
  const T = today();
  const eligible = D().deals.filter((d) => dealKind(d) === 'sale' && ['contract', 'closed'].includes(d.stage) && !planForDeal(d.id));
  if (!eligible.length) { toast('مفيش صفقات بيع في التعاقد أو اتقفلت من غير جدول أقساط', 'warn'); return; }
  const d0 = dealOf(dealId) && eligible.includes(dealOf(dealId)) ? dealOf(dealId) : eligible[0];
  const fDeal = sel({ label: 'الصفقة', value: d0.id, options: eligible.map((d) => [d.id, `${L(d.lead).name}، ${codeOf(U(d.unit))}، ${money(d.price)}`]) });
  const fPrice = field({ label: 'السعر', type: 'number', value: d0.price, required: true, attrs: { min: 100000, max: 200000000, step: 1 } });
  const fDown = field({ label: 'المقدم %', type: 'number', value: 25, required: true, attrs: { min: 0, max: 90, step: 1 } });
  const fYears = sel({ label: 'عدد السنين', value: '3', options: Array.from({ length: 10 }, (_, i) => [String(i + 1), pl(i + 1, ['سنة', 'سنتين', 'سنين'])]) });
  const fFreq = sel({ label: 'كل قد إيه', value: 'm', options: [['m', 'كل شهر'], ['q', 'كل 3 شهور']] });
  const fStart = withEcho(field({ label: 'ميعاد أول قسط', type: 'date', value: addMonthsIso(d0.closedAt || T, 1), required: true, hint: 'الأقساط بتيجي في نفس اليوم كل مرة، ولو الشهر أقصر بتيجي آخر يوم فيه', attrs: { min: addDaysIso(T, -366), max: addDaysIso(T, 366) } }));
  const downId = uid('dp');
  const downPaid = h('input', { type: 'checkbox', id: downId, checked: d0.stage === 'closed' });
  const prev = h('div', { class: 'wide', 'aria-live': 'polite' });
  let built = null;
  const calc = () => {
    built = null;
    try {
      const s = buildSchedule({ price: numOr(fPrice.input.value), downPct: numOr(fDown.input.value), years: Number(fYears.input.value), freq: fFreq.input.value, start: fStart.input.value });
      built = s;
      const n = s.items.length; const a = s.items[0].amt; const z = s.items[n - 1].amt;
      mount(prev, h('div', { class: 'calc' },
        h('div', null, h('span', null, 'المقدم'), h('span', { class: 'num' }, money(s.down))),
        h('div', null, h('span', null, `${pl(n - 1, ['قسط', 'قسطين', 'أقساط'])} كل واحد`), h('span', { class: 'num' }, money(a))),
        h('div', null, h('span', null, 'القسط الأخير'), h('span', { class: 'num' }, money(z))),
        h('div', null, h('span', null, 'من'), h('span', null, `${fmtDate(s.items[0].due, { year: true })} لـ ${fmtDate(s.items[n - 1].due, { year: true })}`)),
        h('div', { class: 'grand' }, h('span', null, 'المجموع'), h('span', { class: 'num' }, money(scheduleTotal(s))))));
    } catch (e) { mount(prev, h('p', { class: 'notice warn' }, 'اكمل البيانات عشان يظهر الجدول.')); }
  };
  fDeal.input.addEventListener('change', () => { const d = dealOf(fDeal.input.value); if (d) { fPrice.input.value = d.price; fStart.input.value = addMonthsIso(d.closedAt || T, 1); fStart.echo(); downPaid.checked = d.stage === 'closed'; } calc(); });
  [fPrice, fDown, fStart].forEach((x) => x.input.addEventListener('input', calc));
  [fYears, fFreq, fStart].forEach((x) => x.input.addEventListener('change', calc));
  calc();
  openDialog({ title: 'جدول أقساط جديد', size: 'lg', body: h('form', { class: 'form cols', novalidate: true, onsubmit: (e) => e.preventDefault() }, h('div', { class: 'wide' }, fDeal), fPrice, fDown, fYears, fFreq, fStart, h('label', { class: 'check', for: downId }, downPaid, 'المقدم اتدفع يوم التقفيل'), prev),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'اعمل الجدول', kind: 'primary', onClick: () => {
      const d = dealOf(fDeal.input.value);
      const price = numOr(fPrice.input.value); const dp = numOr(fDown.input.value);
      let bad = null;
      const chk = (fl, msg) => { setError(fl, msg || ''); if (msg && !bad) bad = fl.input; };
      chk(fPrice, Number.isInteger(price) && price >= 100000 && price <= 200000000 ? '' : 'اكتب السعر بالجنيه، رقم صحيح من 100,000 لـ 200 مليون من غير كسور');
      chk(fDown, Number.isFinite(dp) && dp >= 0 && dp <= 90 ? '' : 'من 0 لـ 90%');
      chk(fStart, isIso(fStart.input.value) && diffDays(T, fStart.input.value) <= 366 && diffDays(fStart.input.value, T) <= 366 ? '' : 'اختار تاريخ في حدود سنة');
      if (bad) { bad.focus(); return false; }
      if (!d || planForDeal(d.id) || !built) return false;
      const p = { id: uid('p'), deal: d.id, price, downPct: dp, down: built.down, years: Number(fYears.input.value), freq: fFreq.input.value === 'q' ? 'q' : 'm', start: fStart.input.value,
        downPaid: downPaid.checked ? { at: d.closedAt || T, m: 'تحويل بنكي' } : null, items: built.items.map((x) => ({ ...x, paid: null })) };
      D().plans.push(p);
      if (!store.save()) return false;
      toast('اتعمل جدول الأقساط');
      setTimeout(() => router.go('plan', p.id), 0);
      return true;
    } }] });
}
function viewPrint(id) {
  const p = planOf(id);
  if (!p) { router.go('inst'); return; }
  const d = dealOf(p.deal); const l = L(d && d.lead); const u = U(d && d.unit);
  const T = today();
  page('print', `جدول أقساط ${l.name}`, null,
    h('div', { class: 'print-bar' }, h('a', { class: 'btn', href: `#/plan/${p.id}` }, icon(I.back), 'رجوع'), h('button', { type: 'button', class: 'btn btn-primary', onclick: () => window.print() }, icon(I.print), 'اطبع')),
    h('div', { class: 'paper' },
      h('div', { class: 'ph' }, h('div', null, h('h1', null, `${BIZ} ${BIZ_SUB}`), h('div', { class: 'muted' }, `جدول سداد أقساط ${ROOMY.includes(u.type) ? 'وحدة سكنية' : u.type}`)), h('div', { class: 'muted' }, `اتطبع ${fmtDate(T, { year: true })}`, h('br'), `صفقة رقم ${num(d ? d.no : 0)}`)),
      h('p', null, h('b', null, 'المشتري: '), l.name, '   ', h('span', { class: 'num ltr' }, fmtPhone(l.phone))),
      h('p', null, h('b', null, 'الوحدة: '), `${codeOf(u)}، ${unitLine(u)}، ${floorText(u)}، ${u.finishing}`),
      h('p', null, h('b', null, 'البايع: '), u.owner.name),
      h('div', { class: 'summ' },
        h('div', null, h('span', null, 'السعر'), money(p.price)), h('div', null, h('span', null, `المقدم ${num(p.downPct)}%`), money(p.down)),
        h('div', null, h('span', null, 'عدد الأقساط'), `${num(p.items.length)} (${FREQ[p.freq]})`), h('div', null, h('span', null, 'قيمة القسط'), money(p.items[0].amt), p.items[p.items.length - 1].amt !== p.items[0].amt ? h('small', { class: 'muted' }, ` (الأخير ${money(p.items[p.items.length - 1].amt)})`) : null)),
      h('table', null,
        h('thead', null, h('tr', null, ['#', 'تاريخ الاستحقاق', 'المبلغ', 'الحالة', 'توقيع الاستلام'].map((x) => h('th', null, x)))),
        h('tbody', null,
          h('tr', null, h('td', null, 'المقدم'), h('td', null, d && d.closedAt ? fmtDate(d.closedAt, { year: true }) : ''), h('td', null, money(p.down)), h('td', { class: 'pmark' }, p.downPaid ? `مدفوع ${fmtDate(p.downPaid.at, { year: true })}` : ''), h('td')),
          p.items.map((x) => h('tr', null, h('td', null, num(x.n)), h('td', null, fmtDate(x.due, { year: true })), h('td', null, money(x.amt)), h('td', { class: 'pmark' }, x.paid ? `مدفوع ${fmtDate(x.paid.at, { year: true })}` : itemState(x, T) === 'overdue' ? 'متأخر' : ''), h('td'))),
          h('tr', { class: 'tot' }, h('td', { colspan: '2' }, 'الإجمالي'), h('td', null, money(scheduleTotal(p))), h('td', { colspan: '2' }, '')))),
      h('p', { class: 'muted', style: { marginTop: '10px' } }, 'القسط اللي ميعاده يوم 29 أو 30 أو 31 بيستحق آخر يوم في الشهر لو الشهر أقصر. نسخة تجريبية، البيانات وهمية.'),
      h('div', { class: 'sig' }, h('div', null, 'توقيع المشتري'), h('div', null, 'توقيع البايع'))));
}

// ------------------------------------------------------------------ screen: rentals
function viewRentals() {
  const T = today();
  const ym = monthKey(T);
  const act = activeRentals().sort((a, b) => a.end.localeCompare(b.end));
  const ms = act.map((c) => ({ c, m: monthState(c), arr: rentArrears(c, T), left: diffDays(T, c.end) }));
  const inside = ms.filter((x) => x.m.inside);
  const ended = D().rentals.filter((c) => c.status === 'ended');
  page('rentals', 'الإيجارات', 'العقود اللي المكتب بيديرها: الإيجار والتحصيل والتجديد',
    [h('button', { type: 'button', class: 'btn btn-primary', onclick: () => newRentalDialog() }, icon(I.plus), 'عقد جديد')],
    h('div', { class: 'stats' },
      stat(I.wallet, `مستحق ${monthName(Number(ym.slice(5)) - 1)}`, money(sum(inside, (x) => x.m.amt)), pl(inside.length, ['عقد', 'عقدين', 'عقود'])),
      stat(I.check, 'اتحصّل', money(sum(inside.filter((x) => x.m.paid), (x) => x.m.amt)), `${pl(inside.filter((x) => x.m.paid).length, ['عقد', 'عقدين', 'عقود'], 'ولا عقد')} دفع`),
      stat(I.alert, 'متأخرات', money(sum(ms, (x) => sum(x.arr, (k) => rentFor(x.c, k)))), pl(ms.filter((x) => x.arr.length).length, ['عقد عليه متأخرات', 'عقدين عليهم متأخرات', 'عقود عليها متأخرات'], 'مفيش متأخرات'), ms.some((x) => x.arr.length) ? 'alert' : ''),
      stat(I.clock, 'بتخلص خلال 60 يوم', num(ms.filter((x) => x.left >= 0 && x.left <= 60).length), 'محتاجة تجديد أو إنهاء')),
    h('section', { class: 'card', 'aria-labelledby': 'rt-h' }, cardHead(I.key, 'العقود الشغالة', 'rt-h'),
      act.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
        h('thead', null, h('tr', null, ['المستأجر', 'الوحدة', 'الإيجار دلوقتي', 'الشهر ده', 'العقد لحد', 'الزيادة', ''].map((x) => h('th', { scope: 'col' }, x)))),
        h('tbody', null, ms.map(({ c, m, arr, left }) => h('tr', null,
          h('td', { class: 't-main', 'data-l': 'المستأجر' }, h('button', { type: 'button', class: 'linkish', 'data-fk': `rt-${c.id}`, onclick: () => rentalDialog(c.id) }, c.tenant), h('div', { class: 'sub' }, phoneLink(c.phone))),
          h('td', { 'data-l': 'الوحدة' }, h('a', { class: 'row-link', href: `#/unit/${c.unit}` }, codeOf(U(c.unit))), h('div', { class: 'sub' }, unitLine(U(c.unit)))),
          h('td', { 'data-l': 'الإيجار دلوقتي', class: 'num' }, money(rentNow(c)), rentNow(c) !== c.rent ? h('div', { class: 'sub' }, `كان ${money(c.rent)}`) : null),
          h('td', { 'data-l': 'الشهر ده' }, !m.inside ? badge('برا مدة العقد', 'neutral') : m.paid ? badge('اتدفع', 'ok') : m.due < T ? badge(`ماتدفعش، كان ${fmtDate(m.due)}`, 'bad') : badge(`ميعاده ${fmtDate(m.due)}`, 'warn'),
            arr.length > (m.inside && !m.paid && m.due <= T ? 1 : 0) ? h('div', { class: 'sub neg' }, `متأخرات ${pl(arr.length, ['شهر', 'شهرين', 'شهور'])}`) : null),
          h('td', { 'data-l': 'العقد لحد' }, fmtDate(c.end, { year: true }), h('div', { class: 'sub' }, left < 0 ? 'خلص' : left <= 60 ? h('span', { class: left <= 30 ? 'neg' : '' }, `فاضل ${pl(left, DAYS_F)}`) : `فاضل ${pl(Math.round(left / 30), ['شهر', 'شهرين', 'شهور'])}`)),
          h('td', { 'data-l': 'الزيادة' }, `${num(c.inc)}% في السنة`),
          h('td', { 'data-l': '' }, h('div', { class: 'row-actions' },
            arr.length || (m.inside && !m.paid) ? h('button', { type: 'button', class: 'btn btn-sm btn-primary', 'data-fk': `rp-${c.id}`, onclick: () => rentPayDialog(c.id) }, 'سجّل دفع') : null,
            h('button', { type: 'button', class: 'btn btn-sm', onclick: () => rentalDialog(c.id) }, 'التفاصيل')))))))) : empty(null, 'مفيش عقود شغالة', 'العقد بيتعمل لوحده لما صفقة إيجار تتقفل، أو ضيفه من "عقد جديد".')),
    ended.length ? h('details', { class: 'card', style: { marginTop: '16px', padding: '14px 18px' } }, h('summary', { style: { cursor: 'pointer', minHeight: '28px', fontWeight: 500 } }, `عقود خلصت (${num(ended.length)})`),
      h('ul', { class: 'list' }, ended.map((c) => h('li', { class: 'tight' }, h('div', { class: 'grow' }, `${c.tenant}، ${codeOf(U(c.unit))}`), h('span', { class: 'mini' }, c.end === c.start ? `اتلغى قبل ما يبدأ (${fmtDate(c.start, { year: true })})` : `خلص ${fmtDate(c.end, { year: true })}`))))) : null);
}
function rentalDialog(id) {
  const c = rentalOf(id);
  if (!c) return;
  const T = today();
  const u = U(c.unit);
  const arr = rentArrears(c, T);
  const left = diffDays(T, c.end);
  const notStarted = c.start > T;
  const months = rentMonths(c, addMonthsIso(T, 1)).slice(-8).reverse();
  const paidMap = new Map(c.pays.map((p) => [p.ym, p]));
  const fInc = field({ label: 'الزيادة السنوية %', type: 'number', value: c.inc, attrs: { min: 0, max: 50, step: 1 } });
  const fDue = field({ label: 'يوم الدفع في الشهر', type: 'number', value: c.dueDay, attrs: { min: 1, max: 31, step: 1 } });
  const fPhone = field({ label: 'موبايل المستأجر', type: 'tel', value: c.phone, attrs: { maxlength: 16 } });
  const body = [
    h('div', { class: 'k-v' }, kv('الوحدة', `${codeOf(u)}، ${unitLine(u)}`), kv('من', fmtDate(c.start, { year: true })), kv('لحد', fmtDate(c.end, { year: true })), kv('الإيجار دلوقتي', money(rentNow(c))), kv('الإيجار في الأول', money(c.rent)), kv('التأمين', money(c.deposit))),
    notStarted ? h('p', { class: 'notice', style: { marginTop: '12px' } }, `العقد بيبدأ ${fmtDate(c.start, { year: true })}. أول إيجار ميعاده ${fmtDate(rentDue(c, monthKey(c.start)) >= c.start ? rentDue(c, monthKey(c.start)) : rentDue(c, monthShift(monthKey(c.start), 1)), { year: true })}.`) : null,
    left >= 0 && left <= 60 ? h('p', { class: 'notice warn', style: { marginTop: '12px' } }, `العقد بيخلص بعد ${pl(left, DAYS_F)}. جدّده سنة كمان أو أنهيه والوحدة ترجع متاحة.`) : null,
    arr.length ? h('p', { class: 'notice bad', style: { marginTop: '12px' } }, `عليه ${pl(arr.length, ['شهر', 'شهرين', 'شهور'])}: ${arr.map(monthLabel).join('، ')}`) : null,
    h('h3', { style: { fontSize: '15px', margin: '14px 0 6px' } }, 'آخر الشهور'),
    h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['الشهر', 'المبلغ', 'الحالة'].map((x) => h('th', { scope: 'col' }, x)))),
      h('tbody', null, months.map((ym) => { const p = paidMap.get(ym); const due = rentDue(c, ym); return h('tr', null, h('td', null, monthLabel(ym)), h('td', { class: 'num' }, money(rentFor(c, ym))), h('td', null, p ? badge(`اتدفع ${fmtDate(p.at)}، ${p.m}`, 'ok') : due < T ? badge('ماتدفعش', 'bad') : badge(`ميعاده ${fmtDate(due)}`, 'warn'))); })))),
    h('div', { class: 'form cols', style: { marginTop: '14px' } }, fInc, fDue, fPhone),
  ];
  const acts = [
    { label: notStarted ? 'الغي العقد' : 'أنهي العقد', kind: 'ghost', close: false, onClick: async () => {
      dlg.close('x');
      const msg = notStarted
        ? `عقد ${c.tenant} لسه مابدأش (بيبدأ ${fmtDate(c.start, { year: true })}). هيتلغي و${codeOf(u)} ترجع متاحة للإيجار.`
        : `عقد ${c.tenant} هيخلص النهارده و${codeOf(u)} ترجع متاحة للإيجار.${arr.length ? ' لسه عليه متأخرات.' : ''}`;
      if (await confirmBox(notStarted ? 'إلغاء العقد' : 'إنهاء العقد', msg, { ok: notStarted ? 'الغي العقد' : 'أنهي العقد', danger: true })) {
        if (!rentalOf(c.id) || c.status !== 'active') return false;
        // A contract that never started ends on its own start day, so the end is never before the start.
        c.status = 'ended'; c.end = endContractDate(c, today());
        const uu = unitOf(c.unit); if (uu) uu.status = 'avail'; syncUnit(uu);
        if (store.save()) toast(notStarted ? 'العقد اتلغى والوحدة رجعت متاحة' : 'العقد خلص والوحدة رجعت متاحة');
      }
      return false;
    } },
    { label: 'جدد سنة', close: false, onClick: async () => {
      dlg.close('x');
      const ne = addDaysIso(addMonthsIso(addDaysIso(c.end, 1), 12), -1);
      if (diffDays(T, ne) > 3 * 366) { toast('العقد متجدد لأكتر من 3 سنين قدام، جدده لما يقرب يخلص', 'warn'); return false; }
      if (await confirmBox('تجديد العقد', `العقد هيمتد لحد ${fmtDate(ne, { year: true })}، والإيجار بيزيد ${num(c.inc)}% كل سنة من أول العقد.`, { ok: 'جدد' })) { c.end = ne; if (store.save()) toast(`اتجدد لحد ${fmtDate(ne, { year: true })}`); }
      return false;
    } },
    { label: 'احفظ', onClick: () => {
      const inc = numOr(fInc.input.value); const dd = numOr(fDue.input.value); const ph = normPhone(fPhone.input.value);
      let bad = null; const chk = (fl, msg) => { setError(fl, msg || ''); if (msg && !bad) bad = fl.input; };
      chk(fInc, Number.isFinite(inc) && inc >= 0 && inc <= 50 ? '' : 'من 0 لـ 50'); chk(fDue, Number.isInteger(dd) && dd >= 1 && dd <= 31 ? '' : 'رقم صحيح من 1 لـ 31'); chk(fPhone, ph ? '' : 'رقم موبايل مصري');
      if (bad) { bad.focus(); return false; }
      c.inc = inc; c.dueDay = dd; c.phone = ph; if (store.save()) toast('اتحفظ'); return true;
    } },
  ];
  if (arr.length || !paidMap.get(monthKey(T))) acts.push({ label: 'سجّل دفع', kind: 'primary', close: false, onClick: () => { dlg.close('x'); setTimeout(() => rentPayDialog(c.id), 0); return false; } });
  const dlg = openDialog({ title: `عقد ${c.tenant}`, size: 'lg', body, actions: acts });
}
function rentPayDialog(id) {
  const c = rentalOf(id);
  if (!c) return;
  const T = today();
  const paid = new Set(c.pays.map((p) => p.ym));
  const open = rentMonths(c, addDaysIso(T, 31)).filter((ym) => !paid.has(ym));
  if (!open.length) { toast('كل الشهور اللي جه ميعادها اتدفعت', 'warn'); return; }
  const fM = sel({ label: 'عن شهر', value: open[0], options: open.map((ym) => [ym, `${monthLabel(ym)}، ${money(rentFor(c, ym))}`]) });
  const minPay = [addDaysIso(c.start, -31), addDaysIso(T, -400)].sort().pop();
  const fDate = withEcho(field({ label: 'اتدفع يوم', type: 'date', value: T, attrs: { max: T, min: minPay } }));
  const fHow = sel({ label: 'طريقة الدفع', value: PAYM[0], options: PAYM });
  openDialog({ title: `دفع إيجار ${c.tenant}`, size: 'sm', body: h('div', { class: 'form' }, fM, fDate, fHow, h('p', { class: 'mini' }, `الإيجار محسوب بالزيادة السنوية ${num(c.inc)}%.`)),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'سجّل', kind: 'primary', onClick: () => {
      const ym = fM.input.value; const dt = fDate.input.value;
      if (!open.includes(ym)) return false;
      if (!isIso(dt) || dt > T || dt < minPay) { setError(fDate, `اختار تاريخ من ${fmtDate(minPay, { year: true })} لحد النهارده`); fDate.input.focus(); return false; }
      c.pays.push({ ym, at: dt, amt: rentFor(c, ym), m: PAYM.includes(fHow.input.value) ? fHow.input.value : PAYM[0] });
      if (store.save()) toast(`اتسجل إيجار ${monthLabel(ym)}`); return true;
    } }] });
}
function newRentalDialog() {
  const T = today();
  const units = D().units.filter((u) => u.deal === 'rent' && u.status === 'avail');
  if (!units.length) { toast('مفيش وحدات إيجار متاحة', 'warn'); return; }
  const fUnit = sel({ label: 'الوحدة', value: units[0].id, options: units.map((u) => [u.id, `${num(u.code)}، ${unitLine(u)}، ${money(u.price)}`]) });
  const fName = field({ label: 'اسم المستأجر', required: true, attrs: { maxlength: 50 } });
  const fPhone = field({ label: 'موبايل المستأجر', type: 'tel', required: true, attrs: { maxlength: 16 } });
  const fStart = withEcho(field({ label: 'بداية العقد', type: 'date', value: T, required: true, attrs: { min: addDaysIso(T, -366), max: addDaysIso(T, 366) } }));
  const fMonths = sel({ label: 'المدة', value: '12', options: [['6', '6 شهور'], ['12', 'سنة'], ['24', 'سنتين'], ['36', '3 سنين']] });
  const fRent = field({ label: 'الإيجار في الشهر', type: 'number', value: units[0].price, required: true, attrs: { min: 500, max: 500000, step: 1 } });
  const fInc = field({ label: 'الزيادة السنوية %', type: 'number', value: 10, attrs: { min: 0, max: 50 } });
  const fDue = field({ label: 'يوم الدفع', type: 'number', value: Math.min(28, Number(T.slice(8))), attrs: { min: 1, max: 31, step: 1 } });
  const fDepo = field({ label: 'التأمين (ج.م)', type: 'number', value: units[0].price, attrs: { min: 0, max: 3000000, step: 1 }, hint: 'عادة شهر أو شهرين إيجار' });
  let depoTouched = false; let dueTouched = false;
  fDepo.input.addEventListener('input', () => { depoTouched = true; });
  fDue.input.addEventListener('input', () => { dueTouched = true; });
  fUnit.input.addEventListener('change', () => { const u = unitOf(fUnit.input.value); if (u) { fRent.input.value = u.price; if (!depoTouched) fDepo.input.value = u.price; } });
  fStart.input.addEventListener('change', () => { if (!dueTouched && isIso(fStart.input.value)) fDue.input.value = String(Math.min(28, Number(fStart.input.value.slice(8)))); });
  const cid = uid('cs'); const consent = h('input', { type: 'checkbox', id: cid }); const cErr = h('small', { class: 'err', 'aria-live': 'polite' });
  openDialog({ title: 'عقد إيجار جديد', size: 'lg', body: h('div', { class: 'form cols' }, fUnit, fName, fPhone, fStart, fMonths, fRent, fInc, fDue, fDepo,
    h('div', { class: 'field wide' }, h('label', { class: 'check', for: cid }, consent, 'المستأجر وافق إن المكتب يحتفظ باسمه ورقمه عشان متابعة العقد بس.'), cErr)),
  actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'ضيف العقد', kind: 'primary', onClick: () => {
    const u = unitOf(fUnit.input.value); const nm = cleanText(fName.input.value).trim(); const ph = normPhone(fPhone.input.value);
    const start = fStart.input.value; const rent = numOr(fRent.input.value); const inc = numOr(fInc.input.value); const dd = numOr(fDue.input.value); const dep = numOr(fDepo.input.value);
    let bad = null; const chk = (fl, msg) => { setError(fl, msg || ''); if (msg && !bad) bad = fl.input; };
    chk(fUnit, u && u.status === 'avail' ? '' : 'اختار وحدة متاحة');
    chk(fName, visibleLen(nm) >= 3 ? '' : 'اكتب الاسم (3 حروف على الأقل)'); chk(fPhone, ph ? '' : 'رقم موبايل مصري');
    chk(fStart, isIso(start) && Math.abs(diffDays(T, start)) <= 366 ? '' : 'تاريخ في حدود سنة');
    chk(fRent, Number.isInteger(rent) && rent >= 500 && rent <= 500000 ? '' : 'رقم صحيح من 500 لـ 500,000 من غير كسور');
    chk(fInc, Number.isFinite(inc) && inc >= 0 && inc <= 50 ? '' : 'من 0 لـ 50'); chk(fDue, Number.isInteger(dd) && dd >= 1 && dd <= 31 ? '' : 'رقم صحيح من 1 لـ 31');
    chk(fDepo, Number.isInteger(dep) && dep >= 0 && dep <= Math.max(0, rent) * 6 ? '' : 'رقم صحيح لحد 6 شهور إيجار، من غير كسور');
    cErr.textContent = consent.checked ? '' : 'لازم موافقة المستأجر'; if (!consent.checked && !bad) bad = consent;
    if (bad) { bad.focus(); return false; }
    const months = [6, 12, 24, 36].includes(Number(fMonths.input.value)) ? Number(fMonths.input.value) : 12;
    D().rentals.push({ id: uid('r'), unit: u.id, deal: null, tenant: nm.slice(0, 50), phone: ph, start, end: addDaysIso(addMonthsIso(start, months), -1), rent, inc, dueDay: dd, deposit: dep, pays: [], status: 'active' });
    u.status = 'closed';
    if (!store.save()) return false;
    toast('اتضاف العقد والوحدة اتعلمت اتأجرت'); return true;
  } }] });
}

// ------------------------------------------------------------------ screen: reports
function viewReports() {
  const T = today();
  const ym = monthKey(T);
  const prevYm = monthShift(ym, -1);
  const months = Array.from({ length: 6 }, (_, i) => monthShift(ym, i - 5));
  const closed = D().deals.filter((d) => d.stage === 'closed' && d.closedAt && monthKey(d.closedAt) >= months[0]);
  const by = (list, a) => sum(list.filter((d) => d.agent === a), (d) => commOf(d).total);
  const nowC = dealsClosedIn(ym); const prevC = dealsClosedIn(prevYm);
  const perAgent = D().agents.map((a) => ({ a, now: by(nowC, a.id), prev: by(prevC, a.id), six: by(closed, a.id) }));
  const top = Math.max(1, ...perAgent.flatMap((x) => [x.now, x.prev]));
  const perMonth = months.map((m) => ({ m, v: sum(dealsClosedIn(m), (d) => commOf(d).total), n: dealsClosedIn(m).length }));
  const topM = Math.max(1, ...perMonth.map((x) => x.v));
  const types = TYPES.map((t) => { const l = closed.filter((d) => U(d.unit).type === t); return { t, sale: l.filter((d) => dealKind(d) === 'sale').length, rent: l.filter((d) => dealKind(d) === 'rent').length, value: sum(l.filter((d) => dealKind(d) === 'sale'), (d) => d.price), comm: sum(l, (d) => commOf(d).total) }; }).filter((x) => x.sale + x.rent);
  const srcs = SOURCES.map((s) => { const ls = D().leads.filter((l) => l.source === s); const won = ls.filter((l) => D().deals.some((d) => d.lead === l.id && d.stage === 'closed')); return { s, n: ls.length, won: won.length, rate: ls.length ? Math.round((won.length / ls.length) * 100) : 0, comm: sum(D().deals.filter((d) => d.stage === 'closed' && won.some((l) => l.id === d.lead)), (d) => commOf(d).total) }; });
  const pairs = closed.map((d) => [iso(new Date(L(d.lead).created || Date.now())), d.closedAt]);
  const avg = avgDays(pairs);
  const avgBy = (k) => avgDays(closed.filter((d) => dealKind(d) === k).map((d) => [iso(new Date(L(d.lead).created || Date.now())), d.closedAt]));
  const agentAvg = D().agents.map((a) => ({ a, v: avgDays(closed.filter((d) => d.agent === a.id).map((d) => [iso(new Date(L(d.lead).created || Date.now())), d.closedAt])), n: closed.filter((d) => d.agent === a.id).length }));
  page('reports', 'التقارير', `آخر 6 شهور: من ${monthLabel(months[0])} لـ ${monthLabel(ym)}`, null,
    h('div', { class: 'stats' },
      stat(I.money, `عمولة ${monthName(Number(ym.slice(5)) - 1)}`, money(sum(nowC, (d) => commOf(d).total)), `${monthName(Number(prevYm.slice(5)) - 1)}: ${money(sum(prevC, (d) => commOf(d).total))}`, 'gold'),
      stat(I.handshake, 'صفقات اتقفلت', num(closed.length), `${num(closed.filter((d) => dealKind(d) === 'sale').length)} بيع، ${num(closed.filter((d) => dealKind(d) === 'rent').length)} إيجار`),
      stat(I.money, 'عمولة 6 شهور', money(sum(closed, (d) => commOf(d).total)), `متوسط ${money(Math.round(sum(closed, (d) => commOf(d).total) / 6))} في الشهر`),
      stat(I.clock, 'من أول تواصل للتقفيل', pl(avg, DAYS_F, '0'), `بيع ${pl(avgBy('sale'), DAYS_F, '0')}، إيجار ${pl(avgBy('rent'), DAYS_F, '0')}`)),
    h('div', { class: 'grid g2', style: { marginBottom: '16px' } },
      h('section', { class: 'card', 'aria-labelledby': 'ra-h' }, cardHead(I.leads, 'عمولة كل سمسار', 'ra-h', h('div', { class: 'legend' }, h('span', null, h('i', { style: { background: 'var(--acc)' } }), monthName(Number(ym.slice(5)) - 1)), h('span', null, h('i', { style: { background: 'rgba(238,240,236,.38)' } }), monthName(Number(prevYm.slice(5)) - 1)))),
        h('div', { class: 'hbars' }, perAgent.map((x) => h('div', { class: 'hbar' }, who(x.a.id),
          h('div', { class: 'tr' }, h('div', { class: 'b', role: 'presentation' }, h('i', { style: { width: `${(x.now / top) * 100}%` } })), h('div', { class: 'b prev', role: 'presentation' }, h('i', { style: { width: `${(x.prev / top) * 100}%` } }))),
          h('span', { class: 'v' }, h('span', { class: 'num' }, money(x.now)), h('div', { class: 'sub num' }, money(x.prev)))))),
        h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('caption', { class: 'sr' }, 'عمولة كل سمسار'), h('thead', null, h('tr', null, ['السمسار', monthName(Number(ym.slice(5)) - 1), monthName(Number(prevYm.slice(5)) - 1), '6 شهور'].map((x) => h('th', { scope: 'col' }, x)))),
          h('tbody', null, perAgent.map((x) => h('tr', null, h('td', null, x.a.name), h('td', { class: 'num' }, money(x.now)), h('td', { class: 'num' }, money(x.prev)), h('td', { class: 'num' }, money(x.six)))))))),
      h('section', { class: 'card chart-card', 'aria-labelledby': 'rm2-h' }, cardHead(I.chart, 'العمولة كل شهر', 'rm2-h'),
        h('div', { class: 'vbars', role: 'img', 'aria-label': perMonth.map((x) => `${monthLabel(x.m)}: ${money(x.v)}`).join('، ') },
          perMonth.map((x) => h('div', { class: ['vbar', x.m === ym && 'hi'] }, h('small', { class: 'num' }, x.v ? shortM(x.v) : '0'), h('i', { style: { height: `${Math.max(x.v ? 3 : 0, (x.v / topM) * 100)}%` } }), h('span', null, monthName(Number(x.m.slice(5)) - 1))))),
        h('p', { class: 'mini', style: { padding: '0 18px 14px' } }, 'العمولة بتتحسب في الشهر اللي الصفقة اتقفلت فيه.'))),
    h('div', { class: 'grid g2', style: { marginBottom: '16px' } },
      h('section', { class: 'card', 'aria-labelledby': 'rt2-h' }, cardHead(I.units, 'الصفقات اللي اتقفلت حسب النوع', 'rt2-h'),
        h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' }, h('thead', null, h('tr', null, ['النوع', 'بيع', 'إيجار', 'قيمة البيع', 'العمولة'].map((x) => h('th', { scope: 'col' }, x)))),
          h('tbody', null, types.map((x) => h('tr', null, h('td', { class: 't-main', 'data-l': 'النوع' }, x.t), h('td', { 'data-l': 'بيع', class: 'num' }, num(x.sale)), h('td', { 'data-l': 'إيجار', class: 'num' }, num(x.rent)), h('td', { 'data-l': 'قيمة البيع', class: 'num' }, x.value ? money(x.value) : ''), h('td', { 'data-l': 'العمولة', class: 'num' }, money(x.comm)))))))),
      h('section', { class: 'card', 'aria-labelledby': 'rs-h' }, cardHead(I.leads, 'العملاء جم منين، وكام واحد قفل', 'rs-h', h('span', { class: 'mini' }, 'من أول ما بدأنا نسجل')),
        h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' }, h('thead', null, h('tr', null, ['المصدر', 'عملاء', 'قفلوا صفقة', 'نسبة', 'العمولة'].map((x) => h('th', { scope: 'col' }, x)))),
          h('tbody', null, srcs.map((x) => h('tr', null, h('td', { class: 't-main', 'data-l': 'المصدر' }, x.s), h('td', { 'data-l': 'عملاء', class: 'num' }, num(x.n)), h('td', { 'data-l': 'قفلوا صفقة', class: 'num' }, num(x.won)),
            h('td', { 'data-l': 'نسبة' }, h('div', { class: 'prog-row' }, h('div', { class: 'progress', style: { minWidth: '60px' }, role: 'presentation' }, h('i', { style: { width: `${x.rate}%` } })), h('span', { class: 'num' }, `${x.rate}%`))),
            h('td', { 'data-l': 'العمولة', class: 'num' }, money(x.comm))))))),
        h('p', { class: 'mini', style: { padding: '10px 18px 14px' } }, 'الجدول ده لكل العملاء المسجلين من أول ما بدأنا نسجل (مش آخر 6 شهور بس)، والصفقات اللي اتقفلت معاهم في أي وقت.'))),
    h('section', { class: 'card', 'aria-labelledby': 'rd-h' }, cardHead(I.clock, 'متوسط الأيام من أول تواصل لحد التقفيل', 'rd-h'),
      h('div', { class: 'grid', style: { gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', padding: '16px 18px', gap: '12px' } },
        h('div', { class: 'glass2', style: { padding: '14px 16px' } }, h('span', { class: 'kick' }, 'كل الصفقات'), h('p', { class: 'big-num num' }, num(avg)), h('span', { class: 'muted' }, 'يوم في المتوسط')),
        agentAvg.map((x) => h('div', { class: 'glass2', style: { padding: '14px 16px' } }, h('span', { class: 'kick' }, x.a.name), h('p', { class: 'money-big num' }, x.n ? pl(x.v, DAYS_F, '0') : 'مفيش'), h('span', { class: 'mini' }, pl(x.n, ['صفقة', 'صفقتين', 'صفقات'], 'ولا صفقة')))))));
}

// ------------------------------------------------------------------ boot
const router = createRouter({
  today: viewToday, units: viewUnits, unit: viewUnit, leads: viewLeads, lead: viewLead, viewings: viewViewings, deals: viewDeals,
  inst: viewInst, plan: viewPlan, print: viewPrint, rentals: viewRentals, reports: viewReports,
}, 'today', { storeKey: STORE_KEY });
function refreshKeepFocus() {
  const a = document.activeElement;
  const key = a && a !== document.body ? { fk: a.getAttribute('data-fk'), name: a.name, value: a.value, radio: a.type === 'radio', inMain: !!(main && main.contains(a)) } : null;
  const y = window.scrollY;
  router.refresh();
  window.scrollTo(0, y);
  if (!key || document.querySelector('dialog.dlg[open]')) return;
  let el = key.fk ? document.querySelector(`[data-fk="${CSS.escape(key.fk)}"]`) : null;
  // A deal card that moved into the first or last column has no button on that side: use the other one, then the card.
  if (!el && key.fk && /^m[bf]-/.test(key.fk)) {
    const id = key.fk.slice(3);
    el = document.querySelector(`[data-fk="${CSS.escape((key.fk[1] === 'b' ? 'mf-' : 'mb-') + id)}"]`) || document.querySelector(`[data-fk="${CSS.escape('dc-' + id)}"]`);
  }
  if (!el && key.radio && key.name) el = document.querySelector(`input[name="${CSS.escape(key.name)}"][value="${CSS.escape(String(key.value))}"]`);
  if (el) el.focus({ preventScroll: true });
  else if (key.inMain && main && document.contains(main)) main.focus({ preventScroll: true });
}
store.onChange(() => { if (document.querySelector('dialog.dlg[open]')) return; refreshKeepFocus(); });
document.addEventListener('close', (e) => {
  if (e.target instanceof HTMLDialogElement && e.target.returnValue !== 'nav') {
    setTimeout(() => { if (!document.querySelector('dialog.dlg[open]')) refreshKeepFocus(); }, 0);
  }
}, true);
window.addEventListener('hashchange', () => { window.scrollTo(0, 0); });
lastNarrow = narrow();
router.start();
if (!store.persistent) toast('المتصفح مش سامح بالحفظ، التعديلات هتفضل لحد ما تقفل الصفحة بس.', 'warn');
// Screenshot mode for the portfolio preview images (?shot=1&y=N): no fixed bars, page scrolled to y.
if (/[?&]shot=1\b/.test(location.search)) {
  document.documentElement.classList.add('shot');
  const y = Number((/[?&]y=(\d{1,5})\b/.exec(location.search) || [])[1] || 0);
  setTimeout(() => { window.scrollTo(0, y); document.title = `H=${document.documentElement.scrollHeight} Y=${Math.round(window.scrollY)}`; }, 600);
}
