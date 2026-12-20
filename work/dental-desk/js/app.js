import {
  $, h, mount, clear, svg, icon, num, money, fmtDate, fmtTime, toDate, iso, addDays, today, daysBetween, dayName,
  normPhone, fmtPhone, fold, uid, sum, rng, createStore, createRouter, toast, openDialog,
  confirmBox, field, setError, readForm, badge, empty, seg, demoBanner, barChart, debounce, nowHHMM, plural, cleanText, latinDigits, clamp, monthName,
} from './core.js';
import { MARK, EMPTY, I, toothSvg } from './art.js';

// ------------------------------------------------------------------ helpers
const pad2 = (n) => String(n).padStart(2, '0');
const toMin = (t) => { const [hh, mm] = String(t).split(':').map(Number); return hh * 60 + mm; };
const fromMin = (m) => `${pad2(Math.floor(m / 60))}:${pad2(m % 60)}`;
const minutesNow = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const RE_DATE = /^\d{4}-\d{2}-\d{2}$/;
const RE_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const validDate = (s) => typeof s === 'string' && RE_DATE.test(s) && !Number.isNaN(toDate(s).getTime()) && iso(s) === s;
const validTime = (s) => typeof s === 'string' && RE_TIME.test(s);
const maxBookDate = () => iso(addDays(today(), 90));
const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAY_ORDER = [6, 0, 1, 2, 3, 4, 5]; // the clinic week starts on Saturday
const letter = (name) => String(name || '').trim().charAt(0) || '؟';
const nw = (text) => h('span', { class: 'nw' }, text);
const tn = (text) => h('span', { class: 'tnum' }, text);
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x, max = 400) => typeof x === 'string' && x.length <= max;
const numIn = (x, a, b) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b;
const intIn = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
// Ids are also used as lookup keys, so names that already exist on every object ("constructor", "toString") are refused.
const RESERVED_IDS = new Set([...Object.getOwnPropertyNames(Object.prototype), 'prototype']);
const idOk = (x) => typeof x === 'string' && /^[a-z0-9]{1,40}$/i.test(x) && !RESERVED_IDS.has(x);

// counted nouns: one, two, 3 to 10 plural, 11 and up singular
const counted = (one, two, many, single, zero) => (n) => {
  const k = Math.abs(Math.round(Number(n) || 0));
  return k >= 11 ? `${num(k)} ${single}` : plural(k, [one, two, many], zero);
};
const nMin = counted('دقيقة', 'دقيقتين', 'دقايق', 'دقيقة');
const nPat = counted('مريض واحد', 'مريضين', 'مرضى', 'مريض', 'مفيش مرضى');
const nAppt = counted('حجز واحد', 'حجزين', 'حجوزات', 'حجز', 'مفيش حجوزات');
const nSess = counted('جلسة واحدة', 'جلستين', 'جلسات', 'جلسة', 'مفيش جلسات');
const nStep = counted('خطوة واحدة', 'خطوتين', 'خطوات', 'خطوة', 'مفيش خطوات');
const nPay = counted('دفعة واحدة', 'دفعتين', 'دفعات', 'دفعة', 'مفيش دفعات');
// "سنة" is kept for years of age only. A tooth is always "سن" or "ضرس" (see toothWord), never "سنة".
const nYear = counted('سنة واحدة', 'سنتين', 'سنين', 'سنة', 'أقل من سنة');
const nPlan = counted('خطة واحدة', 'خطتين', 'خطط', 'خطة', 'مفيش خطط');
const nXray = counted('أشعة واحدة', 'أشعتين', 'أشعات', 'أشعة', 'مفيش أشعة');
const nChair = counted('كرسي واحد', 'كرسيين', 'كراسي', 'كرسي', 'مفيش كراسي');
// Gender of the patient for verbs and pronouns: g(p, 'وصل', 'وصلت')
const g = (p, m, f) => (p && p.gender === 'أنثى' ? f : m);
// Numbers typed with Arabic-Indic digits (٥٠٠) or thousands separators count too.
const readNum = (input) => { const v = latinDigits(input.value).replace(/[\s,،٬]/g, ''); return v === '' || !/^-?\d+(\.\d+)?$/.test(v) ? NaN : Number(v); };
// Number fields are text fields with a numeric keyboard, so an Arabic keyboard can type in them.
const numField = (o) => field({ ...o, type: 'text', dir: 'ltr', attrs: { inputmode: 'numeric', autocomplete: 'off', maxlength: 9, ...(o.attrs || {}) } });
function durText(m) {
  if (m === 60) return 'ساعة';
  if (m === 90) return 'ساعة ونص';
  if (m === 120) return 'ساعتين';
  return nMin(m);
}
const ORD = ['الأولى', 'التانية', 'التالتة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'التامنة', 'التاسعة', 'العاشرة', 'الحداشر', 'الاتناشر'];
const ordinalF = (i) => ORD[i] || `رقم ${num(i + 1)}`;

// ------------------------------------------------------------------ teeth (FDI)
// Shown from the dentist's view: the patient's right side is on the left of the chart.
const ROWS = {
  adult: { upper: [[18, 17, 16, 15, 14, 13, 12, 11], [21, 22, 23, 24, 25, 26, 27, 28]], lower: [[48, 47, 46, 45, 44, 43, 42, 41], [31, 32, 33, 34, 35, 36, 37, 38]] },
  child: { upper: [[55, 54, 53, 52, 51], [61, 62, 63, 64, 65]], lower: [[85, 84, 83, 82, 81], [71, 72, 73, 74, 75]] },
};
const TEETH = Object.fromEntries(Object.entries(ROWS).map(([k, r]) => [k, [...r.upper.flat(), ...r.lower.flat()]]));
// Mixed dentition (about 6 to 12 years). Each position shows the tooth that is usually there at the patient's age,
// primary or permanent, from the typical eruption ages below; the dentist can switch one position (stored per patient).
// Whole years from which the permanent tooth is usually in, for positions 1 to 5 (incisors, canine, premolars).
// Positions 6 (first permanent molars, about 6 years) always show; second molars (7) show from 12 years.
const ERUPT = { upper: { 1: 7, 2: 8, 3: 11, 4: 10, 5: 11 }, lower: { 1: 6, 2: 7, 3: 9, 4: 10, 5: 11 } };
const SECOND_MOLAR_AGE = 12;
// The step and X-ray lists in mixed mode offer every tooth the mixed chart can show: all 20 primary teeth and
// the permanent teeth up to the second molars.
TEETH.mixed = [...TEETH.child, ...TEETH.adult.filter((n) => n % 10 <= 7)];
// The other tooth of the same position (11 <-> 51), or 0 for molars that have no primary tooth before them.
const swapOf = (n) => { const q = Math.floor(n / 10); const pos = n % 10; if (pos < 1 || pos > 5) return 0; return q <= 4 ? n + 40 : n - 40; };
const isPrimary = (n) => Math.floor(n / 10) >= 5;
const MIXED_KEYS = new Set(TEETH.adult.filter((n) => n % 10 <= 5).map(String));
const CHART_MODES = [['adult', 'أسنان دايمة'], ['mixed', 'مختلطة'], ['child', 'أسنان لبنية']];
// "الدايمة" / "اللبني" after a tooth, matching سن (feminine) or ضرس (masculine).
const setWord = (n) => { const m = toothWord(n) === 'ضرس'; return isPrimary(n) ? (m ? 'اللبني' : 'اللبنية') : (m ? 'الدايم' : 'الدايمة'); };
const MODE_NAME = { adult: 'الدايمة', mixed: 'المختلطة (لبني ودايم)', child: 'اللبنية' };
const defaultMode = (age) => (age < 6 ? 'child' : age <= 12 ? 'mixed' : 'adult');
const ALL_TEETH = new Set([...TEETH.adult, ...TEETH.child]);
const POS_NAME = { 1: 'قاطع أمامي', 2: 'قاطع جانبي', 3: 'ناب', 4: 'ضاحك أول', 5: 'ضاحك تاني', 6: 'ضرس أول', 7: 'ضرس تاني', 8: 'ضرس عقل' };
const POS_CHILD = { 1: 'قاطع أمامي لبني', 2: 'قاطع جانبي لبني', 3: 'ناب لبني', 4: 'ضرس لبني أول', 5: 'ضرس لبني تاني' };
const Q_NAME = { 1: 'فوق يمين المريض', 2: 'فوق شمال المريض', 3: 'تحت شمال المريض', 4: 'تحت يمين المريض', 5: 'فوق يمين المريض', 6: 'فوق شمال المريض', 7: 'تحت شمال المريض', 8: 'تحت يمين المريض' };
const QUAD_LABEL = { 1: 'فوق، يمين المريض', 2: 'فوق، شمال المريض', 3: 'تحت، شمال المريض', 4: 'تحت، يمين المريض' };
function toothName(n) {
  const q = Math.floor(n / 10); const p = n % 10;
  return `${q >= 5 ? POS_CHILD[p] : POS_NAME[p]} ${Q_NAME[q]}`;
}
// Molars are "ضرس", every other tooth "سن".
const toothWord = (n) => { const q = Math.floor(n / 10); const p = n % 10; return (q >= 5 ? p >= 4 : p >= 6) ? 'ضرس' : 'سن'; };
const toothRef = (n) => `${toothWord(n)} ${n}`;
const joinTeeth = (list) => list.join(' و');

const CONDS = {
  sound: 'سليم', caries: 'تسوس', filling: 'حشو', rct: 'عصب', crown: 'تاج', extracted: 'خلع', implant: 'زرعة', missing: 'مفقود',
};
const COND_ORDER = ['sound', 'caries', 'filling', 'rct', 'crown', 'extracted', 'implant', 'missing'];
const COND_HINT = {
  sound: 'مفيش عليها حاجة', caries: 'محتاجة علاج', filling: 'متعالجة بحشو', rct: 'اتعمل لها عصب', crown: 'عليها تاج',
  extracted: 'اتخلعت في العيادة', implant: 'زرعة مكانها', missing: 'مش موجودة من الأول أو اتخلعت برّه',
};

const MED = [['diabetes', 'سكر'], ['bp', 'ضغط'], ['anest', 'حساسية أو مشكلة مع البنج'], ['pen', 'حساسية من البنسلين'], ['thin', 'سيولة أو أدوية مسيلة'], ['preg', 'حمل']];
const MED_KEYS = MED.map((m) => m[0]);
const medList = (p) => MED.filter(([k]) => p.med && p.med[k]).map((m) => m[1]);
const hasMed = (p) => medList(p).length > 0;

const CHAIRS = [{ id: 'c1', name: 'كرسي 1' }, { id: 'c2', name: 'كرسي 2' }];
const CHAIR_IDS = CHAIRS.map((c) => c.id);
const chairName = (id) => (CHAIRS.find((c) => c.id === id) || { name: 'كرسي غير معروف' }).name;
const DURS = [15, 30, 45, 60, 75, 90, 120];
const METHODS = ['كاش', 'فيزا', 'إنستاباي', 'فودافون كاش'];

// ------------------------------------------------------------------ seed data
// Every name, phone number and record below is invented for the demo.
const STORE_KEY = 'lujain-dental-demo';
const VERSION = 4;

const DOCTORS = [
  { id: 'd1', name: 'د. سلمى رأفت', spec: 'علاج تحفظي وحشو وعصب', short: 'تحفظي', color: '#5ad1e6', from: '14:00', to: '21:00', off: [5] },
  { id: 'd2', name: 'د. مروان الدسوقي', spec: 'تقويم الأسنان', short: 'تقويم', color: '#f2b26b', from: '16:00', to: '21:00', off: [1, 3, 5, 6] },
  { id: 'd3', name: 'د. نادر حبيب', spec: 'جراحة الفم والزرعات', short: 'جراحة وزرعات', color: '#9bd98a', from: '15:00', to: '21:00', off: [0, 2, 4, 5] },
];
const PROCS = [
  { id: 'exam', name: 'كشف وتشخيص', short: 'كشف', mins: 15, sessions: 1, price: 200, cond: '', tooth: false, did: 'd1' },
  { id: 'xray', name: 'أشعة صغيرة على سن', short: 'أشعة', mins: 15, sessions: 1, price: 150, cond: '', tooth: true, did: 'd1' },
  { id: 'clean', name: 'تنظيف وإزالة جير', short: 'تنظيف', mins: 30, sessions: 1, price: 600, cond: '', tooth: false, did: 'd1' },
  { id: 'fill', name: 'حشو كومبوزيت تجميلي', short: 'حشو', mins: 45, sessions: 1, price: 900, cond: 'filling', tooth: true, did: 'd1' },
  { id: 'rct', name: 'علاج عصب', short: 'عصب', mins: 60, sessions: 3, price: 2800, cond: 'rct', tooth: true, did: 'd1' },
  { id: 'crown', name: 'تاج زيركون', short: 'تاج', mins: 45, sessions: 2, price: 4500, cond: 'crown', tooth: true, did: 'd1' },
  { id: 'ext', name: 'خلع عادي', short: 'خلع', mins: 30, sessions: 1, price: 600, cond: 'extracted', tooth: true, did: 'd3' },
  { id: 'surg', name: 'خلع جراحي لضرس العقل', short: 'خلع جراحي', mins: 60, sessions: 1, price: 2000, cond: 'extracted', tooth: true, did: 'd3' },
  { id: 'implant', name: 'زرعة سن بالتاج', short: 'زرعة', mins: 60, sessions: 3, price: 15000, cond: 'implant', tooth: true, did: 'd3' },
  { id: 'whiten', name: 'تبييض بالليزر', short: 'تبييض', mins: 60, sessions: 1, price: 3500, cond: '', tooth: false, did: 'd1' },
  { id: 'ortho', name: 'تقويم ثابت للفكين', short: 'تقويم', mins: 90, sessions: 12, price: 22000, cond: '', tooth: false, did: 'd2' },
];
const SESSION_TEXT = {
  exam: ['كشف وتشخيص ومراجعة كل الأسنان'],
  xray: ['صورة أشعة صغيرة وقراءتها'],
  clean: ['إزالة الجير وتلميع، ونصايح للفرشة والخيط'],
  fill: ['إزالة التسوس وحشو كومبوزيت وتلميع'],
  rct: ['فتح العصب وتنظيف وتوسيع القنوات، وحشو مؤقت', 'تكملة تنظيف القنوات وتغيير الحشو المؤقت', 'حشو القنوات النهائي وصورة أشعة للتأكد'],
  crown: ['برد السن وأخذ مقاس وتركيب تاج مؤقت', 'تجربة التاج الزيركون وتثبيته نهائي'],
  ext: ['خلع بالبنج الموضعي، وتعليمات ما بعد الخلع اتشرحت'],
  surg: ['خلع جراحي لضرس العقل وغرز، وتعليمات ما بعد العملية اتشرحت'],
  implant: ['تركيب الزرعة في العضم وغرز', 'فك الغرز ومتابعة التئام اللثة حوالين الزرعة', 'أخذ مقاس وتركيب التاج على الزرعة'],
  whiten: ['جلسة تبييض بالليزر، ونصايح الأكل والشرب بعدها'],
  ortho: ['تركيب التقويم الثابت على الفكين', 'ضبط التقويم وتغيير السلك', 'شد التقويم ومتابعة حركة الأسنان'],
};
// Notes about the patient come as [male, female] pairs.
const SESSION_NOTES = ['', '', '', 'مفيش ألم بعد الجلسة', ['المريض اشتكى من حساسية خفيفة', 'المريضة اشتكت من حساسية خفيفة'], 'اتكتب مسكن عند اللزوم', ['المريض متعاون ومرتاح', 'المريضة متعاونة ومرتاحة']];
const sessionText = (procId, i) => { const list = SESSION_TEXT[procId] || ['جلسة علاج']; return list[Math.min(i, list.length - 1)]; };
// Sessions of one procedure are not all the same length: ortho bonding takes 90 minutes and a monthly
// adjustment about 30; an implant is placed in an hour, the sutures come out in 15 minutes, the crown takes 45.
const SESS_MINS = { ortho: [0, 30], implant: [0, 15, 45] }; // 0 = the procedure's own minutes from the price list
const sessMins = (pr, k) => { const l = SESS_MINS[pr.id]; const v = l && k > 0 ? l[Math.min(k, l.length - 1)] : 0; return v || pr.mins; };
const SESS_MINS_TEXT = { ortho: 'المتابعة الشهرية نص ساعة', implant: 'فك الغرز ربع ساعة، والتاج 45 دقيقة' };
// Days usually left before session k of a procedure (k counts from 0).
// Implant: placement about 2 to 3 months after an extraction, sutures out after 10 days, the crown about 3 months later.
const GAP = { rct: 7, crown: 7, fill: 7, clean: 7, ext: 7, surg: 7, implant: 75, whiten: 7, ortho: 28, xray: 3, exam: 7 };
const gapFor = (procId, k) => (procId === 'implant' ? [75, 10, 90][Math.min(k, 2)] : GAP[procId] || 7);

// Two naming pools so a name chain never mixes a Muslim first name with a Christian father or family
// name (or the other way round). Names common to both are in each pool.
const NAMES = {
  muslim: {
    m: ['محمد', 'أحمد', 'يوسف', 'عمر', 'مصطفى', 'كريم', 'زياد', 'حسام', 'طارق', 'إياد', 'مازن', 'علي', 'حسن', 'أنس', 'وليد', 'خالد', 'هاني', 'رامي', 'شريف'],
    f: ['نور', 'سارة', 'هبة', 'ملك', 'جنى', 'فاطمة', 'ياسمين', 'رحمة', 'ليلى', 'منة', 'هنا', 'إيمان', 'سلمى', 'آية', 'شيماء', 'ريم', 'دعاء', 'حبيبة', 'دينا', 'مريم'],
    father: ['محمد', 'أحمد', 'محمود', 'علي', 'حسن', 'مصطفى', 'طارق', 'حسام', 'خالد', 'عمرو', 'هاني', 'سمير', 'عادل', 'نبيل', 'شريف'],
    last: ['عبد الله', 'السيد', 'إبراهيم', 'منصور', 'الشريف', 'رمضان', 'عبد الرحمن', 'الجمال', 'عبد العزيز', 'سليمان', 'فوزي', 'سمير', 'عادل', 'نبيل', 'عزت'],
  },
  christian: {
    m: ['مينا', 'بيشوي', 'جورج', 'أبانوب', 'كيرلس', 'مارك', 'بيتر', 'فادي', 'رامي', 'هاني', 'ماجد', 'أمير', 'شريف'],
    f: ['مريم', 'كارين', 'مارينا', 'ميرنا', 'ماريان', 'إيريني', 'دميانة', 'ساندرا', 'نادية', 'دينا', 'سارة'],
    father: ['جرجس', 'مينا', 'عماد', 'نادر', 'مجدي', 'سامح', 'هاني', 'سمير', 'عادل', 'نبيل', 'رأفت', 'ماجد'],
    last: ['حنا', 'جرجس', 'بطرس', 'وهبة', 'عبد المسيح', 'صليب', 'مكرم', 'شنودة', 'فوزي', 'سمير', 'عادل', 'لطفي', 'عزت', 'زكي'],
  },
};

const worksOn = (dr, date) => !!dr && Array.isArray(dr.off) && !dr.off.includes(toDate(date).getDay());
const BUSY = ['booked', 'arrived', 'in', 'done'];
const isBusy = (a) => BUSY.includes(a.status);

function ageYears(birth, at = today()) {
  if (!validDate(birth)) return 0;
  const b = toDate(birth); const n = toDate(at);
  let y = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) y--;
  return Math.max(0, y);
}
const ageText = (birth) => (validDate(birth) ? nYear(ageYears(birth)) : '');

// Plan templates: which steps, which teeth, which dentist.
const POSTERIOR = [16, 15, 14, 24, 25, 26, 36, 35, 34, 44, 45, 46, 17, 27, 37, 47];
// Plan templates by patient index (kids and ortho slots get suitable ages when the patients are made).
const TMPL = ['rctCrown', 'fills', 'rctCrown', 'cleanFill', 'wisdom', 'implant', 'ortho', 'rctCrown', 'whiten', 'fills', 'none', 'rctOnly', 'cleanOnly', 'ortho', 'implantMissing', 'none', 'fills'];
const isOrthoSlot = (i) => TMPL[i % TMPL.length] === 'ortho';

