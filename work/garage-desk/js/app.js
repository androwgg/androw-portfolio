import {
  $, h, mount, svg, icon, num, money, fmtDate, fmtTime, toDate, iso, addDays, today, daysBetween,
  latinDigits, normPhone, fmtPhone, matches, uid, sum, initials, rng, dayName, plural, createStore, createRouter, toast, openDialog,
  confirmBox, field, setError, badge, empty, seg, demoBanner, barChart, debounce, copyText,
} from './core.js';
import { MARK, LIFT, CAR_TOP, FUEL, KEYS, CONE, TOOLBOX, I } from './art.js';

// ------------------------------------------------------------------ reference data
// All names, phone numbers, plates and records are invented for the demo.
// Lookup tables have no prototype, so a key read from storage such as "__proto__" or "toString" finds nothing.
const STORE_KEY = 'tirs-garage-demo';
const VERSION = 3; // 3: reseeded with ordered, in-hours timelines
const VAT = 0.14;
const OIL_KM = 5000;
const OIL_DAYS = 182;
const HOUR = 3600000;
const MIN = 60000;
const TS_MAX = 4e12; // any stored time past the year 2096 is junk
const table = (o) => Object.freeze(Object.assign(Object.create(null), o));
const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

const STAGES = [
  { k: 'recv', l: 'استلام', s: 'استلام', fwd: 'ابدأ الفحص' },
  { k: 'insp', l: 'فحص', s: 'فحص', fwd: 'اطلب الموافقة' },
  { k: 'wait', l: 'مستني موافقة العميل', s: 'موافقة العميل', fwd: 'ابدأ الشغل' },
  { k: 'work', l: 'شغال', s: 'شغال', fwd: 'خلص وجاهز' },
  { k: 'ready', l: 'جاهز للتسليم', s: 'جاهز', fwd: 'سلّم العربية' },
  { k: 'out', l: 'اتسلمت', s: 'اتسلمت', fwd: '' },
];
const SIDX = table(Object.fromEntries(STAGES.map((s, i) => [s.k, i])));
const STAGE = table(Object.fromEntries(STAGES.map((s) => [s.k, s])));

const SPECS = table({ mech: 'ميكانيكا', elec: 'كهربا وكمبيوتر', brakes: 'عفشة وفرامل', ac: 'تكييف', body: 'سمكرة ودوكو' });
const TECHS = [
  { id: 't1', name: 'سعيد عبد الرحمن', spec: 'mech', color: '#92400e' },
  { id: 't6', name: 'عصام النحاس', spec: 'mech', color: '#475569' },
  { id: 't2', name: 'مينا جرجس', spec: 'elec', color: '#1d4ed8' },
  { id: 't3', name: 'حسن فتحي', spec: 'brakes', color: '#166534' },
  { id: 't4', name: 'كريم الصاوي', spec: 'ac', color: '#155e75' },
  { id: 't5', name: 'رامي شوقي', spec: 'body', color: '#9f1239' },
];
const ACTORS = table({ adv: ['هاني فاروق', 'الاستقبال'], mgr: ['م. وليد الشريف', 'مدير الورشة'] });

const SERVICES = [
  { k: 'oil', l: 'تغيير زيت وفلتر', spec: 'mech', ic: I.drop },
  { k: 'brakes', l: 'فرامل', spec: 'brakes', ic: I.disc },
  { k: 'susp', l: 'عفشة', spec: 'brakes', ic: I.spring },
  { k: 'elec', l: 'كهربا', spec: 'elec', ic: I.elec },
  { k: 'ac', l: 'تكييف', spec: 'ac', ic: I.snow },
  { k: 'cool', l: 'تبريد وردياتير', spec: 'mech', ic: I.temp },
  { k: 'tune', l: 'بوجيهات وفلاتر', spec: 'mech', ic: I.plug },
  { k: 'body', l: 'سمكرة ودوكو', spec: 'body', ic: I.spray },
  { k: 'check', l: 'فحص شامل بالكمبيوتر', spec: 'elec', ic: I.scan },
];
const SVC = table(Object.fromEntries(SERVICES.map((s) => [s.k, s])));

// Typical parts and labor per service, priced for 2026 in EGP. Used for the seed and as quick-add kits.
const KITS = table({
  oil: { p: [['زيت موتور 5W-30 تخليقي (لتر)', 4, 780], ['فلتر زيت', 1, 420]], l: [['تغيير زيت وفلتر', 0.5]] },
  brakes: { p: [['تيل فرامل أمامي (طقم)', 1, 2400], ['زيت فرامل DOT4', 1, 450]], l: [['تغيير تيل أمامي وخرط طنابير', 1.5]] },
  susp: { p: [['مساعد أمامي', 2, 3800], ['كاوتش مقص', 2, 650]], l: [['تغيير مساعدين أمامي', 2.5], ['ترصيص وزوايا', 0.75]] },
  elec: { p: [['بطارية 70 أمبير', 1, 5200]], l: [['كشف كهربا وتغيير بطارية', 0.75]] },
  ac: { p: [['شحن فريون R134a', 1, 1100], ['فلتر تكييف', 1, 380]], l: [['كشف تسريب وشحن تكييف', 1]] },
  cool: { p: [['ترموستات', 1, 950], ['مية ردياتير (جالون)', 2, 280]], l: [['غسيل دورة التبريد وتغيير الترموستات', 1.5]] },
  tune: { p: [['بوجيهات إيريديوم', 4, 520], ['فلتر هوا', 1, 550], ['فلتر بنزين', 1, 450]], l: [['تغيير بوجيهات وفلاتر وتنظيف بوابة', 1.5]] },
  body: { p: [['معجون وبوية ولاكيه (قطعة)', 1, 2600]], l: [['سمكرة ودوكو قطعة واحدة', 4]] },
  check: { p: [], l: [['فحص شامل بالكمبيوتر وتقرير', 1]] },
});
// Hours a job of each kind usually stays in the workshop (working time, drop-off to hand-over).
const STAY_H = table({ oil: 1.75, check: 2, elec: 2.5, ac: 3, brakes: 3, tune: 3, cool: 3.5, susp: 4.5, body: 22 });
const COMPLAINTS = table({
  oil: ['ميعاد تغيير الزيت', 'لمبة الزيت نورت مرة وطفت', 'تغيير زيت وفلتر وبص سريع على العربية'],
  brakes: ['صوت صفير وقت الفرامل', 'الفرامل بتشد ناحية اليمين', 'دواسة الفرامل بقت طويلة'],
  susp: ['خبط في العفشة الأمامية على المطبات', 'رعشة في الدركسيون على سرعة 90', 'صوت طقطقة وقت اللف'],
  elec: ['العربية تقيلة في الدوران الصبح', 'لمبة الشحن منورة', 'الإزاز الكهربا بيفصل'],
  ac: ['التكييف مش بيساقع كويس', 'ريحة وحشة طالعة من التكييف', 'التكييف بيفصل لوحده في الزحمة'],
  cool: ['الحرارة بتعلى في الزحمة', 'فيه نقط مية تحت العربية', 'مروحة الردياتير مش بتشتغل'],
  tune: ['رعشة في المحرك وهو واقف', 'البنزين بيخلص بسرعة عن الأول', 'صيانة الـ 40 ألف كيلو'],
  body: ['خبطة في الرفرف ومحتاجة دوكو', 'خدش طويل في الباب', 'الإكصدام الخلفي اتكسر من ركنة'],
  check: ['فحص شامل قبل السفر', 'فحص قبل البيع', 'لمبة المحرك منورة'],
});

const ZONES = [
  ['bumper_f', 'الإكصدام الأمامي'], ['hood', 'الكبوت'], ['fender_fl', 'الرفرف الأمامي الشمال'], ['fender_fr', 'الرفرف الأمامي اليمين'],
  ['door_fl', 'الباب الأمامي الشمال'], ['door_fr', 'الباب الأمامي اليمين'], ['roof', 'السقف'], ['door_rl', 'الباب الخلفي الشمال'],
  ['door_rr', 'الباب الخلفي اليمين'], ['fender_rl', 'الرفرف الخلفي الشمال'], ['fender_rr', 'الرفرف الخلفي اليمين'], ['trunk', 'الشنطة'], ['bumper_r', 'الإكصدام الخلفي'],
];
const ZONE = table(Object.fromEntries(ZONES));
const DMG = table({ scratch: 'خدش', dent: 'خبطة', crack: 'كسر' });
const FUEL_KEYS = ['E', '1/4', '1/2', '3/4', 'F'];
const FUEL_TXT = ['التانك فاضي تقريبا', 'ربع تانك', 'نص تانك', 'تلات تربع تانك', 'التانك مليان'];

const COLORS = table({
  white: ['أبيض', '#f4f5f6'], black: ['أسود', '#17191c'], silver: ['فضي', '#c3c8cd'], gray: ['رمادي', '#6b7280'],
  red: ['أحمر', '#b91c1c'], blue: ['أزرق', '#1d4ed8'], navy: ['كحلي', '#1e2a4a'], beige: ['بيج', '#d9c7a3'],
  green: ['أخضر', '#2f6b3a'], gold: ['ذهبي', '#b8913a'], brown: ['بني', '#6b4226'],
});
const colorOf = (k) => (has(COLORS, k) ? COLORS[k] : COLORS.white);
const MODELS = [
  ['هيونداي', 'إلنترا', 2008, 2024, 10], ['هيونداي', 'أكسنت', 2008, 2022, 8], ['هيونداي', 'توسان', 2016, 2024, 5],
  ['كيا', 'سيراتو', 2010, 2024, 8], ['كيا', 'سبورتاج', 2012, 2024, 5], ['تويوتا', 'كورولا', 2008, 2024, 7],
  ['نيسان', 'صني', 2010, 2024, 8], ['شيفروليه', 'أوبترا', 2009, 2024, 7], ['شيفروليه', 'أفيو', 2008, 2019, 5],
  ['إم جي', 'ZS', 2019, 2024, 4], ['إم جي', '5', 2020, 2024, 4], ['سكودا', 'أوكتافيا', 2010, 2023, 4],
  ['رينو', 'لوجان', 2010, 2022, 5], ['ميتسوبيشي', 'لانسر', 2008, 2017, 5], ['بيجو', '301', 2013, 2022, 4],
];
const MAKES = [...new Set(MODELS.map((m) => m[0]))];
// Letters that appear on Egyptian private car plates.
const PLATE_LETTERS = ['أ', 'ب', 'ج', 'د', 'ر', 'س', 'ص', 'ط', 'ع', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'ه', 'و', 'ى'];
const PAY = ['كاش', 'فيزا', 'إنستاباي'];

const FIRST_M = ['محمد', 'أحمد', 'محمود', 'مصطفى', 'كريم', 'عمرو', 'شريف', 'طارق', 'هشام', 'مينا', 'بيشوي', 'جورج', 'وائل', 'ياسر', 'إسلام', 'حسام', 'تامر', 'رامز', 'أيمن', 'خالد', 'عادل', 'ماجد'];
const FIRST_F = ['منى', 'نهى', 'دينا', 'ريهام', 'سارة', 'مريم', 'هبة', 'إيمان', 'مارينا', 'ياسمين'];
const LAST = ['عبد العزيز', 'السيد', 'فهمي', 'حنا', 'إبراهيم', 'عادل', 'جرجس', 'منصور', 'الشناوي', 'رمضان', 'نبيل', 'شحاتة', 'لطفي', 'عزت', 'زكي', 'الجمال', 'سليمان', 'يوسف', 'بدوي', 'النجار'];

// ------------------------------------------------------------------ small helpers
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const arDigits = (s) => String(s).replace(/[0-9]/g, (d) => AR_DIGITS[d]); // plates only
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (ms) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const localDT = (ms) => `${iso(new Date(ms))}T${hhmm(ms)}`;
// 'YYYY-MM-DDTHH:MM' to ms, only for a real calendar date and time.
function parseDT(s) {
  const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)$/.exec(typeof s === 'string' ? s : '');
  if (!m) return NaN;
  const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3] && +m[4] < 24 && +m[5] < 60 ? d.getTime() : NaN;
}
const realDay = (s) => Number.isFinite(parseDT(`${s}T12:00`));
function dayWord(d) {
  const n = daysBetween(today(), d);
  if (n === 0) return 'النهارده';
  if (n === 1) return 'بكرة';
  if (n === 2) return 'بعد بكرة';
  if (n === -1) return 'امبارح';
  if (n === -2) return 'أول امبارح';
  return n > 0 && n < 7 ? `يوم ${dayName(d)}` : fmtDate(d);
}
const when = (ms) => `${dayWord(iso(new Date(ms)))} ${fmtTime(hhmm(ms))}`;
// Absolute date and time for paper: "الخميس 18 ديسمبر 2026، 3:30 م".
const absWhen = (ms) => `${fmtDate(iso(new Date(ms)), { day: true, year: true })}، ${fmtTime(hhmm(ms))}`;
const dayStartMs = (off = 0) => { const d = toDate(today()); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + off).getTime(); };
const weekStartMs = () => dayStartMs(-((new Date().getDay() + 1) % 7)); // weeks start on Saturday
const fmtH = (x) => String(Math.round(x * 100) / 100);
const km = (n) => `${num(n)} كم`;
const carName = (c) => `${c.make} ${c.model}`;
const firstName = (name) => String(name).split(' ')[0];
const spacedLetters = (l) => [...l].join(' ');
const plateText = (c) => `${spacedLetters(c.plateL)} ${c.plateN}`;

// Counted nouns. `single` is the wording for exactly one (e.g. 'عربية واحدة'); zero has its own text.
function count(n, [one, two, many], single, zero) {
  const k = Math.abs(Math.round(Number(n) || 0));
  if (k === 0 && zero) return zero;
  if (k === 1 && single) return single;
  return plural(k, [one, two, many]);
}
const nCars = (n, zero) => count(n, ['عربية', 'عربيتين', 'عربيات'], 'عربية واحدة', zero);
// Whole hours take the counted forms; fractions read "2.5 ساعة" like on a workshop invoice.
const nHours = (x) => (Number.isInteger(Math.round(x * 100) / 100) ? count(x, ['ساعة', 'ساعتين', 'ساعات'], 'ساعة واحدة', 'ولا ساعة') : `${fmtH(x)} ساعة`);

// Phone search: "0100 555 1234", "+20 100 555 1234" or the last digits all match the stored 01005551234.
function phoneHit(q, phone) {
  const raw = latinDigits(q).trim();
  if (!/^[+\d][\d\s\-()]*$/.test(raw)) return false;
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('20') && d.length > 10) d = '0' + d.slice(2);
  return d.length >= 3 && String(phone).includes(d);
}

// ------------------------------------------------------------------ working hours
// The workshop opens Saturday to Thursday 9 AM to 9 PM, and Friday after the noon prayer, 1 PM to 8 PM.
const OPEN_H = (day) => (day === 5 ? [13, 20] : [9, 21]);
function shiftOf(ms) {
  const d = new Date(ms); const [o, c] = OPEN_H(d.getDay());
  return { open: new Date(d.getFullYear(), d.getMonth(), d.getDate(), o).getTime(), close: new Date(d.getFullYear(), d.getMonth(), d.getDate(), c).getTime(), o, c };
}
const noonOf = (ms, off = 0) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + off, 12).getTime(); };
// The shift a visitor is looking at: today once the doors opened, otherwise the last one (after midnight, or Friday morning).
function shiftDayMs(now = Date.now()) { return now >= shiftOf(now).open ? noonOf(now) : noonOf(now, -1); }
const shiftDay = () => iso(new Date(shiftDayMs()));
function hoursText(day) { const [o, c] = OPEN_H(day); return `من ${fmtTime(`${pad(o)}:00`)} لـ ${fmtTime(`${pad(c)}:00`)}`; }
// Moves forward or back by an amount of working time, skipping the hours the doors are closed.
function fwdWork(t, ms) {
  let cur = t; let left = ms;
  for (let g = 0; g < 500; g++) {
    const s = shiftOf(cur);
    if (cur < s.open) cur = s.open;
    if (cur >= s.close) { cur = shiftOf(noonOf(cur, 1)).open; continue; }
    if (left <= s.close - cur) return cur + left;
    left -= s.close - cur; cur = shiftOf(noonOf(cur, 1)).open;
  }
  return cur;
}
function backWork(t, ms) {
  let cur = t; let left = ms;
  for (let g = 0; g < 500; g++) {
    const s = shiftOf(cur);
    if (cur > s.close) cur = s.close;
    if (cur <= s.open) { cur = shiftOf(noonOf(cur, -1)).close; continue; }
    if (left <= cur - s.open) return cur - left;
    left -= cur - s.open; cur = shiftOf(noonOf(cur, -1)).close;
  }
  return cur;
}
function workBetween(a, b) {
  let t = 0; let cur = a;
  for (let g = 0; g < 500 && cur < b; g++) {
    const s = shiftOf(cur);
    if (cur < s.open) cur = s.open;
    const end = Math.min(b, s.close);
    if (end > cur) t += end - cur;
    cur = shiftOf(noonOf(cur, 1)).open;
  }
  return t;
}
// A promise time that falls inside working hours of its own day.
function inShift(ms) { const s = shiftOf(ms); return ms >= s.open && ms <= s.close; }

function lateMin(j) {
  if (j.status === 'ready' || j.status === 'out') return 0;
  const t = parseDT(j.promised);
  return Number.isFinite(t) && t < Date.now() ? Math.max(1, Math.round((Date.now() - t) / MIN)) : 0;
}
const isLate = (j) => lateMin(j) > 0;
function lateText(m) {
  if (m < 60) return `متأخر ${count(m, ['دقيقة', 'دقيقتين', 'دقايق'], 'دقيقة')}`;
  const hrs = Math.floor(m / 60);
  if (hrs < 24) return `متأخر ${count(hrs, ['ساعة', 'ساعتين', 'ساعات'], 'ساعة')}`;
  return `متأخر ${count(Math.floor(hrs / 24), ['يوم', 'يومين', 'أيام'], 'يوم')}`;
}

// Money: every line is rounded to the pound first, and the totals add up those rounded lines,
// so the estimate, the invoice, the customer message and the reports always agree.
const lineP = (p) => Math.round(p.qty * p.price);
const lineL = (l) => Math.round(l.hours * l.rate);
function totals(j) {
  const parts = sum(j.parts, lineP);
  const labor = sum(j.labor, lineL);
  const sub = parts + labor;
  const vat = Math.round(sub * VAT);
  return { parts, labor, sub, vat, total: sub + vat };
}