// The demo data is built from a fixed random seed and today's date only, never from the clock, so every
// visit on the same day starts from the same data. Today's bookings are then moved along the clock by
// advanceDay(): visits whose time passed are finished, the current one is on the chair, and the next ones
// are in the waiting room. That last step depends on the time, as it would in a real clinic.
function seed() {
  const r = rng(260417);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const chance = (p) => r() < p;
  const shuffle = (a) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const T = today();
  let seq = 0; const nextSeq = () => ++seq;
  let idn = 0; const nid = (p) => `${p}${(++idn).toString(36)}`;
  const doctors = DOCTORS.map((d) => ({ ...d, off: [...d.off] }));
  const procs = PROCS.map((p) => ({ ...p }));
  const P = Object.fromEntries(procs.map((p) => [p.id, p]));
  const D = Object.fromEntries(doctors.map((d) => [d.id, d]));
  const patients = []; const chart = []; const plans = []; const appts = []; const payments = []; const xrays = [];

  const workDay = (did, date) => { let x = date; for (let i = 0; i < 8 && !worksOn(D[did], x); i++) x = iso(addDays(x, 1)); return x; };
  const workDayBack = (did, date) => { let x = date; for (let i = 0; i < 8 && !worksOn(D[did], x); i++) x = iso(addDays(x, -1)); return x; };
  const free = (did, chair, pid, date, start, dur) => !appts.some((a) => a.date === date && isBusy(a) && (a.did === did || a.chair === chair || a.pid === pid) && toMin(a.time) < start + dur && start < toMin(a.time) + a.dur);
  function place(pid, did, date, dur) {
    const dd = D[did]; if (!worksOn(dd, date)) return null;
    const from = toMin(dd.from); const to = toMin(dd.to);
    const starts = []; for (let m = from; m + dur <= to; m += 15) starts.push(m);
    const off = Math.floor(r() * starts.length);
    for (let k = 0; k < starts.length; k++) {
      const m = starts[(off + k) % starts.length];
      for (const ch of shuffle(CHAIR_IDS)) if (free(did, ch, pid, date, m, dur)) return { time: fromMin(m), chair: ch };
    }
    return null;
  }
  function addAppt(o) { const a = { id: nid('a'), note: '', planId: '', stepId: '', sess: 0, ...o }; if (a.date === T && a.status === 'booked') a.auto = true; appts.push(a); return a; }
  function addChart(pid, tooth, cond, date, did, note) { chart.push({ id: nid('c'), pid, tooth, cond, date, did, note, seq: nextSeq() }); }
  const method = () => pick(['كاش', 'كاش', 'كاش', 'فيزا', 'إنستاباي', 'إنستاباي', 'فودافون كاش']);
  function addPay(pid, planId, date, amount, note = '') { if (amount > 0) payments.push({ id: nid('m'), pid, planId, date, amount, method: method(), note }); }

  // ---- patients
  const N = 52; const phones = new Set();
  for (let i = 0; i < N; i++) {
    const kid = i < 3;
    const female = r() < 0.52;
    // orthodontic patients are mostly teenagers and young adults
    const y = kid ? 6 + Math.floor(r() * 4) : isOrthoSlot(i) ? 13 + Math.floor(r() * 15) : 17 + Math.floor(r() * 50);
    const birth = iso(addDays(T, -Math.round(y * 365.25 + r() * 330)));
    const pool = r() < 0.7 ? NAMES.muslim : NAMES.christian;
    const first = pick(female ? pool.f : pool.m); const father = pick(pool.father.filter((x) => x !== first)); const last = pick(pool.last.filter((x) => x !== father));
    let phone; do { phone = pick(['010', '011', '012', '015']) + String(Math.floor(r() * 9e7) + 1e7).padStart(8, '0').slice(0, 8); } while (phones.has(phone) || !normPhone(phone));
    phones.add(phone);
    const med = { diabetes: false, bp: false, anest: false, pen: false, thin: false, preg: false };
    if (!kid) {
      if (y >= 40 && chance(0.2)) med.diabetes = true;
      if (y >= 40 && chance(0.22)) med.bp = true;
      if (y >= 55 && chance(0.25)) med.thin = true;
      if (chance(0.06)) med.anest = true;
      if (chance(0.09)) med.pen = true;
      // orthodontic treatment is not started during a pregnancy, so the ortho slots get none
      if (female && y >= 22 && y <= 38 && !isOrthoSlot(i) && chance(0.12)) med.preg = true;
    }
    let medNote = '';
    if (med.thin) medNote = pick([female ? 'بتاخد أسبرين 81 يوميا' : 'بياخد أسبرين 81 يوميا', 'على وارفارين، لازم تحليل سيولة قبل أي خلع']);
    else if (med.anest) medNote = 'حصل تعب مع بنج فيه أدرينالين قبل كده، يُفضّل بنج من غير أدرينالين';
    else if (med.preg) medNote = `حامل في الشهر ${pick(['الرابع', 'الخامس', 'السادس'])}، تجنب الأشعة إلا للضرورة، والتبييض يتأجل لبعد الولادة`;
    patients.push({ id: 'p' + (i + 1), code: 'L-' + (1001 + i), name: `${first} ${father} ${last}`, gender: female ? 'أنثى' : 'ذكر', birth, phone, med, medNote, notes: '', created: T, kid });
  }
  // A few fixed cases so every screen has something to show.
  const pen = patients.find((p) => !p.kid && !p.med.pen && !p.med.anest && ageYears(p.birth) > 25);
  pen.med.pen = true;
  // One pregnant patient with a root canal plan, so the pregnancy alert and the X-ray rule show on a real file.
  const PREG_TMPL = ['rctCrown', 'rctOnly'];
  if (!patients.some((p, i) => p.med.preg && PREG_TMPL.includes(TMPL[i % TMPL.length]))) {
    const i = patients.findIndex((p, k) => !p.kid && p.gender === 'أنثى' && ageYears(p.birth) >= 22 && ageYears(p.birth) <= 38 && !p.med.thin && !p.med.anest && PREG_TMPL.includes(TMPL[k % TMPL.length]));
    if (i >= 0) { const p = patients[i]; p.med.preg = true; p.medNote = 'حامل في الشهر الخامس، تجنب الأشعة إلا للضرورة، والتبييض يتأجل لبعد الولادة'; }
  }

  // ---- plans
  const tmpl = (p, idx) => {
    if (p.kid) return 'kid';
    const kind = TMPL[idx % TMPL.length];
    // whitening, implants and wisdom tooth surgery wait until after the birth
    if (p.med.preg && ['whiten', 'implant', 'implantMissing', 'wisdom'].includes(kind)) return 'cleanOnly';
    return kind;
  };
  patients.forEach((p, idx) => {
    const kind = tmpl(p, idx);
    const age = ageYears(p.birth);
    const teeth = {}; // current condition while building
    const setT = (n, c, date, did, note) => { teeth[n] = c; addChart(p.id, n, c, date, did, note); };
    let S = null; let steps = []; let did = 'd1'; let title = '';
    const proposed = kind !== 'none' && chance(0.16);
    if (kind === 'ortho') S = iso(addDays(T, -(proposed ? 3 + Math.floor(r() * 8) : 25 + Math.floor(r() * 230))));
    else if (kind !== 'none' && kind !== 'cleanOnly') S = iso(addDays(T, -(proposed ? 2 + Math.floor(r() * 9) : 3 + Math.floor(r() * 70))));
    else if (kind === 'cleanOnly') S = iso(addDays(T, -(2 + Math.floor(r() * 40))));
    // first visit before everything
    const created = iso(addDays(S || T, -(30 + Math.floor(r() * 600))));
    p.created = created;
    // baseline chart at the first visit
    if (p.kid) {
      for (const n of TEETH.child) if ([54, 64, 74, 84, 55, 65, 75, 85].includes(n) && chance(0.12)) setT(n, 'filling', created, 'd1', 'حشو قديم');
    } else {
      for (const n of TEETH.adult) {
        const pos = n % 10;
        if (pos === 8 && chance(age > 30 ? 0.3 : 0.18)) { setT(n, 'missing', created, 'd1', 'مش موجود في الكشف الأول'); continue; }
        if (pos >= 4 && pos <= 7) {
          const x = r();
          if (x < 0.08) setT(n, 'filling', created, 'd1', 'حشو قديم');
          else if (x < 0.1 && age > 30) { setT(n, 'rct', created, 'd1', 'عصب قديم'); setT(n, 'crown', created, 'd1', 'تاج قديم'); }
          else if (x < 0.115 && age > 35 && pos >= 6) setT(n, 'missing', created, 'd1', 'اتخلع قبل كده برّه العيادة');
        } else if (chance(0.025)) setT(n, 'filling', created, 'd1', 'حشو قديم');
      }
    }
    const soundPost = () => shuffle(POSTERIOR).filter((n) => !teeth[n]);
    if (kind === 'rctCrown' || kind === 'rctOnly') {
      const t = soundPost()[0];
      steps = kind === 'rctCrown' ? [['rct', t], ['crown', t]] : [['rct', t]];
      if (chance(0.5)) { const t2 = soundPost().find((n) => n !== t); if (t2) steps.push(['fill', t2]); }
      title = kind === 'rctCrown' ? `علاج عصب وتاج على ${toothRef(t)}` : `علاج عصب على ${toothRef(t)}`;
    } else if (kind === 'fills') {
      const ts = soundPost().slice(0, 2 + Math.floor(r() * 2)).sort((a, b) => a - b);
      steps = ts.map((t) => ['fill', t]);
      if (chance(0.5)) steps.unshift(['clean', 0]);
      title = `حشو ${joinTeeth(ts)}`;
    } else if (kind === 'cleanFill') { const t = soundPost()[0]; steps = [['clean', 0], ['fill', t]]; title = `تنظيف وحشو ${toothRef(t)}`; }
    else if (kind === 'wisdom') {
      const t = [38, 48, 28, 18].find((n) => teeth[n] !== 'missing');
      if (t) { steps = [['xray', t], ['surg', t]]; did = 'd3'; title = `خلع جراحي لضرس العقل ${t}`; }
    } else if (kind === 'implant') {
      const t = [36, 46, 26, 16].find((n) => !teeth[n]);
      if (t) { steps = [['ext', t], ['implant', t]]; did = 'd3'; title = `خلع وزرعة مكان ${toothRef(t)}`; }
    } else if (kind === 'implantMissing') {
      const t = [36, 46, 26, 16].find((n) => teeth[n] !== 'crown');
      if (t) { if (teeth[t] !== 'missing') setT(t, 'missing', created, 'd1', 'اتخلع قبل كده برّه العيادة'); steps = [['implant', t]]; did = 'd3'; title = `زرعة مكان ${toothRef(t)}`; }
    } else if (kind === 'ortho') { steps = [['ortho', 0]]; did = 'd2'; title = 'تقويم ثابت للفكين'; }
    else if (kind === 'whiten') { steps = [['clean', 0], ['whiten', 0]]; title = 'تنظيف وتبييض'; }
    else if (kind === 'kid') {
      const ts = shuffle([74, 75, 84, 85, 64, 54]).filter((n) => !teeth[n]).slice(0, 2).sort((a, b) => a - b);
      steps = ts.map((t) => ['fill', t]); title = `حشو ضروس لبنية ${joinTeeth(ts)}`;
    }

    if (kind === 'cleanOnly') {
      // one finished cleaning visit, paid
      const d = workDayBack('d1', S);
      const pl = d >= iso(addDays(T, -14)) && d < T ? place(p.id, 'd1', d, 30) : null;
      if (pl) addAppt({ pid: p.id, did: 'd1', date: d, ...pl, dur: 30, proc: 'clean', status: 'done', note: sessionText('clean', 0) });
      addPay(p.id, '', d, P.clean.price, 'تنظيف وإزالة جير');
      return;
    }
    if (!steps.length || !S) return;

    // examination that led to the plan
    S = workDayBack(did === 'd2' ? 'd2' : 'd1', S);
    const examDoc = did === 'd2' ? 'd2' : 'd1';
    if (S < T) {
      const pl = place(p.id, examDoc, S, 15);
      if (pl) addAppt({ pid: p.id, did: examDoc, date: S, ...pl, dur: 15, proc: 'exam', status: 'done', note: 'كشف وتشخيص، واتعملت خطة علاج' });
    }
    addPay(p.id, '', S, P.exam.price, 'كشف وتشخيص');
    for (const [pr, t] of steps) {
      if (!t) continue;
      if (pr === 'fill') setT(t, 'caries', S, examDoc, 'تسوس محتاج حشو');
      if (pr === 'rct') setT(t, 'caries', S, examDoc, 'تسوس عميق واصل للعصب');
      if (pr === 'ext') setT(t, 'caries', S, examDoc, 'ضرس متآكل ومينفعش يتصلح، محتاج خلع');
    }
    if (steps.some(([pr]) => ['rct', 'implant', 'surg'].includes(pr))) {
      const t = steps.find(([pr]) => ['rct', 'implant', 'surg'].includes(pr))[1];
      const upperWisdom = t === 18 || t === 28;
      // In pregnancy only a small film on the tooth, with a lead apron, never a panoramic for one tooth.
      const kindPick = pick(['بانوراما', 'صغيرة على سن']);
      xrays.push({ id: nid('x'), pid: p.id, date: S, kind: p.med.preg ? 'صغيرة على سن' : kindPick, tooth: t, did: examDoc,
        note: (p.med.preg ? 'اتعملت بواقي رصاص على البطن والرقبة لأن المريضة حامل. ' : '') + (steps[0][0] === 'rct' ? `تسوس عميق في ${toothRef(t)} قريب من العصب، والقنوات واضحة`
          : steps.some(([pr]) => pr === 'surg') ? (upperWisdom ? `ضرس العقل ${t} مدفون جزئيا ومايل، وجذوره قريبة من الجيب الفكي` : `ضرس العقل ${t} مدفون جزئيا ومايل، بعيد عن العصب السفلي`)
            : `العضم مكان ${toothRef(t)} كويس للزرعة، والارتفاع مناسب`) });
    }
    if (kind === 'ortho') xrays.push({ id: nid('x'), pid: p.id, date: S, kind: 'سيفالومتري', tooth: 0, did: 'd2', note: 'زحام في الأسنان الأمامية تحت، والفك العلوي مناسب. محتاج تقويم ثابت حوالي سنة.' });

    const plan = { id: nid('t'), pid: p.id, did, title, created: S, accepted: !proposed, acceptedOn: proposed ? '' : S, discount: 0, inst: 1, note: '', steps: [] };
    plan.steps = steps.map(([pr, t]) => ({ id: nid('s'), proc: pr, tooth: t || 0, price: P[pr].price, sessions: P[pr].sessions, done: false, doneOn: '', log: [] }));
    const total = sum(plan.steps, (s) => s.price);
    if (total >= 5000 && chance(0.5)) plan.discount = Math.round(total * pick([0.05, 0.1]) / 50) * 50;
    plan.inst = total >= 15000 ? pick([4, 6]) : total >= 4000 ? pick([2, 3]) : 1;
    plans.push(plan);
    if (proposed) return;

    // Walk the sessions in order. Past ones are logged, today's is booked (advanceDay moves it along the
    // clock), and the first one ahead is booked if it falls in the next two weeks.
    const net = total - plan.discount;
    const per = Math.ceil(net / plan.inst / 50) * 50;
    let paid = 0; let payCount = 0;
    const payOn = (date) => {
      if (payCount >= plan.inst || paid >= net) return;
      const amt = Math.min(per, net - paid); paid += amt; payCount++;
      addPay(p.id, plan.id, date, amt, `الدفعة ${ordinalF(payCount - 1)}`);
    };
    let prev = S; let stop = false; let first = true;
    const skipBooking = chance(0.12);
    for (const st of plan.steps) {
      for (let k = 0; k < st.sessions && !stop; k++) {
        const gap = first ? (kind === 'ortho' ? 7 : 2 + Math.floor(r() * 5)) : gapFor(st.proc, k) + Math.floor(r() * 3);
        first = false;
        let date = workDay(did, iso(addDays(prev, gap)));
        // pull some upcoming sessions to today so the front desk has plan work today
        if (date > T && date <= iso(addDays(T, 9)) && worksOn(D[did], T) && iso(addDays(prev, 4)) <= T && chance(0.45)) date = T;
        const dur = sessMins(P[st.proc], k);
        if (date < T) {
          const log = { id: nid('l'), date, did, text: sessionText(st.proc, k), note: ((x) => (Array.isArray(x) ? g(p, x[0], x[1]) : x))(pick(SESSION_NOTES)), apptId: '' };
          if (date >= iso(addDays(T, -14))) {
            const pl = place(p.id, did, date, dur);
            if (pl) { const a = addAppt({ pid: p.id, did, date, ...pl, dur, proc: st.proc, planId: plan.id, stepId: st.id, sess: k + 1, status: 'done' }); log.apptId = a.id; }
          }
          st.log.push(log); payOn(date);
          if (k + 1 >= st.sessions) { st.done = true; st.doneOn = date; if (st.tooth && P[st.proc].cond) setT(st.tooth, P[st.proc].cond, date, did, `${P[st.proc].name} خلص`); }
          prev = date;
        } else {
          if (date === T || (!skipBooking && date <= iso(addDays(T, 14)))) {
            const pl = place(p.id, did, date, dur);
            if (pl) addAppt({ pid: p.id, did, date, ...pl, dur, proc: st.proc, planId: plan.id, stepId: st.id, sess: k + 1, status: 'booked' });
          }
          stop = true;
        }
      }
      if (stop) break;
    }
    const allDone = plan.steps.every((s) => s.done);
    if (allDone && paid < net && chance(0.75)) addPay(p.id, plan.id, prev, net - paid, 'تسوية الباقي');
  });

  // ---- visits outside plans: check-ups and cleanings in the last two weeks and the next two
  const loose = patients.filter((p) => !plans.some((t) => t.pid === p.id && !t.steps.every((s) => s.done)));
  const todayOpen = doctors.some((d) => worksOn(d, T));
  for (let i = 0; i < 72; i++) {
    const p = pick(loose);
    const pr = pick(['exam', 'exam', 'clean', 'clean', 'exam']);
    const offset = i < 7 && todayOpen ? 0 : Math.floor(r() * 29) - 14;
    const date = workDay('d1', iso(addDays(T, offset)));
    if (appts.some((x) => x.pid === p.id && x.date === date)) continue;
    const pl = place(p.id, 'd1', date, P[pr].mins);
    if (!pl) continue;
    const status = date < T ? (chance(0.1) ? 'noshow' : 'done') : 'booked';
    addAppt({ pid: p.id, did: 'd1', date, ...pl, dur: P[pr].mins, proc: pr, status, note: status === 'done' ? sessionText(pr, 0) : '' });
    if (status === 'done') addPay(p.id, '', date, P[pr].price, P[pr].name);
  }

  for (const p of patients) delete p.kid;
  const data = {
    seedDay: T, seq,
    clinic: { name: 'عيادة لُجين لطب الأسنان', address: 'عمارة 14، الدور التاني (عنوان تجريبي)', phone: '01005550199' },
    doctors, procs, patients, chart, plans, appts, payments, xrays, ui: { tips: true },
  };
  advanceDay(data);
  return data;
}

// Moves today's untouched sample bookings (auto) along the clock. A booking the visitor touched is left alone.
// Returns true when something changed.
function advanceDay(d) {
  const T = today(); const nowM = minutesNow(); const now = Date.now();
  const P = Object.fromEntries(d.procs.map((p) => [p.id, p]));
  const todays = d.appts.filter((a) => a.auto && a.date === T && ACTIVE.includes(a.status)).sort((a, b) => a.time.localeCompare(b.time));
  if (!todays.length) return false;
  let changed = false;
  const pickMethod = (a) => METHODS[[...a.id].reduce((t, c) => t + c.charCodeAt(0), 0) % 3 === 0 ? 2 : 0];
  for (const a of todays) {
    if (toMin(a.time) + a.dur > nowM) continue;
    changed = true; a.status = 'done'; a.auto = false; delete a.arrivedAt;
    const pr = P[a.proc] || { name: '', price: 0, cond: '' };
    const t = a.planId ? d.plans.find((x) => x.id === a.planId) : null;
    const s = t ? t.steps.find((x) => x.id === a.stepId) : null;
    if (t && s && !s.done) {
      const k = s.log.length;
      s.log.push({ id: uid('l'), date: a.date, did: a.did, text: sessionText(s.proc, k), note: '', apptId: a.id });
      a.sess = k + 1;
      if (k + 1 >= s.sessions) {
        s.done = true; s.doneOn = a.date;
        if (s.tooth && pr.cond) { d.seq += 1; d.chart.push({ id: uid('c'), pid: t.pid, tooth: s.tooth, cond: pr.cond, date: a.date, did: a.did, note: `${pr.name} خلص`, seq: d.seq }); }
      }
      if (t.accepted) {
        const total = sum(t.steps, (x) => x.price); const net = total - Math.min(t.discount, total);
        const pays = d.payments.filter((m) => m.planId === t.id); const paid = sum(pays, (m) => m.amount);
        if (pays.length < t.inst && paid < net) d.payments.push({ id: uid('m'), pid: t.pid, planId: t.id, date: a.date, amount: Math.min(Math.ceil(net / t.inst / 50) * 50, net - paid), method: pickMethod(a), note: `الدفعة ${ordinalF(pays.length)}` });
      }
    } else {
      a.note = a.note || sessionText(a.proc, 0);
      if (pr.price > 0) d.payments.push({ id: uid('m'), pid: a.pid, planId: '', date: a.date, amount: pr.price, method: pickMethod(a), note: pr.name });
    }
  }
  // the visit whose time is now is on the chair, if the chair and the dentist are free
  for (const a of todays) {
    if (a.status === 'done' || a.status === 'in') continue;
    const s = toMin(a.time);
    if (s <= nowM && nowM < s + a.dur && !d.appts.some((x) => x !== a && x.date === T && x.status === 'in' && (x.chair === a.chair || x.did === a.did))) {
      a.status = 'in'; a.arrivedAt = now - (nowM - s + 6) * 60000; changed = true;
    }
  }
  // the next two within the hour are already in the waiting room
  const already = d.appts.filter((a) => a.date === T && a.status === 'arrived').length;
  todays.filter((a) => a.status === 'booked' && toMin(a.time) > nowM && toMin(a.time) - nowM <= 60).slice(0, Math.max(0, 2 - already))
    .forEach((a, i) => { a.status = 'arrived'; a.arrivedAt = now - (4 + i * 7) * 60000; changed = true; });
  return changed;
}

// ------------------------------------------------------------------ store + validation
const STATUS = {
  booked: ['محجوز', 'neutral'], arrived: ['وصل ومستني', 'warn'], in: ['على الكرسي', 'info'],
  done: ['خلص', 'ok'], noshow: ['ماجاش', 'bad'], cancelled: ['اتلغى', 'neutral'],
};
const ACTIVE = ['booked', 'arrived', 'in'];
const PROC_IDS = new Set(PROCS.map((p) => p.id));