// ------------------------------------------------------------------ seed data
function seed() {
  const r = rng(1907);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const now = Date.now();
  const thisYear = new Date().getFullYear();
  const round10 = (x) => Math.round(x / 10) * 10;
  const ceil15 = (ms) => Math.ceil(ms / (15 * MIN)) * 15 * MIN;
  const floor15 = (ms) => Math.floor(ms / (15 * MIN)) * 15 * MIN;
  const toMin = (ms) => Math.round(ms / MIN) * MIN;
  const ADV = actorLabel('adv'); const MGR = actorLabel('mgr');
  // Everything is placed in working hours relative to the current (or last) shift.
  const SD = shiftDayMs(now);
  const S0 = shiftOf(SD);
  const A = Math.min(now, S0.close - 20 * MIN);
  const promiseAfter = (ms) => { const q = ceil15(ms); return inShift(q) ? q : floor15(ms); };

  const customers = []; const phones = new Set();
  for (let i = 0; i < 78; i++) {
    const female = r() < 0.22;
    let phone;
    do { phone = '0100555' + String(1000 + Math.floor(r() * 8999)); } while (phones.has(phone));
    phones.add(phone);
    customers.push({ id: 'u' + (i + 1), name: `${pick(female ? FIRST_F : FIRST_M)} ${pick(FIRST_M)} ${pick(LAST)}`, phone, created: iso(new Date(noonOf(SD, -100 - Math.floor(r() * 600)))) });
  }

  const totalW = sum(MODELS, (m) => m[4]);
  const pickModel = () => { let x = r() * totalW; for (const m of MODELS) { x -= m[4]; if (x <= 0) return m; } return MODELS[0]; };
  const colorPool = ['white', 'white', 'white', 'silver', 'silver', 'silver', 'black', 'black', 'gray', 'gray', 'red', 'blue', 'navy', 'beige', 'green', 'gold', 'brown'];
  const cars = []; const plates = new Set(); const rate = {};
  const base0 = noonOf(SD, -94);
  for (let i = 0; i < 90; i++) {
    const m = pickModel();
    const year = m[2] + Math.floor(r() * (m[3] - m[2] + 1));
    let plateL; let plateN;
    do {
      const n = r() < 0.55 ? 3 : 2;
      plateL = Array.from({ length: n }, () => pick(PLATE_LETTERS)).join('');
      const len = r() < 0.6 ? 4 : r() < 0.85 ? 3 : 2;
      plateN = String(1 + Math.floor(r() * 9)) + Array.from({ length: len - 1 }, () => Math.floor(r() * 10)).join('');
    } while (plates.has(plateL + plateN));
    plates.add(plateL + plateN);
    const id = 'c' + (i + 1);
    rate[id] = 30 + r() * 50; // km a day: city driving, 11 to 29 thousand km a year
    const age = Math.max(0.5, thisYear + 0.3 - year);
    cars.push({ id, cid: i < 78 ? customers[i].id : customers[Math.floor(r() * 78)].id, make: m[0], model: m[1], year, plateL, plateN, color: pick(colorPool), km: round10(age * 365 * rate[id] * 0.9 + r() * 3000) });
  }
  const km0 = Object.fromEntries(cars.map((c) => [c.id, c.km]));
  const kmAt = (car, ms) => round10(km0[car.id] + (rate[car.id] * Math.max(0, ms - base0)) / (24 * HOUR));

  // Each tech works only on his own specialty; when two share one, the lighter load takes the car.
  const load = {};
  const techFor = (svc) => {
    const cands = TECHS.filter((t) => t.spec === SVC[svc].spec);
    cands.sort((a, b) => (load[a.id] || 0) - (load[b.id] || 0) || (r() < 0.5 ? -1 : 1));
    load[cands[0].id] = (load[cands[0].id] || 0) + 1;
    return cands[0].id;
  };
  const lines = (jid, services, variance) => {
    const parts = []; const labor = [];
    for (const s of services) {
      for (const [name, qty, price] of KITS[s].p) parts.push({ id: `p${jid}x${parts.length + 1}`, name, qty, price: variance ? round10(price * (0.92 + r() * 0.16)) : price });
      for (const [desc, hours] of KITS[s].l) labor.push({ id: `l${jid}x${labor.length + 1}`, desc, hours, rate: 350 });
    }
    return { parts, labor };
  };
  const randomDamage = () => {
    const d = {};
    if (r() < 0.45) { const n = 1 + Math.floor(r() * 2); for (let i = 0; i < n; i++) d[pick(ZONES)[0]] = r() < 0.7 ? 'scratch' : r() < 0.85 ? 'dent' : 'crack'; }
    return d;
  };
  const weighted = ['oil', 'oil', 'oil', 'oil', 'brakes', 'brakes', 'susp', 'susp', 'elec', 'ac', 'ac', 'cool', 'tune', 'tune', 'body', 'check'];

  // The job's log walks through each stage at strictly increasing times between drop-off and `end`.
  // Stage positions are fractions of the working time in between, so nights and Fridays are skipped.
  const BANDS = { insp: [0.03, 0.08], wait: [0.14, 0.24], work: [0.32, 0.42], ready: [0.84, 0.93] };
  const makeLog = (job, upto, end) => {
    const t0 = job.createdAt;
    const W = workBetween(t0, end);
    const at = (f) => toMin(fwdWork(t0, f * W));
    const log = [{ at: t0, by: ADV, text: 'اتفتح الكارت واستلمنا العربية' }];
    const last = SIDX[upto];
    const total = money(totals(job).total);
    // For a job still in the workshop the current stage started somewhere in the last stretch before `end`.
    const open = upto !== 'out';
    let prev = t0;
    for (let i = 1; i <= last; i++) {
      const k = STAGES[i].k;
      let f;
      if (k === 'out') { log.push({ at: end, by: ADV, text: `اتسلمت للعميل واتدفع ${job.paidBy}` }); break; }
      if (open) f = (i - 0.15 - r() * 0.5) / (last + 0.2); // spreads 1..last over (0, 1)
      else { const [a, b] = BANDS[k]; f = a + r() * (b - a); }
      let t = at(f);
      if (t <= prev + 3 * MIN) t = prev + 4 * MIN;
      if (k === 'wait') {
        // The estimate is written a few working minutes before the card moves to waiting.
        const est = Math.max(prev + MIN, toMin(backWork(t, Math.min(3 * MIN, workBetween(prev, t) / 2))));
        log.push({ at: est, by: MGR, text: `اتكتب التقدير: ${total}` });
        if (est >= t) t = est + MIN;
      }
      if (k === 'work') {
        // The customer answers during working hours, somewhere between the estimate and the start of work.
        job.approvedAt = toMin(fwdWork(prev, workBetween(prev, t) * (0.35 + r() * 0.4))); job.approvedBy = ADV;
        if (job.approvedAt <= prev) job.approvedAt = prev + MIN;
        if (job.approvedAt >= t) t = job.approvedAt + 2 * MIN;
        log.push({ at: job.approvedAt, by: ADV, text: `العميل وافق على التقدير (${total})` });
      }
      log.push({ at: t, by: k === 'insp' || k === 'work' || k === 'ready' ? MGR : ADV, text: `اتنقلت لـ ${STAGES[i].l}` });
      prev = t;
    }
    return log;
  };

  const jobs = []; let no = 1000;
  const lastVisit = {}; const lastOil = {};
  const okCar = (c, off, oil) => (lastVisit[c.id] === undefined || off - lastVisit[c.id] >= 30) && (!oil || lastOil[c.id] === undefined || off - lastOil[c.id] >= 100);
  for (let off = -92; off <= -1; off++) {
    const day = noonOf(SD, off);
    const fri = new Date(day).getDay() === 5;
    const n = fri ? (r() < 0.5 ? 1 : 0) : 1 + (r() < 0.45 ? 1 : 0) + (r() < 0.12 ? 1 : 0);
    for (let k = 0; k < n; k++) {
      const main = pick(weighted);
      const pool = cars.filter((c) => okCar(c, off, main === 'oil'));
      if (!pool.length) continue;
      const car = pick(pool);
      const services = main !== 'oil' && okCar(car, off, true) && r() < 0.3 ? [main, 'oil'] : [main];
      const createdAt = toMin(fwdWork(shiftOf(day).open, (0.1 + r() * 2.8) * HOUR));
      const deliveredAt = toMin(fwdWork(createdAt, STAY_H[main] * (0.85 + r() * 0.5) * HOUR));
      if (deliveredAt > A - 30 * MIN) continue; // would still be in the workshop
      lastVisit[car.id] = off;
      if (services.includes('oil')) lastOil[car.id] = off;
      const jid = 'j' + (++no);
      const onTime = r() < 0.9;
      const late = backWork(deliveredAt, (0.5 + r() * 1.5) * HOUR);
      const promised = onTime || floor15(late) < createdAt + HOUR ? promiseAfter(fwdWork(deliveredAt, (0.2 + r() * 1.2) * HOUR)) : floor15(late);
      const { parts, labor } = lines(jid, services, true);
      const j = {
        id: jid, no: 'TR-' + no, carId: car.id, cid: car.cid, status: 'out', complaint: pick(COMPLAINTS[main]), services,
        damage: randomDamage(), fuel: Math.floor(r() * 5), km: kmAt(car, createdAt), promised: localDT(promised),
        tech: techFor(main), createdAt, parts, labor, approvedAt: null, approvedBy: '',
        deliveredAt, paidBy: pick(['كاش', 'كاش', 'كاش', 'فيزا', 'إنستاباي']), notes: [], log: [],
      };
      j.log = makeLog(j, 'out', deliveredAt);
      jobs.push(j);
    }
  }

  // Jobs in the workshop now, spread over the board: [stage, service, working hours since drop-off, promise in working hours (negative = late)].
  const plan = [
    ['recv', 'susp', 0.3, 5], ['recv', 'oil', 0.8, 2], ['recv', 'ac', 1.4, 6],
    ['insp', 'elec', 2, 4], ['insp', 'brakes', 3, 6], ['insp', 'cool', 4.5, 14], ['insp', 'check', 6, 3],
    ['wait', 'susp', 5, -0.6], ['wait', 'tune', 8, 3], ['wait', 'body', 22, 24], ['wait', 'ac', 12, 6],
    ['work', 'brakes', 20, -1.3], ['work', 'elec', 27, 2.5], ['work', 'cool', 10, 5], ['work', 'body', 48, 27],
    ['ready', 'oil', 3, 1], ['ready', 'ac', 7, 2], ['ready', 'tune', 14, 4],
    ['out', 'oil', 4], ['out', 'brakes', 9], ['out', 'elec', 8],
  ];
  // Deliveries of the current shift only once it has run a couple of hours; Friday is a light day.
  // The first hand-over comes about an hour and a half after opening; more fit in as the shift goes on.
  const outRoom = A - 10 * MIN - (S0.open + 1.5 * HOUR);
  const outSlots = A < S0.open + 2 * HOUR ? [] : new Date(SD).getDay() === 5 ? [0.6]
    : outRoom < 1.5 * HOUR ? [0.5] : outRoom < 4 * HOUR ? [0.25, 0.85] : [0.2, 0.55, 0.9];
  const notes = {
    5: 'لقينا تسريب بسيط من خرطوم الردياتير التحتاني.',
    7: 'المقصات الاتنين فيهم لعب، والمساعد الشمال بيسرّب. الصور مع الفني.',
    11: 'الطنابير محتاجة خرط، والتيل الخلفي لسه فيه عمر.',
    12: 'الدينامو بيطلّع 12.4 بس. طلبنا دينامو مجدد من المخزن.',
    14: 'الرفرف اتسمكر ومستني البوية تنشف عشان نرشه لاكيه.',
  };
  const busy = new Set();
  let outN = 0;
  plan.forEach(([status, main, agoH, promiseH], i) => {
    let deliveredAt = null; let createdAt;
    if (status === 'out') {
      if (outN >= outSlots.length) return;
      deliveredAt = toMin(S0.open + 1.5 * HOUR + outSlots[outN++] * (A - 10 * MIN - (S0.open + 1.5 * HOUR)));
      createdAt = toMin(backWork(deliveredAt, agoH * HOUR));
    } else createdAt = toMin(backWork(A, agoH * HOUR));
    // -6: a car on the board may have come in up to five days ago (long body jobs), so its last visit is checked from then.
    const pool = cars.filter((c) => !busy.has(c.id) && okCar(c, -6, main === 'oil'));
    const car = pool[(i * 7 + 3) % pool.length];
    busy.add(car.id);
    const jid = 'jw' + (i + 1);
    const services = main === 'body' ? ['body'] : main !== 'oil' && okCar(car, -6, true) && r() < 0.35 ? [main, 'oil'] : [main];
    const withEst = SIDX[status] >= SIDX.wait || (status === 'insp' && main === 'check');
    const { parts, labor } = withEst ? lines(jid, services, false) : { parts: [], labor: [] };
    const promised = status === 'out' ? promiseAfter(fwdWork(deliveredAt, (0.25 + r() * 0.75) * HOUR))
      : promiseH > 0 ? promiseAfter(fwdWork(A, promiseH * HOUR)) : floor15(backWork(A, -promiseH * HOUR));
    const j = {
      id: jid, no: 'TR-' + (no + 1 + i), carId: car.id, cid: car.cid, status, complaint: pick(COMPLAINTS[main]), services,
      damage: randomDamage(), fuel: Math.floor(r() * 5), km: kmAt(car, createdAt), promised: localDT(promised >= createdAt + HOUR ? promised : promiseAfter(fwdWork(createdAt, HOUR))),
      tech: techFor(main), createdAt, parts, labor, approvedAt: null, approvedBy: '',
      deliveredAt, paidBy: status === 'out' ? pick(PAY) : '', notes: [], log: [],
    };
    j.log = makeLog(j, status, deliveredAt || toMin(A - 5 * MIN));
    if (has(notes, String(i))) {
      const after = j.log[j.log.length - 1].at;
      const end = deliveredAt || A;
      j.notes.push({ id: 'n' + jid, at: toMin(Math.min(end - MIN, after + (end - after) * 0.5)), by: j.tech, text: notes[i] });
    }
    jobs.push(j);
  });
  for (const c of cars) c.km = Math.max(c.km, ...jobs.filter((j) => j.carId === c.id).map((j) => j.km));
  return {
    seedDay: today(),
    settings: { name: 'مركز تِرس لصيانة السيارات', short: 'تِرس', address: 'المنطقة الصناعية، شارع 6، المنيا (عنوان وهمي)', phone: '01005550000', rate: 350, nextNo: no + plan.length + 1 },
    ui: { actor: 'adv' },
    techs: TECHS.map((t) => ({ ...t })), customers, cars, jobs,
  };
}

// ------------------------------------------------------------------ store with strict checks
const okStr = (s, max = 400) => typeof s === 'string' && s.length <= max;
const okNum = (n, a, b) => typeof n === 'number' && Number.isFinite(n) && n >= a && n <= b;
const okTs = (n) => okNum(n, 1e12, TS_MAX);
const okId = (s) => typeof s === 'string' && /^[a-z0-9]{1,24}$/i.test(s);
const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
function validData(d) {
  try {
    if (!d || d.seedDay !== today()) return false;
    const S = d.settings;
    if (!isObj(S) || !okStr(S.name, 60) || !S.name || !okStr(S.address, 120) || !okStr(S.phone, 20) || !okNum(S.rate, 0, 10000) || !okNum(S.nextNo, 1, 9999999)) return false;
    if (!isObj(d.ui) || !has(ACTORS, d.ui.actor)) return false;
    if (!Array.isArray(d.techs) || !d.techs.length || d.techs.length > 30) return false;
    const techIds = new Set();
    for (const t of d.techs) { if (!isObj(t) || !okId(t.id) || !okStr(t.name, 60) || !t.name || !has(SPECS, t.spec) || !/^#[0-9a-f]{6}$/i.test(t.color) || techIds.has(t.id)) return false; techIds.add(t.id); }
    if (!Array.isArray(d.customers) || !Array.isArray(d.cars) || !Array.isArray(d.jobs) || d.customers.length > 5000 || d.cars.length > 5000 || d.jobs.length > 20000) return false;
    const custIds = new Set();
    for (const c of d.customers) { if (!isObj(c) || !okId(c.id) || !okStr(c.name, 80) || !c.name || !/^01[0125]\d{8}$/.test(c.phone) || !/^\d{4}-\d\d-\d\d$/.test(c.created) || !realDay(c.created) || custIds.has(c.id)) return false; custIds.add(c.id); }
    const carIds = new Set();
    for (const c of d.cars) {
      if (!isObj(c) || !okId(c.id) || !custIds.has(c.cid) || !okStr(c.make, 30) || !c.make || !okStr(c.model, 30) || !c.model || !Number.isInteger(c.year) || !okNum(c.year, 1950, 2100)
        || !/^[\u0621-\u064A]{1,3}$/.test(c.plateL) || !/^[1-9]\d{0,3}$/.test(c.plateN) || !has(COLORS, c.color) || !okNum(c.km, 0, 3000000) || carIds.has(c.id)) return false;
      carIds.add(c.id);
    }
    const lineOk = (p) => isObj(p) && okId(p.id) && okStr(p.name, 80) && okNum(p.qty, 0, 999) && okNum(p.price, 0, 1000000);
    const laborOk = (l) => isObj(l) && okId(l.id) && okStr(l.desc, 80) && okNum(l.hours, 0, 500) && okNum(l.rate, 0, 10000);
    const jobIds = new Set();
    for (const j of d.jobs) {
      if (!isObj(j) || !okId(j.id) || jobIds.has(j.id) || !(jobIds.add(j.id), true) || !okStr(j.no, 20) || !carIds.has(j.carId) || !custIds.has(j.cid) || !has(STAGE, j.status) || !techIds.has(j.tech)) return false;
      if (!okStr(j.complaint, 400) || !Array.isArray(j.services) || !j.services.length || j.services.length > 9 || !j.services.every((s) => has(SVC, s))) return false;
      if (!isObj(j.damage) || !Object.entries(j.damage).every(([z, t]) => has(ZONE, z) && has(DMG, t))) return false;
      if (!Number.isInteger(j.fuel) || j.fuel < 0 || j.fuel > 4 || !okNum(j.km, 0, 3000000) || !Number.isFinite(parseDT(j.promised)) || !okTs(j.createdAt)) return false;
      if (!Array.isArray(j.parts) || !Array.isArray(j.labor) || !j.parts.every(lineOk) || !j.labor.every(laborOk) || j.parts.length > 60 || j.labor.length > 60) return false;
      if (!(j.approvedAt === null || okTs(j.approvedAt)) || !okStr(j.approvedBy, 80) || !(j.deliveredAt === null || okTs(j.deliveredAt)) || !okStr(j.paidBy, 20)) return false;
      if ((j.status === 'out') !== !!j.deliveredAt) return false;
      if (j.status === 'out' && !PAY.includes(j.paidBy)) return false;
      if (!Array.isArray(j.notes) || j.notes.length > 60 || !j.notes.every((n) => isObj(n) && okId(n.id) && okTs(n.at) && okStr(n.by, 80) && okStr(n.text, 400))) return false;
      if (!Array.isArray(j.log) || j.log.length > 80 || !j.log.every((l) => isObj(l) && okTs(l.at) && okStr(l.by, 80) && okStr(l.text, 200))) return false;
    }
    return true;
  } catch (e) { return false; }
}

function actorLabel(k) { const a = has(ACTORS, k) ? ACTORS[k] : ACTORS.adv; return `${a[0]} (${a[1]})`; }
const store = createStore(STORE_KEY, VERSION, seed, validData);
const db = () => store.data;
const me = () => actorLabel(db().ui.actor);
const jobById = (id) => db().jobs.find((j) => j.id === id);
const carById = (id) => db().cars.find((c) => c.id === id);
const custById = (id) => db().customers.find((c) => c.id === id);
const techById = (id) => db().techs.find((t) => t.id === id) || db().techs[0];
const specName = (k) => (has(SPECS, k) ? SPECS[k] : '');
const noteAuthor = (by) => { const t = db().techs.find((x) => x.id === by); return t ? `${t.name} (${specName(t.spec)})` : by; };
function addLog(j, text) { j.log.push({ at: Date.now(), by: me(), text: String(text).slice(0, 200) }); if (j.log.length > 80) j.log.splice(0, j.log.length - 80); }

// ------------------------------------------------------------------ shared pieces
function plate(car, size) {
  const letters = car.plateL ? spacedLetters(car.plateL) : '';
  const digits = car.plateN || '';
  const isEmpty = !letters && !digits;
  return h('span', { class: ['plate', size && 'plate-' + size, isEmpty && 'is-empty'], role: 'img', 'aria-label': isEmpty ? 'لوحة لسه متكتبتش' : `لوحة ${letters} ${digits}` },
    h('span', { class: 'plate-band', 'aria-hidden': 'true' }, h('span', null, 'مصر'), h('span', { class: 'en' }, 'EGYPT')),
    h('span', { class: 'plate-body', 'aria-hidden': 'true' },
      h('span', { class: 'plate-l' }, letters || 'حروف'), h('span', { class: 'plate-sep' }), h('span', { class: 'plate-d' }, digits ? arDigits(digits) : 'أرقام')));
}
function techChip(t, big) {
  return h('span', { class: ['tchip', big && 'tchip-lg'], style: { '--tc': t.color }, title: t.name },
    h('span', { 'aria-hidden': 'true' }, initials(t.name)), h('span', { class: 'sr' }, `الفني ${t.name}`));
}
const stageBadge = (k) => h('span', { class: `stb st-${k}` }, STAGE[k].l);
const swatch = (key) => h('span', { class: 'swatch', style: { background: colorOf(key)[1] }, 'aria-hidden': 'true' });
function stat(l, v, s, ic) { return h('div', { class: 'stat' }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), l), h('div', { class: 'v' }, v), h('div', { class: 's' }, s)); }
const nowrap = (s) => h('span', { class: 'nowrap' }, s);

// Top view diagram. In edit mode the panels take clicks (a mouse shortcut for the legend buttons).
function carDiagram(damage, opts = {}) {
  const s = svg(CAR_TOP, 'car-svg' + (opts.edit ? ' is-edit' : ''));
  paintDiagram(s, damage);
  if (opts.edit) {
    for (const p of s.querySelectorAll('[data-z]')) {
      const z = p.dataset.z;
      p.addEventListener('click', () => opts.onToggle(z));
      p.addEventListener('mouseenter', () => opts.onHot && opts.onHot(z, true));
      p.addEventListener('mouseleave', () => opts.onHot && opts.onHot(z, false));
    }
  }
  return s;
}
function paintDiagram(s, damage) {
  for (const el of s.querySelectorAll('[data-z],[data-m]')) {
    const z = el.dataset.z || el.dataset.m;
    el.classList.remove('d-scratch', 'd-dent', 'd-crack');
    if (has(damage, z) && has(DMG, damage[z])) el.classList.add('d-' + damage[z]);
  }
}
function fuelGauge(level, cls = 'fg') { const s = svg(FUEL, cls); setNeedle(s, level); return s; }
function setNeedle(s, level) { s.querySelector('.fg-needle').setAttribute('transform', `rotate(${-90 + level * 45} 90 88)`); }

function damageList(damage) {
  const marked = ZONES.map(([z, l], i) => [z, l, i + 1]).filter(([z]) => has(damage, z));
  if (!marked.length) return h('p', { class: 'muted dnone' }, 'مفيش خدوش أو خبطات متسجلة وقت الاستلام.');
  return h('ul', { class: 'dlist' }, marked.map(([z, l, n]) => h('li', null,
    h('span', { class: `zn z-${damage[z]}` }, num(n)), h('span', null, l, ' ', h('span', { class: 'muted nowrap' }, `· ${DMG[damage[z]]}`)))));
}

// ------------------------------------------------------------------ shell
const NAV = [
  ['board', 'لوحة الشغل', I.board],
  ['intake', 'استلام عربية', I.intake],
  ['customers', 'العملاء والعربيات', I.key],
  ['team', 'الفنيين والإعدادات', I.team],
];
const TABS = [['board', 'اللوحة', I.board], ['intake', 'استلام', I.intake], ['customers', 'العملاء', I.key], ['team', 'الفنيين', I.team]];

const app = $('#app');
const content = h('main', { id: 'main', class: 'content', tabindex: '-1' });
const titleEl = h('span', { class: 'top-title' });
const navLinks = {}; const tabLinks = {};
let lateBadge; let tabBadge; let clockEl; let roleSel; let actorName; let brandFull; let brandShort;

function brand(compact) {
  const name = h('span', null, compact ? shortName() : db().settings.name);
  if (compact) brandShort = name; else brandFull = name;
  return h('a', { class: 'brand', href: '#/board', 'aria-label': compact ? db().settings.name : null },
    h('span', { class: 'brand-mark' }, svg(MARK)),
    h('span', { class: 'brand-name' }, name, compact ? null : h('span', { class: 'brand-sub' }, 'كروت الشغل ومتابعة التصليح')));
}
// Top bar on narrow screens: the first two words of the workshop's name ("مركز تِرس").
const shortName = () => db().settings.name.split(' ').slice(0, 2).join(' ');
function clockText() { return `${fmtDate(today(), { day: true })} · ${fmtTime(hhmm(Date.now()))}`; }

// Built once. Saving settings or switching the role only updates the texts, so keyboard focus stays put.
function buildShell() {
  lateBadge = h('span', { class: 'nav-n', hidden: true });
  tabBadge = h('span', { class: 'tab-n', hidden: true });
  actorName = h('b', null, me());
  const side = h('aside', { class: 'side', 'aria-label': 'القائمة' },
    brand(),
    h('nav', { 'aria-label': 'أقسام النظام' }, h('ul', { class: 'nav' }, NAV.map(([k, l, ic]) => {
      navLinks[k] = h('a', { href: '#/' + k }, icon(ic), l, k === 'board' ? lateBadge : null);
      return h('li', null, navLinks[k]);
    }))),
    h('div', { class: 'side-foot' }, h('span', null, 'شغال دلوقتي باسم'), actorName, h('div', { class: 'ruler', 'aria-hidden': 'true' })));
  clockEl = h('span', { class: 'clock' }, icon(I.clock, 'ic-sm'), h('span', { class: 'tnum' }, clockText()));
  roleSel = h('select', { id: 'role-sel', onchange: () => {
    const v = roleSel.value;
    if (!has(ACTORS, v)) { roleSel.value = db().ui.actor; return; }
    db().ui.actor = v;
    if (saved(`بقيت شغال باسم ${actorLabel(v)}`)) refreshShell(); else roleSel.value = db().ui.actor;
  } }, Object.keys(ACTORS).map((k) => h('option', { value: k, selected: db().ui.actor === k }, `${ACTORS[k][0]} (${ACTORS[k][1]})`)));
  const top = h('header', { class: 'topbar' }, brand(true), titleEl, h('div', { class: 'top-tools' }, clockEl,
    h('div', { class: 'role' }, h('label', { class: 'role-l', for: 'role-sel' }, 'شغال باسم'), roleSel),
    h('a', { class: 'btn btn-primary btn-sm', href: '#/intake' }, icon(I.plus), 'استلام عربية')));
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, TABS.map(([k, l, ic]) => (tabLinks[k] = h('a', { href: '#/' + k }, icon(ic), l, k === 'board' ? tabBadge : null))));
  mount(app, demoBanner(store), h('div', { class: 'shell' }, side, h('div', { class: 'main' }, top, content)), tabbar);
}
function refreshShell() {
  brandFull.textContent = db().settings.name;
  brandShort.textContent = shortName();
  brandShort.closest('a').setAttribute('aria-label', db().settings.name);
  actorName.textContent = me();
  if (roleSel.value !== db().ui.actor) roleSel.value = db().ui.actor;
}

let navKey = 'board';
function setActive(key, title) {
  navKey = key;
  for (const [k, a] of [...Object.entries(navLinks), ...Object.entries(tabLinks)]) {
    if (k === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  titleEl.textContent = title;
  document.title = `${title} | ${db().settings.name} (نسخة تجريبية)`;
  const late = db().jobs.filter(isLate).length;
  for (const b of [lateBadge, tabBadge]) {
    b.hidden = !late;
    mount(b, h('span', { 'aria-hidden': 'true' }, num(late)), h('span', { class: 'sr' }, `، ${late === 1 ? 'عربية واحدة متأخرة' : `${nCars(late)} متأخرين`} عن الميعاد`));
  }
  refreshShell();
}

// Saves, and says so only when the change really reached storage. Returns false when another open tab
// had saved first: the screen then shows that tab's data and the change has to be made again.
function saved(msg, tone = 'ok') {
  const before = store.data;
  const ok = store.save();
  if (ok && msg) toast(msg, tone);
  return ok || store.data === before;
}

// ---- keeping keyboard focus across re-renders
// Controls that survive a redraw carry data-k ("kind|id|action"). After a redraw the element with the same key
// gets focus back; if it is gone, the record's main control (data-kmain) or another of its buttons, then the
// fallbacks listed in the nearest data-kf.
let focusMemo = null;
document.addEventListener('focusin', (e) => {
  if (!content.contains(e.target) || e.target === content) return;
  const el = e.target.closest('[data-k]');
  const fb = e.target.closest('[data-kf]');
  focusMemo = el || fb ? { k: el ? el.dataset.k : '', kf: fb ? fb.dataset.kf : '' } : null;
});
const shown = (el) => el.getClientRects().length > 0 && !el.disabled && !el.closest('details:not([open]) > :not(summary)') && (!el.checkVisibility || el.checkVisibility());
function byKey(k) { return [...content.querySelectorAll('[data-k]')].find((x) => x.dataset.k === k && shown(x)) || null; }
function restoreFocus() {
  if (!focusMemo) return false;
  const { k, kf } = focusMemo;
  let el = k ? byKey(k) : null;
  if (!el && k.includes('|')) {
    const pre = k.slice(0, k.lastIndexOf('|') + 1);
    const same = [...content.querySelectorAll('[data-k]')].filter((x) => x.dataset.k.startsWith(pre) && shown(x));
    el = same.find((x) => x.hasAttribute('data-kmain')) || same.find((x) => x.tagName === 'BUTTON') || same[0] || null;
  }
  if (!el && kf) for (const f of kf.split(' ')) { el = byKey(f); if (el) break; }
  if (!el) return false;
  el.focus({ preventScroll: true });
  return document.activeElement === el;
}
// Point the next restore at a given control (e.g. the next line after one is deleted).
function aimFocus(k, kf = '') { focusMemo = { k, kf }; }
const lostFocus = () => { const ae = document.activeElement; return !ae || ae === document.body || !document.contains(ae); };
// When a dialog closes and the control that opened it was redrawn meanwhile, send focus to its new copy.
document.addEventListener('close', (e) => {
  if (!(e.target instanceof HTMLDialogElement)) return;
  setTimeout(() => {
    if (document.querySelector('dialog[open]')) return;
    if (lostFocus() && !restoreFocus()) content.focus({ preventScroll: true });
  }, 0);
}, true);
// Redraw a part of the page and put focus back where it was.
function redraw(fn) {
  const ae = document.activeElement;
  const had = content.contains(ae) && ae !== content;
  fn();
  if (had && lostFocus() && !restoreFocus()) content.focus({ preventScroll: true });
}
// Enter in a dialog's text field or select presses the dialog's main button.
function enterSubmits(dlg) {
  dlg.el.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing || e.shiftKey) return;
    if (!e.target.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]), select')) return;
    const main = dlg.el.querySelector('.dlg-foot .btn-primary, .dlg-foot .btn-danger');
    if (main) { e.preventDefault(); main.click(); }
  });
  return dlg;
}