// Limits shared by the forms and the stored-data check below, so a form never saves what the check would refuse.
const LIM = { discount: 2000000, payment: 2000000, steps: 40, stepLog: 60, sess: 60, patients: 3000 };
// Everything read back from localStorage is checked deeply. Anything off means a fresh seed.
// o.forSave: a copy about to be saved. The day check only matters on load (a page left open past midnight
// still saves, and the next load starts the new day's data).
function validData(d, o = {}) {
  if (!o.forSave && d.seedDay !== today()) return false;
  if (!validDate(d.seedDay)) return false;
  if (!intIn(d.seq, 0, 1e9)) return false;
  const c = d.clinic;
  if (!isObj(c) || !str(c.name, 50) || !c.name.trim() || !str(c.address, 90) || !str(c.phone, 20)) return false;
  if (!isObj(d.ui) || typeof d.ui.tips !== 'boolean') return false;
  if (![d.doctors, d.procs, d.patients, d.chart, d.plans, d.appts, d.payments, d.xrays].every(Array.isArray)) return false;
  if (d.doctors.length !== DOCTORS.length || d.procs.length !== PROCS.length || d.patients.length > LIM.patients || d.chart.length > 60000 || d.plans.length > 5000 || d.appts.length > 20000 || d.payments.length > 20000 || d.xrays.length > 5000) return false;
  const docIds = new Set();
  for (const x of d.doctors) {
    if (!isObj(x) || !idOk(x.id) || docIds.has(x.id)) return false;
    docIds.add(x.id);
    if (!str(x.name, 60) || !x.name || !str(x.spec, 60) || !str(x.short, 30) || !/^#[0-9a-f]{6}$/i.test(x.color)) return false;
    if (!validTime(x.from) || !validTime(x.to) || x.from >= x.to) return false;
    if (!Array.isArray(x.off) || x.off.length > 6 || !x.off.every((n) => intIn(n, 0, 6))) return false;
  }
  const procIds = new Set();
  for (const x of d.procs) {
    if (!isObj(x) || !PROC_IDS.has(x.id) || procIds.has(x.id)) return false;
    procIds.add(x.id);
    if (!str(x.name, 60) || !x.name.trim() || !str(x.short, 24) || !x.short.trim() || !DURS.includes(x.mins) || !intIn(x.sessions, 1, 24) || !intIn(x.price, 0, 500000)) return false;
    if (!(x.cond === '' || own(CONDS, x.cond)) || typeof x.tooth !== 'boolean' || !docIds.has(x.did)) return false;
  }
  const patIds = new Set();
  for (const p of d.patients) {
    if (!isObj(p) || !idOk(p.id) || patIds.has(p.id)) return false;
    patIds.add(p.id);
    if (!str(p.code, 20) || !str(p.name, 80) || !p.name.trim() || !str(p.phone, 16) || !validDate(p.birth) || !validDate(p.created)) return false;
    if (!['ذكر', 'أنثى'].includes(p.gender) || !str(p.medNote, 200) || !str(p.notes, 400) || !isObj(p.med)) return false;
    if (!MED_KEYS.every((k) => typeof p.med[k] === 'boolean')) return false;
    if (p.dent !== undefined && !(isObj(p.dent) && Object.entries(p.dent).every(([k, v]) => MIXED_KEYS.has(k) && (v === 'b' || v === 'p')))) return false;
  }
  const chartIds = new Set();
  for (const x of d.chart) {
    if (!isObj(x) || !idOk(x.id) || chartIds.has(x.id) || !patIds.has(x.pid)) return false;
    chartIds.add(x.id);
    if (!ALL_TEETH.has(x.tooth) || !own(CONDS, x.cond) || !validDate(x.date) || !docIds.has(x.did) || !str(x.note, 300) || !intIn(x.seq, 0, 1e9)) return false;
  }
  const planIds = new Set(); const stepIds = new Set(); const logApptIds = [];
  for (const t of d.plans) {
    if (!isObj(t) || !idOk(t.id) || planIds.has(t.id) || !patIds.has(t.pid) || !docIds.has(t.did)) return false;
    planIds.add(t.id);
    if (!str(t.title, 80) || !t.title.trim() || !validDate(t.created) || typeof t.accepted !== 'boolean' || !(t.acceptedOn === '' || validDate(t.acceptedOn))) return false;
    if (!intIn(t.discount, 0, LIM.discount) || !intIn(t.inst, 1, 12) || !str(t.note, 400) || !Array.isArray(t.steps) || t.steps.length > LIM.steps) return false;
    for (const s of t.steps) {
      if (!isObj(s) || !idOk(s.id) || stepIds.has(s.id)) return false;
      stepIds.add(s.id);
      if (!procIds.has(s.proc) || !(s.tooth === 0 || ALL_TEETH.has(s.tooth)) || !intIn(s.price, 0, 500000) || !intIn(s.sessions, 1, 24)) return false;
      if (typeof s.done !== 'boolean' || !(s.doneOn === '' || validDate(s.doneOn)) || !Array.isArray(s.log) || s.log.length > LIM.stepLog) return false;
      for (const l of s.log) {
        if (!isObj(l) || !idOk(l.id) || !validDate(l.date) || !docIds.has(l.did) || !str(l.text, 300) || !str(l.note, 300) || !(l.apptId === '' || idOk(l.apptId))) return false;
        if (l.apptId) logApptIds.push(l.apptId);
      }
    }
    if (t.discount > sum(t.steps, (s) => s.price)) return false;
  }
  const apptIds = new Set();
  for (const a of d.appts) {
    if (!isObj(a) || !idOk(a.id) || apptIds.has(a.id)) return false;
    apptIds.add(a.id);
    if (!patIds.has(a.pid) || !docIds.has(a.did) || !CHAIR_IDS.includes(a.chair) || !own(STATUS, a.status) || !validDate(a.date) || !validTime(a.time) || !DURS.includes(a.dur)) return false;
    if (!procIds.has(a.proc) || !(a.planId === '' || planIds.has(a.planId)) || !(a.stepId === '' || stepIds.has(a.stepId)) || !intIn(a.sess, 0, LIM.sess) || !str(a.note, 400)) return false;
    if (a.arrivedAt !== undefined && !numIn(a.arrivedAt, 0, 9e15)) return false;
    if (a.auto !== undefined && typeof a.auto !== 'boolean') return false;
  }
  if (!logApptIds.every((x) => apptIds.has(x))) return false;
  const payIds = new Set();
  for (const m of d.payments) {
    if (!isObj(m) || !idOk(m.id) || payIds.has(m.id) || !patIds.has(m.pid) || !(m.planId === '' || planIds.has(m.planId))) return false;
    payIds.add(m.id);
    if (!validDate(m.date) || !intIn(m.amount, 1, LIM.payment) || !METHODS.includes(m.method) || !str(m.note, 200)) return false;
  }
  const xIds = new Set();
  for (const x of d.xrays) {
    if (!isObj(x) || !idOk(x.id) || xIds.has(x.id) || !patIds.has(x.pid)) return false;
    xIds.add(x.id);
    if (!validDate(x.date) || !str(x.kind, 40) || !(x.tooth === 0 || ALL_TEETH.has(x.tooth)) || !docIds.has(x.did) || !str(x.note, 600) || !x.note.trim()) return false;
  }
  return true;
}

const store = createStore(STORE_KEY, VERSION, seed, validData);
const db = () => store.data;
const findDoc = (id) => db().doctors.find((d) => d.id === id) || null;
const findPat = (id) => db().patients.find((p) => p.id === id) || null;
const findPlan = (id) => db().plans.find((t) => t.id === id) || null;
const findProc = (id) => db().procs.find((p) => p.id === id) || null;
const GHOST_DOC = { id: '', name: 'دكتور غير معروف', spec: '', short: '', color: '#8a9599', from: '00:00', to: '00:15', off: [0, 1, 2, 3, 4, 5, 6] };
const GHOST_PAT = { id: '', code: '', name: 'مريض غير معروف', gender: '', birth: '', phone: '', med: {}, medNote: '', notes: '', created: '' };
const GHOST_PROC = { id: '', name: 'إجراء غير معروف', short: 'إجراء', mins: 30, sessions: 1, price: 0, cond: '', tooth: false, did: '' };
const doc = (id) => findDoc(id) || GHOST_DOC;
const pat = (id) => findPat(id) || GHOST_PAT;
const proc = (id) => findProc(id) || GHOST_PROC;
const nextSeq = () => { db().seq += 1; return db().seq; };
const STATUS_F = { arrived: 'وصلت ومستنية', noshow: 'ماجتش' };
const statusText = (s, p) => (p && p.gender === 'أنثى' && STATUS_F[s]) || (STATUS[s] || ['غير معروف'])[0];
const statusBadge = (s, p) => badge(statusText(s, p), (STATUS[s] || [0, 'neutral'])[1]);
// Every change goes through here: session numbers on bookings follow the sessions really logged, then save.
function renumberSessions() {
  const byStep = new Map();
  for (const a of db().appts) if (a.stepId && ACTIVE.includes(a.status)) { if (!byStep.has(a.stepId)) byStep.set(a.stepId, []); byStep.get(a.stepId).push(a); }
  for (const t of db().plans) for (const s of t.steps) {
    s.log.forEach((l, k) => { if (l.apptId) { const a = db().appts.find((x) => x.id === l.apptId); if (a) a.sess = k + 1; } });
    const up = (byStep.get(s.id) || []).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    up.forEach((a, i) => { a.sess = s.log.length + i + 1; });
  }
}
function commit() { renumberSessions(); return store.save(); }

// ------------------------------------------------------------------ domain
function chartOf(pid) {
  const rows = db().chart.filter((x) => x.pid === pid).sort((a, b) => a.date.localeCompare(b.date) || a.seq - b.seq);
  const cond = new Map();
  for (const x of rows) cond.set(x.tooth, x.cond);
  return { rows, cond };
}
const stepStatus = (s) => (s.done ? 'done' : s.log.length ? 'doing' : 'planned');
const STEP_STATUS = { planned: ['مخطط', 'neutral'], doing: ['جاري', 'info'], done: ['خلص', 'ok'] };
const stepBadge = (s) => { const [l, t] = STEP_STATUS[stepStatus(s)]; return badge(l, t); };
const stepLabel = (s) => `${proc(s.proc).short}${s.tooth ? ' ' + s.tooth : ''}`;
const stepLong = (s) => `${proc(s.proc).name}${s.tooth ? ` على ${toothRef(s.tooth)}` : ''}`;
// Share of a step's price that each of its sessions is worth, so "مستحق دلوقتي" follows the real work:
// an implant is mostly paid for at placement (60%), the suture removal is worth nothing and the crown is the rest (40%);
// root canal 40% for the first session and the rest spread; crown 40% for the preparation and 60% when it is fixed;
// ortho 30% for bonding and the rest spread over the monthly visits. Other procedures: equal shares.
const FIRST_SHARE = { rct: 0.4, crown: 0.4, ortho: 0.3 };
function sessWeights(procId, n) {
  if (n <= 1) return [1];
  if (procId === 'implant') return n === 2 ? [0.6, 0.4] : [0.6, ...Array(n - 2).fill(0), 0.4]; // visits between placement and crown are check-ups
  const first = FIRST_SHARE[procId];
  if (first === undefined) return Array(n).fill(1 / n);
  return [first, ...Array(n - 1).fill((1 - first) / (n - 1))];
}
// Value of the work done on a step so far.
const stepEarned = (s) => (s.done ? s.price : s.price * sum(sessWeights(s.proc, s.sessions).slice(0, Math.min(s.log.length, s.sessions))));
const pctText = (x) => `${Math.round(x * 100)}%`;
// One line per procedure in the plan that has more than one session, saying what each session is worth.
const FIRST_LABEL = { rct: 'الجلسة الأولى', crown: 'البرد والمقاس', ortho: 'تركيب التقويم' };
const FIRST_AFTER = { rct: 'بعدها', crown: 'بعده', ortho: 'بعده' };
function shareText(procId, n) {
  if (n <= 1) return 'جلسة واحدة بسعر الخطوة كله';
  if (procId === 'implant') return n === 3 ? 'تركيب الزرعة 60%، وفك الغرز من غير تمن، والتاج 40%' : `تركيب الزرعة 60%، والتاج 40%${n > 3 ? '، والزيارات اللي بينهم متابعة من غير تمن' : ''}`;
  if (procId === 'crown' && n === 2) return 'البرد والمقاس 40%، وتثبيت التاج 60%';
  const first = FIRST_SHARE[procId];
  if (first === undefined) return 'كل جلسة ليها نفس النصيب من السعر';
  const lead = `${FIRST_LABEL[procId]} ${pctText(first)}`;
  if (n === 2) return `${lead}، والجلسة التانية ${pctText(1 - first)}`;
  const each = (1 - first) / (n - 1) * 100;
  return Math.abs(each - Math.round(each)) < 1e-9 ? `${lead}، وكل جلسة ${FIRST_AFTER[procId]} ${pctText(each / 100)}` : `${lead}، والباقي متقسم بالتساوي على ${nSess(n - 1)} ${FIRST_AFTER[procId]}`;
}
// remaining: what is left of the whole plan. due: value of the sessions already done minus what was paid,
// which is the only money a patient really owes today.
function planMoney(t) {
  const total = sum(t.steps, (s) => s.price);
  const discount = Math.min(t.discount, total);
  const net = total - discount;
  const pays = db().payments.filter((m) => m.planId === t.id).sort((a, b) => a.date.localeCompare(b.date));
  const paid = sum(pays, (m) => m.amount);
  const doneValue = sum(t.steps, stepEarned);
  const earned = total ? Math.round(doneValue * net / total) : 0;
  return { total, discount, net, paid, earned, due: t.accepted ? Math.max(0, earned - paid) : 0, remaining: Math.max(0, net - paid), over: Math.max(0, paid - net), pays, per: t.inst > 1 ? Math.ceil(net / t.inst / 50) * 50 : net };
}
function planState(t) {
  if (t.steps.length && t.steps.every((s) => s.done)) return 'done';
  if (!t.accepted) return 'proposed';
  return 'active';
}
const PLAN_STATE = { proposed: ['مستنية موافقة المريض', 'warn'], active: ['شغالة', 'info'], done: ['خلصت', 'ok'] };
const planBadge = (t) => { const [l, tone] = PLAN_STATE[planState(t)]; return badge(l, tone); };
const nextStepOf = (t) => t.steps.find((s) => !s.done) || null;
const upcomingFor = (stepId) => db().appts.filter((a) => a.stepId === stepId && ACTIVE.includes(a.status)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
// Number of the next session to book for a step, counting sessions already logged and already booked.
const nextSessNo = (s) => s.log.length + upcomingFor(s.id).length + 1;
const sessOf = (s, k) => (k === 1 && s.sessions === 1 ? 'جلسة واحدة' : `الجلسة ${num(k)} من ${num(Math.max(k, s.sessions))}`);
function apptLabel(a) {
  const pr = proc(a.proc);
  const t = a.planId ? findPlan(a.planId) : null;
  const s = t ? t.steps.find((x) => x.id === a.stepId) : null;
  if (!s) return pr.name;
  const base = stepLabel(s);
  return s.sessions > 1 || a.sess > 1 ? `${base}، ${sessOf(s, a.sess || 1)}` : base;
}
function stepOf(a) { const t = a.planId ? findPlan(a.planId) : null; const s = t ? t.steps.find((x) => x.id === a.stepId) : null; return t && s ? { t, s } : null; }
const activePlans = (pid) => db().plans.filter((t) => t.pid === pid && planState(t) !== 'done');
const patientPlans = (pid) => db().plans.filter((t) => t.pid === pid).sort((a, b) => {
  const o = { active: 0, proposed: 1, done: 2 };
  return o[planState(a)] - o[planState(b)] || b.created.localeCompare(a.created);
});
const dueOf = (pid) => sum(db().plans.filter((t) => t.pid === pid && t.accepted), (t) => planMoney(t).due);
const leftOf = (pid) => sum(db().plans.filter((t) => t.pid === pid && t.accepted), (t) => planMoney(t).remaining);
// A procedure on a tooth that is not there (extracted or missing) or is an implant makes no sense.
const ON_GONE = ['implant', 'xray'];
const ON_IMPLANT = ['xray', 'crown'];
function toothProblem(procId, cond) {
  if ((cond === 'extracted' || cond === 'missing') && !ON_GONE.includes(procId)) return `مفيش سن في المكان ده (${CONDS[cond]} في الرسم)، فمينفعش عليه غير زرعة أو أشعة`;
  if (cond === 'implant' && !ON_IMPLANT.includes(procId)) return 'المكان ده فيه زرعة، فمينفعش عليه غير تاج أو أشعة';
  return '';
}
const toothCond = (pid, n) => chartOf(pid).cond.get(n) || 'sound';
// Last session of a plan that is logged or booked, so a new plan session is never put before it.
function lastPlanSession(t) {
  let last = null;
  for (const s of t.steps) {
    for (const l of s.log) if (!last || l.date > last.date) last = { date: l.date, end: '', s, k: s.log.indexOf(l) + 1, booked: false };
    for (const a of upcomingFor(s.id)) { const end = endOf(a); if (!last || a.date + end > last.date + (last.end || '')) last = { date: a.date, end, s, k: a.sess, booked: true, a }; }
  }
  return last;
}
const chartModeOf = (p) => chartMode.get(p.id) || defaultMode(ageYears(p.birth));
// The tooth shown at one position of the mixed chart: the dentist's switch for this patient, else the tooth an
// unfinished plan step is on, else the one usually there at this age.
function mixedTooth(p, q, pos, age, pend, useSwitch = true) {
  const perm = q * 10 + pos;
  if (pos > 5) return perm;
  const baby = perm + 40;
  const sw = useSwitch && isObj(p.dent) && own(p.dent, String(perm)) ? p.dent[String(perm)] : '';
  if (sw === 'p') return perm;
  if (sw === 'b') return baby;
  if (pend.has(perm) !== pend.has(baby)) return pend.has(perm) ? perm : baby;
  return age >= ERUPT[q <= 2 ? 'upper' : 'lower'][pos] ? perm : baby;
}
const pendingTeeth = (pid) => { const out = new Set(); for (const t of activePlans(pid)) for (const s of t.steps) if (s.tooth && !s.done) out.add(s.tooth); return out; };
// Rows of the chart, the patient's right on the viewer's left: [[q1 or q5], [q2 or q6]] over [[q4 or q8], [q3 or q7]].
function rowsOf(p, mode) {
  if (mode !== 'mixed') return ROWS[mode];
  const age = ageYears(p.birth); const pend = pendingTeeth(p.id);
  const charted = chartOf(p.id).cond;
  const last = age >= SECOND_MOLAR_AGE || [17, 27, 37, 47].some((n) => charted.has(n) || pend.has(n)) ? 7 : 6;
  const side = (q, fromBack) => { const list = []; for (let pos = last; pos >= 1; pos--) list.push(mixedTooth(p, q, pos, age, pend)); return fromBack ? list : list.reverse(); };
  return { upper: [side(1, true), side(2, false)], lower: [side(4, true), side(3, false)] };
}
const shownTeeth = (p, mode) => { const r = rowsOf(p, mode); return [...r.upper.flat(), ...r.lower.flat()]; };
const nextApptOf = (pid) => db().appts.filter((a) => a.pid === pid && ACTIVE.includes(a.status) && a.date >= today()).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0] || null;
// The patient's next unfinished step in an accepted plan, for linking a new booking.
// A step whose expected sessions are all logged or booked is skipped, so the suggestion moves to the next step.
function suggestedStep(pid) {
  for (const t of patientPlans(pid)) {
    if (planState(t) !== 'active') continue;
    const s = t.steps.find((x) => !x.done && nextSessNo(x) <= x.sessions) || null;
    if (s) return { t, s };
  }
  return null;
}
// The plan's current step has nothing booked.
const needsBooking = (pid) => patientPlans(pid).some((t) => { if (planState(t) !== 'active') return false; const s = nextStepOf(t); return !!s && !upcomingFor(s.id).length; });

// ------------------------------------------------------------------ booking rules
// Returns '' when the booking is allowed, otherwise the reason in plain words.
function bookingProblem({ pid, did, chair, date, time, dur, ignoreId = null, allowPast = false }) {
  const dd = findDoc(did);
  if (!dd) return 'اختار الدكتور';
  if (!CHAIR_IDS.includes(chair)) return 'اختار الكرسي';
  if (!validDate(date)) return 'اختار يوم صحيح';
  if (!allowPast && date < today()) return 'اليوم ده فات';
  if (date > maxBookDate()) return 'الحجز متاح لحد 3 شهور قدام بس';
  if (!worksOn(dd, date)) return `${dd.name} مش بييجي العيادة يوم ${dayName(date)}`;
  if (!validTime(time) || toMin(time) % 15) return 'اختار ميعاد صحيح';
  if (!DURS.includes(dur)) return 'اختار مدة الجلسة';
  const start = toMin(time); const end = start + dur;
  if (start < toMin(dd.from) || end > toMin(dd.to)) return `${dd.name} موجود من ${fmtTime(dd.from)} لحد ${fmtTime(dd.to)}، والجلسة (${durText(dur)}) لازم تبدأ وتخلص في الوقت ده`;
  if (!allowPast && date === today() && start < minutesNow()) return 'الميعاد ده فات النهارده، اختار ميعاد بعده';
  const clash = db().appts.filter((x) => x.id !== ignoreId && x.date === date && isBusy(x) && toMin(x.time) < end && start < toMin(x.time) + x.dur);
  const range = (x) => `${fmtTime(x.time)} لحد ${fmtTime(fromMin(toMin(x.time) + x.dur))}`;
  const dc = clash.find((x) => x.did === did);
  if (dc) return `الوقت ده بيتداخل مع حجز ${pat(dc.pid).name} عند ${dd.name} (${range(dc)})`;
  const cc = clash.find((x) => x.chair === chair);
  if (cc) return `${chairName(chair)} مشغول في الوقت ده بحجز ${pat(cc.pid).name} (${range(cc)})`;
  if (pid && clash.some((x) => x.pid === pid)) return 'المريض عنده حجز تاني بيتداخل مع الوقت ده';
  return '';
}
// Start times that fit for this dentist, chair (or any chair) and patient.
function freeStarts({ pid, did, chair, date, dur, ignoreId = null }) {
  const dd = findDoc(did);
  if (!dd || !validDate(date) || date < today() || date > maxBookDate() || !worksOn(dd, date) || !DURS.includes(dur)) return [];
  const out = [];
  for (let m = toMin(dd.from); m + dur <= toMin(dd.to); m += 15) {
    const time = fromMin(m);
    const chairs = chair === 'auto' ? CHAIR_IDS : [chair];
    const okChair = chairs.find((c) => !bookingProblem({ pid, did, chair: c, date, time, dur, ignoreId }));
    if (okChair) out.push({ time, chair: okChair });
  }
  return out;
}
function firstFree(o) {
  const T = today();
  const from = o.date && validDate(o.date) && o.date >= T ? o.date : T;
  for (let i = 0; i <= daysBetween(from, maxBookDate()); i++) {
    const date = iso(addDays(from, i));
    const f = freeStarts({ ...o, date });
    if (f.length) return { date, ...f[0] };
  }
  return null;
}

// ------------------------------------------------------------------ shell
const NAV = [
  ['today', 'النهارده', I.today],
  ['schedule', 'المواعيد', I.cal],
  ['patients', 'المرضى', I.users],
  ['money', 'الحسابات', I.wallet],
  ['settings', 'الأسعار والإعدادات', I.gear],
];
const TABS = [['today', 'النهارده', I.today], ['schedule', 'المواعيد', I.cal], ['patients', 'المرضى', I.users], ['money', 'الحسابات', I.wallet], ['settings', 'الأسعار', I.gear]];

const app = $('#app');
const content = h('main', { id: 'main', class: 'content', tabindex: '-1' });
const titleEl = h('span', { class: 'top-title' });
const navLinks = {}; const tabLinks = {};
const brandNames = [];
let waitBadge;

function brand() {
  const nameEl = h('span', { class: 'brand-title' }, db().clinic.name);
  brandNames.push(nameEl);
  return h('a', { class: 'brand', href: '#/today' },
    h('span', { class: 'brand-mark' }, svg(MARK)),
    h('span', { class: 'brand-name' }, nameEl, h('span', { class: 'brand-sub' }, 'نظام الحجز وملفات المرضى')));
}
function updateBrand() { for (const el of brandNames) el.textContent = db().clinic.name; }

function buildShell() {
  brandNames.length = 0;
  waitBadge = h('span', { class: 'nav-n', hidden: true });
  const side = h('aside', { class: 'side', 'aria-label': 'القائمة' },
    brand(),
    h('nav', { 'aria-label': 'أقسام النظام' }, h('ul', { class: 'nav' }, NAV.map(([k, l, ic]) => {
      navLinks[k] = h('a', { href: '#/' + k }, icon(ic), l, k === 'today' ? waitBadge : null);
      return h('li', null, navLinks[k]);
    }))),
    h('div', { class: 'side-foot' },
      h('span', null, 'دخلت باسم: الاستقبال'),
      h('a', { class: 'back-link', href: '../../' }, icon(I.back, 'ic-sm'), 'رجوع للبورتفوليو')));
  const clock = h('span', { class: 'clock' }, fmtDate(today(), { day: true, year: true }));
  const top = h('header', { class: 'topbar' }, brand(), titleEl, h('div', { class: 'top-tools' }, clock,
    h('a', { class: 'icon-btn top-back', href: '../../', 'aria-label': 'رجوع للبورتفوليو' }, icon(I.home)),
    h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => bookDialog({}) }, icon(I.plus), h('span', { class: 'lbl-wide' }, 'حجز جديد'), h('span', { class: 'lbl-narrow' }, 'حجز'))));
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, TABS.map(([k, l, ic]) => (tabLinks[k] = h('a', { href: '#/' + k }, icon(ic), l))));
  mount(app, h('div', { class: 'bg', 'aria-hidden': 'true' }), demoBanner(store, 'كل الأسماء والأرقام والحالات هنا وهمية، وأي تعديل بتعمله بيتحفظ في المتصفح ده بس، والبيانات بترجع لأصلها كل يوم.'),
    h('div', { class: 'shell' }, side, h('div', { class: 'main' }, top, content)), tabbar);
}

function setActive(key, title) {
  for (const [k, a] of [...Object.entries(navLinks), ...Object.entries(tabLinks)]) {
    if (k === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  titleEl.textContent = cleanText(title);
  document.title = cleanText(`${title} | ${db().clinic.name} (نسخة تجريبية)`);
  const waiting = db().appts.filter((a) => a.date === today() && a.status === 'arrived').length;
  waitBadge.hidden = !waiting;
  mount(waitBadge, h('span', { 'aria-hidden': 'true' }, num(waiting)), h('span', { class: 'sr' }, ` ${waiting === 1 ? 'مريض واحد مستني' : `${nPat(waiting)} مستنيين`}`));
}

// ---- keeping keyboard focus across re-renders (same approach as the other demo systems)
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
  return h('div', { class: 'phead' }, h('div', null, kicker ? (kicker instanceof Node ? kicker : h('span', { class: 'kicker' }, kicker)) : null, h('h1', null, title), sub ? h('p', null, sub) : null), actions ? h('div', { class: 'actions' }, actions) : null);
}
// A day picker that shows the date in Arabic; the browser's own calendar opens on press
// (its native text would follow the browser language, for example 12/20/2026).
function datePick({ value, min, max, label, k, onPick }) {
  const inp = h('input', { type: 'date', value, min, max, class: 'dp-in', tabindex: '-1', 'aria-hidden': 'true', dir: 'ltr', onchange: (e) => { if (validDate(e.target.value)) onPick(e.target.value); } });
  const open = () => {
    try { inp.showPicker(); return; } catch (e) { /* older browsers: show the field itself */ }
    inp.classList.add('dp-show'); inp.removeAttribute('tabindex'); inp.removeAttribute('aria-hidden'); inp.setAttribute('aria-label', label); inp.focus();
  };
  const btn = h('button', { type: 'button', class: 'btn btn-sm dp-btn', 'data-k': k, 'aria-label': `${label}: ${fmtDate(value, { day: true, year: true })}. اختار يوم تاني`, onclick: open }, icon(I.cal, 'ic-sm'), fmtDate(value, { day: true }));
  return h('span', { class: 'dp' }, btn, inp);
}
// Date field for forms in Egyptian order: day, month name, year (three lists), with the full Arabic date
// under them. The browser's own date box would show the browser's order, for example 01/10/2027.
// .input is a hidden input holding YYYY-MM-DD (or '' until all three are picked); it gets input and change events.
function dateField(o) {
  const id = uid('f'); const lblId = id + 'l'; const errId = id + 'e'; const outId = id + 'o'; const hintId = o.hint ? id + 'h' : null;
  const lo = validDate(o.min) ? o.min : '1900-01-01'; const hi = validDate(o.max) ? o.max : '2100-12-31';
  const ymin = +lo.slice(0, 4); const ymax = +hi.slice(0, 4);
  const hidden = h('input', { type: 'hidden', name: o.name, min: o.min, max: o.max });
  const desc = [hintId, outId, errId].filter(Boolean).join(' ');
  const mk = (part, what) => h('select', { id: part === 'd' ? id : undefined, class: 'df-' + part, 'data-part': part, 'aria-label': `${o.label}: ${what}`, 'aria-describedby': desc });
  const dS = mk('d', 'اليوم'); const mS = mk('m', 'الشهر'); const yS = mk('y', 'السنة');
  const row = h('div', { class: 'df-row', role: 'group', 'aria-labelledby': lblId }, dS, mS, yS);
  const out = h('small', { id: outId, class: 'df-out' });
  let cur = { y: 0, m: 0, d: 0 };
  const opt = (v, l, on) => h('option', { value: String(v), selected: on }, l);
  const mRange = (y) => [y === ymin ? +lo.slice(5, 7) : 1, y === ymax ? +hi.slice(5, 7) : 12];
  const dRange = (y, m) => {
    const dim = new Date(y, m, 0).getDate();
    return [y === ymin && m === +lo.slice(5, 7) ? +lo.slice(8) : 1, y === ymax && m === +hi.slice(5, 7) ? Math.min(dim, +hi.slice(8)) : dim];
  };
  const value = () => (cur.y && cur.m && cur.d ? `${cur.y}-${pad2(cur.m)}-${pad2(cur.d)}` : '');
  const fit = () => {
    if (cur.y) cur.y = clamp(cur.y, ymin, ymax);
    if (cur.y && cur.m) { const [a, b] = mRange(cur.y); cur.m = clamp(cur.m, a, b); }
    if (cur.m && cur.d) { const [a, b] = cur.y ? dRange(cur.y, cur.m) : [1, new Date(2000, cur.m, 0).getDate()]; cur.d = clamp(cur.d, a, b); }
  };
  const range = (a, b) => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);
  function draw() {
    const ys = range(ymin, ymax); if (o.yearsDesc) ys.reverse();
    mount(yS, cur.y ? null : opt('', 'السنة', true), ys.map((v) => opt(v, String(v), v === cur.y)));
    const [m0, m1] = cur.y ? mRange(cur.y) : [1, 12];
    mount(mS, cur.m ? null : opt('', 'الشهر', true), range(m0, m1).map((v) => opt(v, monthName(v - 1), v === cur.m)));
    const [d0, d1] = cur.y && cur.m ? dRange(cur.y, cur.m) : cur.m ? [1, new Date(2000, cur.m, 0).getDate()] : [1, 31];
    mount(dS, cur.d ? null : opt('', 'اليوم', true), range(d0, d1).map((v) => opt(v, String(v), v === cur.d)));
    hidden.value = value();
    out.textContent = hidden.value ? fmtDate(hidden.value, { day: true, year: true }) : '';
  }
  // raw: keep a date outside the allowed range as it is (a fixed, read-only date).
  function setValue(v, raw = false) {
    cur = validDate(v) ? { y: +v.slice(0, 4), m: +v.slice(5, 7), d: +v.slice(8) } : { y: 0, m: 0, d: 0 };
    if (!raw) fit();
    draw();
  }
  const onPick = () => {
    cur = { y: +yS.value || 0, m: +mS.value || 0, d: +dS.value || 0 };
    fit(); draw();
    hidden.dispatchEvent(new Event('input')); hidden.dispatchEvent(new Event('change'));
  };
  for (const x of [dS, mS, yS]) x.addEventListener('change', onPick);
  // focus() on the field goes to the first list still empty
  hidden.focus = () => { const el = [dS, mS, yS].find((x) => !x.hidden && !x.value) || dS; if (!row.hidden) el.focus(); };
  const wrap = h('div', { class: ['field', 'df', o.wide && 'wide'] },
    h('label', { id: lblId, for: id }, o.label, o.required ? h('span', { class: 'req', 'aria-hidden': 'true' }, ' *') : null),
    row, hidden, out,
    o.hint ? h('small', { id: hintId, class: 'hint' }, o.hint) : null,
    h('small', { id: errId, class: 'err', 'aria-live': 'polite' }));
  wrap.input = hidden;
  wrap.setValue = setValue;
  // read-only: the date shows as text only
  wrap.setReadOnly = (on) => { row.hidden = on; out.classList.toggle('df-fixed', on); };
  setValue(o.value || '');
  return wrap;
}
function kseg(name, options, value, onChange, label) {
  const box = seg(name, options, value, onChange, label);
  box.querySelectorAll('input').forEach((i) => { i.dataset.k = `seg|${name}|${i.value}`; });
  return box;
}
// Dialog with a form: Enter in a field runs the primary action.
function formDialog({ title, size, body, okLabel, okIcon, onOk, extra = [], formClass = 'form cols', onClose }) {
  const id = uid('fm');
  const form = h('form', { id, class: formClass, novalidate: true, onsubmit: (e) => e.preventDefault() }, body);
  return openDialog({ title, size, body: form, onClose, actions: [{ label: 'رجوع', kind: 'ghost' }, ...extra, { label: okLabel, kind: 'primary', icon: okIcon, submit: true, form: id, onClick: onOk }] });
}
function stat(l, v, s, ic, hot) { return h('div', { class: ['stat', 'glass', hot && 'stat-hot'] }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), l), h('div', { class: 'v' }, v), s ? h('div', { class: 's' }, s) : null); }
function medBanner(p, compact) {
  const list = medList(p);
  if (!list.length && !p.medNote) return null;
  return h('div', { class: ['med', compact && 'med-sm'], role: 'note', 'aria-label': 'تنبيه طبي' },
    icon(I.alert),
    h('div', null, h('b', null, 'تنبيه طبي قبل أي إجراء: '), list.length ? list.join('، ') : 'ملاحظة', p.medNote ? h('span', { class: 'med-note' }, `. ${p.medNote}`) : null));
}
const medChip = (p) => (hasMed(p) ? h('span', { class: 'badge b-bad', title: medList(p).join('، ') }, icon(I.alert, 'ic-xs'), medList(p).length === 1 ? medList(p)[0] : 'تنبيه طبي') : null);
const docDot = (d) => h('span', { class: 'doc-dot', style: { '--dc': d.color }, 'aria-hidden': 'true' });
const card = (cls, ...kids) => h('section', { class: ['card', 'glass', ...[].concat(cls)] }, ...kids);
const cardHead = (title, sub, extra, level = 'h2') => h('div', { class: 'card-head' }, h('div', null, h(level, null, title), sub ? h('p', { class: 'sub' }, sub) : null), extra || null);

// ------------------------------------------------------------------ today
const waitMin = (a) => Math.max(0, Math.round((Date.now() - (a.arrivedAt || Date.now())) / 60000));
function waitText(a) {
  const p = pat(a.pid);
  const m = waitMin(a);
  if (m < 1) return g(p, 'لسه واصل', 'لسه واصلة');
  if (m >= 60) return g(p, 'مستني من أكتر من ساعة', 'مستنية من أكتر من ساعة');
  return `${g(p, 'مستني', 'مستنية')} من ${nMin(m)}`;
}
const endOf = (a) => fromMin(toMin(a.time) + a.dur);
const longestWait = (list) => { const m = Math.max(...list.map(waitMin)); return m < 1 ? 'أطول انتظار أقل من دقيقة' : m >= 60 ? 'أطول انتظار أكتر من ساعة' : `أطول انتظار ${nMin(m)}`; };
// The tooth a booking works on (a plan step on one tooth), or 0.
const apptTooth = (a) => { const x = stepOf(a); return x && x.s.tooth ? x.s.tooth : 0; };
// "ضرس 36" with a small drawing of the tooth in its current state.
const toothChip = (n, pid) => h('span', { class: 'tooth-chip' }, toothSvg(n, pid ? toothCond(pid, n) : 'sound'), toothRef(n));
// What is done in the booking, without the tooth number (the chip shows it).
function apptWork(a) {
  const x = stepOf(a);
  if (!x) return proc(a.proc).name;
  const k = a.sess || nextSessNo(x.s);
  // the session part never breaks across lines ("الجلسة 6 من 12")
  return x.s.sessions > 1 || k > 1 ? [`${proc(x.s.proc).name}، `, nw(sessOf(x.s, k))] : proc(x.s.proc).name;
}