let lastRoute = '';
function page(key, title, ...kids) {
  setActive(key, title);
  const y = window.scrollY;
  const route = location.hash;
  const same = route === lastRoute;
  const ae = document.activeElement;
  const hadFocus = same && content.contains(ae) && ae !== content;
  mount(content, ...kids);
  if (!same) {
    lastRoute = route; focusMemo = null;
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

// ------------------------------------------------------------------ moving a job between stages
async function moveJob(j, dir) {
  const to = STAGES[SIDX[j.status] + dir];
  if (!to) return;
  const t = totals(j);
  if (dir > 0) {
    if ((to.k === 'wait' && (!j.parts.length && !j.labor.length)) || (['wait', 'work', 'out'].includes(to.k) && t.total <= 0)) {
      const msg = to.k === 'wait' ? 'لازم تكتب تقدير القطع والمصنعية بمبلغ أكبر من صفر قبل ما تطلب موافقة العميل.'
        : `مينفعش ${to.k === 'out' ? 'تسلّم العربية' : 'تبدأ الشغل'} والتقدير صفر. اكتب القطع والمصنعية الأول.`;
      if (await confirmBox('مفيش تقدير', `${msg} تفتح التقدير وتكتبه؟`, { ok: 'افتح التقدير' })) {
        if (router.current && router.current.name === 'job' && router.current.params[0] === j.id) focusId('eh');
        else router.go('job', j.id);
      }
      return;
    }
    if (to.k === 'work' && !j.approvedAt) {
      const ok = await confirmBox('العميل لسه ماوافقش', `التقدير ${money(t.total)} شامل الضريبة. تسجّل إن العميل وافق وتبدأ الشغل؟`, { ok: 'سجّل الموافقة وابدأ' });
      if (!ok) return;
      j.approvedAt = Date.now(); j.approvedBy = me();
      addLog(j, `العميل وافق على التقدير (${money(t.total)})`);
    }
    if (to.k === 'out') { deliverDialog(j); return; }
  } else {
    if (j.status === 'out') {
      const ok = await confirmBox('ترجّع العربية لجاهز للتسليم؟', 'هيتشال تسجيل التسليم والدفع من الكارت، والعربية هترجع على اللوحة.', { ok: 'رجّعها' });
      if (!ok) return;
      j.deliveredAt = null; j.paidBy = '';
    }
    // Going back before the work starts means the customer has to approve again.
    if (SIDX[to.k] < SIDX.work && j.approvedAt) {
      j.approvedAt = null; j.approvedBy = '';
      addLog(j, 'اتشالت موافقة العميل لأن الكارت رجع قبل مرحلة الشغل');
    }
  }
  j.status = to.k;
  addLog(j, dir > 0 ? `اتنقلت لـ ${to.l}` : `رجعت لـ ${to.l}`);
  saved(`${j.no} ${dir > 0 ? 'اتنقل لـ' : 'رجع لـ'} ${to.l}`);
}

function deliverDialog(j) {
  const t = totals(j); const car = carById(j.carId); const cu = custById(j.cid);
  const fPay = field({ label: 'اتدفع إزاي', name: 'pay', type: 'select', options: PAY, value: 'كاش' });
  const warn = !j.approvedAt ? h('p', { class: 'alert-line' }, icon(I.alert, 'ic-sm'), 'خلي بالك: الكارت ده مفيهوش موافقة متسجلة من العميل على التقدير.') : null;
  enterSubmits(openDialog({
    title: `تسليم ${carName(car)}`, size: 'sm',
    body: h('div', { class: 'form' },
      h('div', { class: 'chosen' }, plate(car, 'xs'), h('div', { class: 'grow' }, h('b', null, cu.name), h('div', { class: 'sub num' }, j.no))),
      h('dl', { class: 'kv' }, h('dt', null, 'المطلوب'), h('dd', null, h('b', { class: 'tnum' }, money(t.total))), h('dt', null, 'منه ضريبة'), h('dd', { class: 'tnum' }, money(t.vat))),
      warn, fPay),
    actions: [{ label: 'رجوع', kind: 'ghost' }, {
      label: 'سلّم واقفل الكارت', kind: 'primary', icon: I.check, onClick: () => {
        const pay = PAY.includes(fPay.input.value) ? fPay.input.value : 'كاش';
        j.status = 'out'; j.deliveredAt = Date.now(); j.paidBy = pay;
        car.km = Math.max(car.km, j.km);
        addLog(j, `اتسلمت للعميل واتدفع ${pay}`);
        saved(`اتسلمت ${carName(car)} واتقفل ${j.no}`);
        return true;
      },
    }],
  }));
}

// ------------------------------------------------------------------ board
let bTech = 'all'; let bQuery = ''; let bCol = 'recv';
const mqPhone = window.matchMedia('(max-width: 719px)');
mqPhone.addEventListener('change', () => { if (router.current && router.current.name === 'board') viewBoard(); });
// Deliveries shown on the board: everything handed over since the current (or last) shift opened.
const shiftOpenMs = () => shiftOf(shiftDayMs()).open;
const shiftWord = () => (shiftDay() === today() ? 'النهارده' : dayWord(shiftDay()));

function jobMatches(j, q) {
  if (!q) return true;
  const car = carById(j.carId); const cu = custById(j.cid);
  return phoneHit(q, cu.phone) || matches(q, j.no, cu.name, cu.phone, carName(car), plateText(car), car.plateL + car.plateN, `${car.plateL} ${car.plateN}`, j.complaint);
}
const byPromise = (a, b) => (lateMin(b) > 0) - (lateMin(a) > 0) || a.promised.localeCompare(b.promised);

function viewBoard() {
  const jobs = db().jobs;
  const open = jobs.filter((j) => j.status !== 'out');
  const since = shiftOpenMs();
  const outToday = jobs.filter((j) => j.status === 'out' && j.deliveredAt >= since);
  const late = open.filter(isLate);
  const waiting = open.filter((j) => j.status === 'wait');
  const ready = open.filter((j) => j.status === 'ready');
  const dueToday = open.filter((j) => j.promised.slice(0, 10) === today()).length;
  const sw = shiftWord();
  const ro = (l, v, s, ic, tone) => h('div', { class: 'ro' }, h('div', { class: 'ro-l' }, icon(ic, 'ic-sm'), l), h('div', { class: ['ro-v', tone && 'is-' + tone] }, v), h('div', { class: 'ro-s' }, s), h('div', { class: 'ruler', 'aria-hidden': 'true' }));
  const readout = h('section', { class: 'readout', 'aria-label': 'ملخص الورشة دلوقتي' },
    ro('في الورشة دلوقتي', num(open.length), dueToday === 0 ? 'مفيش تسليمات متفق عليها النهارده' : dueToday === 1 ? 'منهم عربية واحدة ميعادها النهارده' : `منهم ${nCars(dueToday)} ميعادهم النهارده`, I.car),
    ro('متأخر عن الميعاد', num(late.length), late.length ? 'كلّم أصحابها وحدّث الميعاد' : 'كله ماشي في ميعاده', I.clock, late.length ? 'bad' : 'calm'),
    ro('مستني موافقة', num(waiting.length), waiting.length ? ['تقديرات بـ ', nowrap(money(sum(waiting, (j) => totals(j).total)))] : 'مفيش تقديرات مستنية رد', I.phone),
    ro('جاهزين للتسليم', num(ready.length), ready.length ? 'بلّغ أصحابها ييجوا' : 'مفيش عربيات جاهزة', I.check),
    ro(`اتسلموا ${sw}`, num(outToday.length), outToday.length ? ['اتحصّل ', nowrap(money(sum(outToday, (j) => totals(j).total)))] : 'لسه مفيش تسليمات', I.flag),
    h('div', { class: 'ro-art' }, svg(LIFT)));

  const q = h('input', { type: 'search', value: bQuery, placeholder: 'دوّر باللوحة أو الاسم أو الموبايل', 'aria-label': 'دوّر في اللوحة باللوحة أو الاسم أو الموبايل أو رقم الكارت', autocomplete: 'off', maxlength: 60 });
  q.addEventListener('input', debounce(() => { bQuery = q.value.slice(0, 60); redraw(drawBoard); }, 140));
  const techSeg = seg('btech', [['all', 'كل الفنيين'], ...db().techs.map((t) => [t.id, firstName(t.name)])], bTech, (v) => { bTech = v; redraw(drawBoard); }, 'فلتر حسب الفني');
  const boardWrap = h('div', { class: 'board-wrap' });

  function drawBoard() {
    const keepX = boardWrap.querySelector('.colsw') ? boardWrap.querySelector('.colsw').scrollLeft : null;
    const keep = (j) => (bTech === 'all' || j.tech === bTech) && jobMatches(j, bQuery);
    const cols = STAGES.map((st) => ({ st, list: (st.k === 'out' ? outToday : open.filter((j) => j.status === st.k)).filter(keep).sort(st.k === 'out' ? (a, b) => b.deliveredAt - a.deliveredAt : byPromise) }));
    const phone = mqPhone.matches;
    const parts = [];
    let swEl = null;
    if (phone) {
      if (!has(STAGE, bCol)) bCol = 'recv';
      swEl = h('div', { class: 'colsw' }, seg('bcol', cols.map((c) => [c.st.k, c.st.s, c.list.length]), bCol, (v) => {
        bCol = v; drawBoard();
        const on = boardWrap.querySelector('.colsw input:checked'); if (on) { on.focus({ preventScroll: true }); on.nextSibling.scrollIntoView({ block: 'nearest', inline: 'center' }); }
      }, 'اختار العمود'));
      parts.push(swEl);
    }
    const shownCols = phone ? cols.filter((c) => c.st.k === bCol) : cols;
    parts.push(h('div', { class: 'board' }, shownCols.map(({ st, list }) => h('section', { class: `col st-${st.k}`, 'aria-labelledby': 'col-' + st.k },
      h('div', { class: 'col-h' }, h('h2', { id: 'col-' + st.k }, st.l, h('span', { class: 'sr' }, `، ${nCars(list.length, 'مفيش عربيات')}`)), h('span', { class: 'col-n', 'aria-hidden': 'true' }, num(list.length))),
      st.k === 'out' ? h('p', { class: 'col-sub' }, `${sw} بس`) : null,
      list.length ? h('div', { class: 'col-list' }, list.map(jobCard))
        : h('div', { class: 'col-empty' }, icon(I.part), bQuery || bTech !== 'all' ? 'مفيش نتايج هنا' : st.k === 'out' ? `لسه مفيش عربيات اتسلمت ${sw}` : 'مفيش عربيات هنا دلوقتي')))));
    mount(boardWrap, ...parts);
    if (swEl && keepX !== null) swEl.scrollLeft = keepX;
  }
  drawBoard();

  page('board', 'لوحة الشغل',
    pageHead('لوحة الشغل', 'حرّك الكارت لقدّام أو لورا بالزراير، ودوس على اسم العربية يفتح الكارت كله.',
      [h('a', { class: 'btn btn-primary', href: '#/intake', 'data-k': 'b|intake' }, icon(I.plus), 'استلام عربية')]),
    readout,
    h('div', { class: 'board-tools' }, h('div', { class: 'search' }, icon(I.search), q), techSeg),
    boardWrap);
}

function jobCard(j) {
  const car = carById(j.carId); const cu = custById(j.cid); const t = techById(j.tech);
  const i = SIDX[j.status]; const fwd = STAGES[i + 1]; const back = STAGES[i - 1];
  const lm = lateMin(j);
  const k = `jc|${j.id}|`;
  const meta = j.status === 'out'
    ? h('span', { class: 'jc-time' }, icon(I.check, 'ic-sm'), `اتسلمت ${fmtTime(hhmm(j.deliveredAt))}`)
    : h('span', { class: ['jc-time', lm && 'is-late'] }, icon(lm ? I.alert : I.clock, 'ic-sm'), lm ? lateText(lm) : when(parseDT(j.promised)));
  const acts = [];
  if (back) acts.push(h('button', { class: 'btn mv-b', type: 'button', 'data-k': k + 'back', 'aria-label': `رجّع ${j.no} لـ ${back.l}`, title: `رجّع لـ ${back.l}`, onclick: () => moveJob(j, -1) }, icon(I.back, 'ic-sm')));
  if (fwd) acts.push(h('button', { class: ['btn', 'mv-f', fwd.k === 'out' ? 'btn-primary' : ''], type: 'button', 'data-k': k + 'fwd', 'aria-label': `${STAGE[j.status].fwd}: انقل ${j.no} لـ ${fwd.l}`, onclick: () => moveJob(j, 1) }, h('span', { class: 'ellip' }, STAGE[j.status].fwd), icon(I.next, 'ic-sm')));
  else acts.push(h('a', { class: 'btn mv-f', href: `#/print/${j.id}`, 'data-k': k + 'print' }, icon(I.print, 'ic-sm'), 'الفاتورة'));
  const note = j.status === 'wait' ? h('p', { class: 'jc-note' }, 'التقدير ', h('b', { class: 'tnum' }, money(totals(j).total)))
    : j.status === 'out' ? h('p', { class: 'jc-note is-paid' }, `${j.paidBy} · `, h('b', { class: 'tnum' }, money(totals(j).total))) : null;
  return h('article', { class: ['jc', lm && 'is-late'], dataset: { job: j.id } },
    h('div', { class: 'jc-top' }, plate(car, 'xs'), h('span', { class: 'jc-no num' }, j.no)),
    h('h3', { class: 'sr' }, `${carName(car)} ${car.year}، ${cu.name}`),
    h('a', { class: 'jc-car', href: `#/job/${j.id}`, 'data-k': k + 'car', 'data-kmain': '' }, `${carName(car)} `, h('span', { class: 'yr num' }, car.year)),
    h('p', { class: 'jc-desc' }, h('b', null, firstName(cu.name)), ` · ${j.complaint}`),
    note,
    h('div', { class: 'jc-meta' }, techChip(t), meta),
    h('div', { class: 'jc-acts' }, acts));
}
// ------------------------------------------------------------------ intake (new job card)
let ik = null;
// Default promise: four working hours from now (or from opening time when the doors are still closed).
function defaultPromise() {
  const now = Date.now();
  const s = shiftOf(now);
  const p = Math.ceil(fwdWork(Math.max(now, s.open), 4 * HOUR) / (30 * MIN)) * 30 * MIN;
  return inShift(p) ? p : shiftOf(p).close;
}
// Checks a promise time typed in a form: real date, not past, within two months and within working hours.
// Returns [field, message] for the first problem, or null.
function promiseProblem(dateStr, timeStr, ms, unchanged) {
  const maxDay = iso(addDays(today(), 60));
  if (!dateStr || !realDay(dateStr)) return ['d', 'اختار يوم التسليم'];
  if (!unchanged && dateStr < today()) return ['d', 'اليوم ده فات، اختار النهارده أو يوم جاي'];
  if (dateStr > maxDay) return ['d', 'اختار يوم لحد شهرين قدام'];
  if (!Number.isFinite(ms)) return ['t', 'اختار الساعة'];
  if (!unchanged && ms < Date.now() - 5 * MIN) return ['t', 'الساعة دي فاتت، اختار ميعاد جاي'];
  if (!unchanged && !inShift(ms)) { const day = new Date(ms).getDay(); return ['t', `الورشة يوم ${dayName(dateStr)} شغالة ${hoursText(day)}`]; }
  return null;
}
function freshIntake() {
  const p = defaultPromise();
  return {
    cid: null, carId: null, custNew: false, carNew: false, q: '',
    cust: { name: '', phone: '' },
    car: { make: MAKES[0], makeOther: '', model: '', year: '', plateL: '', plateN: '', color: 'white' },
    km: '', complaint: '', services: [], damage: {}, dmgType: 'scratch', fuel: 2,
    pDate: iso(new Date(p)), pTime: hhmm(p), tech: '', techTouched: false,
  };
}
// Whole non-negative number typed in any digit style, with optional thousands separators; NaN otherwise.
function kmNum(s) { const t = latinDigits(s).replace(/[\s,٬]/g, ''); return /^\d{1,9}$/.test(t) ? Number(t) : NaN; }
function normLetters(s) {
  return String(s || '').replace(/[\s\u0640\u064B-\u0652]/g, '').replace(/[اإآ]/g, 'أ').replace(/ي/g, 'ى').replace(/ة/g, 'ه').slice(0, 6);
}
function suggestTech(services) {
  if (!services.length) return null;
  const score = Object.create(null);
  for (const s of services) score[SVC[s].spec] = (score[SVC[s].spec] || 0) + (s === 'oil' || s === 'check' ? 1 : 2);
  const spec = Object.entries(score).sort((a, b) => b[1] - a[1])[0][0];
  const cands = db().techs.filter((t) => t.spec === spec);
  if (!cands.length) return null;
  const load = (t) => db().jobs.filter((j) => j.tech === t.id && j.status !== 'out').length;
  return cands.sort((a, b) => load(a) - load(b))[0];
}
function openJobFor(carId) { return db().jobs.find((j) => j.carId === carId && j.status !== 'out'); }

function viewIntake(carId) {
  if (carId && (!ik || ik.fromCar !== carId)) {
    const c = carById(carId);
    if (c) { ik = freshIntake(); ik.cid = c.cid; ik.carId = c.id; ik.fromCar = c.id; }
  }
  if (!ik) ik = freshIntake();
  if (ik.cid && !custById(ik.cid)) ik = freshIntake();
  if (ik.carId && !carById(ik.carId)) ik.carId = null;
  if (!ik.tech || !db().techs.some((t) => t.id === ik.tech)) { ik.tech = (suggestTech(ik.services) || db().techs[0]).id; ik.techTouched = false; }
  const F = {}; // field refs for errors
  const cu = ik.cid ? custById(ik.cid) : null;
  const custCars = cu ? db().cars.filter((c) => c.cid === cu.id) : [];
  const useExistingCar = cu && !ik.carNew && custCars.length > 0;
  if (useExistingCar && (!ik.carId || !custCars.some((c) => c.id === ik.carId))) ik.carId = custCars[0].id;
  if (!useExistingCar) ik.carId = null;
  const selCar = ik.carId ? carById(ik.carId) : null;

  // ---- summary aside (updated live)
  const sumPlate = h('div');
  const sumDl = h('dl');
  const refresh = () => {
    const pc = selCar || { plateL: normLetters(ik.car.plateL).slice(0, 3), plateN: latinDigits(ik.car.plateN).replace(/\D/g, '').slice(0, 4) };
    mount(sumPlate, plate(pc, 'lg'));
    const name = cu ? cu.name : ik.custNew ? ik.cust.name.trim() : '';
    const carTxt = selCar ? `${carName(selCar)} ${selCar.year}` : !cu && !ik.custNew ? '' : [ik.car.make === 'other' ? ik.car.makeOther.trim() : ik.car.make, ik.car.model.trim(), ik.car.year].filter(Boolean).join(' ');
    const t = techById(ik.tech);
    const pMs = parseDT(`${ik.pDate}T${ik.pTime}`);
    const dmgN = Object.keys(ik.damage).length;
    const row = (k, v) => [h('dt', null, k), h('dd', null, v || h('span', { class: 'muted' }, 'لسه'))];
    mount(sumDl,
      row('العميل', name), row('العربية', carTxt),
      row('الخدمات', ik.services.length ? count(ik.services.length, ['خدمة', 'خدمتين', 'خدمات'], 'خدمة واحدة') : ''),
      row('الخدوش', dmgN ? `${count(dmgN, ['مكان', 'مكانين', 'أماكن'], 'مكان واحد')} متعلّم عليها` : 'مفيش'),
      row('البنزين', FUEL_TXT[ik.fuel]),
      row('التسليم', Number.isFinite(pMs) ? when(pMs) : ''),
      row('الفني', t ? t.name : ''));
  };

  // ---- 1. customer
  const custBody = h('div', { class: 'form' });
  if (cu) {
    custBody.append(h('div', { class: 'chosen' }, h('span', { class: 'avatar' }, initials(cu.name)),
      h('div', { class: 'grow' }, h('b', null, cu.name), h('div', { class: 'sub' }, h('span', { class: 'num' }, fmtPhone(cu.phone)), ` · عميل من ${fmtDate(cu.created, { year: true })}`)),
      h('button', { class: 'btn btn-ghost btn-sm', type: 'button', id: 'ik-change', onclick: () => { ik.cid = null; ik.carId = null; ik.carNew = false; viewIntake(); focusId('ik-q'); } }, 'غيّر')));
  } else if (ik.custNew) {
    F.name = field({ label: 'اسم العميل', name: 'cname', value: ik.cust.name, required: true, attrs: { maxlength: 80, autocomplete: 'off', 'data-focus': 'ik-name' } });
    F.phone = field({ label: 'الموبايل', name: 'cphone', type: 'tel', value: ik.cust.phone, required: true, hint: '11 رقم بيبدأ بـ 010 أو 011 أو 012 أو 015', attrs: { inputmode: 'tel', maxlength: 16, placeholder: '01xxxxxxxxx', autocomplete: 'off' } });
    F.name.input.addEventListener('input', () => { ik.cust.name = F.name.input.value.slice(0, 80); refresh(); });
    F.phone.input.addEventListener('input', () => { ik.cust.phone = F.phone.input.value.slice(0, 16); });
    custBody.append(h('div', { class: 'form cols' }, F.name, F.phone),
      h('div', null, h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { ik.custNew = false; viewIntake(); focusId('ik-q'); } }, icon(I.search, 'ic-sm'), 'رجوع للبحث عن عميل')));
  } else {
    const qIn = h('input', { type: 'search', id: 'ik-q', value: ik.q, placeholder: 'رقم اللوحة أو الموبايل أو الاسم', autocomplete: 'off', maxlength: 60, 'aria-describedby': 'ik-q-err' });
    const results = h('ul', { class: 'list pick-list', 'aria-label': 'نتايج البحث' });
    F.search = { input: qIn, err: h('small', { class: 'err', id: 'ik-q-err', 'aria-live': 'polite' }) };
    const draw = () => {
      ik.q = qIn.value.slice(0, 60);
      const q = ik.q.trim();
      if (!q) { mount(results, h('li', { class: 'muted' }, 'اكتب جزء من رقم اللوحة (زي ن ص ط أو 4573) أو الموبايل أو الاسم.')); return; }
      const hits = [];
      for (const c of db().customers) {
        const cars = db().cars.filter((x) => x.cid === c.id);
        const carHit = cars.find((x) => matches(q, plateText(x), x.plateL + x.plateN, `${x.plateL} ${x.plateN}`, carName(x)));
        if (carHit || phoneHit(q, c.phone) || matches(q, c.name, c.phone)) hits.push({ c, cars, carHit });
        if (hits.length >= 7) break;
      }
      mount(results, hits.length ? hits.map(({ c, cars, carHit }) => h('li', null,
        h('span', { class: 'avatar' }, initials(c.name)),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, c.name, ' ', h('span', { class: 'sub num' }, fmtPhone(c.phone))),
          cars.length ? h('div', { class: 'plates' }, cars.map((x) => plate(x, 'xs'))) : null),
        h('button', { class: 'btn btn-sm', type: 'button', 'aria-label': `اختار ${c.name}`, onclick: () => { ik.cid = c.id; ik.carId = carHit ? carHit.id : null; ik.carNew = false; viewIntake(); focusId('ik-sec2'); } }, 'اختار')))
        : h('li', { class: 'muted' }, 'مفيش عميل بالبيانات دي. سجّله كعميل جديد.'));
    };
    qIn.addEventListener('input', debounce(draw, 120));
    draw();
    custBody.append(h('div', { class: 'field' }, h('label', { for: 'ik-q' }, 'دوّر على عميل قديم'), h('div', { class: 'search' }, icon(I.search), qIn), F.search.err),
      results,
      h('div', null, h('button', { class: 'btn btn-sm', type: 'button', onclick: () => { ik.custNew = true; ik.carNew = true; viewIntake(); focusId('ik-name'); } }, icon(I.plus, 'ic-sm'), 'عميل جديد')));
  }

  // ---- 2. car
  const carBody = h('div', { class: 'form' });
  if (!cu && !ik.custNew) {
    carBody.append(h('p', { class: 'muted' }, 'اختار العميل الأول، وبعدها اختار عربيته أو سجّل عربية جديدة.'));
  } else {
    if (useExistingCar) {
      const openOther = selCar && openJobFor(selCar.id);
      carBody.append(h('fieldset', null, h('legend', null, 'أنهي عربية؟'),
        h('div', { class: 'cars-pick' }, custCars.map((c) => {
          const id = 'ikc-' + c.id;
          return h('div', { class: 'opt' }, h('input', { type: 'radio', name: 'ikcar', id, value: c.id, checked: c.id === ik.carId, onchange: () => { ik.carId = c.id; viewIntake(); focusId(id); } }),
            h('label', { for: id }, plate(c, 'xs'), h('span', { class: 'grow' }, h('b', { style: { fontWeight: 500 } }, carName(c)), h('span', { class: 'sub', style: { display: 'block' } }, `${c.year} · ${colorOf(c.color)[0]}`)), h('span', { class: 'tick', 'aria-hidden': 'true' }, icon(I.check, 'ic-sm'))));
        }))),
      h('div', null, h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { ik.carNew = true; viewIntake(); focusId('ik-make'); } }, icon(I.plus, 'ic-sm'), 'عربية تانية لنفس العميل')));
      if (openOther) {
        carBody.append(h('p', { class: 'alert-line', role: 'note' }, icon(I.alert, 'ic-sm'), `العربية دي عندها كارت مفتوح (${openOther.no}) في ${STAGE[openOther.status].l}. `,
          h('a', { href: `#/job/${openOther.id}` }, 'افتح الكارت')));
      }
      F.km = field({ label: 'قراية العداد دلوقتي (كم)', name: 'km', value: ik.km, required: true, hint: `آخر قراية عندنا: ${km(selCar.km)}`, dir: 'ltr', attrs: { maxlength: 9, inputmode: 'numeric', autocomplete: 'off' } });
      F.km.input.addEventListener('input', () => { ik.km = F.km.input.value.slice(0, 9); });
      carBody.append(h('div', { class: 'form cols' }, F.km));
    } else {
      const c = ik.car;
      F.make = field({ label: 'الماركة', name: 'make', type: 'select', value: c.make, options: [...MAKES.map((m) => [m, m]), ['other', 'ماركة تانية']], attrs: { 'data-focus': 'ik-make' } });
      F.makeOther = field({ label: 'اسم الماركة', name: 'makeOther', value: c.makeOther, required: true, attrs: { maxlength: 30, autocomplete: 'off' } });
      F.makeOther.hidden = c.make !== 'other';
      const dl = h('datalist', { id: 'ik-models' });
      const fillModels = () => mount(dl, MODELS.filter((m) => m[0] === ik.car.make).map((m) => h('option', { value: m[1] })));
      fillModels();
      F.model = field({ label: 'الموديل', name: 'model', value: c.model, required: true, attrs: { maxlength: 30, list: 'ik-models', autocomplete: 'off', placeholder: 'مثلا إلنترا' } });
      F.year = field({ label: 'سنة الصنع', name: 'year', value: c.year, required: true, dir: 'ltr', attrs: { maxlength: 4, inputmode: 'numeric', placeholder: '2019', autocomplete: 'off' } });
      F.plateL = field({ label: 'حروف اللوحة', name: 'plateL', value: c.plateL, required: true, hint: 'من حرف لـ 3 حروف، زي: ن ص ط', attrs: { maxlength: 7, dir: 'rtl', autocomplete: 'off', inputmode: 'text' } });
      F.plateN = field({ label: 'أرقام اللوحة', name: 'plateN', value: c.plateN, required: true, hint: 'من رقم لـ 4 أرقام', attrs: { maxlength: 4, inputmode: 'numeric', autocomplete: 'off', dir: 'ltr' } });
      F.km = field({ label: 'قراية العداد (كم)', name: 'km', value: ik.km, required: true, dir: 'ltr', attrs: { maxlength: 9, inputmode: 'numeric', autocomplete: 'off' } });
      F.make.input.addEventListener('change', () => { ik.car.make = F.make.input.value; F.makeOther.hidden = ik.car.make !== 'other'; fillModels(); refresh(); });
      F.makeOther.input.addEventListener('input', () => { ik.car.makeOther = F.makeOther.input.value.slice(0, 30); refresh(); });
      F.model.input.addEventListener('input', () => { ik.car.model = F.model.input.value.slice(0, 30); refresh(); });
      F.year.input.addEventListener('input', () => { ik.car.year = F.year.input.value.slice(0, 4); refresh(); });
      F.plateL.input.addEventListener('input', () => { ik.car.plateL = F.plateL.input.value.slice(0, 7); refresh(); });
      F.plateN.input.addEventListener('input', () => { ik.car.plateN = F.plateN.input.value.slice(0, 4); refresh(); });
      F.km.input.addEventListener('input', () => { ik.km = F.km.input.value.slice(0, 9); });
      const colorErr = h('small', { class: 'err', 'aria-live': 'polite' });
      const colors = h('fieldset', { class: 'wide' }, h('legend', null, 'اللون'), h('div', { class: 'sw-grid' }, Object.entries(COLORS).map(([k, [l]]) => {
        const id = 'ikcol-' + k;
        return h('div', { class: 'opt' }, h('input', { type: 'radio', name: 'ikcolor', id, value: k, checked: ik.car.color === k, onchange: () => { ik.car.color = k; } }),
          h('label', { for: id }, swatch(k), l));
      })), colorErr);
      carBody.append(h('div', { class: 'form cols' }, F.make, F.makeOther, F.model, F.year, h('div', { class: 'plate-in' }, F.plateL, F.plateN), F.km, colors), dl);
      if (cu && custCars.length) carBody.append(h('div', null, h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { ik.carNew = false; viewIntake(); } }, 'رجوع لعربيات العميل')));
    }
  }

  // ---- 3. complaint and services
  F.complaint = field({ label: 'شكوى العميل بكلامه', name: 'complaint', type: 'textarea', rows: 3, value: ik.complaint, required: true, wide: true, attrs: { maxlength: 400, placeholder: 'مثلا: صوت خبط في العفشة الأمامية على المطبات' } });
  F.complaint.input.addEventListener('input', () => { ik.complaint = F.complaint.input.value.slice(0, 400); });
  const svcErr = h('small', { class: 'err', id: 'ik-svc-err', 'aria-live': 'polite' });
  const techHint = h('div', { class: 'sugg' });
  const svcBox = h('fieldset', { 'aria-describedby': 'ik-svc-err' }, h('legend', null, 'الخدمات المطلوبة'),
    h('div', { class: 'svc-grid' }, SERVICES.map((s) => {
      const id = 'iks-' + s.k;
      return h('div', { class: 'opt' }, h('input', { type: 'checkbox', id, name: 'svc', value: s.k, checked: ik.services.includes(s.k), onchange: (e) => {
        ik.services = e.target.checked ? [...new Set([...ik.services, s.k])] : ik.services.filter((x) => x !== s.k);
        ik.services = SERVICES.map((x) => x.k).filter((k) => ik.services.includes(k));
        if (!ik.techTouched) { const sg = suggestTech(ik.services); if (sg) { ik.tech = sg.id; if (F.tech) F.tech.input.value = sg.id; } }
        drawTechHint(); refresh();
        if (ik.services.length) svcErr.textContent = '';
      } }), h('label', { for: id }, icon(s.ic), h('span', { class: 'grow' }, s.l), h('span', { class: 'tick', 'aria-hidden': 'true' }, icon(I.check, 'ic-sm'))));
    })), svcErr);

  // ---- 4. condition at drop-off
  const legendBtns = {};
  const dia = carDiagram(ik.damage, {
    edit: true,
    onToggle: (z) => toggleZone(z),
    onHot: (z, on) => legendBtns[z].classList.toggle('is-hot', on),
  });
  function zoneState(z) {
    const b = legendBtns[z]; const t = ik.damage[z];
    b.setAttribute('aria-pressed', t ? 'true' : 'false');
    b.classList.remove('d-scratch', 'd-dent', 'd-crack'); if (t) b.classList.add('d-' + t);
    b.querySelector('.zs').textContent = t ? DMG[t] : 'سليم';
  }
  function toggleZone(z) {
    if (ik.damage[z] === ik.dmgType) delete ik.damage[z]; else ik.damage[z] = ik.dmgType;
    paintDiagram(dia, ik.damage); zoneState(z); refresh();
  }
  const zlist = h('ul', { class: 'zlist', 'aria-label': 'أماكن العربية' }, ZONES.map(([z, l], i) => {
    const b = h('button', { type: 'button', class: 'zbtn', 'aria-pressed': 'false', onclick: () => toggleZone(z),
      onmouseenter: () => dia.querySelector(`[data-z="${z}"]`).classList.add('is-hot'), onmouseleave: () => dia.querySelector(`[data-z="${z}"]`).classList.remove('is-hot'),
      onfocus: () => dia.querySelector(`[data-z="${z}"]`).classList.add('is-hot'), onblur: () => dia.querySelector(`[data-z="${z}"]`).classList.remove('is-hot') },
    h('span', { class: 'zn', 'aria-hidden': 'true' }, num(i + 1)), h('span', null, l), h('span', { class: 'zs' }, 'سليم'));
    legendBtns[z] = b;
    return h('li', null, b);
  }));
  ZONES.forEach(([z]) => zoneState(z));
  const typeSeg = seg('dmgt', Object.entries(DMG), ik.dmgType, (v) => { ik.dmgType = v; }, 'نوع العلامة');
  const fuelSvg = fuelGauge(ik.fuel);
  const fuelTxt = h('span', { class: 'fuel-txt', 'aria-live': 'polite' }, FUEL_TXT[ik.fuel]);
  const fuelSeg = seg('fuel', FUEL_KEYS.map((k, i) => [String(i), k]), String(ik.fuel), (v) => { ik.fuel = Number(v); setNeedle(fuelSvg, ik.fuel); fuelTxt.textContent = FUEL_TXT[ik.fuel]; refresh(); }, 'مستوى البنزين');
  fuelSeg.setAttribute('dir', 'ltr');
  const clearNote = h('span', { class: 'mini-note', 'aria-live': 'polite' });
  const dmgSec = h('div', { class: 'dmg' },
    h('div', { class: 'dmg-art' },
      h('figure', { class: 'dmg-fig' }, dia, h('figcaption', null, 'الرسمة من فوق، والشمال ناحية السواق.'))),
    h('div', { class: 'dmg-side' },
      h('p', { class: 'muted dmg-help' }, 'اختار نوع العلامة، وبعدين دوس على المكان في الرسمة أو في القايمة. الدوسة التانية بتشيل العلامة.'),
      h('div', { class: 'dmg-type' }, h('span', { class: 'lbl' }, 'نوع العلامة'), typeSeg),
      zlist,
      h('div', { class: 'dmg-foot' },
        h('div', { class: 'dmg-legend', 'aria-hidden': 'true' }, Object.entries(DMG).map(([k, l]) => h('span', null, h('i', { class: `dk dk-${k}` }), l))),
        clearNote,
        h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { ik.damage = {}; paintDiagram(dia, ik.damage); ZONES.forEach(([z]) => zoneState(z)); refresh(); clearNote.textContent = 'اتشالت كل العلامات'; setTimeout(() => { clearNote.textContent = ''; }, 3000); } }, 'شيل كل العلامات'))),
    // Fuel sits on its own row under both columns, so neither column is left with an empty tail.
    h('div', { class: 'fuel fuel-row' }, fuelSvg, h('div', { class: 'fuel-ctl' }, h('span', { class: 'lbl' }, 'البنزين وقت الاستلام'), fuelSeg, fuelTxt)));

  // ---- 5. promise and technician
  F.pDate = field({ label: 'يوم التسليم', name: 'pdate', type: 'date', value: ik.pDate, required: true, attrs: { min: today(), max: iso(addDays(today(), 60)) } });
  F.pTime = field({ label: 'الساعة', name: 'ptime', type: 'time', value: ik.pTime, required: true, attrs: { step: 900 } });
  F.tech = field({ label: 'الفني المسؤول', name: 'tech', type: 'select', value: ik.tech, options: db().techs.map((t) => [t.id, `${t.name} (${specName(t.spec)})`]) });
  F.pDate.input.addEventListener('input', () => { ik.pDate = F.pDate.input.value; refresh(); });
  F.pTime.input.addEventListener('input', () => { ik.pTime = F.pTime.input.value; refresh(); });
  F.tech.input.addEventListener('change', () => { ik.tech = F.tech.input.value; ik.techTouched = true; drawTechHint(); refresh(); });
  function drawTechHint() {
    const sg = suggestTech(ik.services);
    if (!sg) { mount(techHint, 'اختار الخدمات وهنقترح الفني المناسب.'); return; }
    const load = db().jobs.filter((j) => j.tech === sg.id && j.status !== 'out').length;
    mount(techHint, techChip(sg), `مقترح حسب الخدمات: ${sg.name} (${specName(sg.spec)})، ${load ? `معاه ${nCars(load)} دلوقتي` : 'مفيش معاه عربيات دلوقتي'}.`,
      ik.tech !== sg.id ? h('button', { class: 'btn btn-sm', type: 'button', onclick: () => { ik.tech = sg.id; F.tech.input.value = sg.id; drawTechHint(); refresh(); } }, 'اختاره') : null);
  }
  drawTechHint();
  // A corrected field drops its error message right away.
  for (const f of Object.values(F)) {
    if (f && f.classList && f.input) { const clr = () => { if (f.classList.contains('has-err')) setError(f, ''); }; f.input.addEventListener('input', clr); f.input.addEventListener('change', clr); }
  }
  if (F.search) F.search.input.addEventListener('input', () => { F.search.err.textContent = ''; F.search.input.removeAttribute('aria-invalid'); });

  // ---- save
  function save() {
    const errs = [];
    const err = (f, msg) => { if (f && f.classList) setError(f, msg); if (msg) errs.push(f); };
    const now = Date.now();
    let custData = null; let carData = null; let kmVal = null;
    if (!cu && !ik.custNew) { F.search.err.textContent = 'اختار العميل من البحث أو دوس «عميل جديد»'; F.search.input.setAttribute('aria-invalid', 'true'); errs.push({ input: F.search.input }); }
    if (ik.custNew) {
      const name = F.name.input.value.trim().replace(/\s+/g, ' ').slice(0, 80);
      const phone = normPhone(F.phone.input.value);
      err(F.name, name.length >= 5 && name.includes(' ') ? '' : 'اكتب اسم العميل (اسمين على الأقل)');
      const dupe = phone && db().customers.find((c) => c.phone === phone);
      err(F.phone, !phone ? 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015' : dupe ? `الرقم ده متسجل باسم ${dupe.name}. دوّر عليه واختاره.` : '');
      custData = { name, phone };
    }
    if (cu || ik.custNew) {
      if (selCar) {
        const v = kmNum(F.km.input.value);
        err(F.km, !Number.isFinite(v) ? 'اكتب قراية العداد بالأرقام' : v < selCar.km ? `العداد أقل من آخر قراية عندنا (${km(selCar.km)})` : v > 1500000 ? 'الرقم ده كبير قوي، راجعه' : '');
        kmVal = Math.round(v);
        const other = openJobFor(selCar.id);
        if (other) errs.push({ input: F.km.input, msg: `العربية دي عندها كارت مفتوح ${other.no}` });
      } else {
        const make = ik.car.make === 'other' ? F.makeOther.input.value.trim().slice(0, 30) : ik.car.make;
        if (ik.car.make === 'other') err(F.makeOther, make.length >= 2 ? '' : 'اكتب اسم الماركة');
        const model = F.model.input.value.trim().slice(0, 30);
        err(F.model, model ? '' : 'اكتب الموديل');
        const yr = kmNum(F.year.input.value);
        const maxY = new Date().getFullYear() + 1;
        err(F.year, Number.isInteger(yr) && yr >= 1980 && yr <= maxY ? '' : `سنة الصنع من 1980 لـ ${maxY}`);
        const L = normLetters(F.plateL.input.value);
        const N = latinDigits(F.plateN.input.value).replace(/\s/g, '');
        err(F.plateL, !/^[\u0621-\u064A]{1,3}$/.test(L) ? 'اكتب من حرف لـ 3 حروف عربي' : [...L].some((x) => !PLATE_LETTERS.includes(x)) ? `الحروف المسموحة في اللوحات: ${PLATE_LETTERS.join(' ')}` : '');
        err(F.plateN, /^[1-9]\d{0,3}$/.test(N) ? '' : 'اكتب من رقم لـ 4 أرقام، ومايبدأش بصفر');
        const dup = db().cars.find((x) => x.plateL === L && x.plateN === N);
        if (dup && !F.plateL.classList.contains('has-err') && !F.plateN.classList.contains('has-err')) err(F.plateN, `اللوحة دي متسجلة لـ ${carName(dup)} بتاعة ${custById(dup.cid).name}`);
        const v = kmNum(F.km.input.value);
        err(F.km, !Number.isFinite(v) ? 'اكتب قراية العداد بالأرقام' : v > 1500000 ? 'الرقم ده كبير قوي، راجعه' : '');
        kmVal = Math.round(v);
        carData = { make, model, year: yr, plateL: L, plateN: N, color: has(COLORS, ik.car.color) ? ik.car.color : 'white' };
      }
    }
    const complaint = F.complaint.input.value.trim().slice(0, 400);
    err(F.complaint, complaint.length >= 3 ? '' : 'اكتب شكوى العميل');
    if (!ik.services.length) { svcErr.textContent = 'اختار خدمة واحدة على الأقل'; errs.push({ input: svcBox.querySelector('input') }); }
    const pMs = parseDT(`${F.pDate.input.value}T${F.pTime.input.value}`);
    const pp = promiseProblem(F.pDate.input.value, F.pTime.input.value, pMs, false);
    err(F.pDate, pp && pp[0] === 'd' ? pp[1] : '');
    err(F.pTime, pp && pp[0] === 't' ? pp[1] : '');
    const tech = db().techs.find((t) => t.id === F.tech.input.value);
    err(F.tech, tech ? '' : 'اختار الفني');

    if (errs.length) {
      const first = errs[0];
      toast(first.msg || 'فيه بيانات ناقصة أو غلط، راجع الخانات المعلّمة بالأحمر', 'warn');
      (first.input || first).focus();
      return;
    }
    let customer = cu;
    if (!customer) { customer = { id: uid('u'), name: custData.name, phone: custData.phone, created: today() }; db().customers.push(customer); }
    let car = selCar;
    if (!car) { car = { id: uid('c'), cid: customer.id, ...carData, km: kmVal }; db().cars.push(car); } else car.km = Math.max(car.km, kmVal);
    const S = db().settings;
    const job = {
      id: uid('j'), no: 'TR-' + S.nextNo, carId: car.id, cid: customer.id, status: 'recv', complaint, services: [...ik.services],
      damage: { ...ik.damage }, fuel: ik.fuel, km: kmVal, promised: localDT(pMs), tech: tech.id, createdAt: now,
      parts: [], labor: [], approvedAt: null, approvedBy: '', deliveredAt: null, paidBy: '', notes: [],
      log: [{ at: now, by: me(), text: 'اتفتح الكارت واستلمنا العربية' }],
    };
    S.nextNo += 1;
    db().jobs.push(job);
    // If another open tab saved first, its data is on screen now and nothing here was kept: stay on the form.
    if (!saved(`اتفتح كارت ${job.no} لـ ${carName(car)}`)) return;
    ik = null;
    router.go('job', job.id);
  }

  const sec = (n, id, title, sub, body) => h('section', { class: 'card', 'aria-labelledby': id },
    h('div', { class: 'sec-h' }, h('span', { class: 'hexn', 'aria-hidden': 'true' }, num(n)), h('div', null, h('h2', { id, tabindex: '-1' }, title), sub ? h('p', null, sub) : null)),
    h('div', { class: 'sec-b' }, body));

  const aside = h('aside', { class: 'card sum', 'aria-label': 'ملخص كارت الاستلام' },
    h('div', { class: 'sum-head' }, h('span', { class: 'kicker' }, `كارت جديد · ${'TR-' + db().settings.nextNo}`), sumPlate, h('div', { class: 'ruler', 'aria-hidden': 'true' })),
    sumDl,
    h('div', { class: 'sum-foot' },
      h('button', { class: 'btn btn-primary btn-lg btn-block', type: 'button', onclick: save }, icon(I.check), 'افتح الكارت'),
      h('button', { class: 'btn btn-ghost btn-block', type: 'button', onclick: async () => { if (await confirmBox('تبدأ من الأول؟', 'هيتمسح كل اللي اتكتب في كارت الاستلام ده.', { ok: 'امسح وابدأ من الأول', danger: true })) { ik = freshIntake(); viewIntake(); } } }, 'ابدأ من الأول')));
  refresh();

  page('intake', 'استلام عربية',
    pageHead('استلام عربية', 'سجّل العميل والعربية والشكوى، وعلّم على الخدوش والبنزين قدام العميل قبل ما المفاتيح تدخل الورشة.', null, 'كارت شغل جديد'),
    h('div', { class: 'intake' },
      h('div', { class: 'intake-main' },
        sec(1, 'ik-sec1', 'العميل', 'عميل قديم ولا جديد؟', custBody),
        sec(2, 'ik-sec2', 'العربية', null, carBody),
        sec(3, 'ik-sec3', 'الشكوى والخدمات', null, h('div', { class: 'form' }, F.complaint, svcBox)),
        sec(4, 'ik-sec4', 'حالة العربية وقت الاستلام', 'الخدوش والخبطات الموجودة قبل ما ندخلها، ومستوى البنزين.', dmgSec),
        sec(5, 'ik-sec5', 'الميعاد والفني', null, h('div', { class: 'form' }, h('div', { class: 'form cols' }, F.pDate, F.pTime, h('div', { class: 'wide' }, F.tech, techHint))))),
      aside));
}
function focusId(id) { const el = document.getElementById(id) || document.querySelector(`[data-focus="${id}"]`); if (el) el.focus(); }

// ------------------------------------------------------------------ job card page
let est = null; // unsaved estimate draft: { jobId, parts, labor, dirty }
function draftFrom(j) {
  return { jobId: j.id, dirty: false, parts: j.parts.map((p) => ({ id: p.id, name: p.name, qty: String(p.qty), price: String(p.price) })), labor: j.labor.map((l) => ({ id: l.id, desc: l.desc, hours: String(l.hours), rate: String(l.rate) })) };
}
// A number typed in any digit style ("١٢٥٠", "1,250", "2.5" or "2٫5"); NaN when empty or not a number.
const nval = (s) => { const t = latinDigits(String(s)).replace(/[\s,٬]/g, '').replace('٫', '.'); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN; };
const draftLine = (kind, ln) => (kind === 'parts' ? Math.round((nval(ln.qty) || 0) * (nval(ln.price) || 0)) : Math.round((nval(ln.hours) || 0) * (nval(ln.rate) || 0)));
function draftTotals(d) {
  const parts = sum(d.parts, (p) => draftLine('parts', p));
  const labor = sum(d.labor, (l) => draftLine('labor', l));
  const sub = parts + labor; const vat = Math.round(sub * VAT);
  return { parts, labor, sub, vat, total: sub + vat };
}

// Message to paste into the workshop phone's chat with the customer. Worded so it reads right to anyone.
function estimateMessage(j) {
  const car = carById(j.carId); const cu = custById(j.cid); const t = totals(j); const S = db().settings;
  const lines = [
    `أهلا يا ${firstName(cu.name)}، مع حضرتك ${S.name}.`,
    `ده تقدير الشغل لعربية حضرتك ${carName(car)} ${car.year} (لوحة ${plateText(car)})، رقم الكارت ${j.no}:`,
    '',
    ...j.parts.map((p) => `- ${p.name}${p.qty !== 1 ? ` × ${fmtH(p.qty)}` : ''}: ${money(lineP(p))}`),
    ...j.labor.map((l) => `- مصنعية ${l.desc}: ${money(lineL(l))}`),
    '',
    `قطع الغيار: ${money(t.parts)}`,
    `المصنعية: ${money(t.labor)}`,
    `ضريبة القيمة المضافة 14%: ${money(t.vat)}`,
    `الإجمالي: ${money(t.total)}`,
    '',
    `ميعاد التسليم المتوقع: ${absWhen(parseDT(j.promised))}.`,
    'للموافقة يكفي رد بكلمة «موافق» على الرسالة دي، وهنبدأ على طول.',
  ];
  return lines.join('\n');
}