function viewToday() {
  const T = today();
  const list = db().appts.filter((a) => a.date === T && a.status !== 'cancelled').sort((a, b) => a.time.localeCompare(b.time));
  const shownList = list.filter((a) => a.status !== 'noshow');
  const working = db().doctors.filter((d) => worksOn(d, T));
  const todayPays = db().payments.filter((m) => m.date === T);
  const waiting = list.filter((a) => a.status === 'arrived');
  const inChair = list.filter((a) => a.status === 'in');
  const left = list.filter((a) => a.status === 'booked' || a.status === 'arrived');
  const head = pageHead('النهارده في العيادة', working.length ? `شغالين النهارده: ${working.map((d) => d.name).join('، ')}.` : 'العيادة أجازة النهارده.', null, h('span', { class: 'kicker kicker-narrow' }, fmtDate(T, { day: true, year: true }))); // the top bar shows the date on wider screens
  const strip = h('dl', { class: 'today-strip glass' },
    h('div', null, h('dt', null, icon(I.cal, 'ic-sm'), 'حجوزات النهارده'), h('dd', null, h('b', null, num(shownList.length)), h('span', null, left.length ? `فاضل ${nAppt(left.length)}` : 'مفيش حد جاي تاني'))),
    h('div', { class: waiting.length ? 'is-hot' : '' }, h('dt', null, icon(I.door, 'ic-sm'), 'مستنيين برّه'), h('dd', null, h('b', null, num(waiting.length)), h('span', null, waiting.length ? longestWait(waiting) : 'مفيش حد مستني'))),
    h('div', null, h('dt', null, icon(I.chair, 'ic-sm'), 'الكراسي المشغولة'), h('dd', null, h('b', null, `${num(inChair.length)} من ${num(CHAIRS.length)}`), h('span', null, inChair.length >= CHAIRS.length ? 'الكراسي كلها مشغولة' : inChair.length ? `${chairName(inChair[0].chair)} مشغول` : 'الكراسي فاضية'))),
    h('div', null, h('dt', null, icon(I.coin, 'ic-sm'), 'اتحصّل النهارده'), h('dd', null, h('b', null, money(sum(todayPays, (m) => m.amount))), h('span', null, nPay(todayPays.length)))));

  if (!working.length && !list.length) {
    page('today', 'النهارده', head, strip, card('', empty(EMPTY, 'مفيش شغل النهارده', 'مفيش دكتور بييجي العيادة النهارده. افتح المواعيد عشان تشوف الأيام الجاية.', h('a', { class: 'btn btn-primary', href: '#/schedule' }, 'المواعيد'))));
    return;
  }
  // ---- the chairs, with who is on each one now and who comes next
  const board = h('section', { class: 'board', 'aria-labelledby': 'board-h' },
    h('h2', { id: 'board-h', class: 'sec-h' }, 'الكراسي دلوقتي'),
    h('div', { class: 'chairs' }, CHAIRS.map((c) => {
      const items = list.filter((a) => a.chair === c.id);
      const now = items.find((a) => a.status === 'in');
      const queue = items.filter((a) => a.status === 'booked' || a.status === 'arrived');
      const done = items.filter((a) => a.status === 'done');
      const noshow = items.filter((a) => a.status === 'noshow');
      const nx = queue[0];
      // whoever is already in the waiting room always shows; otherwise the next three, the rest folded
      const firstBooked = queue.filter((a) => a.status === 'booked').slice(0, 3);
      const shownQ = queue.filter((a) => a.status === 'arrived' || firstBooked.includes(a));
      const foldQ = queue.filter((a) => !shownQ.includes(a));
      return card(['chair-card', now && 'is-busy'],
        h('div', { class: 'chair-head' }, h('span', { class: 'ic-tile' }, icon(I.chair)),
          h('div', { class: 'grow' }, h('h3', null, c.name), h('p', { class: 'sub' }, now ? `مع ${doc(now.did).name} لحد ${fmtTime(endOf(now))}` : 'فاضي دلوقتي')),
          h('span', { class: 'sub nw' }, nAppt(items.filter((a) => a.status !== 'noshow').length))),
        now ? h('div', { class: 'now-slot' }, h('p', { class: 'now-l' }, 'على الكرسي دلوقتي'), h('ol', { class: 'q' }, queueItem(now)))
          : h('p', { class: 'chair-free' }, nx ? ['الجاي: ', h('b', null, pat(nx.pid).name), ` الساعة ${fmtTime(nx.time)}`] : 'مفيش حد جاي على الكرسي ده النهارده.'),
        queue.length ? h('div', { class: 'q-next' }, h('p', { class: 'now-l' }, 'الجايين'), h('ol', { class: 'q' }, shownQ.map(queueItem)),
          foldQ.length ? h('details', { class: 'slog q-more' }, h('summary', null, `باقي الجايين على الكرسي (${num(foldQ.length)})`), h('ol', { class: 'q' }, foldQ.map(queueItem))) : null) : null,
        done.length || noshow.length ? h('details', { class: 'slog q-done' },
          h('summary', null, [done.length ? `خلصوا (${num(done.length)})` : '', noshow.length ? `ماجوش (${num(noshow.length)})` : ''].filter(Boolean).join(' · ')),
          h('ol', { class: 'q' }, [...done, ...noshow].map(queueItem))) : null);
    })));

  // ---- plan sessions today, by tooth
  const planToday = list.filter((a) => stepOf(a) && a.status !== 'noshow');
  const otherToday = shownList.length - planToday.length;
  const plansCard = card('plans-today', cardHead('جلسات خطط العلاج النهارده', planToday.length ? `${nSess(planToday.length)} على خطط شغالة` : 'مفيش جلسات خطط النهارده'),
    planToday.length ? foldList(planToday, 4, (n) => `باقي جلسات الخطط النهارده (${num(n)})`, (a) => {
      const p = pat(a.pid); const n = apptTooth(a);
      return h('li', null,
        n ? toothChip(n, p.id) : h('span', { class: 'tooth-chip is-jaw' }, icon(I.tooth, 'ic-xs'), 'الفك كله'),
        h('div', { class: 'grow' }, h('b', null, apptWork(a)), h('div', { class: 'sub' }, h('a', { class: 'row-link', href: `#/patient/${p.id}/plan` }, p.name), ' · ', nw(fmtTime(a.time)), ' · ', nw(chairName(a.chair)))),
        statusBadge(a.status, p));
    }) : h('p', { class: 'q-empty' }, 'الحجوزات النهارده كلها كشوفات وزيارات عادية.'),
    otherToday > 0 && planToday.length ? h('p', { class: 'more-note' }, `وكمان ${nAppt(otherToday)} كشف أو تنظيف برّه الخطط.`) : null);

  // ---- plans waiting for their next session
  const needs = db().patients.filter((p) => needsBooking(p.id));
  const needsCard = card('needs', cardHead('خطط مستنية الجلسة الجاية', needs.length ? `${nPat(needs.length)} عندهم خطوة جاية في الخطة ومفيش ليها حجز` : 'كل الخطط الشغالة ليها حجز للجلسة الجاية'),
    needs.length ? foldList(needs.slice(0, 6), 4, (n) => `باقي الخطط المستنية (${num(n)})`, (p) => {
      const t0 = patientPlans(p.id).find((t) => planState(t) === 'active' && nextStepOf(t) && !upcomingFor(nextStepOf(t).id).length);
      const s = nextStepOf(t0);
      const doneSteps = t0.steps.filter((x) => x.done).length;
      return h('li', null,
        s.tooth ? toothChip(s.tooth, p.id) : h('span', { class: 'tooth-chip is-jaw' }, icon(I.tooth, 'ic-xs'), 'الفك كله'),
        h('div', { class: 'grow' }, h('a', { class: 'row-link', href: `#/patient/${p.id}/plan` }, p.name),
          h('div', { class: 'sub' }, `الجاي: ${proc(s.proc).name}، `, nw(sessOf(s, nextSessNo(s)))),
          h('span', { class: 'prog', role: 'img', 'aria-label': `الخطة: ${stepsDoneText(t0.steps.length, doneSteps)}` }, t0.steps.map((x) => h('i', { class: x.done ? 'on' : x.log.length ? 'half' : '' })))),
        h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `needs|${p.id}|book`, 'aria-label': `احجز لـ ${p.name}`, onclick: () => bookDialog({ pid: p.id, planId: t0.id, stepId: s.id }) }, 'احجز'));
    }) : h('p', { class: 'q-empty' }, 'مفيش خطط مستنية حجز.'),
    needs.length > 6 ? h('p', { class: 'more-note' }, h('a', { href: '#/patients', class: 'row-link', onclick: () => { pFilter = 'book'; } }, `وكمان ${nPat(needs.length - 6)}، شوفهم في المرضى`)) : null);
  page('today', 'النهارده', head, strip, board, h('div', { class: 'grid g2 today-low' }, needsCard, plansCard));
}

// The first few rows of a list, the rest folded under a summary so the phone page stays short.
function foldList(items, keep, label, row) {
  const ul = h('ul', { class: 'list' }, items.slice(0, keep).map(row));
  if (items.length <= keep) return ul;
  return [ul, h('details', { class: 'slog list-more' }, h('summary', null, label(items.length - keep)), h('ul', { class: 'list' }, items.slice(keep).map(row)))];
}
function queueItem(a) {
  const p = pat(a.pid); const d = doc(a.did);
  const T = today();
  const passed = toMin(endOf(a)) <= minutesNow();
  const acts = [];
  if (a.status === 'booked') {
    acts.push(h('button', { class: 'btn btn-primary btn-sm', type: 'button', 'data-k': `q|${a.id}|arrive`, onclick: () => arrive(a) }, icon(I.door, 'ic-sm'), g(p, 'وصل', 'وصلت')));
    if (toMin(a.time) < minutesNow()) acts.push(h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `q|${a.id}|noshow`, onclick: () => markNoShow(a) }, g(p, 'ماجاش', 'ماجتش')));
  } else if (a.status === 'arrived') {
    acts.push(h('button', { class: 'btn btn-primary btn-sm', type: 'button', 'data-k': `q|${a.id}|in`, onclick: () => sendIn(a) }, icon(I.chair, 'ic-sm'), g(p, 'دخّله الكرسي', 'دخّلها الكرسي')));
  } else if (a.status === 'in') {
    acts.push(h('button', { class: 'btn btn-primary btn-sm', type: 'button', 'data-k': `q|${a.id}|done`, onclick: () => finishAppt(a) }, icon(I.check, 'ic-sm'), 'خلص الجلسة'));
  }
  acts.push(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'data-k': `q|${a.id}|more`, 'aria-label': `تفاصيل حجز ${p.name}`, onclick: () => apptDialog(a) }, 'التفاصيل'));
  const n = apptTooth(a);
  const quiet = a.status === 'done' || a.status === 'noshow';
  return h('li', { class: ['q-item', 'is-' + a.status] },
    h('div', { class: 'q-time' }, tn(fmtTime(a.time)), h('small', null, tn(fmtTime(endOf(a))))),
    h('div', { class: 'q-body' },
      h('div', { class: 'q-top' }, h('a', { class: 'q-name', href: `#/patient/${p.id}` }, p.name), statusBadge(a.status, p)),
      h('div', { class: 'q-work' }, n ? toothChip(n, p.id) : null, h('span', null, apptWork(a))),
      h('div', { class: 'q-meta' }, docDot(d), h('span', null, d.name), hasMed(p) ? medChip(p) : null),
      a.status === 'arrived' ? h('div', { class: 'q-meta', 'data-arr': a.id }, waitText(a)) : null,
      a.status === 'booked' && a.date === T && passed ? h('div', { class: 'q-meta warn-ink' }, g(p, 'ميعاده عدّى ولسه ماوصلش', 'ميعادها عدّى ولسه ماوصلتش')) : null,
      quiet ? null : h('div', { class: 'q-acts' }, acts),
      quiet ? h('div', { class: 'q-acts' }, acts[acts.length - 1]) : null));
}

function arrive(a) {
  if (a.status !== 'booked') return;
  a.status = 'arrived'; a.arrivedAt = Date.now(); a.auto = false;
  const p = pat(a.pid);
  if (commit()) toast(`${p.name} ${g(p, 'وصل', 'وصلت')}`);
}
function sendIn(a) {
  if (a.status !== 'arrived') return;
  const other = db().appts.find((x) => x.id !== a.id && x.date === a.date && x.chair === a.chair && x.status === 'in');
  if (other) { toast(`${chairName(a.chair)} لسه عليه ${pat(other.pid).name}. خلّص جلسته الأول.`, 'warn'); return; }
  const dbusy = db().appts.find((x) => x.id !== a.id && x.date === a.date && x.did === a.did && x.status === 'in');
  if (dbusy) { toast(`${doc(a.did).name} لسه مع ${pat(dbusy.pid).name}. خلّص الجلسة دي الأول.`, 'warn'); return; }
  const p = pat(a.pid);
  a.status = 'in'; a.auto = false; if (commit()) toast(`${p.name} ${g(p, 'دخل', 'دخلت')} ${chairName(a.chair)}`);
}
async function markNoShow(a) {
  if (a.status !== 'booked') return;
  const p = pat(a.pid);
  if (!(await confirmBox(g(p, 'تسجيل إن المريض ماجاش', 'تسجيل إن المريضة ماجتش'), `هيتسجل إن ${p.name} ${g(p, 'ماجاش', 'ماجتش')} ميعاد ${fmtTime(a.time)}، والوقت هيبقى فاضي.`, { ok: g(p, 'سجّل إنه ماجاش', 'سجّل إنها ماجتش') }))) return;
  if (a.status !== 'booked') return;
  a.status = 'noshow'; a.auto = false; if (commit()) toast(g(p, 'اتسجّل إنه ماجاش', 'اتسجّل إنها ماجتش'));
}
function finishAppt(a) {
  const link = stepOf(a);
  if (link && !link.s.done) { logSessionDialog(link.t, link.s, a); return; }
  // a visit that is not part of a plan: note what was done, and take the fee if it was paid now
  const pr = proc(a.proc);
  const fNote = field({ label: 'اتعمل إيه', name: 'note', type: 'textarea', value: a.note || sessionText(a.proc, 0), required: true, wide: true, attrs: { maxlength: 300 } });
  const fPaid = h('input', { type: 'checkbox', name: 'paid', checked: pr.price > 0 });
  const fAmt = numField({ label: 'المبلغ (ج.م)', name: 'amount', value: pr.price });
  const fMethod = field({ label: 'طريقة الدفع', name: 'method', type: 'select', options: METHODS, value: 'كاش' });
  formDialog({
    title: `خلص: ${pat(a.pid).name}`, okLabel: 'سجّل وخلّص', okIcon: I.check,
    body: [fNote, h('label', { class: 'chk wide' }, fPaid, 'اتدفع الحساب دلوقتي'), fAmt, fMethod],
    onOk: () => {
      const note = cleanText(fNote.input.value).trim().slice(0, 300);
      setError(fNote, note ? '' : 'اكتب اتعمل إيه في الزيارة');
      const amt = readNum(fAmt.input);
      const badAmt = fPaid.checked && (!Number.isInteger(amt) || amt < 1 || amt > 100000);
      setError(fAmt, badAmt ? 'اكتب المبلغ بالجنيه، رقم صحيح أكبر من صفر' : '');
      if (!note) { fNote.input.focus(); return false; }
      if (badAmt) { fAmt.input.focus(); return false; }
      if (a.status !== 'in' && a.status !== 'arrived' && a.status !== 'booked') return true;
      a.status = 'done'; a.note = note; a.auto = false;
      if (fPaid.checked) db().payments.push({ id: uid('m'), pid: a.pid, planId: '', date: today(), amount: amt, method: METHODS.includes(fMethod.input.value) ? fMethod.input.value : 'كاش', note: pr.name });
      if (commit()) toast(`خلصت زيارة ${pat(a.pid).name}`); return true;
    },
  });
}

function apptDialog(a) {
  const p = pat(a.pid); const d = doc(a.did);
  const T = today();
  let dl;
  const after = (fn) => () => { fn().then((done) => { if (done) dl.close('ok'); }); return false; };
  const actions = [{ label: 'ملف المريض', kind: 'ghost', onClick: () => router.go('patient', p.id) }];
  if (a.status === 'booked' && a.date >= T) actions.push({ label: 'إلغاء الحجز', kind: 'danger', onClick: after(async () => {
    if (!(await confirmBox('إلغاء الحجز', `هيتلغى حجز ${p.name} ${fmtDate(a.date, { day: true })} الساعة ${fmtTime(a.time)}، والوقت هيبقى فاضي.`, { ok: 'ألغي الحجز', danger: true }))) return false;
    if (a.status !== 'booked') return true;
    a.status = 'cancelled'; a.auto = false; if (commit()) toast('اتلغى الحجز والوقت بقى فاضي'); return true;
  }) });
  if (a.status === 'booked' && a.date === T && toMin(a.time) < minutesNow()) actions.push({ label: g(p, 'ماجاش', 'ماجتش'), onClick: after(async () => { await markNoShow(a); return true; }) });
  if (a.status === 'booked' && a.date === T) actions.push({ label: g(p, 'وصل', 'وصلت'), kind: 'primary', icon: I.door, onClick: () => { setTimeout(() => arrive(a)); return true; } });
  if (a.status === 'arrived' && a.date === T) actions.push({ label: g(p, 'دخّله الكرسي', 'دخّلها الكرسي'), kind: 'primary', icon: I.chair, onClick: () => { setTimeout(() => sendIn(a)); return true; } });
  if (a.status === 'in') actions.push({ label: 'خلص الجلسة', kind: 'primary', icon: I.check, onClick: () => { setTimeout(() => finishAppt(a)); return true; } });
  dl = openDialog({
    title: `حجز ${p.name}`, size: 'md',
    body: h('div', { class: 'stack' },
      medBanner(p, true),
      h('dl', { class: 'facts-dl' },
        h('div', null, h('dt', null, 'الإجراء'), h('dd', null, apptTooth(a) ? toothChip(apptTooth(a), p.id) : null, apptWork(a))),
        h('div', null, h('dt', null, 'الدكتور'), h('dd', null, docDot(d), d.name)),
        h('div', null, h('dt', null, 'المعاد'), h('dd', null, `${fmtDate(a.date, { day: true, year: true })}، `, nw(`${fmtTime(a.time)} لحد ${fmtTime(endOf(a))}`))),
        h('div', null, h('dt', null, 'الكرسي'), h('dd', null, chairName(a.chair))),
        h('div', null, h('dt', null, 'الحالة'), h('dd', null, statusBadge(a.status, p))),
        h('div', null, h('dt', null, 'التليفون'), h('dd', null, h('a', { class: 'num', href: `tel:${p.phone}` }, fmtPhone(p.phone))))),
      a.note ? h('p', { class: 'muted' }, a.note) : null),
    actions,
  });
}

// ------------------------------------------------------------------ session log
// Work is only recorded on a plan the patient accepted. On a plan still waiting, ask first.
async function startLogSession(t, s, appt = null) {
  if (!t.accepted) {
    const p = pat(t.pid);
    if (!t.steps.length) return;
    const ok = await confirmBox('الخطة لسه مستنية الموافقة', `مينفعش يتسجل شغل على خطة "${t.title}" قبل ما ${p.name} ${g(p, 'يوافق', 'توافق')} عليها. ${g(p, 'المريض وافق', 'المريضة وافقت')} على الخطة والأسعار؟`, { ok: g(p, 'وافق، سجّل الجلسة', 'وافقت، سجّل الجلسة') });
    if (!ok || !findPlan(t.id)) return;
    if (!t.accepted) { t.accepted = true; t.acceptedOn = today(); if (commit()) toast('اتسجلت موافقة الخطة'); }
  }
  logSessionDialog(t, s, appt);
}
function logSessionDialog(t, s, appt = null) {
  if (!t.accepted) { startLogSession(t, s, appt); return; }
  const p = pat(t.pid); const pr = proc(s.proc);
  const k = s.log.length + 1;
  const lastLog = s.log.reduce((m, l) => (l.date > m ? l.date : m), '');
  const minDate = lastLog && lastLog > t.created ? lastLog : t.created;
  const tProblem = s.tooth ? toothProblem(s.proc, toothCond(t.pid, s.tooth)) : '';
  if (tProblem) { toast(`${tProblem}. عدّل الخطوة أو الرسم الأول.`, 'warn'); return; }
  if (s.log.length >= LIM.stepLog) { toast(`الخطوة دي اتسجل عليها ${num(LIM.stepLog)} جلسة، ودي أقصى حاجة. سجّلها خلصت، أو ضيف خطوة جديدة.`, 'warn'); return; }
  const fDate = dateField({ label: 'تاريخ الجلسة', name: 'date', value: today(), required: true, max: today(), min: minDate, yearsDesc: true });
  const fDoc = field({ label: 'الدكتور', name: 'did', type: 'select', options: db().doctors.map((d) => [d.id, d.name]), value: appt ? appt.did : t.did });
  const fText = field({ label: 'اتعمل إيه', name: 'text', type: 'textarea', value: sessionText(s.proc, k - 1), required: true, wide: true, attrs: { maxlength: 300 } });
  const fNote = field({ label: 'ملاحظات', name: 'note', type: 'textarea', value: '', wide: true, rows: 2, attrs: { maxlength: 300 }, hint: 'اختياري، زي شكوى المريض أو دوا اتكتب.' });
  const fDone = h('input', { type: 'checkbox', name: 'done', checked: k >= s.sessions });
  const fNext = h('input', { type: 'checkbox', name: 'next', checked: k < s.sessions });
  const nextLine = h('label', { class: 'chk wide' }, fNext, 'احجز الجلسة الجاية بعد الحفظ');
  const syncNext = () => { nextLine.hidden = fDone.checked && !t.steps.some((x) => x.id !== s.id && !x.done); };
  fDone.addEventListener('change', syncNext); syncNext();
  if (appt) { fDate.setValue(appt.date, true); fDate.setReadOnly(true); }
  formDialog({
    title: `جلسة ${stepLabel(s)}: ${p.name}`, okLabel: 'سجّل الجلسة', okIcon: I.check,
    body: [
      h('p', { class: 'muted wide' }, `${stepLong(s)}، ${sessOf(s, k)}. المتوقع ${nSess(s.sessions)}.`),
      fDate, fDoc, fText, fNote,
      h('label', { class: 'chk wide' }, fDone, `الخطوة دي خلصت${pr.cond && s.tooth ? ` (${toothRef(s.tooth)} ${toothWord(s.tooth) === 'ضرس' ? 'هيتسجل' : 'هتتسجل'} ${CONDS[pr.cond]} في الرسم)` : ''}`),
      nextLine,
    ],
    onOk: () => {
      const date = fDate.input.value; const text = cleanText(fText.input.value).trim().slice(0, 300); const note = cleanText(fNote.input.value).trim().slice(0, 300);
      const did = findDoc(fDoc.input.value) ? fDoc.input.value : t.did;
      let bad = null;
      setError(fDate, ''); setError(fText, '');
      if (!validDate(date)) { setError(fDate, 'اختار تاريخ الجلسة'); bad = bad || fDate; }
      else if (date > today()) { setError(fDate, 'مينفعش تسجل جلسة في يوم لسه ماجاش'); bad = bad || fDate; }
      else if (date < t.created) { setError(fDate, `الخطة اتعملت ${fmtDate(t.created, { year: true })}، والجلسة لازم تكون بعدها`); bad = bad || fDate; }
      else if (lastLog && date < lastLog) { setError(fDate, `الجلسة ${num(k - 1)} اتسجلت ${fmtDate(lastLog, { day: true, year: true })}، والجلسة دي مينفعش تكون قبلها`); bad = bad || fDate; }
      if (!text) { setError(fText, 'اكتب اتعمل إيه في الجلسة'); bad = bad || fText; }
      if (bad) { bad.input.focus(); return false; }
      if (s.done || !findPlan(t.id)) { toast('الخطوة دي اتسجلت خلصانة خلاص', 'warn'); return true; }
      const log = { id: uid('l'), date, did, text, note, apptId: '' };
      let a = appt && db().appts.find((x) => x.id === appt.id);
      if (!a) a = db().appts.find((x) => x.stepId === s.id && x.date === date && ACTIVE.includes(x.status));
      if (a) { a.status = 'done'; a.auto = false; log.apptId = a.id; }
      s.log.push(log);
      if (fDone.checked) {
        s.done = true; s.doneOn = date;
        if (pr.cond && s.tooth) db().chart.push({ id: uid('c'), pid: t.pid, tooth: s.tooth, cond: pr.cond, date, did, note: `${pr.name} خلص`, seq: nextSeq() });
        // leftover bookings for a finished step are freed
        for (const x of upcomingFor(s.id)) if (x.status === 'booked') x.status = 'cancelled';
      }
      const wantNext = !nextLine.hidden && fNext.checked;
      if (!commit()) return true;
      toast(fDone.checked ? `اتسجلت الجلسة و${stepLabel(s)} خلصت` : `اتسجلت ${sessOf(s, k)}`);
      if (wantNext) {
        const ns = s.done ? nextStepOf(t) : s;
        if (ns) setTimeout(() => bookDialog({ pid: t.pid, planId: t.id, stepId: ns.id }), 30);
      }
      return true;
    },
  });
}