function viewJob(id) {
  const j = jobById(id);
  if (!j) return notFound();
  const car = carById(j.carId); const cu = custById(j.cid); const tech = techById(j.tech);
  if (!est || est.jobId !== j.id || !est.dirty) est = draftFrom(j);
  const i = SIDX[j.status]; const fwd = STAGES[i + 1]; const back = STAGES[i - 1];
  const lm = lateMin(j);
  const t = totals(j);
  const readOnly = j.status === 'out';
  const fromWait = i >= SIDX.wait;

  // ---- ticket header
  const stamps = Object.create(null);
  for (const l of j.log) { const m = /^(اتنقلت|رجعت) لـ (.+)$/.exec(l.text); if (m) { const st = STAGES.find((s) => s.l === m[2]); if (st) stamps[st.k] = l.at; } }
  stamps.recv = j.createdAt;
  if (j.deliveredAt) stamps.out = j.deliveredAt;
  const rail = h('ol', { class: 'rail', 'aria-label': 'مراحل الكارت' }, STAGES.map((s, k) => {
    const state = k < i ? 'is-done' : k === i ? 'is-now' : 'is-future';
    return h('li', { class: state, 'aria-current': k === i ? 'step' : null },
      h('span', { class: 'hx', 'aria-hidden': 'true' }, k < i ? icon(I.check, 'ic-sm') : num(k + 1)),
      h('span', { class: 'rl' }, s.s, h('span', { class: 'sr' }, k < i ? ' (خلصت)' : k === i ? ' (المرحلة الحالية)' : '')),
      k <= i && stamps[s.k] ? h('span', { class: 'rt tnum' }, when(stamps[s.k])) : null);
  }));
  const acts = [];
  if (fwd) acts.push(h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'job|fwd', onclick: () => moveJob(j, 1) }, STAGE[j.status].fwd, icon(I.next, 'ic-sm')));
  if (back) acts.push(h('button', { class: 'btn', type: 'button', 'data-k': 'job|back', onclick: () => moveJob(j, -1) }, icon(I.back, 'ic-sm'), `رجّع لـ ${back.s}`));
  acts.push(h('a', { class: 'btn', href: `#/print/${j.id}`, 'data-k': 'job|print' }, icon(I.print, 'ic-sm'), readOnly ? 'الفاتورة' : 'اطبع الكارت'));
  if (!readOnly) acts.push(h('button', { class: 'btn btn-ghost', type: 'button', 'data-k': 'job|edit', onclick: () => editJob(j) }, icon(I.edit, 'ic-sm'), 'عدّل الميعاد والفني'));
  if (!readOnly) acts.push(h('button', { class: 'btn btn-ghost t-del', type: 'button', 'data-k': 'job|del', onclick: () => deleteJob(j) }, icon(I.trash, 'ic-sm'), 'امسح الكارت'));

  const ticket = h('section', { class: 'card ticket', 'aria-labelledby': 'jt', 'data-kf': 'job|fwd job|back job|print' },
    h('div', { class: 'ticket-top' },
      h('span', { class: 'ticket-no num' }, j.no), h('span', { class: 'sep', 'aria-hidden': 'true' }), stageBadge(j.status),
      readOnly ? h('span', { class: 't-promise' }, icon(I.check, 'ic-sm'), `اتسلمت ${when(j.deliveredAt)} · ${j.paidBy}`)
        : h('span', { class: ['t-promise', lm && 'is-late'] }, icon(lm ? I.alert : I.clock, 'ic-sm'), `التسليم ${when(parseDT(j.promised))}`, lm ? ` · ${lateText(lm)}` : '')),
    h('div', { class: 'ticket-body' },
      plate(car, 'lg'),
      h('div', null,
        h('h1', { id: 'jt', tabindex: '-1' }, `${carName(car)} `, h('span', { class: 'yr num' }, car.year)),
        h('p', { class: 'facts' },
          h('span', null, 'العميل: ', h('a', { href: `#/customer/${cu.id}` }, h('b', null, cu.name))),
          h('span', null, 'موبايل: ', h('b', { class: 'num' }, fmtPhone(cu.phone))),
          h('span', null, swatch(car.color), h('b', null, colorOf(car.color)[0])),
          h('span', null, 'العداد: ', h('b', { class: 'tnum' }, km(j.km))),
          h('span', { class: 'fact-tech' }, techChip(tech), h('b', null, tech.name)))),
      h('div', { class: 't-acts' }, acts)),
    rail);

  // ---- estimate builder
  const estCard = h('section', { class: 'card', 'aria-labelledby': 'eh', 'data-kf': 'est|save job|fwd' });
  const totalsBox = h('dl', { class: 'totals' });
  const dirtyTag = h('span', { class: 'dirty', hidden: !est.dirty }, icon(I.alert, 'ic-sm'), 'فيه تعديلات لسه ماتحفظتش');
  const estErr = h('p', { class: 'inline-err', role: 'alert' });
  const estNote = h('p', { class: 'mini-note', 'aria-live': 'polite' });
  function paintTotals() {
    const x = readOnly ? t : draftTotals(est);
    const row = (k, v, cls) => h('div', { class: cls }, h('dt', null, k), h('dd', { class: 'tnum' }, money(v)));
    mount(totalsBox, row('قطع الغيار', x.parts), row('المصنعية', x.labor), row('الإجمالي قبل الضريبة', x.sub), row('ضريبة القيمة المضافة 14%', x.vat), row('الإجمالي', x.total, 'grand'));
    dirtyTag.hidden = !est.dirty;
  }
  function markDirty() {
    est.dirty = true; paintTotals();
    for (const b of estCard.querySelectorAll('.needs-saved')) b.disabled = true;
    for (const n of estCard.querySelectorAll('.saved-note')) n.hidden = false;
  }

  function lineRow(kind, ln, n) {
    const isP = kind === 'parts';
    const total = h('span', { class: 'lt tnum' });
    const paint = () => { total.textContent = money(draftLine(kind, ln)); };
    const inp = (key, cap, attrs) => {
      const el = h('input', { ...attrs, value: ln[key], 'data-f': key, 'data-k': `ln|${ln.id}|${key}` });
      el.addEventListener('input', () => { ln[key] = el.value.slice(0, attrs.maxlength || 12); el.removeAttribute('aria-invalid'); estErr.textContent = ''; paint(); markDirty(); });
      return h('label', { class: 'ecell' }, h('span', { class: 'cap' }, cap, h('span', { class: 'sr' }, `، سطر ${num(n)}`)), el);
    };
    paint();
    const numIn = (dec, max) => ({ type: 'text', inputmode: dec ? 'decimal' : 'numeric', maxlength: max, dir: 'ltr', autocomplete: 'off' });
    const cells = isP
      ? [inp('name', 'اسم القطعة', { type: 'text', maxlength: 80, dir: 'auto', autocomplete: 'off' }), inp('qty', 'الكمية', numIn(true, 6)), inp('price', 'سعر الوحدة', numIn(false, 9))]
      : [inp('desc', 'وصف الشغل', { type: 'text', maxlength: 80, dir: 'auto', autocomplete: 'off' }), inp('hours', 'الساعات', numIn(true, 6)), inp('rate', 'سعر الساعة', numIn(false, 6))];
    return h('div', { class: 'eline', dataset: { id: ln.id } }, cells, total,
      h('button', { class: 'icon-btn', type: 'button', 'data-k': `ln|${ln.id}|del`, 'aria-label': `شيل سطر ${num(n)} من ${isP ? 'قطع الغيار' : 'المصنعية'}`, onclick: () => {
        const list = est[kind]; const at = list.indexOf(ln);
        const next = list[at + 1] || list[at - 1];
        aimFocus(next ? `ln|${next.id}|del` : `est|add|${kind}`, `est|add|${kind}`);
        est[kind] = list.filter((x) => x !== ln); markDirty(); redraw(drawEst);
      } }, icon(I.trash)));
  }
  function addLine(kind, vals) {
    const ln = kind === 'parts' ? { id: uid('p'), name: '', qty: '1', price: '', ...vals } : { id: uid('l'), desc: '', hours: '1', rate: String(db().settings.rate), ...vals };
    est[kind].push(ln); markDirty(); return ln;
  }
  const norm = (s) => String(s).trim().replace(/\s+/g, ' ');
  // Kit lines that are not in the draft yet, so pressing a kit twice never doubles a line.
  const kitMissing = (s) => ({
    p: KITS[s].p.filter(([name]) => !est.parts.some((x) => norm(x.name) === name)),
    l: KITS[s].l.filter(([desc]) => !est.labor.some((x) => norm(x.desc) === desc)),
  });
  function drawEst() {
    let body;
    if (readOnly) {
      const tbl = (title, rows, heads, cells) => h('div', { class: 'est-block' }, h('h3', null, title),
        rows.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
          h('thead', null, h('tr', null, heads.map((x, k) => h('th', { scope: 'col', class: k ? 't-end' : null }, x)))),
          h('tbody', null, rows.map((r) => h('tr', null, cells(r).map((c, k) => h('td', { class: [k ? 't-end' : 't-main'], 'data-l': heads[k] }, c)))))))
          : h('p', { class: 'est-empty' }, 'مفيش.'));
      body = [
        tbl('قطع الغيار', j.parts, ['القطعة', 'الكمية', 'سعر الوحدة', 'الإجمالي'], (p) => [p.name, h('span', { class: 'tnum' }, fmtH(p.qty)), h('span', { class: 'tnum' }, money(p.price)), h('b', { class: 'tnum' }, money(lineP(p)))]),
        tbl('المصنعية', j.labor, ['الشغل', 'الساعات', 'سعر الساعة', 'الإجمالي'], (l) => [l.desc, h('span', { class: 'tnum' }, fmtH(l.hours)), h('span', { class: 'tnum' }, money(l.rate)), h('b', { class: 'tnum' }, money(lineL(l)))]),
      ];
    } else {
      const kitSvcs = j.services.filter((s) => KITS[s].p.length || KITS[s].l.length);
      const kits = kitSvcs.length ? h('div', { class: 'kits', 'data-kf': 'est|save' }, h('span', null, 'إضافات سريعة حسب الخدمات:'), kitSvcs.map((s) => {
        const miss = kitMissing(s);
        const done = !miss.p.length && !miss.l.length;
        return h('button', { class: ['btn', 'btn-sm', done && 'is-added'], type: 'button', disabled: done, 'data-k': `kit|${s}`, 'aria-label': done ? `سطور ${SVC[s].l} موجودة في التقدير` : `زوّد سطور ${SVC[s].l}`, onclick: () => {
          const m = kitMissing(s);
          for (const [name, qty, price] of m.p) addLine('parts', { name, qty: String(qty), price: String(price) });
          for (const [desc, hours] of m.l) addLine('labor', { desc, hours: String(hours) });
          const firstNew = m.p.length ? est.parts.find((x) => norm(x.name) === m.p[0][0]) : m.l.length ? est.labor.find((x) => norm(x.desc) === m.l[0][0]) : null;
          aimFocus(firstNew ? `ln|${firstNew.id}|${m.p.length ? 'price' : 'hours'}` : 'est|save', 'est|save');
          redraw(drawEst);
          estNote.textContent = `اتضافت سطور ${SVC[s].l}. راجع الأسعار واحفظ.`;
        } }, icon(done ? I.check : I.plus, 'ic-sm'), SVC[s].l);
      })) : null;
      const block = (kind, title, ic, heads, addLabel) => h('div', { class: 'est-block' },
        h('h3', null, icon(ic, 'ic-sm'), title),
        est[kind].length ? h('div', { class: 'est-lines' }, h('div', { class: 'ehead', 'aria-hidden': 'true' }, heads.map((x) => h('span', null, x))), est[kind].map((ln, k) => lineRow(kind, ln, k + 1)))
          : h('p', { class: 'est-empty' }, kind === 'parts' ? 'لسه مفيش قطع غيار.' : 'لسه مفيش مصنعية.'),
        h('div', { class: 'est-add' }, h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `est|add|${kind}`, onclick: () => { const ln = addLine(kind); drawEst(); const el = estCard.querySelector(`[data-id="${ln.id}"] input`); if (el) el.focus(); } }, icon(I.plus, 'ic-sm'), addLabel)));
      body = [kits,
        block('parts', 'قطع الغيار', I.part, ['القطعة', 'الكمية', 'سعر الوحدة (ج.م)', 'الإجمالي', ''], 'زوّد قطعة'),
        block('labor', 'المصنعية', I.hours, ['الشغل', 'الساعات', 'سعر الساعة (ج.م)', 'الإجمالي', ''], 'زوّد مصنعية')];
    }
    mount(estCard,
      h('div', { class: 'card-head' }, h('h2', { id: 'eh', tabindex: '-1' }, icon(I.part), readOnly ? 'الفاتورة' : 'التقدير: قطع ومصنعية'), readOnly ? null : dirtyTag),
      h('div', { class: 'card-pad' }, body, totalsBox,
        readOnly ? null : h('div', { class: 'est-bar' },
          h('button', { class: 'btn btn-dark', type: 'button', 'data-k': 'est|save', onclick: saveEst }, icon(I.check), 'احفظ التقدير'),
          est.dirty ? h('button', { class: 'btn btn-ghost', type: 'button', 'data-k': 'est|undo', onclick: () => { est = draftFrom(j); aimFocus('est|save'); redraw(drawEst); estNote.textContent = 'رجعنا للتقدير المحفوظ.'; } }, 'الغي التعديلات') : null,
          estNote, estErr),
        approvalBox()));
    paintTotals();
  }
  async function saveEst() {
    const bad = [];
    const parts = []; const labor = [];
    estErr.textContent = ''; estNote.textContent = '';
    for (const p of est.parts) {
      const name = p.name.trim().replace(/\s+/g, ' ').slice(0, 80); const qty = nval(p.qty); const price = nval(p.price);
      if (!name && !p.price.trim()) continue; // empty row
      const row = estCard.querySelector(`[data-id="${p.id}"]`);
      if (name.length < 2) bad.push(row.querySelector('[data-f=name]'));
      if (!(qty >= 0.25 && qty <= 999)) bad.push(row.querySelector('[data-f=qty]'));
      if (!(price >= 0 && price <= 1000000)) bad.push(row.querySelector('[data-f=price]'));
      parts.push({ id: okId(p.id) ? p.id : uid('p'), name, qty: Math.round(qty * 100) / 100, price: Math.round(price) });
    }
    for (const l of est.labor) {
      const desc = l.desc.trim().replace(/\s+/g, ' ').slice(0, 80); const hours = nval(l.hours); const rate = nval(l.rate);
      if (!desc && !l.hours.trim()) continue;
      const row = estCard.querySelector(`[data-id="${l.id}"]`);
      if (desc.length < 2) bad.push(row.querySelector('[data-f=desc]'));
      if (!(hours >= 0.25 && hours <= 200)) bad.push(row.querySelector('[data-f=hours]'));
      if (!(rate >= 0 && rate <= 10000)) bad.push(row.querySelector('[data-f=rate]'));
      labor.push({ id: okId(l.id) ? l.id : uid('l'), desc, hours: Math.round(hours * 100) / 100, rate: Math.round(rate) });
    }
    if (bad.length) {
      bad.forEach((el) => el.setAttribute('aria-invalid', 'true'));
      estErr.textContent = 'راجع الخانات المعلّمة: الاسم حرفين على الأقل، الكمية والساعات من 0.25، والسعر رقم مكتوب (حتى لو صفر).';
      bad[0].focus();
      return;
    }
    if (parts.length > 60 || labor.length > 60) { estErr.textContent = 'أقصى عدد 60 سطر في كل جزء.'; return; }
    const after = totals({ parts, labor }).total;
    if (fromWait && ((!parts.length && !labor.length) || after <= 0)) {
      estErr.textContent = `الكارت في مرحلة «${STAGE[j.status].s}»، فلازم يفضل في التقدير سطر واحد على الأقل بمبلغ أكبر من صفر.`;
      return;
    }
    const before = totals(j).total;
    const changed = after !== before;
    // Mid-work or ready: a new amount needs the customer's word again, so the card goes back to waiting.
    const backToWait = changed && (j.status === 'work' || j.status === 'ready');
    if (backToWait && !await confirmBox('التقدير اتغير', `المبلغ هيبقى ${money(after)} بدل ${money(before)}. الكارت هيرجع لـ «مستني موافقة العميل» لحد ما العميل يوافق على المبلغ الجديد.`, { ok: 'احفظ وارجع للموافقة' })) return;
    if (jobById(j.id) !== j) return; // the data changed in another tab meanwhile
    j.parts = parts; j.labor = labor;
    addLog(j, `اتحفظ التقدير: ${money(after)}`);
    let msg = 'اتحفظ التقدير';
    if (j.approvedAt && changed) {
      j.approvedAt = null; j.approvedBy = '';
      addLog(j, 'التقدير اتغير بعد موافقة العميل، محتاج موافقة جديدة');
      msg = 'اتحفظ التقدير، وموافقة العميل اتشالت لأن المبلغ اتغير';
    }
    if (backToWait) { j.status = 'wait'; addLog(j, `رجعت لـ ${STAGE.wait.l}`); msg = 'اتحفظ التقدير والكارت رجع لمستني موافقة العميل'; }
    est = draftFrom(j);
    aimFocus('est|save', 'est|copy job|fwd');
    saved(msg, msg === 'اتحفظ التقدير' ? 'ok' : 'warn');
  }
  function approvalBox() {
    if (readOnly) {
      return h('div', { class: ['approve', j.approvedAt ? 'is-ok' : 'is-none'] },
        h('p', null, j.approvedAt ? `العميل وافق ${when(j.approvedAt)}، سجّلها ${j.approvedBy}.` : 'مفيش موافقة متسجلة على الكارت ده.'),
        h('p', null, `اتسلمت ${when(j.deliveredAt)} واتدفع ${j.paidBy}.`));
    }
    if (!j.parts.length && !j.labor.length) return h('div', { class: 'approve' }, h('p', { class: 'muted' }, 'اكتب التقدير واحفظه، وبعدها تقدر تنسخ رسالة للعميل وتسجّل موافقته.'));
    if (j.approvedAt) {
      return h('div', { class: 'approve is-ok' }, h('p', null, h('b', null, 'العميل وافق '), `${when(j.approvedAt)} على ${money(t.total)}. سجّلها ${j.approvedBy}.`),
        h('div', { class: 'row' }, h('button', { class: 'btn btn-sm btn-ghost', type: 'button', 'data-k': 'est|unapprove', onclick: async () => {
          const working = SIDX[j.status] >= SIDX.work;
          if (!await confirmBox('تشيل موافقة العميل؟', working ? `الكارت هيرجع من «${STAGE[j.status].s}» لـ «مستني موافقة العميل» لحد ما العميل يوافق تاني.` : 'الكارت هيفضل مستني موافقة جديدة على التقدير.', { ok: 'شيل الموافقة', danger: true })) return;
          if (jobById(j.id) !== j) return;
          j.approvedAt = null; j.approvedBy = ''; addLog(j, 'اتشالت موافقة العميل');
          if (working) { j.status = 'wait'; addLog(j, `رجعت لـ ${STAGE.wait.l}`); }
          aimFocus('est|approve', 'est|copy job|fwd');
          saved(working ? 'اتشالت الموافقة والكارت رجع لمستني موافقة العميل' : 'اتشالت الموافقة');
        } }, 'شيل الموافقة')));
    }
    const msg = estimateMessage(j);
    const copyNote = h('span', { class: 'mini-note', 'aria-live': 'polite' });
    return h('div', { class: 'approve is-wait' },
      h('p', null, h('b', null, 'مستنيين رد العميل '), `على تقدير ${money(t.total)}. ابعت الرسالة من موبايل الورشة، ولما العميل يوافق سجّل الموافقة هنا.`),
      h('p', { class: 'mini-note saved-note', hidden: !est.dirty }, 'احفظ التعديلات الأول عشان الرسالة والموافقة يبقوا على الأرقام الجديدة.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-sm needs-saved', type: 'button', 'data-k': 'est|copy', disabled: est.dirty, onclick: async () => { const ok = await copyText(msg); copyNote.textContent = ok ? 'اتنسخت رسالة التقدير، الصقها في رسالة للعميل.' : 'المتصفح مش سامح بالنسخ، انسخ النص من «شوف نص الرسالة».'; } }, icon(I.copy, 'ic-sm'), 'انسخ رسالة التقدير'),
        h('button', { class: 'btn btn-sm btn-primary needs-saved', type: 'button', 'data-k': 'est|approve', disabled: est.dirty || t.total <= 0, onclick: () => {
          j.approvedAt = Date.now(); j.approvedBy = me(); addLog(j, `العميل وافق على التقدير (${money(t.total)})`);
          aimFocus(j.status === 'wait' ? 'job|fwd' : 'est|unapprove', 'est|unapprove job|fwd');
          saved(j.status === 'wait' ? 'اتسجلت الموافقة. الخطوة الجاية «ابدأ الشغل».' : 'اتسجلت موافقة العميل');
        } }, icon(I.check, 'ic-sm'), 'العميل وافق'),
        copyNote),
      h('details', null, h('summary', { 'data-k': 'est|msg' }, 'شوف نص الرسالة'), h('div', { class: 'msg', dir: 'rtl' }, msg)));
  }
  drawEst();

  // ---- notes
  const noteText = field({ label: 'اكتب ملاحظة', name: 'note', type: 'textarea', rows: 2, attrs: { maxlength: 400, placeholder: 'مثلا: القطعة مش موجودة في المخزن وهتيجي بكرة', 'data-k': 'note|text' } });
  const authorSel = field({ label: 'كاتبها', name: 'by', type: 'select', value: j.tech, options: [...db().techs.map((x) => [x.id, `${x.name} (${specName(x.spec)})`]), [db().ui.actor, me()]] });
  const sortedNotes = [...j.notes].sort((a, b) => b.at - a.at);
  const notesCard = h('section', { class: 'card', 'aria-labelledby': 'nh' },
    h('div', { class: 'card-head' }, h('h2', { id: 'nh', tabindex: '-1', 'data-k': 'notes|head' }, icon(I.note), 'ملاحظات الفنيين'), h('span', { class: 'muted' }, count(j.notes.length, ['ملاحظة', 'ملاحظتين', 'ملاحظات'], 'ملاحظة واحدة', 'مفيش ملاحظات'))),
    j.notes.length ? h('ul', { class: 'notes' }, sortedNotes.map((n, idx) => h('li', { class: 'note' },
      h('div', { class: 'note-h' }, h('b', null, noteAuthor(n.by)), h('span', { class: 'tnum' }, when(n.at)),
        readOnly ? null : h('button', { class: 'icon-btn', type: 'button', 'data-k': `note|${n.id}|del`, 'aria-label': `امسح ملاحظة ${noteAuthor(n.by)}، ${when(n.at)}`, onclick: async () => {
          if (!await confirmBox('تمسح الملاحظة؟', n.text.slice(0, 120), { ok: 'امسحها', danger: true })) return;
          if (jobById(j.id) !== j) return;
          const next = sortedNotes[idx + 1] || sortedNotes[idx - 1];
          aimFocus(next ? `note|${next.id}|del` : 'note|text', 'note|text notes|head');
          j.notes = j.notes.filter((x) => x !== n); saved('اتمسحت الملاحظة');
        } }, icon(I.trash, 'ic-sm'))),
      h('p', null, n.text)))) : h('p', { class: 'card-pad muted' }, 'مفيش ملاحظات لسه.'),
    readOnly ? null : h('form', { class: 'card-pad form note-form', novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const text = noteText.input.value.trim().slice(0, 400);
      const by = authorSel.input.value;
      if (text.length < 2) { setError(noteText, 'اكتب الملاحظة الأول'); noteText.input.focus(); return; }
      setError(noteText, '');
      const byLabel = db().techs.some((x) => x.id === by) ? by : me();
      j.notes.push({ id: uid('n'), at: Date.now(), by: byLabel, text });
      if (j.notes.length > 60) j.notes.shift();
      aimFocus('note|text');
      saved('اتضافت الملاحظة');
    } }, h('div', { class: 'form cols' }, h('div', { class: 'wide' }, noteText), authorSel,
      h('div', { class: 'note-go' }, h('button', { class: 'btn', type: 'submit', 'data-k': 'note|add' }, icon(I.plus, 'ic-sm'), 'زوّد الملاحظة')))));

  // ---- intake info and timeline (side)
  const info = h('section', { class: 'card', 'aria-labelledby': 'ih' },
    h('div', { class: 'card-head' }, h('h2', { id: 'ih' }, icon(I.intake), 'وقت الاستلام'), h('span', { class: 'muted tnum' }, when(j.createdAt))),
    h('div', { class: 'intake-info' },
      h('dl', { class: 'kv' }, h('dt', null, 'الشكوى'), h('dd', null, j.complaint), h('dt', null, 'العداد'), h('dd', { class: 'tnum' }, km(j.km))),
      h('div', { class: 'chips', role: 'list', 'aria-label': 'الخدمات المطلوبة' }, j.services.map((s) => h('span', { class: 'chip', role: 'listitem' }, icon(SVC[s].ic, 'ic-sm'), SVC[s].l))),
      h('div', { class: 'fuel-ro' }, fuelGauge(j.fuel), h('div', null, h('div', { class: 'sub' }, 'البنزين'), h('b', { class: 'w5' }, FUEL_TXT[j.fuel]))),
      h('div', { class: 'dmg-ro' }, carDiagram(j.damage), damageList(j.damage))));
  const tl = h('section', { class: 'card', 'aria-labelledby': 'th' },
    h('div', { class: 'card-head' }, h('h2', { id: 'th' }, icon(I.clock), 'سجل الكارت')),
    h('ol', { class: 'tl' }, [...j.log].sort((a, b) => b.at - a.at).map((l) => h('li', null, h('span', null, l.text), h('span', { class: 'w' }, `${l.by} · `, h('span', { class: 'tnum' }, when(l.at)))))));

  page('board', `كارت ${j.no}`,
    h('div', { class: 'toolbar no-print' }, h('a', { class: 'btn btn-ghost btn-sm', href: '#/board' }, icon(I.back, 'ic-sm'), 'لوحة الشغل')),
    ticket,
    h('div', { class: 'grid g-side job-grid' },
      h('div', { class: 'grid stack' }, estCard, notesCard),
      h('div', { class: 'grid stack' }, info, tl)));
}

function editJob(j) {
  const [d, tm] = j.promised.split('T');
  const fD = field({ label: 'يوم التسليم', name: 'd', type: 'date', value: d, required: true, attrs: { min: today(), max: iso(addDays(today(), 60)) } });
  const fT = field({ label: 'الساعة', name: 't', type: 'time', value: tm, required: true, attrs: { step: 900 } });
  const fTech = field({ label: 'الفني المسؤول', name: 'tech', type: 'select', value: j.tech, wide: true, options: db().techs.map((t) => [t.id, `${t.name} (${specName(t.spec)})`]) });
  const fC = field({ label: 'الشكوى', name: 'c', type: 'textarea', rows: 2, value: j.complaint, wide: true, attrs: { maxlength: 400 } });
  enterSubmits(openDialog({
    title: `تعديل ${j.no}`, body: h('form', { class: 'form cols', novalidate: true, onsubmit: (e) => e.preventDefault() }, fD, fT, fTech, fC),
    actions: [{ label: 'رجوع', kind: 'ghost' }, {
      label: 'احفظ', kind: 'primary', icon: I.check, onClick: () => {
        const ms = parseDT(`${fD.input.value}T${fT.input.value}`);
        const newP = Number.isFinite(ms) ? localDT(ms) : '';
        const pp = promiseProblem(fD.input.value, fT.input.value, ms, newP === j.promised);
        setError(fD, pp && pp[0] === 'd' ? pp[1] : '');
        setError(fT, pp && pp[0] === 't' ? pp[1] : '');
        const c = fC.input.value.trim().slice(0, 400);
        setError(fC, c.length >= 3 ? '' : 'اكتب الشكوى');
        const tech = db().techs.find((t) => t.id === fTech.input.value);
        setError(fTech, tech ? '' : 'اختار الفني');
        const bad = [fD, fT, fTech, fC].find((x) => x.classList.contains('has-err'));
        if (bad) { bad.input.focus(); return false; }
        if (jobById(j.id) !== j) return true;
        let changed = false;
        if (newP !== j.promised) { j.promised = newP; addLog(j, `ميعاد التسليم بقى ${absWhen(ms)}`); changed = true; }
        if (tech.id !== j.tech) { j.tech = tech.id; addLog(j, `الكارت اتحوّل للفني ${tech.name}`); changed = true; }
        if (c !== j.complaint) { j.complaint = c; addLog(j, 'الشكوى اتعدلت'); changed = true; }
        if (changed) saved('اتحفظت التعديلات');
        return true;
      },
    }],
  }));
}
async function deleteJob(j) {
  const ok = await confirmBox(`تمسح ${j.no}؟`, 'الكارت هيتمسح بكل التقدير والملاحظات. العميل والعربية هيفضلوا متسجلين.', { ok: 'امسح الكارت', danger: true });
  if (!ok || jobById(j.id) !== j) return;
  db().jobs = db().jobs.filter((x) => x !== j);
  est = null;
  if (saved(`اتمسح ${j.no}`)) router.go('board');
}

// ------------------------------------------------------------------ printable job card / invoice
// Paper uses absolute dates only: a printed "النهارده" means nothing a week later.
function viewPrint(id) {
  const j = jobById(id);
  if (!j) return notFound();
  const car = carById(j.carId); const cu = custById(j.cid); const tech = techById(j.tech); const S = db().settings; const t = totals(j);
  const out = j.status === 'out';
  const tbl = (heads, rows) => h('table', null, h('thead', null, h('tr', null, heads.map((x, k) => h('th', { scope: 'col', class: k ? 't-end' : null }, x)))),
    h('tbody', null, rows.map((r) => h('tr', null, r.map((c, k) => h('td', { class: k ? 't-end tnum' : null }, c))))));
  const totRow = (k, v, cls) => h('div', { class: cls }, h('dt', null, k), h('dd', { class: 'tnum' }, v));
  page('board', `${out ? 'فاتورة' : 'كارت شغل'} ${j.no}`,
    h('div', { class: 'toolbar no-print' },
      h('a', { class: 'btn btn-ghost btn-sm', href: `#/job/${j.id}` }, icon(I.back, 'ic-sm'), 'رجوع للكارت'),
      h('button', { class: 'btn btn-primary btn-sm', type: 'button', 'data-k': 'pr|print', onclick: () => window.print() }, icon(I.print, 'ic-sm'), 'اطبع')),
    h('article', { class: 'sheet', 'aria-label': out ? 'الفاتورة' : 'كارت الشغل' },
      h('header', { class: 'sheet-h' },
        h('div', { class: 'sheet-brand' }, h('span', { class: 'brand-mark' }, svg(MARK)),
          h('div', null, h('h1', null, S.name), h('p', { class: 'muted' }, S.address),
            h('p', { class: 'muted' }, 'تليفون: ', h('span', { class: 'num' }, fmtPhone(S.phone))),
            h('p', { class: 'muted' }, 'رقم التسجيل الضريبي: ', h('span', { class: 'num' }, '100-555-000'), ' (رقم تجريبي)'))),
        h('div', { class: 'sheet-doc' }, h('div', { class: 'doc-kind' }, out ? 'فاتورة صيانة' : 'كارت شغل'), h('b', { class: 'num' }, j.no),
          h('div', { class: 'muted' }, `الاستلام: ${absWhen(j.createdAt)}`),
          h('div', { class: 'muted' }, out ? `التسليم: ${absWhen(j.deliveredAt)}` : `التسليم المتوقع: ${absWhen(parseDT(j.promised))}`))),
      h('div', { class: 'ruler', 'aria-hidden': 'true' }),
      h('div', { class: 'sheet-2' },
        h('div', { class: 'sheet-box' }, h('h2', null, 'العميل'),
          h('p', { class: 'who' }, cu.name),
          h('p', null, 'موبايل: ', h('span', { class: 'num' }, fmtPhone(cu.phone))),
          h('p', { class: 'muted' }, `الفني المسؤول: ${tech.name}`)),
        h('div', { class: 'sheet-box' }, h('h2', null, 'العربية'),
          h('div', { class: 'sheet-car' }, plate(car), h('div', null, h('p', { class: 'who' }, `${carName(car)} `, h('span', { class: 'num' }, car.year)), h('p', { class: 'muted' }, `${colorOf(car.color)[0]} · العداد ${km(j.km)}`))))),
      h('div', { class: 'sheet-2' },
        h('div', { class: 'sheet-box' }, h('h2', null, 'الشكوى والخدمات'), h('p', null, j.complaint), h('p', { class: 'muted' }, j.services.map((s) => SVC[s].l).join('، ')), h('p', { class: 'muted' }, `البنزين وقت الاستلام: ${FUEL_TXT[j.fuel]}`)),
        h('div', { class: 'sheet-box' }, h('h2', null, 'حالة العربية وقت الاستلام'), h('div', { class: 'sheet-dmg' }, carDiagram(j.damage), damageList(j.damage)))),
      h('div', { class: 'sheet-lines' },
        h('h3', null, 'قطع الغيار'),
        j.parts.length ? tbl(['القطعة', 'الكمية', 'سعر الوحدة', 'الإجمالي'], j.parts.map((p) => [p.name, fmtH(p.qty), money(p.price), money(lineP(p))])) : h('p', { class: 'muted' }, 'مفيش قطع غيار.'),
        h('h3', null, 'المصنعية'),
        j.labor.length ? tbl(['الشغل', 'الساعات', 'سعر الساعة', 'الإجمالي'], j.labor.map((l) => [l.desc, fmtH(l.hours), money(l.rate), money(lineL(l))])) : h('p', { class: 'muted' }, 'مفيش مصنعية.')),
      h('div', { class: 'sheet-end' },
        h('div', { class: 'sheet-sign' }, h('div', null, 'توقيع العميل وقت الاستلام'), h('div', null, out ? 'توقيع العميل وقت التسليم' : 'توقيع مدير الورشة')),
        h('dl', { class: 'sheet-tot' },
          totRow('قطع الغيار', money(t.parts)), totRow('المصنعية', money(t.labor)), totRow('الإجمالي قبل الضريبة', money(t.sub)), totRow('ضريبة القيمة المضافة 14%', money(t.vat)),
          totRow(out ? 'المدفوع' : 'الإجمالي المطلوب', money(t.total), 'grand'),
          out ? totRow('طريقة الدفع', j.paidBy, 'pay') : null)),
      h('p', { class: 'sheet-foot' }, 'نموذج من نظام تجريبي، كل البيانات والأرقام وهمية.')));
}

// ------------------------------------------------------------------ customers and cars
function carHistory(carId) { return db().jobs.filter((j) => j.carId === carId && j.status === 'out').sort((a, b) => b.deliveredAt - a.deliveredAt); }
// When the oil change is due, by kilometers or by time, from the car's own readings.
function oilDue(car) {
  const all = db().jobs.filter((j) => j.carId === car.id).sort((a, b) => b.createdAt - a.createdAt);
  const open = all.find((j) => j.status !== 'out');
  if (open && open.services.includes('oil')) return { state: 'inshop', open };
  const last = all.find((j) => j.status === 'out' && j.services.includes('oil'));
  if (!last) return { state: 'none' };
  let rate = 45;
  if (all.length >= 2) {
    const a = all[all.length - 1]; const b = all[0];
    const days = (b.createdAt - a.createdAt) / (24 * HOUR);
    if (days >= 10 && b.km > a.km) rate = Math.min(300, Math.max(5, (b.km - a.km) / days));
  }
  const latest = all[0];
  const estKm = Math.round(latest.km + rate * Math.max(0, daysBetween(iso(new Date(latest.createdAt)), today())));
  const dueKm = last.km + OIL_KM;
  const lastDay = iso(new Date(last.deliveredAt));
  const dueDate = iso(addDays(lastDay, OIL_DAYS));
  const kmLeft = dueKm - estKm;
  const daysLeft = daysBetween(today(), dueDate);
  const frac = Math.max((estKm - last.km) / OIL_KM, daysBetween(lastDay, today()) / OIL_DAYS);
  const state = kmLeft <= 0 || daysLeft <= 0 ? 'late' : kmLeft <= 800 || daysLeft <= 21 ? 'soon' : 'ok';
  return { state, last, estKm, dueKm, dueDate, kmLeft, daysLeft, frac };
}
function oilBadge(o) {
  if (o.state === 'inshop') return badge('بيغيّر الزيت دلوقتي', 'info');
  if (o.state === 'none') return badge('مفيش سجل زيت', 'neutral');
  if (o.state === 'late') return badge('الزيت متأخر', 'bad');
  if (o.state === 'soon') return badge(`قرّب: ${num(Math.max(0, o.kmLeft))} كم`, 'warn');
  return badge(`بعد ${num(o.kmLeft)} كم`, 'ok');
}

let cQuery = ''; let cFilter = 'all'; let cShown = 0;
function viewCustomers() {
  const rows = db().cars.map((car) => {
    const hist = carHistory(car.id);
    return { car, cu: custById(car.cid), hist, oil: oilDue(car), open: openJobFor(car.id) };
  });
  const counts = { all: rows.length, late: rows.filter((r) => r.oil.state === 'late').length, soon: rows.filter((r) => r.oil.state === 'soon').length, open: rows.filter((r) => r.open).length };
  const step = () => (mqPhone.matches ? 10 : 25);
  if (!cShown) cShown = step();
  const q = h('input', { type: 'search', value: cQuery, placeholder: 'دوّر برقم اللوحة أو الموبايل أو الاسم', 'aria-label': 'دوّر على عميل أو عربية', autocomplete: 'off', maxlength: 60, 'data-k': 'cs|q' });
  const tbody = h('tbody');
  const countEl = h('span', { class: 'sub', 'aria-live': 'polite' });
  const more = h('div', { class: 'more' });
  const draw = () => {
    cQuery = q.value.slice(0, 60);
    const list = rows.filter((r) => (phoneHit(cQuery, r.cu.phone) || matches(cQuery, r.cu.name, r.cu.phone, carName(r.car), plateText(r.car), r.car.plateL + r.car.plateN, `${r.car.plateL} ${r.car.plateN}`))
      && (cFilter === 'all' || (cFilter === 'open' ? r.open : r.oil.state === cFilter)))
      .sort((a, b) => (b.open ? 1 : 0) - (a.open ? 1 : 0) || (b.hist[0]?.deliveredAt || 0) - (a.hist[0]?.deliveredAt || 0));
    countEl.textContent = nCars(list.length, 'مفيش عربيات');
    const shownRows = list.slice(0, cShown);
    const left = list.length - shownRows.length;
    mount(more, left > 0 ? [h('span', { class: 'sub' }, `ظاهر ${num(shownRows.length)} من ${num(list.length)}`),
      h('button', { class: 'btn', type: 'button', 'data-k': 'cs|more', onclick: () => {
        const first = list[cShown];
        cShown += step();
        if (first) aimFocus(`cs|${first.car.id}|row`, 'cs|more cs|q');
        redraw(draw);
      } }, `اعرض ${nCars(Math.min(left, step()))} كمان`)] : null);
    mount(tbody, list.length ? shownRows.map((r) => h('tr', { class: 'clickable', onclick: (e) => { if (!e.target.closest('a')) router.go('customer', r.cu.id); } },
      h('td', { class: 't-main' }, h('span', { class: 'who-cell' }, plate(r.car, 'xs'), h('a', { class: 'row-link', href: `#/customer/${r.cu.id}`, 'data-k': `cs|${r.car.id}|row` }, r.cu.name))),
      h('td', { 'data-l': 'العربية' }, h('span', null, `${carName(r.car)} `, h('span', { class: 'muted num' }, r.car.year))),
      h('td', { 'data-l': 'الموبايل' }, h('span', { class: 'num' }, fmtPhone(r.cu.phone))),
      h('td', { 'data-l': 'آخر زيارة' }, r.hist[0] ? fmtDate(iso(new Date(r.hist[0].deliveredAt))) : h('span', { class: 'muted' }, 'لسه')),
      h('td', { 'data-l': 'دلوقتي' }, r.open ? h('a', { class: 'stb-link', href: `#/job/${r.open.id}`, 'aria-label': `في الورشة: ${STAGE[r.open.status].l}، افتح الكارت ${r.open.no}` }, stageBadge(r.open.status)) : h('span', { class: 'muted' }, 'مش في الورشة')),
      h('td', { 'data-l': 'الزيت الجاي' }, oilBadge(r.oil)),
      h('td', { 'data-l': 'الزيارات', class: 't-end' }, h('span', { class: 'tnum' }, num(r.hist.length)))))
      : h('tr', null, h('td', { colspan: 7 }, empty(KEYS, 'مفيش نتايج', 'جرّب جزء من رقم اللوحة زي 4573، أو آخر 4 أرقام من الموبايل.'))));
  };
  q.addEventListener('input', debounce(() => { cShown = step(); draw(); }, 120));
  draw();
  const doneJobs = db().jobs.filter((j) => j.status === 'out');
  page('customers', 'العملاء والعربيات',
    pageHead('العملاء والعربيات', `${count(db().customers.length, ['عميل', 'عميلين', 'عملاء'], 'عميل واحد')} و${nCars(db().cars.length)}. كل عربية ليها سجل صيانة وميعاد الزيت الجاي.`,
      [h('a', { class: 'btn btn-primary', href: '#/intake', 'data-k': 'cs|intake' }, icon(I.plus), 'استلام عربية')]),
    h('div', { class: 'stats' },
      stat('عربيات في الورشة', num(counts.open), 'عندها كارت مفتوح', I.car),
      stat('الزيت متأخر', num(counts.late), 'عدّت 5,000 كم أو 6 شهور', I.alert),
      stat('الزيت قرّب', num(counts.soon), 'فاضل أقل من 800 كم أو 3 أسابيع', I.drop),
      stat('شغلانات آخر 3 شهور', num(doneJobs.length), [nowrap(money(sum(doneJobs, (j) => totals(j).total))), ' شامل الضريبة'], I.flag)),
    h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon(I.search), q),
      seg('cf', [['all', 'الكل', counts.all], ['open', 'في الورشة', counts.open], ['late', 'الزيت متأخر', counts.late], ['soon', 'الزيت قرّب', counts.soon]], cFilter, (v) => { cFilter = v; cShown = step(); draw(); }, 'فلتر العربيات'), countEl),
    h('div', { class: 'card tbl-wrap cust-tbl' }, h('table', { class: 'tbl tbl-stack' },
      h('thead', null, h('tr', null, ['العميل واللوحة', 'العربية', 'الموبايل', 'آخر زيارة', 'دلوقتي', 'الزيت الجاي', 'الزيارات'].map((x, k) => h('th', { scope: 'col', class: k === 6 ? 't-end' : null }, x)))), tbody)),
    more);
}