// ------------------------------------------------------------------ schedule (day calendar)
let schedDate = null; let schedBy = 'chair';
const ROW_H = 28; // pixels per 15 minutes (a 15-minute booking is then 25px tall, above the 24px tap minimum)
function dayBounds() {
  const ds = db().doctors;
  return { from: Math.min(...ds.map((d) => toMin(d.from))), to: Math.max(...ds.map((d) => toMin(d.to))) };
}
function viewSchedule() {
  const T = today();
  if (!schedDate || !validDate(schedDate)) {
    schedDate = T;
    if (!db().doctors.some((d) => worksOn(d, T))) for (let i = 1; i < 8; i++) { const x = iso(addDays(T, i)); if (db().doctors.some((d) => worksOn(d, x))) { schedDate = x; break; } }
  }
  const date = schedDate;
  const { from, to } = dayBounds();
  const rows = (to - from) / 15;
  const nowM = minutesNow();
  const dayAppts = db().appts.filter((a) => a.date === date && a.status !== 'cancelled');
  const cols = schedBy === 'chair'
    // A free cell is shown only when a dentist who works that day can really start a 15 minute visit there
    // (on that chair, or with that dentist on any chair).
    ? CHAIRS.map((c) => ({ key: c.id, title: c.name, sub: '', list: dayAppts.filter((a) => a.chair === c.id), open: (m) => db().doctors.some((d) => !bookingProblem({ pid: null, did: d.id, chair: c.id, date, time: fromMin(m), dur: 15 })), book: (time) => ({ date, time, chair: c.id }) }))
    : db().doctors.map((d) => ({ key: d.id, title: d.name, sub: worksOn(d, date) ? `${fmtTime(d.from)} لحد ${fmtTime(d.to)}` : 'مش موجود اليوم ده', color: d.color, off: !worksOn(d, date), list: dayAppts.filter((a) => a.did === d.id), open: (m) => CHAIR_IDS.some((c) => !bookingProblem({ pid: null, did: d.id, chair: c, date, time: fromMin(m), dur: 15 })), book: (time) => ({ date, time, did: d.id }) }));
  const shift = (n) => { schedDate = iso(addDays(schedDate, n)); viewSchedule(); };
  const dateIn = datePick({ value: date, min: T, max: maxBookDate(), label: 'اليوم المعروض', k: 'sched|date', onPick: (v) => { schedDate = v; viewSchedule(); } });
  const head = pageHead('المواعيد', 'دوس على وقت فاضي عشان تحجز فيه، أو على حجز عشان تشوف تفاصيله. مدة كل حجز على حسب الإجراء.', [
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'اليوم اللي قبله', 'data-k': 'sched|prev', onclick: () => shift(-1) }, icon(I.back)),
    h('button', { class: 'btn btn-sm', type: 'button', 'data-k': 'sched|today', onclick: () => { schedDate = T; viewSchedule(); } }, 'النهارده'),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'اليوم اللي بعده', 'data-k': 'sched|next', onclick: () => shift(1) }, icon(I.next)),
    dateIn,
  ], `${fmtDate(date, { day: true, year: true })}${date === T ? ' (النهارده)' : ''}`);
  const bySeg = kseg('sby', [['chair', 'بالكراسي'], ['doctor', 'بالدكاترة']], schedBy, (v) => { schedBy = v; viewSchedule(); }, 'طريقة العرض');
  const legend = h('ul', { class: 'legend', 'aria-label': 'ألوان الدكاترة' }, db().doctors.map((d) => h('li', null, docDot(d), `${d.name} (${d.short})`)));
  const count = dayAppts.filter((a) => a.status !== 'noshow').length;

  const axis = h('div', { class: 'cal-axis', 'aria-hidden': 'true', style: { height: `${rows * ROW_H}px` } });
  for (let m = from; m < to; m += 60) axis.append(h('span', { class: 'cal-hour', style: { top: `${((m - from) / 15) * ROW_H}px` } }, fmtTime(fromMin(m))));
  const colEls = cols.map((c) => {
    const body = h('div', { class: ['cal-col', c.off && 'is-off'], style: { height: `${rows * ROW_H}px` } });
    if (c.off) body.append(h('div', { class: 'cal-off' }, 'إجازة'));
    // free half-hour cells, under the bookings
    for (let m = from; m + 30 <= to; m += 30) {
      const coveredBy = c.list.find((a) => isBusy(a) && toMin(a.time) < m + 30 && m < toMin(a.time) + a.dur);
      if (coveredBy || c.off || !c.open(m)) continue;
      const past = date < T || (date === T && m < nowM);
      if (past) continue;
      const time = fromMin(m);
      body.append(h('button', { type: 'button', class: 'cal-free', 'data-k': `cell|${c.key}|${time}`, style: { top: `${((m - from) / 15) * ROW_H}px`, height: `${2 * ROW_H}px` }, 'aria-label': `${c.title}، ${fmtTime(time)}، فاضي. احجز`, onclick: () => bookDialog(c.book(time)) }, h('span', { class: 'cf-plus', 'aria-hidden': 'true' }, '+'), h('span', { class: 'cf-t', 'aria-hidden': 'true' }, fmtTime(time))));
    }
    for (const a of c.list.sort((x, y) => x.time.localeCompare(y.time))) {
      const p = pat(a.pid); const d = doc(a.did);
      const top = ((toMin(a.time) - from) / 15) * ROW_H;
      const hgt = (a.dur / 15) * ROW_H - 3;
      body.append(h('button', {
        type: 'button', class: ['cal-appt', 'st-' + a.status, a.dur <= 15 && 'is-short'], 'data-k': `appt|${a.id}`, onclick: () => apptDialog(a),
        style: { top: `${top + 1}px`, height: `${hgt}px`, '--dc': d.color },
        'aria-label': `${fmtTime(a.time)} لحد ${fmtTime(endOf(a))}، ${p.name}، ${apptLabel(a)}، ${d.name}، ${chairName(a.chair)}، ${statusText(a.status, p)}${hasMed(p) ? '، فيه تنبيه طبي' : ''}`,
      },
      h('span', { class: 'ca-t' }, tn(`${fmtTime(a.time)}`), hasMed(p) ? icon(I.alert, 'ic-xs ca-alert') : null),
      h('span', { class: 'ca-p' }, p.name),
      a.dur > 30 ? h('span', { class: 'ca-x' }, apptLabel(a)) : null,
      a.dur > 45 ? h('span', { class: 'ca-x' }, schedBy === 'chair' ? d.name : chairName(a.chair)) : null));
    }
    if (date === T && nowM >= from && nowM <= to) body.append(h('div', { class: 'cal-now', 'aria-hidden': 'true', style: { top: `${((nowM - from) / 15) * ROW_H}px` } }));
    return body;
  });
  const cal = h('div', { class: 'cal glass', style: { '--cols': String(cols.length), '--hour': `${4 * ROW_H}px` } },
    h('div', { class: 'cal-headrow' }, h('span', { class: 'cal-corner' }), cols.map((c) => h('div', { class: 'cal-h' }, c.color ? docDot({ color: c.color }) : icon(I.chair, 'ic-sm'), h('div', { class: 'grow' }, h('b', null, c.title), c.sub ? h('small', null, c.sub) : null)))),
    h('div', { class: 'cal-body' }, axis, colEls));
  page('schedule', 'المواعيد', head,
    h('div', { class: 'toolbar' }, bySeg, h('span', { class: 'sub' }, count ? `${nAppt(count)} في اليوم ده` : 'مفيش حجوزات في اليوم ده')),
    schedBy === 'chair' ? legend : null,
    cal);
}

// ------------------------------------------------------------------ booking dialog
// opts: {pid, did, chair, date, time, planId, stepId}
function bookDialog(opts = {}) {
  const fixedTime = !!opts.time;
  let chosen = opts.pid ? findPat(opts.pid) : null;
  let mode = 'find';
  let link = null; // {t, s} when the booking is a plan session
  let linkOn = true;
  let linkBlock = ''; // why this fixed time can't be a plan session
  let docTouched = !!opts.did;

  const fProc = field({ label: 'الإجراء', name: 'proc', type: 'select', options: db().procs.map((x) => [x.id, x.name]), value: 'exam' });
  const fDur = field({ label: 'المدة', name: 'dur', type: 'select', options: DURS.map((m) => [m, durText(m)]), value: 15 });
  const fDoc = field({ label: 'الدكتور', name: 'did', type: 'select', options: db().doctors.map((x) => [x.id, `${x.name} (${x.short})`]), value: opts.did || 'd1' });
  const fChair = field({ label: 'الكرسي', name: 'chair', type: 'select', options: [['auto', 'أول كرسي فاضي'], ...CHAIRS.map((c) => [c.id, c.name])], value: opts.chair || 'auto' });
  const fDate = dateField({ label: 'اليوم', name: 'date', value: opts.date || today(), min: today(), max: maxBookDate() });
  const fTime = field({ label: 'الميعاد', name: 'time', type: 'select', options: [] });
  const fNote = field({ label: 'ملاحظة للحجز', name: 'note', value: '', wide: true, attrs: { maxlength: 200, placeholder: 'اختياري' } });
  const problem = h('p', { class: 'form-err wide', role: 'alert', tabindex: '-1', hidden: true });
  const linkBox = h('div', { class: 'wide' });
  const medBox = h('div', { class: 'wide' });
  fDoc.input.addEventListener('change', () => { docTouched = true; });

  if (fixedTime) {
    // the time came from the calendar: keep it fixed, the check runs on save
    fTime.input.replaceWith(h('select', { id: fTime.input.id, name: 'time', 'aria-describedby': fTime.input.getAttribute('aria-describedby') }, h('option', { value: opts.time }, fmtTime(opts.time))));
    fTime.input = fTime.querySelector('select');
    fTime.input.disabled = true;
    fDate.setValue(opts.date, true); fDate.setReadOnly(true);
  }
  const useLink = () => !!(link && linkOn && !link.s.done);
  // A plan session has to come after the plan's last logged or booked session.
  function linkProblem(date, time) {
    if (!useLink()) return '';
    const last = lastPlanSession(link.t);
    if (!last) return '';
    const what = `${stepLabel(last.s)}${last.s.sessions > 1 ? `، الجلسة ${num(last.k)}` : ''}`;
    if (last.booked && date + (time || '') < last.date + last.end) return `${what} محجوزة ${fmtDate(last.date, { day: true })} الساعة ${fmtTime(last.a.time)}، والجلسة دي لازم تكون بعدها`;
    if (!last.booked && date < last.date) return `${what} اتعملت ${fmtDate(last.date, { day: true })}، والجلسة دي لازم تكون بعدها`;
    return '';
  }
  // First day worth offering for the linked session: after the last one, plus the usual gap for that procedure.
  function suggestFrom() {
    if (!useLink()) return today();
    const last = lastPlanSession(link.t);
    if (!last) return today();
    const k = nextSessNo(link.s) - 1;
    const d = iso(addDays(last.date, gapFor(link.s.proc, k)));
    return d > today() ? (d > maxBookDate() ? maxBookDate() : d) : today();
  }
  function refreshTimes() {
    if (fixedTime) { checkFixed(); return; }
    const did = fDoc.input.value; const date = fDate.input.value; const dur = Number(fDur.input.value);
    const keep = fTime.input.value;
    setError(fTime, ''); setError(fDate, ''); problem.hidden = true;
    clear(fTime.input);
    const dd = findDoc(did);
    const starts = freeStarts({ pid: chosen ? chosen.id : null, did, chair: fChair.input.value, date, dur }).filter((x) => !linkProblem(date, x.time));
    if (!validDate(date) || date < today() || date > maxBookDate()) fTime.input.append(h('option', { value: '' }, 'اختار يوم من النهارده لحد 3 شهور'));
    else if (!worksOn(dd, date)) fTime.input.append(h('option', { value: '' }, `${dd ? dd.name : 'الدكتور'} مش موجود اليوم ده`));
    else if (!starts.length) fTime.input.append(h('option', { value: '' }, linkProblem(date, '23:59') ? 'الجلسة دي لازم تكون بعد الجلسة المحجوزة' : 'مفيش وقت فاضي يكفي الجلسة في اليوم ده'));
    else starts.forEach((x) => fTime.input.append(h('option', { value: x.time, selected: x.time === keep }, fmtTime(x.time))));
  }
  function slotProblem(did, chair) {
    return bookingProblem({ pid: chosen ? chosen.id : null, did, chair, date: opts.date, time: opts.time, dur: Number(fDur.input.value) });
  }
  const freeChair = (did) => (fChair.input.value === 'auto' ? CHAIR_IDS.find((c) => !slotProblem(did, c)) : (!slotProblem(did, fChair.input.value) ? fChair.input.value : null));
  function checkFixed() {
    if (!fixedTime) return '';
    // in the chair view the dentist is not fixed: take one who is free at this time
    if (!docTouched && !freeChair(fDoc.input.value)) {
      const pr = findProc(fProc.input.value);
      const alt = [pr && pr.did, ...db().doctors.map((d) => d.id)].find((id) => id && freeChair(id));
      if (alt) fDoc.input.value = alt;
    }
    const chair = freeChair(fDoc.input.value) || (fChair.input.value === 'auto' ? CHAIR_IDS[0] : fChair.input.value);
    const why = slotProblem(fDoc.input.value, chair) || linkProblem(opts.date, opts.time);
    problem.textContent = why; problem.hidden = !why;
    return why;
  }
  function payload(chair) {
    return { pid: chosen ? chosen.id : null, did: fDoc.input.value, chair, date: fixedTime ? opts.date : fDate.input.value, time: fixedTime ? opts.time : fTime.input.value, dur: Number(fDur.input.value) };
  }
  function applyProc(id, keepDoc, k = 0) {
    const pr = findProc(id); if (!pr) return;
    fProc.input.value = pr.id; fDur.input.value = String(sessMins(pr, k));
    if (!keepDoc && !opts.did && !(fixedTime && docTouched)) fDoc.input.value = pr.did;
  }
  function setLink(x) {
    link = x; linkBlock = '';
    clear(linkBox);
    if (!x) return;
    const k = nextSessNo(x.s);
    const pr = proc(x.s.proc);
    if (fixedTime) {
      // the calendar fixed the time: the plan dentist must be free then, and the session must follow the last one
      const durK = sessMins(pr, k - 1);
      const docWhy = bookingProblem({ pid: chosen ? chosen.id : null, did: x.t.did, chair: fChair.input.value === 'auto' ? (CHAIR_IDS.find((c) => !bookingProblem({ pid: chosen ? chosen.id : null, did: x.t.did, chair: c, date: opts.date, time: opts.time, dur: durK })) || CHAIR_IDS[0]) : fChair.input.value, date: opts.date, time: opts.time, dur: durK });
      link = x; linkOn = true;
      linkBlock = docWhy || linkProblem(opts.date, opts.time);
      if (linkBlock) linkOn = false;
    }
    const last = lastPlanSession(x.t);
    const on = h('input', { type: 'radio', name: 'lnk', value: 'on', checked: linkOn, disabled: !!linkBlock });
    const off = h('input', { type: 'radio', name: 'lnk', value: 'off', checked: !linkOn });
    const sync = () => {
      linkOn = on.checked && !linkBlock;
      if (linkOn) {
        applyProc(x.s.proc, false, nextSessNo(x.s) - 1);
        if (!opts.did && !(fixedTime && docTouched)) fDoc.input.value = x.t.did;
        if (!fixedTime) { const from = suggestFrom(); if (!validDate(fDate.input.value) || fDate.input.value < from) fDate.setValue(from); }
      }
      fProc.input.disabled = linkOn;
      refreshTimes();
    };
    on.addEventListener('change', sync); off.addEventListener('change', sync);
    linkBox.append(h('fieldset', { class: 'next-step glass2' },
      h('legend', { class: 'sr' }, 'ربط الحجز بخطة العلاج'),
      h('p', { class: 'ns-title' }, x.s.tooth ? toothChip(x.s.tooth, x.t.pid) : icon(I.list, 'ic-sm'), h('span', null, 'الجلسة الجاية: ', h('b', null, `${pr.name}، ${sessOf(x.s, k)}`))),
      h('p', { class: 'sub' }, `من خطة "${x.t.title}" عند ${doc(x.t.did).name}`),
      last ? h('p', { class: 'sub' }, last.booked
        ? `${stepLabel(last.s)}${last.s.sessions > 1 ? `، الجلسة ${num(last.k)}` : ''} محجوزة ${fmtDate(last.date, { day: true })} الساعة ${fmtTime(last.a.time)}، فالجلسة دي هتتحجز بعدها.`
        : `آخر جلسة اتعملت ${fmtDate(last.date, { day: true })}.`) : null,
      linkBlock ? h('p', { class: 'ns-warn' }, `مينفعش تبقى جلسة من الخطة في الميعاد ده: ${linkBlock}. الحجز هيبقى زيارة عادية، أو اختار وقت تاني من المواعيد.`) : null,
      h('div', { class: 'radios' }, h('label', { class: 'chk' }, on, 'احجزها كجلسة من الخطة'), h('label', { class: 'chk' }, off, 'حجز تاني (كشف أو إجراء مختلف)'))));
    sync();
  }
  for (const f of [fDoc, fDate, fChair, fDur]) { f.input.addEventListener('change', refreshTimes); f.input.addEventListener('input', refreshTimes); }
  fProc.input.addEventListener('change', () => { applyProc(fProc.input.value, false); refreshTimes(); });

  const patBox = h('div', { class: 'stack wide' });
  let newF = null;
  function renderFind() {
    const q = h('input', { type: 'search', placeholder: 'اكتب الاسم أو التليفون أو الكود', 'aria-label': 'دوّر على المريض', autocomplete: 'off', maxlength: 60 });
    const results = h('ul', { class: 'list pick-list glass2', 'aria-label': 'نتايج البحث' });
    const count = h('p', { class: 'sr', 'aria-live': 'polite' });
    let found = [];
    const draw = () => {
      const all = db().patients.filter((p) => patientMatch(q.value, p));
      found = all.slice(0, 7);
      count.textContent = q.value.trim() ? (all.length ? `لقيت ${nPat(all.length)}` : 'مفيش مريض بالبيانات دي') : '';
      mount(results, found.length ? found.map((p) => h('li', null,
        h('span', { class: 'avatar' }, letter(p.name)),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, p.name), h('div', { class: 'sub' }, h('span', { class: 'num' }, p.code), ` · ${ageText(p.birth)}`, hasMed(p) ? ' · فيه تنبيه طبي' : '')),
        h('button', { class: 'btn btn-sm', type: 'button', 'aria-label': `اختار ${p.name}`, onclick: () => pickPatient(p) }, 'اختار'))) : h('li', { class: 'muted' }, 'مفيش مريض بالبيانات دي. سجّله كمريض جديد.'));
    };
    q.addEventListener('input', debounce(draw, 120));
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); draw(); if (found.length === 1) pickPatient(found[0]); } });
    draw();
    return h('div', { class: 'stack' }, h('div', { class: 'search' }, icon(I.search), q), count, results,
      h('button', { class: 'btn btn-sm start', type: 'button', onclick: () => { mode = 'new'; render(); newF.name.input.focus(); } }, icon(I.plus, 'ic-sm'), 'مريض جديد'));
  }
  function pickPatient(p) {
    chosen = p;
    render();
    const x = (opts.planId && opts.stepId) ? (() => { const t = findPlan(opts.planId); const s = t && t.steps.find((y) => y.id === opts.stepId); return t && s && !s.done && planState(t) === 'active' ? { t, s } : null; })() : suggestedStep(p.id);
    setLink(x);
    if (!x) refreshTimes();
    if (!fixedTime) { // jump to the first day that fits
      const o = { pid: p.id, did: fDoc.input.value, chair: fChair.input.value, dur: Number(fDur.input.value) };
      const hasTime = () => freeStarts({ ...o, date: fDate.input.value }).some((y) => !linkProblem(fDate.input.value, y.time));
      if (!hasTime()) {
        for (let i = 0, d = fDate.input.value >= today() ? fDate.input.value : today(); i < 90 && d <= maxBookDate(); i++, d = iso(addDays(d, 1))) {
          if (freeStarts({ ...o, date: d }).some((y) => !linkProblem(d, y.time))) { fDate.setValue(d); break; }
        }
        refreshTimes();
      }
    }
    patBox.querySelector('button')?.focus();
  }
  function renderNew() {
    newF = patientFields({});
    return h('div', { class: 'stack' }, h('div', { class: 'form cols' }, ...Object.values(newF)),
      h('button', { class: 'btn btn-ghost btn-sm start', type: 'button', onclick: () => { mode = 'find'; render(); patBox.querySelector('input')?.focus(); } }, 'رجوع للبحث'));
  }
  function render() {
    clear(medBox);
    if (chosen) {
      mount(patBox, h('div', { class: 'picked glass2' }, h('span', { class: 'avatar' }, letter(chosen.name)),
        h('div', { class: 'grow' }, h('b', null, chosen.name), h('div', { class: 'sub' }, h('span', { class: 'num' }, chosen.code), ` · ${ageText(chosen.birth)}`)),
        opts.pid ? null : h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { chosen = null; mode = 'find'; setLink(null); fProc.input.disabled = false; render(); patBox.querySelector('input')?.focus(); } }, 'غيّر')));
      const mb = medBanner(chosen); if (mb) medBox.append(mb);
    } else mount(patBox, mode === 'find' ? renderFind() : renderNew());
  }
  if (opts.did) fDoc.input.value = opts.did;
  render();
  if (chosen) pickPatient(chosen); else refreshTimes();
  if (fixedTime) checkFixed();
  [fProc, fDur, fChair].forEach((f) => f.input.addEventListener('change', checkFixed));
  fDoc.input.addEventListener('change', checkFixed);

  formDialog({
    title: fixedTime ? `حجز ${fmtDate(opts.date, { day: true })} الساعة ${fmtTime(opts.time)}` : 'حجز جديد', size: 'lg', okLabel: 'احجز', okIcon: I.check,
    body: [h('p', { class: 'field-title wide' }, 'المريض'), patBox, medBox, linkBox, fProc, fDur, fDoc, fChair, fDate, fTime, fNote, problem],
    onOk: () => {
      // Every check runs before anything is saved: a new patient is only created with a booking that passed.
      let v = null;
      if (!chosen && mode === 'new') { v = validatePatient(newF); if (!v) return false; }
      if (!chosen && !v) { problem.textContent = 'اختار المريض الأول، أو سجّل مريض جديد.'; problem.hidden = false; patBox.querySelector('input')?.focus(); return false; }
      const time = fixedTime ? opts.time : fTime.input.value;
      if (!time) { setError(fTime, 'اختار ميعاد من الأوقات الفاضية'); fTime.input.focus(); return false; }
      const base = { ...payload('c1'), pid: chosen ? chosen.id : null, time };
      const chair = fChair.input.value === 'auto' ? (CHAIR_IDS.find((c) => !bookingProblem({ ...base, chair: c })) || CHAIR_IDS[0]) : fChair.input.value;
      const why = bookingProblem({ ...base, chair }) || linkProblem(base.date, time);
      if (why) { problem.textContent = why; problem.hidden = false; problem.focus(); return false; }
      if (useLink() && nextSessNo(link.s) > LIM.sess) { problem.textContent = `الخطوة دي عليها ${num(LIM.sess)} جلسة بين متسجلة ومحجوزة، ودي أقصى حاجة. اربط الحجز بخطوة جديدة.`; problem.hidden = false; problem.focus(); return false; }
      if (!chosen && db().patients.length >= LIM.patients) { problem.textContent = `النسخة التجريبية فيها ${num(LIM.patients)} مريض، ودي أقصى حاجة.`; problem.hidden = false; problem.focus(); return false; }
      const p = chosen || createPatient(v);
      chosen = p;
      const linked = useLink();
      const a = { id: uid('a'), pid: p.id, did: base.did, chair, date: base.date, time, dur: base.dur, proc: linked ? link.s.proc : fProc.input.value, planId: linked ? link.t.id : '', stepId: linked ? link.s.id : '', sess: linked ? nextSessNo(link.s) : 0, status: 'booked', note: cleanText(fNote.input.value).trim().slice(0, 200) };
      if (!findProc(a.proc)) a.proc = 'exam';
      db().appts.push(a);
      if (!commit()) return true;
      toast(`اتحجز ${p.name} ${fmtDate(a.date, { day: true })} الساعة ${fmtTime(time)} على ${chairName(chair)}`);
      return true;
    },
  });
}
function patientMatch(q, p) {
  const f = fold(q);
  if (!f) return true;
  if (fold(p.name).includes(f)) return true;
  const digits = f.replace(/[\s\-()+]/g, '');
  if (!digits) return false;
  return p.phone.includes(digits) || fold(p.code).replace(/[\s-]/g, '').includes(digits.replace(/-/g, ''));
}