function viewCustomer(id) {
  const cu = custById(id);
  if (!cu) return notFound();
  const cars = db().cars.filter((c) => c.cid === cu.id);
  const jobs = db().jobs.filter((j) => j.cid === cu.id);
  const done = jobs.filter((j) => j.status === 'out');
  const spent = sum(done, (j) => totals(j).total);
  const head = h('section', { class: 'card cust-head' },
    h('span', { class: 'avatar' }, initials(cu.name)),
    h('div', null,
      h('span', { class: 'kicker' }, `عميل من ${fmtDate(cu.created, { year: true })}`),
      h('h1', { class: 'cust-name', tabindex: '-1', 'data-k': 'cu|name' }, cu.name),
      h('p', { class: 'facts' },
        h('span', null, 'الموبايل: ', h('b', { class: 'num' }, fmtPhone(cu.phone))),
        h('span', null, 'العربيات: ', h('b', { class: 'tnum' }, num(cars.length))),
        h('span', null, 'زيارات آخر 3 شهور: ', h('b', { class: 'tnum' }, num(done.length))),
        h('span', null, 'اتدفع شامل الضريبة: ', h('b', { class: 'tnum' }, money(spent))))),
    h('div', { class: 't-acts' }, h('button', { class: 'btn', type: 'button', 'data-k': 'cu|edit', onclick: () => editCustomer(cu) }, icon(I.edit, 'ic-sm'), 'تعديل البيانات')));

  const carCards = cars.map((car) => {
    const hist = carHistory(car.id); const o = oilDue(car); const open = openJobFor(car.id);
    let due;
    if (o.state === 'none') due = h('div', { class: 'svc-due' }, h('p', null, h('b', null, 'ميعاد الزيت: '), 'مفيش تغيير زيت متسجل عندنا للعربية دي. اسأل العميل وقت الاستلام الجاي.'));
    else if (o.state === 'inshop') due = h('div', { class: 'svc-due' }, h('div', { class: 'due-row' }, h('p', null, h('b', null, 'الزيت: '), `بيتغيّر دلوقتي في الكارت ${o.open.no}. الميعاد الجاي هيتحسب بعد التسليم.`), oilBadge(o)));
    else {
      const pct = Math.min(100, Math.max(3, Math.round(o.frac * 100)));
      const fill = h('i'); fill.style.width = pct + '%';
      due = h('div', { class: 'svc-due' },
        h('div', { class: 'due-row' },
          h('p', null, h('b', null, 'الزيت الجاي: '), `عند ${km(o.dueKm)} أو يوم ${fmtDate(o.dueDate, { year: true })}، اللي ييجي الأول.`), oilBadge(o)),
        h('div', { class: ['meter', o.state === 'late' && 'is-late', o.state === 'soon' && 'is-soon'], role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': pct, 'aria-label': 'اللي اتصرف من عمر الزيت' }, fill),
        h('div', { class: 'meter-l' }, h('span', null, `آخر تغيير ${fmtDate(iso(new Date(o.last.deliveredAt)))} عند ${km(o.last.km)}`), h('span', null, `العداد دلوقتي تقريبا ${km(o.estKm)}`)));
    }
    const k = `car|${car.id}|`;
    return h('section', { class: 'card carcard', 'aria-labelledby': 'car-' + car.id, 'data-kf': 'cu|edit' },
      h('div', { class: 'carcard-h' }, plate(car),
        h('div', { class: 'grow' }, h('h2', { id: 'car-' + car.id }, `${carName(car)} `, h('span', { class: 'muted num yr' }, car.year)),
          h('div', { class: 'sub' }, h('span', null, swatch(car.color), ' ', colorOf(car.color)[0]), h('span', null, `آخر قراية عداد: ${km(car.km)}`))),
        h('div', { class: 'acts' },
          open ? h('a', { class: 'btn btn-sm', href: `#/job/${open.id}`, 'data-k': k + 'open' }, `كارت مفتوح `, h('span', { class: 'num' }, open.no)) : h('a', { class: 'btn btn-primary btn-sm', href: `#/intake/${car.id}`, 'data-k': k + 'intake' }, icon(I.intake, 'ic-sm'), 'استلم العربية دي'),
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'data-k': k + 'edit', 'aria-label': `تعديل ${carName(car)}`, onclick: () => editCar(car) }, icon(I.edit, 'ic-sm'), 'تعديل'),
          !db().jobs.some((j) => j.carId === car.id) ? h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'data-k': k + 'del', 'aria-label': `امسح ${carName(car)}`, onclick: () => deleteCar(car) }, icon(I.trash, 'ic-sm'), 'امسح') : null)),
      due,
      hist.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
        h('thead', null, h('tr', null, ['التاريخ', 'العداد', 'الشغل اللي اتعمل', 'الإجمالي', h('span', { class: 'sr' }, 'الفاتورة')].map((x, i) => h('th', { scope: 'col', class: i === 3 ? 't-end' : null }, x)))),
        h('tbody', null, hist.map((j) => h('tr', null,
          h('td', { class: 't-main' }, fmtDate(iso(new Date(j.deliveredAt)), { year: true })),
          h('td', { 'data-l': 'العداد', class: 'tnum' }, km(j.km)),
          h('td', { 'data-l': 'الشغل' }, j.labor.length ? j.labor.map((l) => l.desc).join('، ') : j.services.map((s) => SVC[s].l).join('، ')),
          h('td', { 'data-l': 'الإجمالي', class: 't-end tnum' }, money(totals(j).total)),
          h('td', { 'data-l': '' }, h('a', { class: 'btn btn-ghost btn-sm', href: `#/print/${j.id}`, 'aria-label': `فاتورة ${j.no}` }, icon(I.print, 'ic-sm'), 'الفاتورة')))))))
        : h('p', { class: 'card-pad muted' }, 'مفيش زيارات متسجلة للعربية دي في آخر 3 شهور.'));
  });

  page('customers', cu.name,
    h('div', { class: 'toolbar no-print' }, h('a', { class: 'btn btn-ghost btn-sm', href: '#/customers' }, icon(I.back, 'ic-sm'), 'كل العملاء')),
    head,
    h('div', { class: 'grid cars-list' }, carCards.length ? carCards : h('div', { class: 'card' }, empty(KEYS, 'مفيش عربيات للعميل ده', 'استلم عربية جديدة وسجّلها باسمه.', h('a', { class: 'btn btn-primary', href: '#/intake' }, 'استلام عربية')))));
}

function editCustomer(cu) {
  const fN = field({ label: 'الاسم', name: 'n', value: cu.name, required: true, attrs: { maxlength: 80, autocomplete: 'off' } });
  const fP = field({ label: 'الموبايل', name: 'p', type: 'tel', value: cu.phone, required: true, attrs: { maxlength: 16, inputmode: 'tel', autocomplete: 'off' } });
  enterSubmits(openDialog({
    title: 'تعديل بيانات العميل', body: h('form', { class: 'form cols', novalidate: true, onsubmit: (e) => e.preventDefault() }, fN, fP),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', icon: I.check, onClick: () => {
      const name = fN.input.value.trim().replace(/\s+/g, ' ').slice(0, 80); const phone = normPhone(fP.input.value);
      setError(fN, name.length >= 5 && name.includes(' ') ? '' : 'اكتب الاسم (اسمين على الأقل)');
      const dupe = phone && db().customers.find((c) => c.phone === phone && c.id !== cu.id);
      setError(fP, !phone ? 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015' : dupe ? `الرقم ده متسجل باسم ${dupe.name}` : '');
      const bad = [fN, fP].find((x) => x.classList.contains('has-err'));
      if (bad) { bad.input.focus(); return false; }
      if (custById(cu.id) !== cu) return true;
      if (cu.name !== name || cu.phone !== phone) { cu.name = name; cu.phone = phone; saved('اتحفظت بيانات العميل'); }
      return true;
    } }],
  }));
}
function editCar(car) {
  const fMake = field({ label: 'الماركة', name: 'mk', value: car.make, required: true, attrs: { maxlength: 30, autocomplete: 'off' } });
  const fModel = field({ label: 'الموديل', name: 'md', value: car.model, required: true, attrs: { maxlength: 30, autocomplete: 'off' } });
  const fYear = field({ label: 'سنة الصنع', name: 'y', value: car.year, required: true, dir: 'ltr', attrs: { maxlength: 4, inputmode: 'numeric', autocomplete: 'off' } });
  const fColor = field({ label: 'اللون', name: 'c', type: 'select', value: car.color, options: Object.entries(COLORS).map(([k, [l]]) => [k, l]) });
  const fL = field({ label: 'حروف اللوحة', name: 'l', value: spacedLetters(car.plateL), required: true, hint: 'من حرف لـ 3 حروف، زي: ن ص ط', attrs: { maxlength: 7, dir: 'rtl', autocomplete: 'off' } });
  const fNum = field({ label: 'أرقام اللوحة', name: 'n', value: car.plateN, required: true, dir: 'ltr', attrs: { maxlength: 4, inputmode: 'numeric', autocomplete: 'off' } });
  enterSubmits(openDialog({
    title: `تعديل ${carName(car)}`, body: h('form', { class: 'form cols', novalidate: true, onsubmit: (e) => e.preventDefault() }, fMake, fModel, fYear, fColor, fL, fNum),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: 'احفظ', kind: 'primary', icon: I.check, onClick: () => {
      const make = fMake.input.value.trim().slice(0, 30); const model = fModel.input.value.trim().slice(0, 30); const yr = kmNum(fYear.input.value);
      const L = normLetters(fL.input.value); const N = latinDigits(fNum.input.value).replace(/\s/g, '');
      const maxY = new Date().getFullYear() + 1;
      setError(fMake, make.length >= 2 ? '' : 'اكتب الماركة'); setError(fModel, model ? '' : 'اكتب الموديل');
      setError(fYear, Number.isInteger(yr) && yr >= 1980 && yr <= maxY ? '' : `سنة الصنع من 1980 لـ ${maxY}`);
      setError(fL, /^[\u0621-\u064A]{1,3}$/.test(L) && [...L].every((x) => PLATE_LETTERS.includes(x)) ? '' : 'من حرف لـ 3 حروف من حروف اللوحات');
      const dup = db().cars.find((x) => x.id !== car.id && x.plateL === L && x.plateN === N);
      setError(fNum, !/^[1-9]\d{0,3}$/.test(N) ? 'من رقم لـ 4 أرقام، ومايبدأش بصفر' : dup ? 'اللوحة دي متسجلة لعربية تانية' : '');
      const bad = [fMake, fModel, fYear, fL, fNum].find((x) => x.classList.contains('has-err'));
      if (bad) { bad.input.focus(); return false; }
      if (carById(car.id) !== car) return true;
      Object.assign(car, { make, model, year: yr, plateL: L, plateN: N, color: has(COLORS, fColor.input.value) ? fColor.input.value : car.color });
      saved('اتحفظت بيانات العربية');
      return true;
    } }],
  }));
}
async function deleteCar(car) {
  if (db().jobs.some((j) => j.carId === car.id)) { toast('العربية دي ليها كروت شغل، مينفعش تتمسح', 'warn'); return; }
  if (!await confirmBox(`تمسح ${carName(car)}؟`, `اللوحة ${plateText(car)} هتتشال من عربيات العميل.`, { ok: 'امسحها', danger: true })) return;
  if (carById(car.id) !== car) return;
  aimFocus('cu|edit', 'cu|name');
  db().cars = db().cars.filter((c) => c !== car); saved('اتمسحت العربية');
}

// ------------------------------------------------------------------ team and settings
function viewTeam() {
  const ws = weekStartMs();
  const S = db().settings;
  const stats = db().techs.map((t) => {
    const open = db().jobs.filter((j) => j.tech === t.id && j.status !== 'out').sort(byPromise);
    const done = db().jobs.filter((j) => j.tech === t.id && j.status === 'out' && j.deliveredAt >= ws);
    return { t, open, done, hours: sum(done, (j) => sum(j.labor, (l) => l.hours)) };
  });
  const maxH = Math.max(0, ...stats.map((s) => s.hours));
  const cards = stats.map(({ t, open, done, hours }) => h('section', { class: 'card tech', 'aria-labelledby': 'tc-' + t.id },
    h('div', { class: 'tech-h' }, techChip(t, true), h('div', { class: 'grow' }, h('h2', { id: 'tc-' + t.id }, t.name), h('span', { class: 'stb', style: { '--st': t.color } }, specName(t.spec)))),
    h('div', { class: 'tech-load' },
      h('div', { class: 'load-l' }, h('span', null, 'الشغل المفتوح'), h('b', null, nCars(open.length, 'مفيش'))),
      h('div', { class: 'load', role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': 6, 'aria-valuenow': Math.min(6, open.length), 'aria-label': `حمل الشغل على ${t.name}` },
        Array.from({ length: 6 }, (_, k) => h('i', { class: [k < open.length && 'on', k < open.length && open.length > 5 && 'over'] })))),
    open.length ? h('ul', { class: 'tech-jobs' }, open.slice(0, 5).map((j) => {
      const car = carById(j.carId); const lm = lateMin(j);
      return h('li', null, plate(car, 'xs'), h('div', { class: 'grow' }, h('a', { href: `#/job/${j.id}` }, carName(car)), h('div', { class: 'sub' }, STAGE[j.status].s, lm ? ` · ${lateText(lm)}` : '')));
    })) : h('p', { class: 'card-pad muted tech-free' }, 'مفيش عربيات معاه دلوقتي.'),
    h('div', { class: 'tech-foot' }, h('span', null, 'خلص الأسبوع ده: ', h('b', null, nCars(done.length, 'ولا عربية'))), h('span', { class: 'nowrap' }, 'المصنعية: ', h('b', null, nHours(hours))))));

  const chart = barChart(stats.map((s) => ({ label: s.t.name, short: firstName(s.t.name), value: s.hours, hi: s.hours === maxH && maxH > 0 })), { height: 150, unit: ' ساعة', ariaLabel: `ساعات المصنعية الأسبوع ده: ${stats.map((s) => `${s.t.name} ${nHours(s.hours)}`).join('، ')}` });
  chart.setAttribute('preserveAspectRatio', 'xMidYMax meet');
  chart.classList.add('chart-fit');
  const hoursList = h('ul', { class: 'hlist' }, [...stats].sort((a, b) => b.hours - a.hours).map((s) => h('li', null,
    techChip(s.t), h('span', { class: 'grow' }, s.t.name), h('span', { class: 'sub' }, nCars(s.done.length, 'ولا عربية')), h('b', { class: 'nowrap' }, nHours(s.hours)))));

  const fRate = field({ label: 'سعر ساعة المصنعية (ج.م)', name: 'rate', value: S.rate, required: true, dir: 'ltr', hint: 'بيتحط تلقائي في أي سطر مصنعية جديد. التقديرات القديمة مش هتتغير.', attrs: { maxlength: 6, inputmode: 'numeric', autocomplete: 'off', 'data-k': 'set|rate' } });
  const fName = field({ label: 'اسم المركز', name: 'name', value: S.name, required: true, attrs: { maxlength: 60, autocomplete: 'off', 'data-k': 'set|name' } });
  const fPhone = field({ label: 'تليفون المركز', name: 'phone', type: 'tel', value: S.phone, attrs: { maxlength: 16, inputmode: 'tel', autocomplete: 'off', 'data-k': 'set|phone' } });
  const fAddr = field({ label: 'العنوان (بيظهر في الفاتورة)', name: 'address', value: S.address, wide: true, attrs: { maxlength: 120, autocomplete: 'off', 'data-k': 'set|addr' } });
  const form = h('form', { class: 'form cols', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const rate = kmNum(fRate.input.value); const name = fName.input.value.trim().replace(/\s+/g, ' ').slice(0, 60);
    const phone = latinDigits(fPhone.input.value).replace(/[^\d]/g, '').slice(0, 15);
    setError(fRate, Number.isFinite(rate) && rate >= 50 && rate <= 5000 ? '' : 'اكتب سعر من 50 لـ 5,000 جنيه');
    setError(fName, name.length >= 3 ? '' : 'اكتب اسم المركز');
    setError(fPhone, phone.length >= 7 ? '' : 'اكتب رقم تليفون صحيح');
    const bad = [fRate, fName, fPhone].find((x) => x.classList.contains('has-err'));
    if (bad) { bad.input.focus(); return; }
    Object.assign(S, { rate: Math.round(rate), name, phone, address: fAddr.input.value.trim().replace(/\s+/g, ' ').slice(0, 120) });
    saved('اتحفظت إعدادات الورشة');
  } }, fRate, fName, fPhone, fAddr, h('div', { class: 'wide' }, h('button', { class: 'btn btn-primary', type: 'submit', 'data-k': 'set|save' }, icon(I.check), 'احفظ الإعدادات')));

  const totalOpen = stats.reduce((a, s) => a + s.open.length, 0);
  page('team', 'الفنيين والإعدادات',
    pageHead('الفنيين والإعدادات', `${count(db().techs.length, ['فني', 'فنيين', 'فنيين'], 'فني واحد')}، ${totalOpen ? `معاهم ${nCars(totalOpen)} في الورشة دلوقتي` : 'ومفيش عربيات في الورشة دلوقتي'}. الأسبوع بيبدأ يوم السبت.`),
    h('div', { class: 'techs' }, cards),
    h('div', { class: 'grid' },
      h('section', { class: 'card', 'aria-labelledby': 'hh' },
        h('div', { class: 'card-head' }, h('h2', { id: 'hh' }, icon(I.hours), 'ساعات المصنعية الأسبوع ده'), h('span', { class: 'muted' }, 'من العربيات اللي اتسلمت من يوم السبت')),
        h('div', { class: 'card-pad hours' }, h('div', { class: 'chart-box' }, chart), hoursList)),
      h('section', { class: 'card', 'aria-labelledby': 'sh' },
        h('div', { class: 'card-head' }, h('h2', { id: 'sh' }, icon(I.bolt), 'إعدادات الورشة')),
        h('div', { class: 'card-pad set-grid' }, form, h('div', { class: 'set-art-box' }, svg(TOOLBOX, 'set-art'), h('p', { class: 'mini-note' }, `مواعيد الشغل: السبت لـ الخميس ${hoursText(6)}، والجمعة ${hoursText(5)}.`))))));
}

function notFound() {
  page('board', 'مش موجود', h('div', { class: 'card' }, empty(CONE, 'الكارت ده مش موجود', 'ممكن يكون اتمسح، أو البيانات التجريبية رجعت للأصل.', h('a', { class: 'btn btn-primary', href: '#/board' }, 'لوحة الشغل'))));
}

// ------------------------------------------------------------------ start
const router = createRouter({
  board: viewBoard, intake: viewIntake, job: viewJob, print: viewPrint,
  customers: viewCustomers, customer: viewCustomer, team: viewTeam,
}, 'board');
buildShell();
store.onChange(() => router.refresh());
router.start();
// Keep the clock and the late badges fresh while the page is open.
setInterval(() => {
  if (clockEl) clockEl.lastChild.textContent = clockText();
  const busy = document.querySelector('dialog[open]') || (document.activeElement && content.contains(document.activeElement) && document.activeElement !== content);
  if (router.current?.name === 'board' && !busy) router.refresh();
  else if (!document.querySelector('dialog[open]')) setActive(navKey, titleEl.textContent);
}, 60000);