// ------------------------------------------------------------------ patients
function patientFields(p) {
  const f = {
    name: field({ label: 'اسم المريض', name: 'name', value: p.name || '', required: true, attrs: { maxlength: 80, autocomplete: 'off' } }),
    phone: field({ label: 'الموبايل', name: 'phone', type: 'tel', value: p.phone || '', required: true, attrs: { maxlength: 16, inputmode: 'tel', placeholder: '01xxxxxxxxx', autocomplete: 'off' } }),
    gender: field({ label: 'النوع', name: 'gender', type: 'select', options: ['ذكر', 'أنثى'], value: p.gender || 'ذكر' }),
    birth: dateField({ label: 'تاريخ الميلاد', name: 'birth', value: p.birth || '', required: true, max: today(), min: '1910-01-01', yearsDesc: true }),
  };
  const boxes = MED.map(([k, l]) => h('label', { class: 'chk-box' }, h('input', { type: 'checkbox', name: 'med_' + k, checked: !!(p.med && p.med[k]) }), l));
  f.med = h('fieldset', { class: 'med-set wide' }, h('legend', null, 'التاريخ الطبي المهم للأسنان'), h('div', { class: 'chk-grid' }, boxes), h('small', { class: 'err', 'aria-live': 'polite' }));
  f.medNote = field({ label: 'تفاصيل طبية', name: 'medNote', value: p.medNote || '', wide: true, attrs: { maxlength: 200, placeholder: 'زي اسم الدوا المسيل أو نوع الحساسية' } });
  return f;
}
function validatePatient(f, existingId) {
  const name = cleanText(f.name.input.value).trim().replace(/\s+/g, ' ');
  const phone = normPhone(f.phone.input.value);
  const birth = f.birth.input.value;
  const gender = f.gender.input.value === 'أنثى' ? 'أنثى' : 'ذكر';
  const med = Object.fromEntries(MED_KEYS.map((k) => [k, !!f.med.querySelector(`[name=med_${k}]`).checked]));
  let first = null;
  const err = (fld, msg) => { setError(fld, msg); if (msg && !first) first = fld.input; };
  err(f.name, name.length < 3 ? 'اكتب اسم المريض (3 حروف على الأقل)' : name.split(' ').length < 2 ? 'اكتب الاسم الأول واسم الأب على الأقل' : '');
  const dup = phone && db().patients.find((x) => x.phone === phone && x.id !== existingId && x.name === name);
  err(f.phone, !phone ? 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015' : dup ? `المريض ده متسجل قبل كده (${dup.code})` : '');
  err(f.birth, !validDate(birth) ? 'اختار تاريخ الميلاد' : birth > today() ? 'تاريخ الميلاد مينفعش يكون بعد النهارده' : ageYears(birth) > 110 ? 'راجع سنة الميلاد' : '');
  const medErr = f.med.querySelector('.err');
  const badPreg = med.preg && (gender !== 'أنثى' || (validDate(birth) && (ageYears(birth) < 12 || ageYears(birth) > 55)));
  medErr.textContent = badPreg ? 'علامة الحمل مش مناسبة لنوع أو سن المريض، راجعها' : '';
  if (badPreg && !first) first = f.med.querySelector('[name=med_preg]');
  if (first) { first.focus(); return null; }
  return { name, phone, birth, gender, med, medNote: cleanText(f.medNote.input.value).trim().slice(0, 200) };
}
function createPatient(v) {
  const codes = db().patients.map((p) => Number(String(p.code).replace(/\D/g, '')) || 0);
  const p = { id: uid('p'), code: 'L-' + (Math.max(1000, ...codes) + 1), notes: '', created: today(), ...v };
  db().patients.push(p);
  return p;
}

let pQuery = ''; let pFilter = 'all';
function viewPatients() {
  const all = db().patients;
  const counts = {
    all: all.length,
    plan: all.filter((p) => activePlans(p.id).length).length,
    owe: all.filter((p) => dueOf(p.id) > 0).length,
    book: all.filter((p) => needsBooking(p.id)).length,
    med: all.filter(hasMed).length,
  };
  const tbody = h('tbody');
  const info = h('p', { class: 'sub', 'aria-live': 'polite' });
  const draw = () => {
    let rows = all.filter((p) => patientMatch(pQuery, p));
    if (pFilter === 'plan') rows = rows.filter((p) => activePlans(p.id).length);
    if (pFilter === 'owe') rows = rows.filter((p) => dueOf(p.id) > 0);
    if (pFilter === 'book') rows = rows.filter((p) => needsBooking(p.id));
    if (pFilter === 'med') rows = rows.filter(hasMed);
    rows.sort((a, b) => a.name.localeCompare(b.name, 'ar'));
    info.textContent = rows.length === all.length ? `${nPat(all.length)} في العيادة` : `${nPat(rows.length)} من ${num(all.length)}`;
    mount(tbody, rows.length ? rows.map((p) => {
      const t = patientPlans(p.id)[0];
      const bal = dueOf(p.id);
      const nx = nextApptOf(p.id);
      return h('tr', { class: 'clickable', onclick: (e) => { if (!e.target.closest('a,button')) router.go('patient', p.id); } },
        h('td', { class: 't-main', 'data-l': 'الاسم' }, h('a', { class: 'row-link', href: `#/patient/${p.id}` }, p.name), h('div', { class: 'sub' }, h('span', { class: 'num' }, p.code), ` · ${ageText(p.birth)}`, hasMed(p) ? h('span', { class: 'med-dot', title: medList(p).join('، ') }, icon(I.alert, 'ic-xs'), h('span', { class: 'sr' }, 'فيه تنبيه طبي')) : null)),
        h('td', { 'data-l': 'الموبايل' }, h('span', { class: 'num' }, fmtPhone(p.phone))),
        h('td', { 'data-l': 'الخطة' }, t ? planBadge(t) : h('span', { class: 'muted' }, 'مفيش خطة')),
        h('td', { 'data-l': 'مستحق', class: 't-end' }, bal ? nw(money(bal)) : h('span', { class: 'muted' }, 'مفيش')),
        h('td', { 'data-l': 'الحجز الجاي' }, nx ? nw(`${fmtDate(nx.date)}، ${fmtTime(nx.time)}`) : h('span', { class: 'muted' }, 'مفيش')));
    }) : h('tr', null, h('td', { colspan: 5 }, empty(EMPTY, 'مفيش نتايج', pQuery ? 'جرّب تكتب جزء من الاسم أو آخر أرقام الموبايل.' : 'مفيش مرضى في التصنيف ده.'))));
  };
  const search = h('input', { type: 'search', value: pQuery, placeholder: 'دوّر بالاسم أو الموبايل أو الكود', 'aria-label': 'دوّر على مريض', 'data-k': 'pat|search', maxlength: 60, oninput: debounce((e) => { pQuery = e.target.value; draw(); }, 120) });
  page('patients', 'المرضى',
    pageHead('المرضى', 'ملف كل مريض فيه رسم الأسنان وخطة العلاج والجلسات والحساب.', [h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'pat|new', onclick: newPatientDialog }, icon(I.plus), 'مريض جديد')]),
    h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon(I.search), search),
      kseg('pf', [['all', 'الكل', counts.all], ['plan', 'خطة شغالة', counts.plan], ['owe', 'عليهم فلوس مستحقة', counts.owe], ['book', 'محتاجين حجز', counts.book], ['med', 'تنبيه طبي', counts.med]], pFilter, (v) => { pFilter = v; draw(); }, 'تصنيف المرضى')),
    info,
    card('', h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack tbl-pat' },
      h('caption', { class: 'sr' }, 'قائمة المرضى'),
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'الاسم'), h('th', { scope: 'col' }, 'الموبايل'), h('th', { scope: 'col' }, 'الخطة'), h('th', { scope: 'col', class: 't-end' }, 'مستحق'), h('th', { scope: 'col' }, 'الحجز الجاي'))),
      tbody))));
  draw();
}
function newPatientDialog() {
  const f = patientFields({});
  formDialog({
    title: 'مريض جديد', size: 'lg', okLabel: 'سجّل المريض', okIcon: I.check, body: Object.values(f),
    onOk: () => { const v = validatePatient(f); if (!v) return false; if (db().patients.length >= LIM.patients) { toast(`النسخة التجريبية فيها ${num(LIM.patients)} مريض، ودي أقصى حاجة.`, 'warn'); return false; } const p = createPatient(v); if (!commit()) return true; toast(`اتسجّل ${p.name}`); setTimeout(() => router.go('patient', p.id)); return true; },
  });
}
function editPatient(p) {
  const f = patientFields(p);
  formDialog({
    title: `تعديل بيانات ${p.name}`, size: 'lg', okLabel: 'احفظ', okIcon: I.check, body: Object.values(f),
    onOk: () => {
      const v = validatePatient(f, p.id); if (!v) return false;
      if (v.med.preg && !p.med.preg && db().plans.some((t) => t.pid === p.id && planState(t) !== 'done' && t.steps.some((x) => x.proc === 'whiten' && !x.done))) toast('تنبيه: فيه تبييض في خطة المريضة، والتبييض بيتأجل لبعد الولادة', 'warn');
      Object.assign(p, v); if (commit()) toast('اتحفظت البيانات'); return true;
    },
  });
}

// ------------------------------------------------------------------ patient file
const PTABS = [['chart', 'رسم الأسنان'], ['plan', 'خطة العلاج والحساب'], ['visits', 'الزيارات'], ['xray', 'الأشعة'], ['info', 'البيانات']];
let selTooth = null; let selFor = null; let wantTabFocus = false; const chartMode = new Map(); // patient id -> chart mode picked on screen
function viewPatient(id, tab) {
  const p = findPat(id);
  if (!p) { notFound(); return; }
  if (!PTABS.some(([k]) => k === tab)) tab = 'chart';
  if (selFor !== p.id) { selTooth = null; selFor = p.id; }
  const nx = nextApptOf(p.id);
  const due = dueOf(p.id); const left = leftOf(p.id);
  const headCard = card('pfile-head',
    h('span', { class: 'avatar av-lg' }, letter(p.name)),
    h('div', { class: 'grow' },
      h('span', { class: 'kicker' }, h('span', { class: 'num' }, p.code), ' · ملف مريض'),
      h('h1', { class: 'pf-name' }, p.name),
      h('p', { class: 'facts' },
        h('span', null, `${p.gender}، ${ageText(p.birth)}`),
        h('span', null, 'موبايل ', h('a', { class: 'num', href: `tel:${p.phone}` }, fmtPhone(p.phone))),
        h('span', null, nx ? ['الحجز الجاي ', nw(`${fmtDate(nx.date, { day: true })}، ${fmtTime(nx.time)}`)] : 'مفيش حجز جاي'),
        h('span', null, `مستحق ${g(p, 'عليه', 'عليها')} `, h('b', null, nw(money(due)))),
        left > due ? h('span', null, 'باقي من الخطة ', h('b', null, nw(money(left)))) : null)),
    h('div', { class: 'row-acts' },
      h('button', { class: 'btn btn-primary', type: 'button', 'data-k': `pf|${p.id}|book`, onclick: () => bookDialog({ pid: p.id }) }, icon(I.cal), 'احجز ميعاد'),
      h('button', { class: 'btn', type: 'button', 'data-k': `pf|${p.id}|edit`, onclick: () => editPatient(p) }, icon(I.edit), 'تعديل البيانات')));
  const tabIds = Object.fromEntries(PTABS.map(([k]) => [k, `pt-${k}`]));
  const tabs = h('div', { class: 'ptabs', role: 'tablist', 'aria-label': 'أقسام الملف' }, PTABS.map(([k, l]) => h('a', {
    role: 'tab', id: tabIds[k], href: `#/patient/${p.id}/${k}`, 'aria-selected': k === tab ? 'true' : 'false', 'aria-controls': 'pt-panel', tabindex: k === tab ? '0' : '-1', 'data-k': `ptab|${k}`,
    onkeydown: (e) => {
      const i = PTABS.findIndex(([x]) => x === k);
      const dir = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0; // RTL: left goes forward
      if (!dir && e.key !== 'Home' && e.key !== 'End') return;
      e.preventDefault();
      const j = e.key === 'Home' ? 0 : e.key === 'End' ? PTABS.length - 1 : (i + dir + PTABS.length) % PTABS.length;
      wantTabFocus = true;
      router.go('patient', p.id, PTABS[j][0]);
    },
  }, l)));
  const panel = h('div', { class: 'tab-panel', id: 'pt-panel', role: 'tabpanel', 'aria-labelledby': tabIds[tab] },
    tab === 'chart' ? chartTab(p) : tab === 'plan' ? planTab(p) : tab === 'visits' ? visitsTab(p) : tab === 'xray' ? xrayTab(p) : infoTab(p));
  page('patients', `${p.name}`, headCard, medBanner(p), tabs, panel);
  // switching tabs with the arrow keys keeps focus on the selected tab
  if (wantTabFocus) { wantTabFocus = false; const sel = tabs.querySelector('[aria-selected=true]'); if (sel) sel.focus({ preventScroll: true }); }
}

// ---- tooth chart
const odoScroll = new Map(); // patient id -> horizontal scroll of the chart on narrow screens
const thisTooth = (n) => (toothWord(n) === 'ضرس' ? 'الضرس ده' : 'السن دي');
// Dentist to put first in a form: the one with the patient now, the plan dentist, or whoever is in the clinic now.
function defaultDoc(p) {
  const T = today(); const nowM = minutesNow();
  const here = db().appts.find((a) => a.pid === p.id && a.date === T && (a.status === 'in' || a.status === 'arrived'));
  if (here && findDoc(here.did)) return here.did;
  const t = activePlans(p.id)[0];
  if (t && findDoc(t.did)) return t.did;
  const d = db().doctors.find((x) => worksOn(x, T) && toMin(x.from) <= nowM && nowM < toMin(x.to)) || db().doctors.find((x) => worksOn(x, T));
  return d ? d.id : db().doctors[0].id;
}
function chartTab(p) {
  const { rows, cond } = chartOf(p.id);
  const mode = chartModeOf(p);
  const pending = new Map(); // tooth -> unfinished steps
  for (const t of activePlans(p.id)) for (const s of t.steps) if (s.tooth && !s.done) { if (!pending.has(s.tooth)) pending.set(s.tooth, []); pending.get(s.tooth).push(s); }
  const label = (n) => `${toothRef(n)}، ${toothName(n)}: ${CONDS[cond.get(n) || 'sound']}${pending.has(n) ? `، في الخطة: ${pending.get(n).map((s) => proc(s.proc).short).join(' و')}` : ''}`;
  const rowsNow = rowsOf(p, mode);
  const flat = { upper: rowsNow.upper.flat(), lower: rowsNow.lower.flat() };
  if (selTooth && !flat.upper.includes(selTooth) && !flat.lower.includes(selTooth)) selTooth = null;
  const focusN = selTooth || flat.upper[0];
  const toothBtn = (n, upper) => {
    const c = cond.get(n) || 'sound';
    return h('button', {
      type: 'button', class: ['tooth', 't-' + c, upper ? 'is-up' : 'is-low', selTooth === n && 'is-sel', pending.has(n) && 'has-plan'],
      'aria-label': label(n), 'aria-pressed': selTooth === n ? 'true' : 'false', tabindex: n === focusN ? '0' : '-1', 'data-k': `tooth|${n}`, 'data-n': n,
      onclick: (e) => {
        selTooth = n; router.refresh();
        // on phones the details sit under the chart: bring them into view after a tap
        if (e.detail > 0 && window.matchMedia('(max-width: 1259px)').matches) { const tp = content.querySelector('.tooth-panel'); if (tp) tp.scrollIntoView({ block: 'nearest', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
      },
      onkeydown: (e) => moveTooth(e, n, flat),
    }, upper ? h('span', { class: 'tn' }, n) : null, toothSvg(n, c), h('span', { class: 'tmark', 'aria-hidden': 'true' }), upper ? null : h('span', { class: 'tn' }, n));
  };
  const quad = (list, upper) => {
    const q = Math.floor(list[list.length - 1] / 10); const qa = q > 4 ? q - 4 : q;
    return h('div', { class: 'quad', role: 'group', 'aria-label': `الربع ${qa}: ${QUAD_LABEL[qa]}` },
      h('span', { class: 'quad-l', dir: 'rtl', 'aria-hidden': 'true' }, QUAD_LABEL[qa]),
      h('div', { class: 'quad-teeth' }, list.map((n) => toothBtn(n, upper))));
  };
  // Upper arch over lower arch, the patient's right on the viewer's left, each arch on one row.
  // On a narrow screen both arches sit in one horizontal scroller, so they always move together.
  const arch = (which, upper) => h('div', { class: ['arch', upper ? 'arch-up' : 'arch-low'] }, h('div', { class: 'arch-row' }, quad(rowsNow[which][0], upper), quad(rowsNow[which][1], upper)));
  const scroller = h('div', { class: 'odo-scroll', onscroll: (e) => { odoScroll.set(p.id, e.currentTarget.scrollLeft); } },
    h('div', { class: 'odo-inner' }, arch('upper', true), h('div', { class: 'occl', 'aria-hidden': 'true' }), arch('lower', false)));
  const hint = h('p', { class: 'odo-hint', dir: 'rtl', hidden: true }, icon(I.next, 'ic-xs'), 'الرسم أعرض من الشاشة: اسحبه يمين وشمال، والفكين بيتحركوا مع بعض.', icon(I.back, 'ic-xs'));
  const chart = h('div', { class: ['odo', mode !== 'adult' && 'is-compact'], style: { '--nt': String(flat.upper.length) }, dir: 'ltr', role: 'group', 'aria-label': `رسم الأسنان ${MODE_NAME[mode]} بترقيم FDI، من ناحية الدكتور: يمين المريض على شمال الرسم. استخدم الأسهم للتنقل بين الأسنان.` },
    h('span', { class: 'arch-l', dir: 'rtl' }, 'الفك العلوي'), scroller, h('span', { class: 'arch-l', dir: 'rtl' }, 'الفك السفلي'));
  requestAnimationFrame(() => {
    if (!scroller.isConnected) return;
    const over = scroller.scrollWidth - scroller.clientWidth;
    hint.hidden = over <= 2; chart.classList.toggle('is-scroll', over > 2);
    // first look starts at the midline (front teeth), later renders keep where the user scrolled
    if (over > 2) scroller.scrollLeft = odoScroll.has(p.id) ? odoScroll.get(p.id) : Math.round(over / 2);
  });
  const legend = h('ul', { class: 'odo-legend', 'aria-label': 'معنى الرموز' }, COND_ORDER.map((c) => h('li', { class: 't-' + c }, h('span', { class: 'lg-tooth' }, toothSvg(16, c)), h('span', null, h('b', null, CONDS[c]), h('small', null, COND_HINT[c])))),
    h('li', null, h('span', { class: 'lg-tooth' }, h('span', { class: 'lg-plan' })), h('span', null, h('b', null, 'شرطة تحت رسمة السن'), h('small', null, 'عليها خطوة في خطة العلاج'))));
  const counts = COND_ORDER.filter((c) => c !== 'sound').map((c) => [c, [...flat.upper, ...flat.lower].filter((n) => (cond.get(n) || 'sound') === c).length]).filter(([, k]) => k);
  const mixedNote = mode === 'mixed' ? h('p', { class: 'sub odo-mixed' }, `في كل مكان بيظهر السن اللي غالبا موجودة في عمر ${ageText(p.birth) || 'المريض'}: الأرقام من 51 لـ 85 لبنية، والباقي دايمة. لو مختلفة عند ${g(p, 'المريض', 'المريضة')}، اختارها وبدّلها من التفاصيل.`) : null;
  const summary = h('p', { class: 'sub odo-sum' }, counts.length ? counts.map(([c, k]) => `${CONDS[c]}: ${num(k)}`).join(' · ') : 'كل الأسنان سليمة في الرسم');
  const toolbar = h('div', { class: 'toolbar' },
    kseg('cm', CHART_MODES, mode, (v) => { chartMode.set(p.id, v); selTooth = null; odoScroll.delete(p.id); router.refresh(); }, 'نوع الأسنان'),
    summary);
  return h('div', { class: 'chart-grid' },
    h('div', { class: 'stack cg-chart' }, toolbar, card('odo-card', hint, chart, mixedNote)),
    toothPanel(p, selTooth, cond, rows, pending, mode),
    card('legend-card', cardHead('معنى الرموز', 'كل حالة ليها شكل مختلف غير اللون.', null, 'h3'), legend));
}
function moveTooth(e, n, flat) {
  const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
  if (!keys.includes(e.key)) return;
  e.preventDefault();
  const up = flat.upper.includes(n);
  const row = up ? flat.upper : flat.lower;
  const i = row.indexOf(n);
  let target = n;
  if (e.key === 'ArrowRight') target = row[Math.min(row.length - 1, i + 1)];
  if (e.key === 'ArrowLeft') target = row[Math.max(0, i - 1)];
  if (e.key === 'Home') target = row[0];
  if (e.key === 'End') target = row[row.length - 1];
  if (e.key === 'ArrowDown' && up) target = flat.lower[i];
  if (e.key === 'ArrowUp' && !up) target = flat.upper[i];
  const box = e.currentTarget.closest('.odo');
  const next = box && box.querySelector(`[data-n="${target}"]`);
  if (next) { box.querySelectorAll('.tooth').forEach((b) => { b.tabIndex = -1; }); next.tabIndex = 0; next.focus(); }
}
// Mixed chart: show the other tooth of this position (primary or permanent) for this patient.
function switchTooth(p, n) {
  const other = swapOf(n); if (!other) return;
  const perm = isPrimary(n) ? n - 40 : n; const q = Math.floor(perm / 10); const pos = perm % 10;
  const auto = mixedTooth(p, q, pos, ageYears(p.birth), pendingTeeth(p.id), false);
  const dent = isObj(p.dent) ? { ...p.dent } : {};
  if (auto === other) delete dent[String(perm)]; else dent[String(perm)] = isPrimary(other) ? 'b' : 'p';
  if (Object.keys(dent).length) p.dent = dent; else delete p.dent;
  selTooth = other;
  if (commit()) toast(`الرسم بقى بيعرض ${toothRef(other)} ${setWord(other)} مكان ${toothRef(n)}`);
}
function toothPanel(p, n, cond, rows, pending, mode) {
  if (!n) {
    return card('tooth-panel', h('div', { class: 'tp-empty' }, h('span', { class: 'ic-tile' }, icon(I.tooth)), h('h2', null, 'اختار سن من الرسم'),
      h('p', { class: 'muted' }, 'دوس على أي سن، أو استخدم الأسهم وزرار ', h('bdi', null, 'Enter'), '، عشان تشوف تاريخها، تسجّل عليها حالة جديدة، أو تضيفها لخطة العلاج.')));
  }
  const c = cond.get(n) || 'sound';
  const hist = rows.filter((x) => x.tooth === n).slice().reverse();
  const steps = pending.get(n) || [];
  const doneSteps = db().plans.filter((t) => t.pid === p.id).flatMap((t) => t.steps.filter((s) => s.tooth === n && s.done));
  return card('tooth-panel',
    h('div', { class: 'tp-head' },
      h('span', { class: ['tp-glyph', 't-' + c] }, toothSvg(n, c)),
      h('div', { class: 'grow' }, h('h2', { tabindex: '-1', 'data-k': 'tp|title' }, toothRef(n)), h('p', { class: 'sub' }, toothName(n))),
      h('span', { class: ['cond-tag', 't-' + c] }, CONDS[c])),
    h('div', { class: 'row-acts tp-acts' },
      h('button', { class: 'btn btn-primary btn-sm', type: 'button', 'data-k': `tp|${n}|find`, onclick: () => findingDialog(p, n, c) }, icon(I.edit, 'ic-sm'), 'سجّل حالة'),
      h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `tp|${n}|plan`, onclick: () => stepDialog(p, null, null, n) }, icon(I.plus, 'ic-sm'), 'ضيف للخطة')),
    mode === 'mixed' && swapOf(n) ? h('div', { class: 'tp-swap' },
      h('p', { class: 'sub' }, `${toothRef(n)} ${setWord(n)}. لو المكان ده فيه ${toothRef(swapOf(n))} ${setWord(swapOf(n))} عند ${g(p, 'المريض', 'المريضة')}، بدّل الرسم.`),
      h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `tp|${n}|swap`, onclick: () => switchTooth(p, n) }, `اعرض ${toothRef(swapOf(n))} ${setWord(swapOf(n))}`)) : null,
    c === 'extracted' || c === 'missing' ? h('p', { class: 'tp-note' }, 'مفيش سن في المكان ده، فالمتاح عليه زرعة أو أشعة بس.') : c === 'implant' ? h('p', { class: 'tp-note' }, 'المكان ده فيه زرعة، فالمتاح عليه تاج أو أشعة بس.') : null,
    steps.length ? h('div', { class: 'tp-sec' }, h('h3', null, 'في خطة العلاج'), h('ul', { class: 'mini' }, steps.map((s) => h('li', null, stepBadge(s), h('span', null, `${proc(s.proc).name}، الجلسات: ${num(s.log.length)} من ${num(Math.max(s.sessions, s.log.length))}`))))) : null,
    h('div', { class: 'tp-sec' }, h('h3', null, `تاريخ ${toothWord(n) === 'ضرس' ? 'الضرس' : 'السن'}`),
      hist.length ? h('ol', { class: 'hist' }, hist.map((x) => h('li', null,
        h('span', { class: ['hist-dot', 't-' + x.cond], 'aria-hidden': 'true' }),
        h('div', null, h('b', null, CONDS[x.cond]), h('span', { class: 'sub' }, ` · ${fmtDate(x.date, { year: true })} · ${doc(x.did).name}`), x.note ? h('p', { class: 'muted' }, x.note) : null)))) : h('p', { class: 'muted' }, `مفيش حاجة متسجلة على ${thisTooth(n)}، يعني ${toothWord(n) === 'ضرس' ? 'سليم' : 'سليمة'} من أول كشف.`)),
    doneSteps.length ? h('p', { class: 'sub' }, `اتعمل ${toothWord(n) === 'ضرس' ? 'عليه' : 'عليها'} في العيادة: ${doneSteps.map((s) => proc(s.proc).short).join('، ')}`) : null);
}
// Conditions that can't follow the current one (a filling on a tooth that is not there, and so on).
function findingProblem(current, next) {
  if ((current === 'extracted' || current === 'missing') && ['caries', 'filling', 'rct', 'crown'].includes(next)) return `مفيش سن في المكان ده (${CONDS[current]} في الرسم)، فمينفعش يتسجل عليه ${CONDS[next]}. لو اتسجل غلط، سجّله سليم الأول.`;
  if (current === 'implant' && ['caries', 'filling', 'rct'].includes(next)) return `المكان ده فيه زرعة، فمينفعش يتسجل عليه ${CONDS[next]}`;
  return '';
}
function findingDialog(p, n, current) {
  const gone = current === 'extracted' || current === 'missing';
  const fCond = field({ label: 'الحالة', name: 'cond', type: 'select', options: COND_ORDER.filter((c) => !findingProblem(current, c)).map((c) => [c, `${CONDS[c]}: ${COND_HINT[c]}`]), value: current === 'sound' ? 'caries' : gone ? 'implant' : current });
  const fDate = dateField({ label: 'التاريخ', name: 'date', value: today(), required: true, max: today(), min: '2000-01-01', yearsDesc: true });
  const fDoc = field({ label: 'الدكتور', name: 'did', type: 'select', options: db().doctors.map((d) => [d.id, d.name]), value: defaultDoc(p) });
  const fNote = field({ label: 'ملاحظة', name: 'note', type: 'textarea', rows: 2, wide: true, value: '', attrs: { maxlength: 300, placeholder: 'زي مكان التسوس أو شكل الحشو' } });
  formDialog({
    title: `حالة جديدة على ${toothRef(n)}`, okLabel: 'سجّل الحالة', okIcon: I.check,
    body: [h('p', { class: 'muted wide' }, `${toothName(n)}. الحالة دلوقتي: ${CONDS[current]}.`), fCond, fDate, fDoc, fNote],
    onOk: () => {
      const cnd = fCond.input.value; const date = fDate.input.value;
      setError(fDate, !validDate(date) ? 'اختار التاريخ' : date > today() ? 'مينفعش تسجل حالة بتاريخ لسه ماجاش' : '');
      if (!validDate(date) || date > today()) { fDate.input.focus(); return false; }
      if (!own(CONDS, cnd)) { setError(fCond, 'اختار الحالة'); return false; }
      const why = findingProblem(current, cnd);
      setError(fCond, why);
      if (why) { fCond.input.focus(); return false; }
      db().chart.push({ id: uid('c'), pid: p.id, tooth: n, cond: cnd, date, did: findDoc(fDoc.input.value) ? fDoc.input.value : defaultDoc(p), note: cleanText(fNote.input.value).trim().slice(0, 300), seq: nextSeq() });
      selTooth = n; if (commit()) toast(`اتسجّل ${CONDS[cnd]} على ${toothRef(n)}`); return true;
    },
  });
}

// ---- treatment plan
function planTab(p) {
  const plans = patientPlans(p.id);
  const loose = db().payments.filter((m) => m.pid === p.id && !m.planId).sort((a, b) => b.date.localeCompare(a.date));
  const add = h('button', { class: 'btn btn-primary', type: 'button', 'data-k': `plan|${p.id}|new`, onclick: () => planDialog(p) }, icon(I.plus), 'خطة جديدة');
  return h('div', { class: 'stack' },
    h('div', { class: 'toolbar between' }, h('p', { class: 'sub' }, plans.length ? `${nPlan(plans.length)} للمريض` : 'مفيش خطة علاج للمريض لسه'), add),
    plans.length ? plans.map((t) => planCard(t)) : card('', empty(EMPTY, 'مفيش خطة علاج', `اعمل خطة بالإجراءات المطلوبة وسعر كل واحد وعدد الجلسات، واطبعها ${g(p, 'للمريض يوافق', 'للمريضة توافق')} عليها.`, null, 'h2')),
    loose.length ? card('', cardHead('مدفوعات برّه الخطط', 'كشوفات وزيارات اتدفعت لوحدها.', null, 'h3'), h('ul', { class: 'list' }, loose.map((m) => h('li', null, h('div', { class: 'grow' }, h('b', null, m.note || 'دفعة'), h('div', { class: 'sub' }, `${fmtDate(m.date, { year: true })} · ${m.method}`)), h('b', { class: 'nw' }, money(m.amount)))))) : null);
}
// "خطوتين، خلص منها واحدة" without "خلص منها 0".
function stepsDoneText(n, done) {
  if (!n) return 'لسه مفيهاش خطوات';
  if (done === 0) return n === 1 ? 'خطوة واحدة ولسه ماخلصتش' : `${nStep(n)}، ولسه ماخلصش منها حاجة`;
  if (done === n) return n === 1 ? 'خطوة واحدة وخلصت' : `${nStep(n)} وخلصوا كلهم`;
  return `${nStep(n)}، خلص منها ${done === 1 ? 'واحدة' : num(done)}`;
}
function planCard(t) {
  const p = pat(t.pid);
  const m = planMoney(t);
  const st = planState(t);
  const doneN = t.steps.filter((s) => s.done).length;
  const stepRows = t.steps.map((s, i) => {
    const up = upcomingFor(s.id);
    const status = stepStatus(s);
    const acts = [];
    // work is recorded and booked only once the patient accepted the plan
    if (!s.done && st === 'active') {
      acts.push(h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `step|${s.id}|log`, onclick: () => logSessionDialog(t, s) }, icon(I.check, 'ic-sm'), 'سجّل جلسة'));
      acts.push(h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `step|${s.id}|book`, onclick: () => bookDialog({ pid: t.pid, planId: t.id, stepId: s.id }) }, icon(I.cal, 'ic-sm'), up.length ? 'احجز جلسة كمان' : 'احجز الجاية'));
    }
    if (!s.log.length) {
      const tools = h('span', { class: 'step-tools' });
      acts.push(tools);
      tools.append(h('button', { class: 'icon-btn sm', type: 'button', 'data-k': `step|${s.id}|edit`, 'aria-label': `تعديل ${stepLabel(s)}`, onclick: () => stepDialog(p, t, s) }, icon(I.edit, 'ic-sm')));
      tools.append(h('button', { class: 'icon-btn sm', type: 'button', 'data-k': `step|${s.id}|del`, 'aria-label': `مسح ${stepLabel(s)}`, onclick: () => deleteStep(t, s) }, icon(I.trash, 'ic-sm')));
    }
    const prog = Math.min(s.log.length, Math.max(s.sessions, s.log.length));
    return h('li', { class: ['step', 'is-' + status] },
      h('div', { class: 'step-main' },
        h('span', { class: 'step-n', 'aria-hidden': 'true' }, num(i + 1)),
        h('div', { class: 'grow' },
          h('div', { class: 'step-top' }, h('b', null, proc(s.proc).name), s.tooth ? toothChip(s.tooth, t.pid) : null, stepBadge(s)),
          h('div', { class: 'step-meta' },
            h('span', null, `الجلسات: ${num(s.log.length)} من ${num(Math.max(s.sessions, s.log.length))}`),
            h('span', { class: 'prog', role: 'img', 'aria-label': `اتعمل ${nSess(s.log.length)} من ${nSess(Math.max(s.sessions, s.log.length))}` }, Array.from({ length: Math.max(s.sessions, s.log.length) }, (_, k) => h('i', { class: k < prog ? 'on' : '' }))),
            h('span', { class: 'nw' }, money(s.price)),
            status === 'doing' ? h('span', { class: 'nw sub' }, `اتعمل منها بـ ${money(stepEarned(s))}`) : null),
          up.length ? h('p', { class: 'step-next' }, icon(I.cal, 'ic-xs'), h('span', null, `محجوز: ${sessOf(s, up[0].sess || nextSessNo(s))}، ${fmtDate(up[0].date, { day: true })} الساعة `, nw(fmtTime(up[0].time)))) : !s.done && st === 'active' ? h('p', { class: 'step-next muted' }, 'مفيش حجز للجلسة الجاية') : null),
        h('div', { class: 'step-acts' }, acts)),
      s.log.length ? h('details', { class: 'slog' }, h('summary', null, `سجل الجلسات (${num(s.log.length)})`),
        h('ol', null, s.log.map((l, k) => h('li', null,
          h('div', { class: 'slog-top' }, h('b', null, `الجلسة ${num(k + 1)}`), h('span', { class: 'sub' }, `${fmtDate(l.date, { day: true, year: true })} · ${doc(l.did).name}`)),
          h('p', null, l.text), l.note ? h('p', { class: 'muted' }, `ملاحظة: ${l.note}`) : null,
          k === s.log.length - 1 && up.length ? h('p', { class: 'sub' }, `الجلسة الجاية: ${fmtDate(up[0].date, { day: true })} الساعة ${fmtTime(up[0].time)}`) : null)))) : null);
  });
  const instLine = t.inst > 1 ? `على ${nPay(t.inst)}، كل دفعة حوالي ${money(m.per)}. اتدفع ${num(Math.min(m.pays.length, t.inst))} من ${num(t.inst)}.` : 'الدفع مرة واحدة أو على حسب الجلسات.';
  return card(['plan', 'st-' + st],
    h('div', { class: 'plan-head' },
      h('div', { class: 'grow' }, h('h2', null, t.title), h('p', { class: 'sub' }, `${doc(t.did).name} · اتعملت ${fmtDate(t.created, { year: true })} · ${stepsDoneText(t.steps.length, doneN)}`)),
      h('div', { class: 'plan-badges' }, planBadge(t), t.accepted ? badge(`${g(p, 'وافق', 'وافقت')} ${t.acceptedOn ? fmtDate(t.acceptedOn) : ''}`.trim(), 'ok') : null)),
    t.steps.length ? h('ol', { class: 'steps' }, stepRows) : h('p', { class: 'q-empty' }, 'الخطة لسه فاضية. ضيف أول خطوة.'),
    h('div', { class: 'plan-foot' },
      h('dl', { class: 'money-grid' },
        h('div', null, h('dt', null, 'الإجمالي'), h('dd', null, nw(money(m.total)))),
        h('div', null, h('dt', null, 'الخصم'), h('dd', null, nw(m.discount ? `- ${money(m.discount)}` : money(0)))),
        h('div', null, h('dt', null, 'المطلوب'), h('dd', null, nw(money(m.net)))),
        h('div', null, h('dt', null, 'اتدفع'), h('dd', null, nw(money(m.paid)))),
        h('div', { class: m.due ? 'mg-due' : '' }, h('dt', null, 'مستحق دلوقتي'), h('dd', null, nw(money(m.due)))),
        h('div', { class: 'mg-rem' }, h('dt', null, 'باقي من الخطة'), h('dd', null, nw(money(m.remaining))))),
      t.accepted && m.remaining ? h('p', { class: 'sub' }, 'اتعمل شغل بـ ', nw(money(m.earned)), '. المستحق دلوقتي هو قيمة الجلسات اللي اتعملت ناقص اللي اتدفع، والباقي بيتدفع مع الجلسات الجاية.') : null,
      t.accepted && m.remaining ? shareNote(t) : null,
      h('p', { class: 'sub' }, instLine, m.over ? ` المدفوع زيادة عن المطلوب بـ ${money(m.over)}، راجع الخصم أو الأسعار.` : ''),
      m.pays.length ? h('details', { class: 'slog' }, h('summary', null, `الدفعات (${num(m.pays.length)})`), h('ul', { class: 'list pays' }, m.pays.map((x, i) => h('li', null,
        h('div', { class: 'grow' }, h('b', null, `الدفعة ${ordinalF(i)}`), h('div', { class: 'sub' }, `${fmtDate(x.date, { day: true, year: true })} · ${x.method}${x.note && !/^الدفعة/.test(x.note) ? ` · ${x.note}` : ''}`)),
        h('b', { class: 'nw' }, money(x.amount)))))) : null,
      h('div', { class: 'row-acts' },
        h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `plan|${t.id}|step`, onclick: () => stepDialog(p, t) }, icon(I.plus, 'ic-sm'), 'ضيف خطوة'),
        t.accepted && m.remaining > 0 ? h('button', { class: 'btn btn-primary btn-sm', type: 'button', 'data-k': `plan|${t.id}|pay`, onclick: () => paymentDialog(t) }, icon(I.coin, 'ic-sm'), 'سجّل دفعة') : null,
        h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `plan|${t.id}|terms`, onclick: () => planDialog(p, t) }, icon(I.edit, 'ic-sm'), 'الخصم والدفعات'),
        h('a', { class: 'btn btn-sm', href: `#/print/${t.id}`, 'data-k': `plan|${t.id}|print` }, icon(I.print, 'ic-sm'), 'اطبع الخطة'),
        st !== 'done' && (!t.accepted || (!m.pays.length && !t.steps.some((x) => x.log.length))) ? h('button', { class: ['btn', 'btn-sm', !t.accepted && 'btn-primary'], type: 'button', 'data-k': `plan|${t.id}|accept`, disabled: !t.steps.length && !t.accepted, onclick: () => toggleAccept(t) }, icon(I.check, 'ic-sm'), t.accepted ? 'شيل الموافقة' : g(p, 'المريض وافق', 'المريضة وافقت')) : null,
        !m.pays.length && !t.steps.some((s) => s.log.length) ? h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'data-k': `plan|${t.id}|del`, onclick: () => deletePlan(t) }, icon(I.trash, 'ic-sm'), 'مسح الخطة') : null)));
}
// How each session of the plan's steps counts toward "مستحق دلوقتي".
function shareNote(t) {
  const seen = new Set(); const lines = [];
  for (const s of t.steps) {
    const key = `${s.proc}|${s.sessions}`;
    if (seen.has(key) || s.sessions <= 1) continue;
    seen.add(key);
    lines.push(h('li', null, h('b', null, `${proc(s.proc).name}: `), shareText(s.proc, s.sessions)));
  }
  if (!lines.length) return null;
  return h('details', { class: 'slog share-note' }, h('summary', null, 'المستحق بيتحسب إزاي؟'),
    h('p', { class: 'sub' }, 'كل جلسة ليها نصيب ثابت من سعر الخطوة على حسب الشغل اللي بيتعمل فيها، والمستحق هو مجموع نصيب الجلسات اللي اتعملت ناقص اللي اتدفع.'),
    h('ul', { class: 'mini' }, lines));
}
async function toggleAccept(t) {
  if (!t.accepted) {
    if (!t.steps.length) { toast('ضيف خطوات للخطة الأول', 'warn'); return; }
    t.accepted = true; t.acceptedOn = today(); if (commit()) toast('اتسجلت موافقة المريض على الخطة'); return;
  }
  if (db().payments.some((m) => m.planId === t.id) || t.steps.some((s) => s.log.length)) { toast('مينفعش تشيل الموافقة بعد ما الشغل أو الدفع بدأ', 'warn'); return; }
  if (t.steps.some((s) => upcomingFor(s.id).length)) { toast('فيه جلسات محجوزة على الخطة دي، ألغيها الأول وبعدين شيل الموافقة', 'warn'); return; }
  if (!(await confirmBox('شيل الموافقة', 'الخطة هترجع مستنية موافقة المريض.', { ok: 'شيل الموافقة' }))) return;
  t.accepted = false; t.acceptedOn = ''; if (commit()) toast('الخطة رجعت مستنية موافقة');
}
async function deleteStep(t, s) {
  if (s.log.length) return;
  const m0 = planMoney(t);
  const rest = m0.total - s.price;
  if (rest - Math.min(t.discount, rest) < m0.paid) { toast(`مينفعش تمسح الخطوة دي: المدفوع (${money(m0.paid)}) هيبقى أكتر من المطلوب في الخطة`, 'warn'); return; }
  if (!(await confirmBox('مسح خطوة', `هتتمسح خطوة "${stepLong(s)}" من الخطة${upcomingFor(s.id).length ? '، والحجوزات الجاية ليها هتتلغي' : ''}.`, { ok: 'امسح الخطوة', danger: true }))) return;
  const total = sum(t.steps.filter((x) => x.id !== s.id), (x) => x.price);
  if (t.discount > total) t.discount = total;
  for (const a of upcomingFor(s.id)) { a.status = 'cancelled'; a.planId = ''; a.stepId = ''; }
  for (const a of db().appts) if (a.stepId === s.id) { a.planId = ''; a.stepId = ''; a.sess = 0; }
  t.steps = t.steps.filter((x) => x.id !== s.id);
  if (commit()) toast('اتمسحت الخطوة');
}
async function deletePlan(t) {
  if (db().payments.some((m) => m.planId === t.id) || t.steps.some((s) => s.log.length)) return;
  if (!(await confirmBox('مسح الخطة', `هتتمسح خطة "${t.title}" كلها.`, { ok: 'امسح الخطة', danger: true }))) return;
  for (const a of db().appts) if (a.planId === t.id) { if (a.status === 'booked') a.status = 'cancelled'; a.planId = ''; a.stepId = ''; a.sess = 0; }
  db().plans = db().plans.filter((x) => x.id !== t.id);
  if (commit()) toast('اتمسحت الخطة');
}
// New plan, or edit title / dentist / discount / installments of an existing one.
function planDialog(p, t = null) {
  const total = t ? sum(t.steps, (s) => s.price) : 0;
  const fTitle = field({ label: 'اسم الخطة', name: 'title', value: t ? t.title : '', required: true, wide: true, attrs: { maxlength: 80, placeholder: 'زي: علاج عصب وتاج على 36' } });
  const fDoc = field({ label: 'الدكتور المسؤول', name: 'did', type: 'select', options: db().doctors.map((d) => [d.id, `${d.name} (${d.short})`]), value: t ? t.did : 'd1' });
  const fInst = field({ label: 'عدد الدفعات', name: 'inst', type: 'select', options: Array.from({ length: 12 }, (_, i) => [i + 1, i ? nPay(i + 1) : 'دفعة واحدة']), value: t ? t.inst : 1 });
  const fDisc = numField({ label: 'الخصم (ج.م)', name: 'discount', value: t ? t.discount : 0, hint: t ? `إجمالي الخطة ${money(total)}` : 'تقدر تعدله بعد ما تضيف الخطوات' });
  formDialog({
    title: t ? 'الخصم والدفعات' : `خطة علاج جديدة لـ ${p.name}`, okLabel: t ? 'احفظ' : 'اعمل الخطة', okIcon: I.check,
    body: [fTitle, fDoc, fInst, fDisc],
    onOk: () => {
      const title = cleanText(fTitle.input.value).trim().slice(0, 80);
      const disc = fDisc.input.value.trim() === '' ? 0 : readNum(fDisc.input); const inst = Number(fInst.input.value);
      setError(fTitle, title.length < 3 ? 'اكتب اسم للخطة' : '');
      const paidSoFar = t ? planMoney(t).paid : 0;
      const badDisc = !Number.isInteger(disc) || disc < 0 ? 'الخصم لازم يكون رقم صحيح بالجنيه' : disc > LIM.discount ? `الخصم مينفعش يزيد عن ${money(LIM.discount)}` : disc > total ? `الخصم مينفعش يزيد عن إجمالي الخطة (${money(total)})` : total - disc < paidSoFar ? `بالخصم ده المطلوب هيبقى أقل من اللي اتدفع فعلا (${money(paidSoFar)})` : '';
      setError(fDisc, badDisc);
      if (title.length < 3) { fTitle.input.focus(); return false; }
      if (badDisc) { fDisc.input.focus(); return false; }
      const did = findDoc(fDoc.input.value) ? fDoc.input.value : 'd1';
      const instOk = Number.isInteger(inst) && inst >= 1 && inst <= 12 ? inst : 1;
      if (t) { Object.assign(t, { title, did, discount: disc, inst: instOk }); if (commit()) toast('اتحفظت الخطة'); return true; }
      const np = { id: uid('t'), pid: p.id, did, title, created: today(), accepted: false, acceptedOn: '', discount: 0, inst: instOk, note: '', steps: [] };
      db().plans.push(np); if (!commit()) return true;
      toast('اتعملت الخطة، ضيف الخطوات');
      setTimeout(() => { if (router.current?.name !== 'patient' || router.current.params[1] !== 'plan') router.go('patient', p.id, 'plan'); setTimeout(() => stepDialog(p, np), 40); });
      return true;
    },
  });
}
// Add or edit a step. From the tooth panel the plan can be chosen (or a new one made).
function stepDialog(p, t, s = null, toothPref = 0) {
  const plans = activePlans(p.id);
  const fPlan = t ? null : field({ label: 'الخطة', name: 'plan', type: 'select', options: [...plans.map((x) => [x.id, x.title]), ['new', 'خطة جديدة']], value: plans[0] ? plans[0].id : 'new' });
  const mode = chartModeOf(p);
  const { cond } = chartOf(p.id);
  const toothOpts = [[0, 'من غير سن معينة'], ...TEETH[mode].slice().sort((a, b) => a - b).map((n) => [n, `${n}: ${toothName(n)}${cond.get(n) && cond.get(n) !== 'sound' ? ` (${CONDS[cond.get(n)]})` : ''}`])];
  const extraTooth = (s && s.tooth) || toothPref;
  if (extraTooth && !toothOpts.some(([v]) => v === extraTooth)) toothOpts.push([extraTooth, `${extraTooth}: ${toothName(extraTooth)}`]);
  const prefCond = toothPref ? (cond.get(toothPref) || 'sound') : 'sound';
  const firstProc = s ? s.proc : toothPref ? (prefCond === 'extracted' || prefCond === 'missing' ? 'implant' : prefCond === 'implant' ? 'xray' : 'fill') : 'clean';
  const fProc = field({ label: 'الإجراء', name: 'proc', type: 'select', options: db().procs.map((x) => [x.id, x.name]), value: firstProc });
  const fTooth = field({ label: 'السن', name: 'tooth', type: 'select', options: toothOpts, value: s ? s.tooth : toothPref || 0 });
  const fPrice = numField({ label: 'السعر (ج.م)', name: 'price', value: s ? s.price : proc(fProc.input.value).price, required: true, hint: 'بييجي من قايمة الأسعار وتقدر تغيّره للحالة دي.' });
  const fSess = numField({ label: 'عدد الجلسات المتوقع', name: 'sessions', value: s ? s.sessions : proc(fProc.input.value).sessions, required: true, attrs: { maxlength: 2 } });
  // procedures that make no sense on the chosen tooth (a filling where the tooth is gone) can't be picked
  const syncProcs = () => {
    const n = Number(fTooth.input.value) || 0; const c = n ? (cond.get(n) || 'sound') : 'sound';
    for (const o of fProc.input.options) o.disabled = !!(n && toothProblem(o.value, c));
  };
  fTooth.input.addEventListener('change', syncProcs); syncProcs();
  fProc.input.addEventListener('change', () => { const pr = proc(fProc.input.value); fPrice.input.value = pr.price; fSess.input.value = pr.sessions; if (!pr.tooth) { fTooth.input.value = '0'; syncProcs(); } });
  formDialog({
    title: s ? `تعديل ${stepLabel(s)}` : 'خطوة جديدة في الخطة', okLabel: s ? 'احفظ' : 'ضيف الخطوة', okIcon: I.check,
    body: [fPlan, fProc, fTooth, fPrice, fSess].filter(Boolean),
    onOk: () => {
      const pr = findProc(fProc.input.value);
      const tooth = Number(fTooth.input.value) || 0;
      const price = readNum(fPrice.input); const sessions = readNum(fSess.input);
      let first = null; const err = (f, m) => { setError(f, m); if (m && !first) first = f.input; };
      err(fProc, !pr ? 'اختار الإجراء' : pr.id === 'whiten' && p.med.preg ? 'المريضة حامل، والتبييض بيتأجل لبعد الولادة' : '');
      err(fTooth, pr && pr.tooth && !tooth ? 'الإجراء ده لازم تختار له سن' : tooth && !ALL_TEETH.has(tooth) ? 'اختار سن صحيحة' : pr && tooth ? toothProblem(pr.id, cond.get(tooth) || 'sound') : '');
      err(fPrice, !Number.isInteger(price) || price < 0 || price > 500000 ? 'اكتب السعر بالجنيه، رقم صحيح من 0 لحد 500,000' : '');
      err(fSess, !Number.isInteger(sessions) || sessions < 1 || sessions > 24 ? 'عدد الجلسات من 1 لحد 24' : '');
      if (!first && t && s) {
        const m0 = planMoney(t);
        const newNet = m0.total - s.price + price - Math.min(t.discount, m0.total - s.price + price);
        if (newNet < m0.paid) err(fPrice, `بالسعر ده المطلوب في الخطة هيبقى أقل من اللي اتدفع فعلا (${money(m0.paid)})`);
      }
      if (first) { first.focus(); return false; }
      let plan = t;
      if (!plan) {
        const v = fPlan.input.value;
        plan = v === 'new' ? null : findPlan(v);
        if (!plan) {
          plan = { id: uid('t'), pid: p.id, did: pr.did, title: `${pr.short}${tooth ? ' ' + tooth : ''}`, created: today(), accepted: false, acceptedOn: '', discount: 0, inst: 1, note: '', steps: [] };
          db().plans.push(plan);
        }
      }
      if (!findPlan(plan.id)) { toast('الخطة دي اتمسحت', 'warn'); return true; }
      if (!s && plan.steps.length >= LIM.steps) { setError(fProc, `الخطة فيها ${num(LIM.steps)} خطوة، ودي أقصى حاجة. اعمل خطة جديدة للباقي.`); fProc.input.focus(); return false; }
      if (s) {
        if (s.log.length) { toast('الخطوة بدأت خلاص ومينفعش تتعدل', 'warn'); return true; }
        Object.assign(s, { proc: pr.id, tooth, price, sessions });
        for (const a of upcomingFor(s.id)) a.proc = pr.id;
      } else plan.steps.push({ id: uid('s'), proc: pr.id, tooth, price, sessions, done: false, doneOn: '', log: [] });
      const total = sum(plan.steps, (x) => x.price);
      if (plan.discount > total) plan.discount = total;
      if (commit()) toast(s ? 'اتعدلت الخطوة' : `اتضافت ${pr.short}${tooth ? ' على ' + toothRef(tooth) : ''} للخطة`);
      return true;
    },
  });
}
function paymentDialog(t, onDone) {
  const m = planMoney(t);
  const p = pat(t.pid);
  const sugg = Math.min(m.remaining, t.inst > 1 ? m.per : m.remaining);
  const fAmt = numField({ label: 'المبلغ (ج.م)', name: 'amount', value: sugg, required: true, hint: m.due && m.due < m.remaining ? `المستحق دلوقتي ${money(m.due)}، وباقي الخطة ${money(m.remaining)}` : `الباقي ${money(m.remaining)}` });
  const fMethod = field({ label: 'طريقة الدفع', name: 'method', type: 'select', options: METHODS, value: 'كاش' });
  const fDate = dateField({ label: 'التاريخ', name: 'date', value: today(), required: true, max: today(), min: t.created <= today() ? t.created : today(), yearsDesc: true });
  const fNote = field({ label: 'ملاحظة', name: 'note', value: '', attrs: { maxlength: 120, placeholder: 'اختياري' } });
  formDialog({
    title: `دفعة لخطة ${p.name}`, okLabel: 'سجّل الدفعة', okIcon: I.check,
    body: [h('p', { class: 'muted wide' }, `${t.title}. المطلوب ${money(m.net)}، اتدفع ${money(m.paid)}.`), fAmt, fMethod, fDate, fNote],
    onOk: () => {
      const cur = planMoney(t);
      const amt = readNum(fAmt.input); const date = fDate.input.value;
      let first = null; const err = (f, x) => { setError(f, x); if (x && !first) first = f.input; };
      err(fAmt, !Number.isInteger(amt) || amt < 1 ? 'اكتب المبلغ بالجنيه، رقم صحيح أكبر من صفر' : amt > LIM.payment ? `الدفعة الواحدة لحد ${money(LIM.payment)}، قسّمها على أكتر من دفعة` : amt > cur.remaining ? `المبلغ أكبر من الباقي (${money(cur.remaining)})` : '');
      err(fDate, !validDate(date) ? 'اختار التاريخ' : date > today() ? 'مينفعش تسجل دفعة بتاريخ لسه ماجاش' : date < t.created ? 'التاريخ قبل ما الخطة تتعمل' : '');
      if (first) { first.focus(); return false; }
      const k = cur.pays.length;
      db().payments.push({ id: uid('m'), pid: t.pid, planId: t.id, date, amount: amt, method: METHODS.includes(fMethod.input.value) ? fMethod.input.value : 'كاش', note: cleanText(fNote.input.value).trim().slice(0, 120) || `الدفعة ${ordinalF(k)}` });
      if (commit()) toast(`اتسجلت ${money(amt)}، الباقي ${money(cur.remaining - amt)}`);
      if (onDone) onDone();
      return true;
    },
  });
}

// ---- visits
function visitsTab(p) {
  const T = today();
  const upcoming = db().appts.filter((a) => a.pid === p.id && ACTIVE.includes(a.status) && a.date >= T).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const events = new Map(); // date -> entries
  const push = (date, e) => { if (!events.has(date)) events.set(date, []); events.get(date).push(e); };
  const logged = new Set();
  for (const t of db().plans.filter((x) => x.pid === p.id)) for (const s of t.steps) s.log.forEach((l, k) => { if (l.apptId) logged.add(l.apptId); push(l.date, { kind: 'log', title: s.sessions === 1 && s.log.length === 1 ? stepLabel(s) : `${stepLabel(s)}، الجلسة ${num(k + 1)}`, text: l.text, note: l.note, did: l.did }); });
  for (const a of db().appts.filter((x) => x.pid === p.id && (x.status === 'done' || x.status === 'noshow') && !logged.has(x.id))) push(a.date, { kind: a.status, title: a.status === 'noshow' ? `${proc(a.proc).name}: ${g(p, 'ماجاش', 'ماجتش')}` : proc(a.proc).name, text: a.note, did: a.did, time: a.time });
  const finds = new Map(); // findings of one day become one entry
  for (const x of chartOf(p.id).rows.filter((c) => !/خلص$/.test(c.note))) { const k = `${x.date}|${x.did}`; if (!finds.has(k)) finds.set(k, []); finds.get(k).push(x); }
  for (const list of finds.values()) {
    const x0 = list[0];
    push(x0.date, list.length === 1
      ? { kind: 'find', title: `رسم الأسنان: ${toothRef(x0.tooth)} ${CONDS[x0.cond]}`, text: x0.note, did: x0.did }
      : { kind: 'find', title: `رسم الأسنان: حالات على ${joinTeeth([...new Set(list.map((y) => y.tooth))].sort((a, b) => a - b))}`, text: list.map((y) => `${y.tooth} ${CONDS[y.cond]}`).join('، '), did: x0.did });
  }
  const dates = [...events.keys()].sort((a, b) => b.localeCompare(a));
  return h('div', { class: 'stack' },
    card('', cardHead('المواعيد الجاية', upcoming.length ? nAppt(upcoming.length) : 'مفيش مواعيد جاية', h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `v|${p.id}|book`, onclick: () => bookDialog({ pid: p.id }) }, icon(I.plus, 'ic-sm'), 'احجز')),
      upcoming.length ? h('ul', { class: 'list' }, upcoming.map((a) => h('li', null, docDot(doc(a.did)),
        h('div', { class: 'grow' }, h('b', null, apptLabel(a)), h('div', { class: 'sub' }, `${fmtDate(a.date, { day: true, year: true })}، ${fmtTime(a.time)} · ${doc(a.did).name} · ${chairName(a.chair)}`)),
        statusBadge(a.status, p),
        h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'data-k': `v|${a.id}|open`, onclick: () => apptDialog(a) }, 'التفاصيل')))) : h('p', { class: 'q-empty' }, 'المريض مش محجوز في أي ميعاد جاي.')),
    card('', cardHead('اللي اتعمل قبل كده', dates.length ? `آخر زيارة ${fmtDate(dates[0], { year: true })}` : ''),
      dates.length ? h('ol', { class: 'timeline' }, dates.map((d) => h('li', { class: 'tl-day' },
        h('h3', { class: 'tl-date' }, fmtDate(d, { day: true, year: true })),
        h('ul', null, events.get(d).map((e) => h('li', { class: ['tl-e', 'k-' + e.kind] }, h('b', null, e.title), h('span', { class: 'sub' }, ` · ${doc(e.did).name}`), e.text ? h('p', null, e.text) : null, e.note ? h('p', { class: 'muted' }, `ملاحظة: ${e.note}`) : null)))))) : empty(EMPTY, 'مفيش زيارات متسجلة', 'أول ما المريض يخلص جلسة هتظهر هنا.')));
}

// ---- x-ray notes (text only in the demo)
const XRAY_ART = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 110"><rect class="xr-bg" x="1" y="1" width="238" height="108" rx="10"/><path class="xr-jaw" d="M20 34Q120 2 220 34M20 76Q120 108 220 76"/><g class="xr-t"><rect x="40" y="26" width="12" height="22" rx="5"/><rect x="58" y="22" width="11" height="24" rx="5"/><rect x="75" y="19" width="10" height="24" rx="5"/><rect x="91" y="17" width="9" height="24" rx="4"/><rect x="106" y="16" width="9" height="24" rx="4"/><rect x="125" y="16" width="9" height="24" rx="4"/><rect x="140" y="17" width="9" height="24" rx="4"/><rect x="155" y="19" width="10" height="24" rx="5"/><rect x="171" y="22" width="11" height="24" rx="5"/><rect x="188" y="26" width="12" height="22" rx="5"/><rect x="40" y="62" width="12" height="22" rx="5"/><rect x="58" y="64" width="11" height="24" rx="5"/><rect x="75" y="67" width="10" height="24" rx="5"/><rect x="91" y="69" width="9" height="24" rx="4"/><rect x="106" y="70" width="9" height="24" rx="4"/><rect x="125" y="70" width="9" height="24" rx="4"/><rect x="140" y="69" width="9" height="24" rx="4"/><rect x="155" y="67" width="10" height="24" rx="5"/><rect x="171" y="64" width="11" height="24" rx="5"/><rect x="188" y="62" width="12" height="22" rx="5"/></g></svg>`;
function xrayTab(p) {
  const list = db().xrays.filter((x) => x.pid === p.id).sort((a, b) => b.date.localeCompare(a.date));
  return h('div', { class: 'stack' },
    h('div', { class: 'toolbar between' }, h('p', { class: 'sub' }, list.length ? `${nXray(list.length)} في الملف` : 'مفيش أشعة متسجلة'),
      h('button', { class: 'btn btn-primary', type: 'button', 'data-k': `x|${p.id}|new`, onclick: () => xrayDialog(p) }, icon(I.plus), 'ملاحظة أشعة')),
    list.length ? h('div', { class: 'xgrid' }, list.map((x) => card('xcard',
      h('figure', { class: 'xr-ph' }, svg(XRAY_ART, 'xr-art'), h('figcaption', null, 'مكان صورة الأشعة. الصور مش متضمنة في النسخة التجريبية.')),
      h('div', { class: 'xbody' }, h('div', { class: 'step-top' }, h('h2', { class: 'x-h' }, `أشعة ${x.kind}`), x.tooth ? toothChip(x.tooth, p.id) : null),
        h('p', { class: 'sub' }, `${fmtDate(x.date, { day: true, year: true })} · ${doc(x.did).name}`), h('p', null, x.note))))) : card('', empty(EMPTY, 'مفيش أشعة', 'سجّل قراءة كل صورة أشعة هنا عشان تفضل في ملف المريض.', null, 'h2')));
}
const XRAY_KINDS = ['صغيرة على سن', 'بانوراما', 'سيفالومتري', 'مقطعية للفك (CBCT)'];
function xrayDialog(p) {
  const mode = chartModeOf(p);
  const fKind = field({ label: 'نوع الأشعة', name: 'kind', type: 'select', options: XRAY_KINDS, value: XRAY_KINDS[0] });
  const fTooth = field({ label: 'السن', name: 'tooth', type: 'select', options: [[0, 'الفك كله'], ...TEETH[mode].slice().sort((a, b) => a - b).map((n) => [n, `${n}: ${toothName(n)}`])], value: selFor === p.id && selTooth && TEETH[mode].includes(selTooth) ? selTooth : 0 });
  const fDate = dateField({ label: 'التاريخ', name: 'date', value: today(), required: true, max: today(), min: '2000-01-01', yearsDesc: true });
  const fDoc = field({ label: 'الدكتور', name: 'did', type: 'select', options: db().doctors.map((d) => [d.id, d.name]), value: defaultDoc(p) });
  const fNote = field({ label: 'قراءة الأشعة', name: 'note', type: 'textarea', value: '', required: true, wide: true, attrs: { maxlength: 600, placeholder: 'اللي ظاهر في الصورة والقرار' } });
  formDialog({
    title: 'ملاحظة أشعة جديدة', okLabel: 'احفظ', okIcon: I.check,
    body: [p.med.preg ? h('p', { class: 'tp-note wide preg-note', role: 'note' }, 'المريضة حامل: الأشعة للضرورة بس، والأنسب أشعة صغيرة على سن بواقي رصاص على البطن والرقبة. البانوراما والمقطعية بيتأجلوا لبعد الولادة إلا لو الدكتور شايفها ضرورية.') : null, fKind, fTooth, fDate, fDoc, fNote].filter(Boolean),
    onOk: () => {
      const note = cleanText(fNote.input.value).trim().slice(0, 600); const date = fDate.input.value;
      let first = null; const err = (f, m) => { setError(f, m); if (m && !first) first = f.input; };
      err(fDate, !validDate(date) ? 'اختار التاريخ' : date > today() ? 'التاريخ لسه ماجاش' : '');
      err(fNote, note.length < 3 ? 'اكتب قراءة الأشعة' : '');
      if (first) { first.focus(); return false; }
      const tooth = Number(fTooth.input.value) || 0;
      db().xrays.push({ id: uid('x'), pid: p.id, date, kind: XRAY_KINDS.includes(fKind.input.value) ? fKind.input.value : XRAY_KINDS[0], tooth: ALL_TEETH.has(tooth) ? tooth : 0, did: findDoc(fDoc.input.value) ? fDoc.input.value : 'd1', note });
      if (commit()) toast('اتحفظت ملاحظة الأشعة'); return true;
    },
  });
}

// ---- personal and medical info
function infoTab(p) {
  return h('div', { class: 'grid g2' },
    card('', cardHead('البيانات الشخصية', '', h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `i|${p.id}|edit`, onclick: () => editPatient(p) }, icon(I.edit, 'ic-sm'), 'تعديل')),
      h('dl', { class: 'facts-dl pad' },
        h('div', null, h('dt', null, 'الاسم'), h('dd', null, p.name)),
        h('div', null, h('dt', null, 'الكود'), h('dd', null, h('span', { class: 'num' }, p.code))),
        h('div', null, h('dt', null, 'النوع'), h('dd', null, p.gender)),
        h('div', null, h('dt', null, 'تاريخ الميلاد'), h('dd', null, `${fmtDate(p.birth, { year: true })} (${ageText(p.birth)})`)),
        h('div', null, h('dt', null, 'الموبايل'), h('dd', null, h('a', { class: 'num', href: `tel:${p.phone}` }, fmtPhone(p.phone)))),
        h('div', null, h('dt', null, 'أول زيارة'), h('dd', null, fmtDate(p.created, { year: true }))))),
    card('', cardHead('التاريخ الطبي', 'بيظهر كتنبيه في الملف وفي الحجز.'),
      h('ul', { class: 'med-list' }, MED.map(([k, l]) => h('li', { class: p.med[k] ? 'yes' : 'no' }, icon(p.med[k] ? I.alert : I.check, 'ic-sm'), h('span', null, l), h('b', null, p.med[k] ? 'أيوه' : 'لأ')))),
      p.medNote ? h('p', { class: 'pad muted' }, p.medNote) : null));
}

// ------------------------------------------------------------------ printable plan
function viewPrint(id) {
  const t = findPlan(id);
  if (!t) { notFound(); return; }
  const p = pat(t.pid); const d = doc(t.did); const c = db().clinic; const m = planMoney(t);
  page('patients', `خطة ${p.name}`,
    h('div', { class: 'toolbar no-print' },
      h('a', { class: 'btn', href: `#/patient/${p.id}/plan` }, icon(I.back, 'ic-sm'), 'رجوع للملف'),
      h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'print|go', onclick: () => window.print() }, icon(I.print), 'اطبع'),
      h('span', { class: 'sub' }, 'الورقة دي بتتطبع A4 أبيض عشان المريض يوقّع عليها.')),
    h('article', { class: 'sheet' },
      h('header', { class: 'sheet-head' },
        h('div', null, h('h1', null, 'خطة علاج وتقدير تكلفة'), h('p', null, `اتعملت ${fmtDate(t.created, { day: true, year: true })}`), h('p', null, `اتطبعت ${fmtDate(today(), { day: true, year: true })}`)),
        h('div', { class: 'sheet-clinic' }, h('b', null, c.name), h('p', null, c.address), h('p', { class: 'num' }, fmtPhone(c.phone)))),
      h('div', { class: 'sheet-who' },
        h('span', null, 'المريض: ', h('b', null, p.name)), h('span', null, 'الكود: ', h('b', { class: 'num' }, p.code)),
        h('span', null, 'العمر: ', h('b', null, ageText(p.birth))), h('span', null, 'الدكتور: ', h('b', null, d.name))),
      medList(p).length ? h('p', { class: 'sheet-med' }, `تنبيه طبي: ${medList(p).join('، ')}`) : null,
      h('h2', null, t.title),
      h('table', { class: 'sheet-tbl' },
        h('thead', null, h('tr', null, h('th', { scope: 'col' }, '#'), h('th', { scope: 'col' }, 'الإجراء'), h('th', { scope: 'col' }, 'السن'), h('th', { scope: 'col' }, 'الجلسات المتوقعة'), h('th', { scope: 'col', class: 't-end' }, 'السعر'))),
        h('tbody', null, t.steps.length ? t.steps.map((s, i) => h('tr', null, h('td', null, num(i + 1)), h('td', null, proc(s.proc).name), h('td', null, s.tooth ? `${toothRef(s.tooth)} (${toothName(s.tooth)})` : 'الفك كله'), h('td', null, nSess(s.sessions)), h('td', { class: 't-end nw' }, money(s.price)))) : h('tr', null, h('td', { colspan: 5 }, 'الخطة لسه مفيهاش خطوات.'))),
        h('tfoot', null,
          h('tr', null, h('td', { colspan: 4 }, 'الإجمالي'), h('td', { class: 't-end nw' }, money(m.total))),
          m.discount ? h('tr', null, h('td', { colspan: 4 }, 'الخصم'), h('td', { class: 't-end nw' }, `- ${money(m.discount)}`)) : null,
          h('tr', { class: 'sheet-net' }, h('td', { colspan: 4 }, 'المطلوب'), h('td', { class: 't-end nw' }, money(m.net))))),
      h('p', null, t.inst > 1 ? `الدفع على ${nPay(t.inst)}، كل دفعة حوالي ${money(m.per)}.` : 'الدفع مرة واحدة أو على حسب الجلسات.'),
      m.paid ? h('p', null, `اتدفع لحد دلوقتي ${money(m.paid)}، والباقي ${money(m.remaining)}.`) : null,
      h('p', { class: 'sheet-small' }, 'عدد الجلسات تقريبي وممكن يزيد أو يقل على حسب الحالة. ',
        t.accepted ? `الأسعار دي متثبتة من يوم الموافقة على الخطة${t.acceptedOn ? ` (${fmtDate(t.acceptedOn, { year: true })})` : ''}.` : `الأسعار دي سارية لمدة 30 يوم من تاريخ الطباعة، لحد ${fmtDate(addDays(today(), 30), { year: true })}.`),
      h('footer', { class: 'sheet-sign' },
        h('div', null, h('span', null, g(p, 'موافقة المريض', 'موافقة المريضة')), t.accepted && t.acceptedOn ? h('small', null, `${g(p, 'وافق', 'وافقت')} يوم ${fmtDate(t.acceptedOn, { year: true })}`) : null, h('small', null, 'التوقيع')),
        h('div', null, h('span', null, d.name), h('small', null, 'التوقيع')))));
}

// ------------------------------------------------------------------ money
let mDay = null;
function viewMoney() {
  const T = today();
  if (!mDay || !validDate(mDay) || mDay > T) mDay = T;
  const pays = db().payments;
  const dayPays = pays.filter((x) => x.date === mDay).sort((a, b) => b.amount - a.amount);
  const dayTotal = sum(dayPays, (x) => x.amount);
  const byMethod = METHODS.map((k) => [k, sum(dayPays.filter((x) => x.method === k), (x) => x.amount)]).filter(([, v]) => v);
  const weekFrom = iso(addDays(T, -6));
  const week = sum(pays.filter((x) => x.date >= weekFrom && x.date <= T), (x) => x.amount);
  const monthFrom = `${T.slice(0, 7)}-01`;
  const month = sum(pays.filter((x) => x.date >= monthFrom && x.date <= T), (x) => x.amount);
  // Only money for work already done counts as owed; the rest of a plan is paid with the coming sessions.
  const accepted = db().plans.filter((t) => t.accepted).map((t) => ({ t, m: planMoney(t) }));
  const owed = accepted.filter((x) => x.m.due > 0).sort((a, b) => b.m.due - a.m.due);
  const owedTotal = sum(owed, (x) => x.m.due);
  const leftTotal = sum(accepted, (x) => Math.max(0, x.m.remaining - x.m.due));
  const bars = Array.from({ length: 14 }, (_, i) => { const d = iso(addDays(T, i - 13)); return { label: fmtDate(d), short: String(toDate(d).getDate()), value: sum(pays.filter((x) => x.date === d), (x) => x.amount), hi: d === mDay }; });
  const shift = (n) => { const x = iso(addDays(mDay, n)); if (x <= T) { mDay = x; viewMoney(); } };
  page('money', 'الحسابات',
    pageHead('الحسابات', 'كل الأرقام هنا محسوبة من الدفعات المتسجلة في النظام.'),
    h('div', { class: 'stats' },
      stat('اتحصّل النهارده', money(sum(pays.filter((x) => x.date === T), (x) => x.amount)), nPay(pays.filter((x) => x.date === T).length), I.coin, true),
      stat('آخر 7 أيام', money(week), `من ${fmtDate(weekFrom)}`, I.cal),
      stat('الشهر ده', money(month), `من أول ${fmtDate(monthFrom).split(' ')[1]}`, I.wallet),
      stat('مستحق على شغل اتعمل', money(owedTotal), `وباقي ${money(leftTotal)} مع الجلسات الجاية`, I.users)),
    h('div', { class: 'grid g-side-l' },
      card('day-report',
        h('div', { class: 'card-head' },
          h('div', null, h('h2', null, 'تقرير الدخل اليومي'), h('p', { class: 'sub' }, fmtDate(mDay, { day: true, year: true }))),
          h('div', { class: 'row-acts' },
            h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'اليوم اللي قبله', 'data-k': 'm|prev', onclick: () => shift(-1) }, icon(I.back)),
            datePick({ value: mDay, max: T, label: 'يوم التقرير', k: 'm|date', onPick: (v) => { if (v <= T) { mDay = v; viewMoney(); } } }),
            h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'اليوم اللي بعده', 'data-k': 'm|next', disabled: mDay >= T, onclick: () => shift(1) }, icon(I.next)))),
        h('div', { class: 'day-sum' },
          h('div', { class: 'big' }, h('span', { class: 'sub' }, 'الإجمالي'), h('b', null, money(dayTotal)), h('span', { class: 'sub' }, nPay(dayPays.length))),
          h('ul', { class: 'methods' }, byMethod.length ? byMethod.map(([k, v]) => h('li', null, h('span', null, k), h('b', { class: 'nw' }, money(v)))) : h('li', { class: 'muted' }, 'مفيش دفعات في اليوم ده'))),
        dayPays.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack' },
          h('caption', { class: 'sr' }, `دفعات ${fmtDate(mDay, { year: true })}`),
          h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'المريض'), h('th', { scope: 'col' }, 'البند'), h('th', { scope: 'col' }, 'الطريقة'), h('th', { scope: 'col', class: 't-end' }, 'المبلغ'))),
          h('tbody', null, dayPays.map((x) => { const p = pat(x.pid); const t = x.planId ? findPlan(x.planId) : null; return h('tr', null,
            h('td', { class: 't-main', 'data-l': 'المريض' }, h('a', { class: 'row-link', href: `#/patient/${p.id}/plan` }, p.name)),
            h('td', { 'data-l': 'البند' }, t ? `${t.title}، ${x.note || 'دفعة'}` : (x.note || 'دفعة')),
            h('td', { 'data-l': 'الطريقة' }, x.method),
            h('td', { 'data-l': 'المبلغ', class: 't-end' }, nw(money(x.amount)))); })))) : h('p', { class: 'q-empty' }, 'مفيش دفعات اتسجلت في اليوم ده.')),
      h('div', { class: 'stack' },
        card('', cardHead('الدخل في آخر 14 يوم', 'الأقدم على اليمين، والعمود الفاتح هو يوم التقرير.', null, 'h2'), h('div', { class: 'card-pad' }, barChart(bars, { unit: ' ج.م', ariaLabel: `الدخل في آخر 14 يوم: ${bars.map((b) => `${b.label} ${num(b.value)} جنيه`).join('، ')}` }))),
        card('', cardHead('مستحق على شغل اتعمل', owed.length ? `${nPat(new Set(owed.map((x) => x.t.pid)).size)}، إجمالي ${money(owedTotal)}` : 'مفيش فلوس مستحقة على شغل اتعمل'),
          owed.length ? h('ul', { class: 'list' }, owed.slice(0, 12).map(({ t, m }) => { const p = pat(t.pid); return h('li', null,
            h('div', { class: 'grow' }, h('a', { class: 'row-link', href: `#/patient/${p.id}/plan` }, p.name), h('div', { class: 'sub' }, `${t.title} · اتعمل شغل بـ `, nw(money(m.earned)), '، واتدفع ', nw(money(m.paid)))),
            h('b', { class: 'nw' }, money(m.due)),
            h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `owe|${t.id}|pay`, 'aria-label': `سجّل دفعة لـ ${p.name}`, onclick: () => paymentDialog(t) }, 'دفعة')); })) : h('p', { class: 'q-empty' }, 'كل الشغل اللي اتعمل متدفع حسابه.'),
          owed.length > 12 ? h('p', { class: 'more-note' }, `وكمان ${nPlan(owed.length - 12)} في صفحة المرضى، تصنيف "عليهم فلوس مستحقة".`) : null))));
}

// ------------------------------------------------------------------ settings
// A clinic may give a mobile or a landline: 0 + area code + number (9 or 10 digits, like 03 for Alexandria,
// 02 for Cairo, 086 for Minya) or a short 19xxx hotline.
function clinicPhone(v) {
  const m = normPhone(v); if (m) return m;
  let x = latinDigits(v).replace(/[\s\-()]/g, '');
  if (x.startsWith('+20')) x = '0' + x.slice(3); else if (x.startsWith('0020')) x = '0' + x.slice(4);
  return /^0[2-9]\d{7,8}$/.test(x) || /^19\d{3}$/.test(x) ? x : null;
}
const dayList = (offs) => DAY_ORDER.filter((x) => !offs.includes(x)).map((x) => DAY_NAMES[x]).join('، ');
function viewSettings() {
  const c = db().clinic;
  const fName = field({ label: 'اسم العيادة', name: 'name', value: c.name, required: true, attrs: { maxlength: 50 } });
  const fAddr = field({ label: 'العنوان', name: 'address', value: c.address, attrs: { maxlength: 90 } });
  const fPhone = field({ label: 'تليفون العيادة', name: 'phone', type: 'tel', value: c.phone, hint: 'موبايل أو أرضي بكود المحافظة، زي 0862345678', attrs: { maxlength: 16, inputmode: 'tel' } });
  const saveClinic = (e) => {
    e.preventDefault();
    const name = cleanText(fName.input.value).trim().slice(0, 50);
    const phone = clinicPhone(fPhone.input.value);
    setError(fName, name.length < 3 ? 'اكتب اسم العيادة' : '');
    setError(fPhone, fPhone.input.value.trim() && !phone ? 'اكتب موبايل (11 رقم بيبدأ بـ 01) أو تليفون أرضي بكود المحافظة (زي 0862345678 أو 0223456789)' : '');
    if (name.length < 3) { fName.input.focus(); return; }
    if (fPhone.input.value.trim() && !phone) { fPhone.input.focus(); return; }
    Object.assign(c, { name, address: cleanText(fAddr.input.value).trim().slice(0, 90), phone: phone || '' });
    if (commit()) toast('اتحفظت بيانات العيادة');
  };
  page('settings', 'الأسعار والإعدادات',
    pageHead('الأسعار والإعدادات', 'قايمة الأسعار بتتنقل لأي خطوة جديدة في خطط العلاج. الخطط القديمة بتفضل بسعرها.'),
    card('', cardHead('قايمة الأسعار', `${num(db().procs.length)} إجراء، الأسعار بالجنيه`),
      h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack tbl-procs' },
        h('caption', { class: 'sr' }, 'قايمة أسعار الإجراءات'),
        h('thead', null, h('tr', null, h('th', { scope: 'col' }, 'الإجراء'), h('th', { scope: 'col' }, 'مدة الجلسة'), h('th', { scope: 'col' }, 'الجلسات'), h('th', { scope: 'col' }, 'الدكتور'), h('th', { scope: 'col', class: 't-end' }, 'السعر'), h('th', { scope: 'col' }, h('span', { class: 'sr' }, 'تعديل')))),
        h('tbody', null, db().procs.map((x) => h('tr', null,
          h('td', { class: 't-main', 'data-l': 'الإجراء' }, h('b', null, x.name), x.tooth && !/(^|\s)سن(\s|$)|ضرس/.test(x.name) ? h('span', { class: 'sub' }, ' · لسن معينة') : null),
          h('td', { 'data-l': 'مدة الجلسة' }, SESS_MINS[x.id] ? `أول جلسة ${durText(x.mins)}، و${SESS_MINS_TEXT[x.id]}` : durText(x.mins)),
          h('td', { 'data-l': 'الجلسات' }, nSess(x.sessions)),
          h('td', { 'data-l': 'الدكتور' }, doc(x.did).short),
          h('td', { 'data-l': 'السعر', class: 't-end' }, nw(money(x.price))),
          h('td', { class: 't-act' }, h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `proc|${x.id}|edit`, 'aria-label': `تعديل ${x.name}`, onclick: () => editProc(x) }, icon(I.edit, 'ic-sm'), h('span', { class: 'btn-l' }, 'تعديل'))))))))),
    h('div', { class: 'grid g2 top-gap' },
      card('', cardHead('بيانات العيادة', 'بتظهر في الورقة المطبوعة لخطة العلاج.'),
        h('form', { class: 'form card-pad', novalidate: true, onsubmit: saveClinic }, fName, fAddr, fPhone, h('button', { class: 'btn btn-primary start', type: 'submit' }, icon(I.check), 'احفظ'))),
      card('', cardHead('الدكاترة والكراسي', `${nChair(CHAIRS.length)} في العيادة`),
        h('ul', { class: 'list' }, db().doctors.map((d) => h('li', null, docDot(d),
          h('div', { class: 'grow' }, h('b', null, d.name), h('div', { class: 'sub' }, `${d.spec} · ${fmtTime(d.from)} لحد ${fmtTime(d.to)}`), h('div', { class: 'sub' }, `أيام الشغل: ${dayList(d.off)}`))))))));
}
function editProc(x) {
  const fName = field({ label: 'اسم الإجراء', name: 'name', value: x.name, required: true, wide: true, attrs: { maxlength: 60 } });
  const fMins = field({ label: SESS_MINS[x.id] ? 'مدة أول جلسة' : 'مدة الجلسة', name: 'mins', type: 'select', options: DURS.map((m) => [m, durText(m)]), value: x.mins });
  const fSess = numField({ label: 'عدد الجلسات المعتاد', name: 'sessions', value: x.sessions, required: true, attrs: { maxlength: 2 } });
  const fPrice = numField({ label: 'السعر (ج.م)', name: 'price', value: x.price, required: true });
  const fDoc = field({ label: 'الدكتور الأساسي', name: 'did', type: 'select', options: db().doctors.map((d) => [d.id, d.name]), value: x.did });
  formDialog({
    title: `تعديل ${x.name}`, okLabel: 'احفظ', okIcon: I.check, body: [fName, fMins, fSess, fPrice, fDoc],
    onOk: () => {
      const name = cleanText(fName.input.value).trim().slice(0, 60);
      const mins = Number(fMins.input.value); const sessions = readNum(fSess.input); const price = readNum(fPrice.input);
      let first = null; const err = (f, m) => { setError(f, m); if (m && !first) first = f.input; };
      err(fName, name.length < 3 ? 'اكتب اسم الإجراء' : '');
      err(fSess, !Number.isInteger(sessions) || sessions < 1 || sessions > 24 ? 'عدد الجلسات من 1 لحد 24' : '');
      err(fPrice, !Number.isInteger(price) || price < 0 || price > 500000 ? 'اكتب السعر بالجنيه، رقم صحيح من 0 لحد 500,000' : '');
      if (first) { first.focus(); return false; }
      Object.assign(x, { name, mins: DURS.includes(mins) ? mins : x.mins, sessions, price, did: findDoc(fDoc.input.value) ? fDoc.input.value : x.did });
      if (commit()) toast(`اتحفظ سعر ${name}`); return true;
    },
  });
}

function notFound() {
  page('today', 'مش موجود', card('', empty(EMPTY, 'الصفحة دي مش موجودة', 'ممكن تكون البيانات رجعت للأصل. ارجع لشاشة النهارده.', h('a', { class: 'btn btn-primary', href: '#/today' }, 'النهارده'))));
}

// ------------------------------------------------------------------ start
const router = createRouter({
  today: viewToday, schedule: viewSchedule, patients: viewPatients, patient: viewPatient,
  print: viewPrint, money: viewMoney, settings: viewSettings,
}, 'today');
// Today's untouched sample bookings follow the clock (see advanceDay).
if (advanceDay(store.data)) commit();
buildShell();
store.onChange(() => { updateBrand(); router.refresh(); });
router.start();
setInterval(() => {
  if (router.current?.name !== 'today') return;
  for (const el of content.querySelectorAll('[data-arr]')) { const a = db().appts.find((x) => x.id === el.dataset.arr); if (a) el.textContent = waitText(a); }
}, 30000);
