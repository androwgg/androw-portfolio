import {
  $, h, mount, clear, svg, icon, num, money, fmtDate, fmtTime, toDate, iso, addDays, today, daysBetween, dayName,
  latinDigits, normPhone, fmtPhone, fold, uid, sum, rng, createStore, createRouter, toast, openDialog,
  confirmBox, field, setError, readForm, badge, empty, seg, demoBanner, barChart, debounce, nowHHMM, plural,
} from './core.js';
import { MARK, WELCOME, EMPTY, TIPS, I } from './art.js';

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
const maxFollowDate = () => iso(addDays(today(), 180));
const DAY_NAMES = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DAY_ORDER = [6, 0, 1, 2, 3, 4, 5]; // the clinic week starts on Saturday
const letter = (name) => String(name || '').trim().charAt(0) || '؟';
const nw = (text) => h('span', { class: 'nw' }, text); // keeps times and amounts on one line
const tn = (text) => h('span', { class: 'tnum' }, text); // tabular digits, keeps Arabic direction

// counted nouns: core plural() for 1 and 2, the plural word for 3 to 10, the single word from 11 up
const counted = (one, two, many, single, zero) => (n) => {
  const k = Math.abs(Math.round(Number(n) || 0));
  return k >= 11 ? `${num(k)} ${single}` : plural(k, [one, two, many], zero);
};
const nMin = counted('دقيقة', 'دقيقتين', 'دقايق', 'دقيقة');
const nPat = counted('مريض واحد', 'مريضين', 'مرضى', 'مريض', 'مفيش مرضى');
const nVisit = counted('زيارة واحدة', 'زيارتين', 'زيارات', 'زيارة', 'مفيش زيارات');
const nPay = counted('عملية واحدة', 'عمليتين', 'عمليات', 'عملية', 'مفيش عمليات');
const nYear = counted('سنة واحدة', 'سنتين', 'سنين', 'سنة');
const nMonth = counted('شهر واحد', 'شهرين', 'شهور', 'شهر');

// ------------------------------------------------------------------ seed data
// All names, phone numbers and records are invented for the demo.
const STORE_KEY = 'misk-clinic-demo';
const VERSION = 5;
const TYPES = ['كشف', 'متابعة'];

const DOCTORS = [
  { id: 'd1', name: 'د. هالة منصور', spec: 'أطفال وحديثي الولادة', short: 'أطفال', color: '#0f766e', fee: 350, followFee: 150, from: '16:00', to: '21:00', slot: 20, off: [3], room: 'غرفة 1' },
  { id: 'd2', name: 'د. كريم عبد الحميد', spec: 'باطنة وسكر', short: 'باطنة', color: '#b4531a', fee: 400, followFee: 200, from: '17:00', to: '22:00', slot: 20, off: [4], room: 'غرفة 2' },
  { id: 'd3', name: 'د. رنا الشافعي', spec: 'جلدية وتجميل', short: 'جلدية', color: '#3858c7', fee: 450, followFee: 200, from: '15:00', to: '20:00', slot: 30, off: [1], room: 'غرفة 3' },
];
const FIRST_M = ['محمد', 'أحمد', 'يوسف', 'عمر', 'مصطفى', 'كريم', 'مينا', 'بيشوي', 'زياد', 'حسام', 'طارق', 'إياد', 'سليم', 'آدم', 'مازن', 'شريف', 'علي', 'حسن', 'جورج', 'رامي', 'وليد', 'أنس', 'هاني', 'ماجد'];
const FIRST_F = ['مريم', 'نور', 'سارة', 'هبة', 'ملك', 'جنى', 'فاطمة', 'كارين', 'دينا', 'ياسمين', 'رحمة', 'ليلى', 'منة', 'هنا', 'إيمان', 'مارينا', 'سلمى', 'آية', 'نادية', 'شيماء', 'ريم', 'دعاء', 'ميرنا', 'حبيبة'];
const LAST = ['عبد الله', 'السيد', 'فوزي', 'حنا', 'إبراهيم', 'سمير', 'عادل', 'جرجس', 'منصور', 'الشريف', 'رمضان', 'نبيل', 'شحاتة', 'لطفي', 'عزت', 'زكي', 'عبد الرحمن', 'وهبة', 'الجمال', 'بطرس'];
const BLOOD = ['O+', 'A+', 'B+', 'AB+', 'O-', 'A-', 'B-'];
const METHODS = ['كاش', 'فيزا', 'إنستاباي'];

// Paediatric doses by age band (age in months).
function paracetamol(m) {
  if (m < 6) return ['Paracetamol 120mg/5ml syrup', '2.5 مل كل 6 ساعات عند السخونية', '3 أيام'];
  if (m < 24) return ['Paracetamol 120mg/5ml syrup', '5 مل كل 6 ساعات عند السخونية', '3 أيام'];
  if (m < 48) return ['Paracetamol 120mg/5ml syrup', '7.5 مل كل 6 ساعات عند السخونية', '3 أيام'];
  if (m < 72) return ['Paracetamol 120mg/5ml syrup', '10 مل كل 6 ساعات عند السخونية', '3 أيام'];
  if (m < 96) return ['Paracetamol 250mg/5ml syrup', '5 مل كل 6 ساعات عند السخونية', '3 أيام'];
  if (m < 120) return ['Paracetamol 250mg/5ml syrup', '7.5 مل كل 6 ساعات عند السخونية', '3 أيام'];
  return ['Paracetamol 250mg/5ml syrup', '10 مل كل 6 ساعات عند السخونية', '3 أيام'];
}
function ibuprofen(p, m) {
  if (m < 6 || /أسبرين/.test(p.allergies)) return null; // not under 6 months, not with an aspirin allergy
  const ml = m < 12 ? '2.5' : m < 48 ? '5' : m < 84 ? '7.5' : m < 120 ? '10' : '15';
  return ['Ibuprofen 100mg/5ml syrup', `${ml} مل كل 8 ساعات بعد الأكل`, '3 أيام'];
}
function antibiotic(p, m) {
  if (/بنسلين/.test(p.allergies)) { // penicillin allergy: no amoxicillin
    const ml = m < 48 ? '3' : m < 96 ? '5' : '7.5';
    return ['Azithromycin 200mg/5ml syrup', `${ml} مل مرة واحدة في اليوم`, '3 أيام'];
  }
  return ['Amoxicillin 250mg/5ml syrup', `${m < 60 ? '5' : '10'} مل كل 8 ساعات`, '7 أيام'];
}
function montelukast(m) {
  if (m < 24) return null;
  if (m < 72) return ['Montelukast 4mg chewable tablets', 'قرص مضغ قبل النوم', 'شهر'];
  return ['Montelukast 5mg chewable tablets', 'قرص مضغ قبل النوم', 'شهر'];
}
const minox = (p) => [p.gender === 'أنثى' ? 'Minoxidil 2% spray' : 'Minoxidil 5% spray', 'بختين على فروة الراس مرتين يوميا', '3 شهور'];

// Each case: who it fits (patient, age in years, age in months), the first visit, and an optional follow-up visit.
const CASES = {
  d1: [
    { w: 3, ok: () => true, c: 'سخونية وكحة من يومين', d: 'نزلة برد (التهاب فيروسي بالجهاز التنفسي العلوي)',
      rx: (p, m) => [paracetamol(m), ['Saline nasal drops 0.9%', 'نقطتين في كل فتحة 3 مرات يوميا', '5 أيام']],
      fu: { c: 'متابعة بعد نزلة البرد', d: 'نزلة برد، تحسن واضح والصدر سليم', rx: () => [] } },
    { w: 2, ok: (p, y) => y >= 2, c: 'ألم في الزور ورفض الأكل وسخونية', d: 'التهاب لوزتين بكتيري',
      rx: (p, m) => [antibiotic(p, m), ibuprofen(p, m) || paracetamol(m)],
      fu: { c: 'متابعة بعد المضاد الحيوي', d: 'التهاب لوزتين، اتعالج والزور سليم', rx: () => [] } },
    { w: 2, ok: (p, y, m) => m >= 6, c: 'إسهال وترجيع من امبارح', d: 'نزلة معوية',
      rx: () => [['ORS sachets', '50 إلى 100 مل بعد كل مرة إسهال', 'لحد ما الإسهال يقف'], ['Zinc 20mg/5ml syrup', '5 مل مرة واحدة في اليوم', '10 أيام']],
      fu: { c: 'متابعة بعد النزلة المعوية', d: 'نزلة معوية، اتعالجت والأكل رجع طبيعي', rx: () => [] } },
    { w: 3, ok: (p, y, m) => m < 24, c: 'متابعة وزن وتطعيمات', d: 'متابعة نمو طبيعية، الوزن والطول مناسبين للسن',
      rx: () => [['Vitamin D3 400 IU drops', 'نقطتين يوميا', 'شهرين']] },
    { w: 2, ok: (p, y) => y >= 2, c: 'كحة بالليل وصفير', d: 'حساسية صدر خفيفة',
      rx: (p, m) => [['Salbutamol 100mcg inhaler + spacer', 'بختين عند اللزوم، 4 مرات في اليوم بالكتير', 'أسبوعين'], montelukast(m)],
      fu: { c: 'متابعة حساسية الصدر', d: 'حساسية صدر خفيفة، الكحة الليلية قلّت', rx: (p, m) => [montelukast(m)] } },
  ],
  d2: [
    { w: 1, ok: (p) => p.chronic === 'ضغط', c: 'متابعة الضغط وصداع خفيف', d: 'ارتفاع ضغط الدم، منتظم على العلاج',
      rx: () => [['Amlodipine 5mg tablets', 'قرص مرة واحدة يوميا الصبح', 'مستمر']],
      fu: { c: 'متابعة قياسات الضغط', d: 'ارتفاع ضغط الدم، القراءات مظبوطة', rx: () => [['Amlodipine 5mg tablets', 'قرص مرة واحدة يوميا الصبح', 'مستمر']] } },
    { w: 1, ok: (p) => p.chronic === 'سكر', c: 'متابعة السكر وتحليل تراكمي', d: 'سكر نوع تاني، التراكمي 7.4',
      rx: () => [['Metformin 1000mg tablets', 'قرص مرتين يوميا بعد الأكل', 'مستمر']], labs: 'سكر صايم وفاطر، وسكر تراكمي بعد 3 شهور',
      fu: { c: 'متابعة قراءات السكر', d: 'سكر نوع تاني، القراءات اتحسنت', rx: () => [['Metformin 1000mg tablets', 'قرص مرتين يوميا بعد الأكل', 'مستمر']] } },
    { w: 3, ok: () => true, c: 'حرقان في المعدة بعد الأكل', d: 'التهاب معدة',
      rx: () => [['Esomeprazole 40mg tablets', 'قرص قبل الفطار بنص ساعة', 'شهر'], ['Antacid suspension', 'معلقة كبيرة بعد الأكل', 'أسبوعين']],
      fu: { c: 'متابعة حرقان المعدة', d: 'التهاب معدة، الأعراض خفّت', rx: () => [['Esomeprazole 20mg tablets', 'قرص قبل الفطار بنص ساعة', 'أسبوعين']] } },
    { w: 2, ok: () => true, c: 'انتفاخ وتقلصات', d: 'قولون عصبي',
      rx: () => [['Mebeverine 200mg capsules', 'كبسولة مرتين يوميا قبل الأكل', 'شهر']],
      fu: { c: 'متابعة القولون', d: 'قولون عصبي، تحسن مع العلاج وتنظيم الأكل', rx: () => [['Mebeverine 200mg capsules', 'كبسولة مرتين يوميا قبل الأكل', 'أسبوعين']] } },
    { w: 2, ok: () => true, c: 'إرهاق ودوخة', d: 'أنيميا نقص حديد',
      rx: () => [['Ferrous sulfate 200mg + Folic acid', 'كبسولة يوميا بعد الأكل', '3 شهور']], labs: 'صورة دم كاملة بعد شهر',
      fu: { c: 'متابعة الأنيميا ونتيجة صورة الدم', d: 'أنيميا نقص حديد، الهيموجلوبين بيتحسن', rx: () => [['Ferrous sulfate 200mg + Folic acid', 'كبسولة يوميا بعد الأكل', 'شهرين']] } },
  ],
  d3: [
    { w: 3, ok: (p, y) => y >= 13 && y <= 35, c: 'حبوب في الوش', d: 'حب شباب متوسط',
      rx: () => [['Adapalene 0.1% gel', 'طبقة رقيقة على الوش بالليل', '3 شهور'], ['Salicylic acid 2% face wash', 'غسيل الوش مرتين يوميا', 'مستمر']],
      fu: { c: 'متابعة حب الشباب', d: 'حب شباب متوسط، تحسن مع العلاج', rx: () => [['Adapalene 0.1% gel', 'طبقة رقيقة على الوش بالليل', 'شهرين']] } },
    { w: 2, ok: () => true, c: 'هرش وجفاف في الإيد', d: 'إكزيما تلامسية',
      rx: () => [['Mometasone 0.1% cream', 'دهان طبقة خفيفة مرة واحدة يوميا', 'أسبوع'], ['Emollient cream', 'دهان 3 مرات يوميا', 'مستمر']],
      fu: { c: 'متابعة الإكزيما', d: 'إكزيما تلامسية، الجلد اتحسن', rx: () => [['Emollient cream', 'دهان 3 مرات يوميا', 'مستمر']] } },
    { w: 2, ok: () => true, c: 'بقع حمرا بتهرش', d: 'حساسية جلدية (أرتيكاريا)',
      rx: () => [['Desloratadine 5mg tablets', 'قرص بالليل', 'أسبوعين']] },
    { w: 2, ok: () => true, c: 'تقشير بين الصوابع', d: 'فطريات جلدية',
      rx: () => [['Terbinafine 1% cream', 'دهان مرتين يوميا', '3 أسابيع']],
      fu: { c: 'متابعة الفطريات', d: 'فطريات جلدية، خفّت وهيكمّل الدهان', rx: () => [['Terbinafine 1% cream', 'دهان مرتين يوميا', 'أسبوعين']] } },
    { w: 1, ok: (p, y) => y >= 16, c: 'تساقط شعر', d: 'تساقط شعر منتشر، محتاج تحاليل',
      rx: (p) => [minox(p)], labs: 'فيريتين ووظائف غدة درقية (TSH) قبل المتابعة',
      fu: { c: 'متابعة التساقط ونتيجة التحاليل', d: 'تساقط شعر منتشر، الفيريتين قليل', rx: (p) => [minox(p), ['Ferrous sulfate 200mg tablets', 'قرص يوميا بعد الأكل', '3 شهور']] } },
  ],
};

function slotsFor(dr) {
  if (!dr || !Number.isInteger(dr.slot) || dr.slot < 5 || !validTime(dr.from) || !validTime(dr.to)) return [];
  const out = [];
  for (let m = toMin(dr.from); m + dr.slot <= toMin(dr.to); m += dr.slot) out.push(fromMin(m));
  return out;
}
const worksOn = (dr, date) => !!dr && Array.isArray(dr.off) && !dr.off.includes(toDate(date).getDay());

function ageMonths(birth, at = today()) {
  if (!validDate(birth)) return 0;
  const b = toDate(birth); const n = toDate(at);
  let m = (n.getFullYear() - b.getFullYear()) * 12 + (n.getMonth() - b.getMonth());
  if (n.getDate() < b.getDate()) m--;
  return Math.max(0, m);
}
const ageYears = (birth, at) => Math.floor(ageMonths(birth, at) / 12);
function ageText(birth, at = today()) {
  if (!validDate(birth)) return '';
  const m = ageMonths(birth, at);
  if (m >= 24) return nYear(Math.floor(m / 12));
  if (m < 1) return 'أقل من شهر';
  return nMonth(m);
}
const feeFor = (dr, type) => (type === 'كشف' ? dr.fee : dr.followFee);

function seed() {
  const r = rng(42);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const wpick = (list) => { const t = sum(list, (x) => x.w || 1); let x = r() * t; for (const it of list) { x -= it.w || 1; if (x <= 0) return it; } return list[list.length - 1]; };
  const T = today();

  // ---- patients: about 210, a third of them children
  const patients = []; const phones = new Set();
  const N = 212;
  for (let i = 0; i < N; i++) {
    const female = r() < 0.5;
    let ageM;
    if (i < 80) { const b = r(); ageM = b < 0.22 ? 2 + Math.floor(r() * 22) : b < 0.55 ? 24 + Math.floor(r() * 48) : 72 + Math.floor(r() * 95); }
    else if (i < 115) ageM = (13 + Math.floor(r() * 18)) * 12 + Math.floor(r() * 12);
    else ageM = (30 + Math.floor(r() * 48)) * 12 + Math.floor(r() * 12);
    const birth = iso(addDays(T, -Math.round(ageM * 30.44 + r() * 25)));
    const y = Math.floor(ageM / 12);
    const first = pick(female ? FIRST_F : FIRST_M);
    const father = pick(FIRST_M);
    const last = pick(LAST);
    let phone; do { phone = '0100555' + String(1000 + Math.floor(r() * 8999)); } while (phones.has(phone));
    phones.add(phone);
    let chronic = '';
    if (y >= 35 && r() < 0.5) chronic = wpick([{ v: 'ضغط', w: 4 }, { v: 'سكر', w: 4 }, { v: 'ربو', w: 1 }, { v: 'غدة درقية', w: 1 }]).v;
    else if (y >= 18 && r() < 0.1) chronic = pick(['ربو', 'غدة درقية']);
    patients.push({
      id: 'p' + (i + 1), code: 'M-' + (1040 + i * 3), name: `${first} ${father} ${last}`, gender: female ? 'أنثى' : 'ذكر', birth,
      phone, blood: pick(BLOOD), guardian: y < 14 ? `${father} ${last}` : '',
      allergies: r() < 0.13 ? pick(['بنسلين', 'بنسلين', 'سلفا', 'أسبرين', 'فول سوداني']) : '',
      chronic, notes: '', created: iso(addDays(T, -40 - Math.floor(r() * 600))),
    });
  }
  const pools = {
    d1: patients.filter((p) => ageYears(p.birth) < 14),
    d2: patients.filter((p) => ageYears(p.birth) >= 16),
    d3: patients.filter((p) => ageYears(p.birth) >= 13),
  };
  const chronicPool = pools.d2.filter((p) => p.chronic === 'ضغط' || p.chronic === 'سكر');

  const appts = []; const visits = [];
  const count = new Map(); // pid -> appointments in the window
  const lastSeen = new Map(); // pid -> last appointment date
  const pending = []; // follow-ups waiting for their day: {pid, did, due, cs}
  const nowM = minutesNow();

  const makeVisit = (a, p, cs, isFollow) => {
    const m = ageMonths(p.birth, a.date); const part = isFollow && cs.fu ? cs.fu : cs;
    const v = {
      id: uid('v'), pid: p.id, did: a.did, apptId: a.id, date: a.date, complaint: part.c, diagnosis: part.d,
      rx: part.rx(p, m).filter(Boolean).map(([drug, dose, dur]) => ({ drug, dose, dur })), labs: isFollow ? '' : (cs.labs || ''), notes: '', followUp: '',
    };
    visits.push(v);
    if (!isFollow && cs.fu && r() < 0.5) { // the doctor asks for a follow-up after 7 to 14 days
      const due = iso(addDays(a.date, 7 + Math.floor(r() * 8)));
      v.followUp = due;
      if (due <= iso(addDays(T, 6)) && r() < 0.8) pending.push({ pid: p.id, did: a.did, due, cs });
    }
  };

  for (let off = -24; off <= 6; off++) {
    const date = iso(addDays(T, off));
    const busy = new Set(appts.filter((a) => a.date === date).map((a) => a.pid));
    for (const dr of DOCTORS) {
      if (!worksOn(dr, date)) continue;
      const slots = slotsFor(dr);
      const taken = new Array(slots.length).fill(null);
      // 1) follow-ups due today (or overdue because the doctor was off)
      for (let i = pending.length - 1; i >= 0; i--) {
        const f = pending[i];
        if (f.did !== dr.id || f.due > date) continue;
        pending.splice(i, 1);
        if (busy.has(f.pid)) continue;
        const free = taken.map((x, k) => (x ? -1 : k)).filter((k) => k >= 0);
        if (!free.length) continue;
        const k = free[Math.floor(r() * free.length)];
        taken[k] = { pid: f.pid, type: 'متابعة', cs: f.cs };
        busy.add(f.pid);
      }
      // 2) new visits
      const fill = off < 0 ? 0.5 : off === 0 ? 0.75 : Math.max(0.15, 0.42 - off * 0.05);
      for (let k = 0; k < slots.length; k++) {
        if (taken[k] || r() > fill) continue;
        const pool = dr.id === 'd2' && r() < 0.4 ? chronicPool : pools[dr.id];
        let p = null;
        for (let t = 0; t < 14 && !p; t++) {
          const c = pick(pool);
          const gap = lastSeen.has(c.id) ? daysBetween(lastSeen.get(c.id), date) : 99;
          if (!busy.has(c.id) && (count.get(c.id) || 0) < 3 && gap >= 10 && !pending.some((f) => f.pid === c.id)) p = c;
        }
        if (!p) continue;
        const y = ageYears(p.birth, date); const m = ageMonths(p.birth, date);
        let options = CASES[dr.id].filter((cs) => cs.ok(p, y, m));
        const chronicCase = options.find((cs) => cs.ok === CASES.d2[0].ok || cs.ok === CASES.d2[1].ok);
        if (dr.id === 'd2' && chronicCase && r() < 0.75) options = [chronicCase];
        if (!options.length) continue;
        taken[k] = { pid: p.id, type: 'كشف', cs: wpick(options) };
        busy.add(p.id);
      }
      // 3) turn slots into appointments, with statuses that follow the clock today
      const list = [];
      taken.forEach((t, k) => {
        if (!t) return;
        const p = patients.find((x) => x.id === t.pid);
        const a = { id: uid('a'), pid: p.id, did: dr.id, date, time: slots[k], type: t.type, status: 'booked', paid: 0, method: '', note: '' };
        count.set(p.id, (count.get(p.id) || 0) + 1); lastSeen.set(p.id, date);
        appts.push(a); list.push({ a, p, t, k });
      });
      const settle = (x, status) => {
        x.a.status = status;
        if (['done', 'in', 'arrived'].includes(status)) { x.a.paid = feeFor(dr, x.a.type); x.a.method = pick(['كاش', 'كاش', 'كاش', 'فيزا', 'إنستاباي']); }
        if (status === 'done') makeVisit(x.a, x.p, x.t.cs, x.t.type === 'متابعة');
      };
      if (off < 0) {
        list.forEach((x) => { const z = r(); settle(x, z < 0.88 ? 'done' : z < 0.96 ? 'noshow' : 'cancelled'); });
      } else if (off === 0) {
        const start = toMin(dr.from); const end = toMin(dr.to);
        if (nowM >= end) list.forEach((x) => settle(x, r() < 0.9 ? 'done' : 'noshow'));
        else if (nowM >= start) {
          const cur = Math.floor((nowM - start) / dr.slot);
          const started = list.filter((x) => x.k <= cur);
          const later = list.filter((x) => x.k > cur);
          const inside = started.length && started[started.length - 1].k >= cur - 1 ? started.pop() : null;
          started.forEach((x) => settle(x, r() < 0.9 ? 'done' : 'noshow'));
          if (inside) { settle(inside, 'in'); inside.a.arrivedAt = Date.now() - Math.min(25, 8 + Math.floor(r() * 10)) * 60000; }
          later.filter((x) => x.k <= cur + 3).slice(0, 2).forEach((x, i) => {
            settle(x, 'arrived');
            x.a.arrivedAt = Date.now() - (i === 0 ? 14 + Math.floor(r() * 11) : 5 + Math.floor(r() * 8)) * 60000;
          });
        }
      }
    }
  }
  return {
    seedDay: T,
    clinic: { name: 'عيادات مِسك', address: 'شارع الجمهورية، أمام البنك الأهلي (عنوان وهمي)', phone: '0100 555 0000' },
    doctors: DOCTORS.map((d) => ({ ...d, off: [...d.off] })), patients, appts, visits, ui: { tips: true },
  };
}

// ------------------------------------------------------------------ store + validation
const STATUS = {
  booked: ['محجوز', 'neutral'], arrived: ['في الانتظار', 'warn'], in: ['عند الدكتور', 'info'],
  done: ['خلص', 'ok'], noshow: ['ماجاش', 'bad'], cancelled: ['اتلغى', 'neutral'],
};
const ACTIVE = ['booked', 'arrived', 'in'];
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const str = (x, max = 400) => typeof x === 'string' && x.length <= max;
const numIn = (x, a, b) => typeof x === 'number' && Number.isFinite(x) && x >= a && x <= b;

// Everything read back from localStorage is checked deeply. Anything off means a fresh seed.
function validData(d) {
  if (d.seedDay !== today()) return false;
  const c = d.clinic;
  if (!isObj(c) || !str(c.name, 40) || !c.name.trim() || !str(c.address, 90) || !str(c.phone, 20)) return false;
  if (!isObj(d.ui) || typeof d.ui.tips !== 'boolean') return false;
  if (![d.doctors, d.patients, d.appts, d.visits].every(Array.isArray)) return false;
  if (!d.doctors.length || d.doctors.length > 12 || d.patients.length > 5000 || d.appts.length > 20000 || d.visits.length > 20000) return false;
  const docIds = new Set();
  for (const x of d.doctors) {
    if (!isObj(x) || !str(x.id, 40) || !/^[a-z0-9]{1,40}$/i.test(x.id) || docIds.has(x.id)) return false;
    docIds.add(x.id);
    if (!str(x.name, 80) || !x.name || !str(x.spec, 80) || !str(x.short, 30) || !str(x.room, 30) || !/^#[0-9a-f]{6}$/i.test(x.color)) return false;
    if (!validTime(x.from) || !validTime(x.to) || x.from >= x.to) return false;
    if (!Number.isInteger(x.slot) || x.slot < 5 || x.slot > 180) return false;
    if (!Array.isArray(x.off) || x.off.length > 6 || !x.off.every((n) => Number.isInteger(n) && n >= 0 && n <= 6)) return false;
    if (!numIn(x.fee, 0, 5000) || !numIn(x.followFee, 0, 5000)) return false;
  }
  const patIds = new Set();
  for (const p of d.patients) {
    if (!isObj(p) || !str(p.id, 40) || !/^[a-z0-9]{1,40}$/i.test(p.id) || patIds.has(p.id)) return false;
    patIds.add(p.id);
    if (!str(p.code, 20) || !str(p.name, 80) || !p.name || !str(p.phone, 16) || !validDate(p.birth) || !validDate(p.created)) return false;
    if (!['ذكر', 'أنثى'].includes(p.gender) || !str(p.blood, 4)) return false;
    if (!str(p.allergies, 80) || !str(p.chronic, 80) || !str(p.guardian, 80) || !str(p.notes, 400)) return false;
  }
  const apptIds = new Set();
  for (const a of d.appts) {
    if (!isObj(a) || !str(a.id, 40) || !/^[a-z0-9]{1,40}$/i.test(a.id) || apptIds.has(a.id)) return false;
    apptIds.add(a.id);
    if (!patIds.has(a.pid) || !docIds.has(a.did) || !own(STATUS, a.status) || !validDate(a.date) || !validTime(a.time) || !TYPES.includes(a.type)) return false;
    if (!numIn(a.paid, 0, 20000) || !str(a.method, 20) || !str(a.note, 400)) return false;
    if (a.arrivedAt !== undefined && !numIn(a.arrivedAt, 0, 9e15)) return false;
  }
  const visitIds = new Set();
  for (const v of d.visits) {
    if (!isObj(v) || !str(v.id, 40) || !/^[a-z0-9]{1,40}$/i.test(v.id) || visitIds.has(v.id) || !(visitIds.add(v.id), true) || !patIds.has(v.pid) || !docIds.has(v.did) || !str(v.apptId, 40) || !validDate(v.date)) return false;
    if (!str(v.complaint, 600) || !str(v.diagnosis, 600) || !str(v.notes, 600) || !str(v.labs, 300)) return false;
    if (v.followUp !== '' && !validDate(v.followUp)) return false;
    if (!Array.isArray(v.rx) || v.rx.length > 30 || !v.rx.every((x) => isObj(x) && str(x.drug, 160) && str(x.dose, 160) && str(x.dur, 160))) return false;
  }
  return true;
}

const store = createStore(STORE_KEY, VERSION, seed, validData);
const db = () => store.data;
const findDoc = (id) => db().doctors.find((d) => d.id === id) || null;
const findPat = (id) => db().patients.find((p) => p.id === id) || null;
// Lookups used while drawing: a missing record shows a neutral placeholder instead of breaking the screen.
const GHOST_DOC = { id: '', name: 'دكتور غير معروف', spec: '', short: '', color: '#6b7c79', fee: 0, followFee: 0, from: '00:00', to: '00:05', slot: 0, off: [0, 1, 2, 3, 4, 5, 6], room: '' };
const GHOST_PAT = { id: '', code: '', name: 'مريض غير معروف', gender: '', birth: '', phone: '', blood: '', guardian: '', allergies: '', chronic: '', notes: '', created: '' };
const doc = (id) => findDoc(id) || GHOST_DOC;
const pat = (id) => findPat(id) || GHOST_PAT;

const statusBadge = (s) => badge((STATUS[s] || ['غير معروف'])[0], (STATUS[s] || [0, 'neutral'])[1]);

// ------------------------------------------------------------------ shell
const NAV = [
  ['today', 'طابور النهارده', I.today],
  ['schedule', 'المواعيد', I.cal],
  ['patients', 'المرضى', I.users],
  ['money', 'الحسابات', I.wallet],
  ['settings', 'الدكاترة والإعدادات', I.gear],
];
const TABS = [['today', 'النهارده', I.today], ['schedule', 'المواعيد', I.cal], ['patients', 'المرضى', I.users], ['money', 'الحسابات', I.wallet], ['settings', 'الإعدادات', I.gear]];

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
    h('span', { class: 'brand-name' }, nameEl, h('span', { class: 'brand-sub' }, 'نظام الاستقبال والملفات')));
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
    h('div', { class: 'side-foot' }, h('span', null, 'دخلت باسم: موظف الاستقبال'), h('span', null, 'الوردية المسائية')));
  const clock = h('span', { class: 'clock' }, fmtDate(today(), { day: true, year: true }));
  const top = h('header', { class: 'topbar' }, brand(), titleEl, h('div', { class: 'top-tools' }, clock,
    h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => bookDialog({}) }, icon(I.plus), 'حجز جديد')));
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, TABS.map(([k, l, ic]) => (tabLinks[k] = h('a', { href: '#/' + k }, icon(ic), l))));
  mount(app, demoBanner(store), h('div', { class: 'shell' }, side, h('div', { class: 'main' }, top, content)), tabbar);
}

function setActive(key, title) {
  for (const [k, a] of [...Object.entries(navLinks), ...Object.entries(tabLinks)]) {
    if (k === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  titleEl.textContent = title;
  document.title = `${title} | ${db().clinic.name} (نسخة تجريبية)`;
  const waiting = db().appts.filter((a) => a.date === today() && a.status === 'arrived').length;
  waitBadge.hidden = !waiting;
  mount(waitBadge, h('span', { 'aria-hidden': 'true' }, num(waiting)), h('span', { class: 'sr' }, ` ${num(waiting)} في الانتظار`));
}

// ---- keeping keyboard focus across re-renders
// Controls that survive a redraw carry data-k ("kind|id|action"). After a redraw the element with the same key
// gets focus back; if it is gone, another control of the same record ("kind|id|"), then the fallbacks in data-kf.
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
    el = same.find((x) => x.tagName === 'BUTTON') || same[0] || null; // prefer the record's next action
  }
  if (!el && kf) for (const f of kf.split(' ')) { el = byKey(f); if (el) break; }
  if (!el) return false;
  el.focus({ preventScroll: true });
  return document.activeElement === el;
}
// When a dialog closes and the control that opened it was redrawn meanwhile, send focus to its new copy.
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
  return h('div', { class: 'phead' }, h('div', null, kicker ? h('span', { class: 'kicker' }, kicker) : null, h('h1', null, title), sub ? h('p', null, sub) : null), actions ? h('div', { class: 'actions' }, actions) : null);
}
// Segmented control whose radios keep their focus across a redraw.
function kseg(name, options, value, onChange, label) {
  const box = seg(name, options, value, onChange, label);
  box.querySelectorAll('input').forEach((i) => { i.dataset.k = `seg|${name}|${i.value}`; });
  return box;
}
// Dialog with a form: Enter in any field runs the primary action.
function formDialog({ title, size, body, okLabel, okIcon, onOk, extra = [], formClass = 'form cols' }) {
  const id = uid('fm');
  const form = h('form', { id, class: formClass, novalidate: true, onsubmit: (e) => e.preventDefault() }, body);
  return openDialog({ title, size, body: form, actions: [{ label: 'رجوع', kind: 'ghost' }, ...extra, { label: okLabel, kind: 'primary', icon: okIcon, submit: true, form: id, onClick: onOk }] });
}

// ------------------------------------------------------------------ today
let todayDoc = 'all';
const openFinished = new Set();
function shiftState(d, T = today()) {
  if (!worksOn(d, T)) return 'off';
  const n = minutesNow();
  if (n < toMin(d.from)) return 'before';
  if (n >= toMin(d.to)) return 'after';
  return 'during';
}
const waitMin = (a) => Math.max(0, Math.round((Date.now() - (a.arrivedAt || Date.now())) / 60000));
function waitText(a) {
  const m = waitMin(a);
  if (m < 1) return 'لسه واصل';
  if (m >= 60) return 'مستني من أكتر من ساعة';
  return `مستني من ${nMin(m)}`;
}
function longestText() {
  const w = db().appts.filter((a) => a.date === today() && a.status === 'arrived');
  if (!w.length) return 'مفيش حد مستني';
  const m = Math.max(...w.map(waitMin));
  return m >= 60 ? 'أطول انتظار أكتر من ساعة' : m < 1 ? 'لسه واصلين' : `أطول انتظار ${nMin(m)}`;
}

function viewToday() {
  const T = today();
  const list = db().appts.filter((a) => a.date === T);
  const active = list.filter((a) => a.status !== 'cancelled');
  const waiting = list.filter((a) => a.status === 'arrived');
  const done = list.filter((a) => a.status === 'done');
  const paidN = list.filter((a) => a.paid > 0).length;
  const insideN = list.filter((a) => a.status === 'in').length;
  const income = sum(list, (a) => a.paid);
  const working = db().doctors.filter((d) => worksOn(d, T));
  const states = working.map((d) => shiftState(d, T));

  let dayLine = 'مفيش دكاترة شغالين النهارده.';
  if (working.length) {
    dayLine = `شغالين النهارده: ${working.map((d) => d.name).join('، ')}.`;
    if (states.every((s) => s === 'after')) dayLine += ' الوردية خلصت، وتقدر تحجز للأيام الجاية من «حجز موعد».';
    else if (states.every((s) => s === 'before')) dayLine += ` الكشف بيبدأ الساعة ${fmtTime(working.map((d) => d.from).sort()[0])}.`;
  }

  const welcome = h('section', { class: 'card welcome' },
    h('div', null,
      h('span', { class: 'kicker' }, fmtDate(T, { day: true, year: true })),
      h('h1', null, 'طابور النهارده'),
      h('p', null, dayLine),
      h('div', { class: 'actions' },
        h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'w|book', onclick: () => bookDialog({}) }, icon(I.plus), 'حجز موعد'),
        h('a', { class: 'btn', href: '#/patients' }, icon(I.search), 'دوّر على مريض'))),
    svg(WELCOME, 'w-art'));

  const tips = db().ui.tips ? h('section', { class: 'card tips', 'aria-labelledby': 'tips-h' },
    svg(TIPS, 'tips-art'),
    h('div', null, h('h2', { id: 'tips-h' }, 'جرّب النظام في دقيقة'), h('ol', null,
      h('li', null, 'دوس «حجز موعد» واحجز لمريض قديم أو جديد.'),
      h('li', null, 'دوس «وصل» على أي حجز في الطابور وسجّل الدفع، وبعدها «دخل للدكتور».'),
      h('li', null, 'دوس «اكتب الزيارة» للي عند الدكتور، واكتب التشخيص والروشتة واطبعها.'))),
    h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { db().ui.tips = false; store.save(); } }, 'إخفاء')) : null;

  const stats = h('div', { class: 'stats' },
    stat('حجوزات النهارده', num(active.length), done.length ? `خلص ${nPat(done.length)}` : 'لسه محدش خلص', I.cal),
    stat('في الانتظار دلوقتي', num(waiting.length), h('span', { 'data-longest': '1' }, longestText()), I.clock),
    stat('عند الدكاترة', num(insideN), insideN ? 'كشف شغال دلوقتي' : 'مفيش حد جوه', I.steth),
    stat('اتحصّل النهارده', tn(money(income)), paidN ? nPay(paidN) : 'لسه مفيش دفع', I.wallet));

  const docFilter = kseg('qdoc', [['all', 'كل الدكاترة'], ...working.map((d) => [d.id, d.short])], todayDoc, (v) => { todayDoc = v; viewToday(); }, 'اختار الدكتور');
  if (todayDoc !== 'all' && !working.some((d) => d.id === todayDoc)) todayDoc = 'all';
  const shownDocs = todayDoc === 'all' ? working : working.filter((d) => d.id === todayDoc);
  const off = db().doctors.filter((d) => !worksOn(d, T));

  page('today', 'طابور النهارده',
    welcome, tips, stats,
    h('div', { class: 'toolbar' }, working.length > 1 ? docFilter : null, off.length ? h('span', { class: 'sub' }, `إجازة النهارده: ${off.map((d) => d.name).join('، ')}`) : null),
    working.length ? h('div', { class: 'queues' }, shownDocs.map((d) => queueCard(d, list.filter((a) => a.did === d.id))))
      : h('div', { class: 'card' }, empty(EMPTY, 'مفيش كشف النهارده', 'كل الدكاترة إجازة النهارده. تقدر تحجز للأيام الجاية.')));
}

function stat(l, v, s, ic) { return h('div', { class: 'stat' }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), l), h('div', { class: 'v' }, v), h('div', { class: 's' }, s)); }

function queueCard(d, list) {
  const order = { in: 0, arrived: 1, booked: 2, done: 3, noshow: 4, cancelled: 5 };
  list.sort((a, b) => order[a.status] - order[b.status] || a.time.localeCompare(b.time));
  const live = list.filter((a) => ACTIVE.includes(a.status));
  const fin = list.filter((a) => !ACTIVE.includes(a.status));
  const doneN = fin.filter((a) => a.status === 'done').length;
  const missN = fin.length - doneN;
  const someoneIn = live.some((a) => a.status === 'in');
  const st = shiftState(d);
  let emptyLine = 'مفيش حجوزات للدكتور ده النهارده.';
  if (list.length && !live.length) emptyLine = st === 'after' ? 'الوردية خلصت، ومفيش حد في الطابور.' : 'مفيش حد في الطابور دلوقتي.';
  return h('section', { class: 'card qcard', 'aria-labelledby': 'qh-' + d.id, 'data-kf': `fin|${d.id} doc|${d.id}` },
    h('div', { class: 'doc-head' }, h('span', { class: 'doc-swatch', style: { background: d.color } }),
      h('div', { class: 'grow' }, h('h2', { id: 'qh-' + d.id, tabindex: '-1', 'data-k': `doc|${d.id}` }, d.name),
        h('span', { class: 'sub' }, d.spec), h('span', { class: 'sub' }, d.room, ' · ', nw(`${fmtTime(d.from)} إلى ${fmtTime(d.to)}`))),
      badge(live.length ? `فاضل ${num(live.length)}` : list.length ? 'خلصوا كلهم' : 'مفيش حجوزات', live.length ? 'acc' : 'neutral')),
    live.length ? h('ol', { class: 'q' }, live.map((a) => queueItem(a, d, someoneIn, a === live.find((x) => x.status === 'arrived')))) : h('p', { class: 'q-empty' }, emptyLine),
    fin.length ? h('details', { class: 'q-fin', open: openFinished.has(d.id), ontoggle: (e) => { if (e.currentTarget.open) openFinished.add(d.id); else openFinished.delete(d.id); } },
      h('summary', { 'data-k': `fin|${d.id}` }, `خلصوا (${num(doneN)})`, missN ? h('span', { class: 'sub' }, ` · ماجوش أو اتلغوا (${num(missN)})`) : null),
      h('ol', { class: 'q' }, fin.map((a) => queueItem(a, d, someoneIn)))) : null);
}

function queueItem(a, d, someoneIn, firstWaiting) {
  const p = pat(a.pid);
  const k = `a|${a.id}|`;
  const acts = [];
  if (a.status === 'booked') {
    acts.push(h('button', { class: 'btn btn-primary btn-sm', type: 'button', 'data-k': k + 'arrive', onclick: () => arrive(a) }, icon(I.door, 'ic-sm'), 'وصل'));
    if (a.time < nowHHMM()) acts.push(h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'data-k': k + 'noshow', onclick: () => markNoShow(a) }, 'ماجاش'));
  } else if (a.status === 'arrived') {
    if (someoneIn) { if (firstWaiting) acts.push(h('span', { class: 'q-note' }, 'الدور عليه، هيدخل أول ما الدكتور يخلّص مع اللي جوه')); }
    else acts.push(h('button', { class: 'btn btn-primary btn-sm', type: 'button', 'data-k': k + 'in', onclick: () => sendIn(a) }, icon(I.steth, 'ic-sm'), 'دخل للدكتور'));
  } else if (a.status === 'in') {
    acts.push(h('a', { class: 'btn btn-primary btn-sm', href: `#/visit/${a.id}`, 'data-k': k + 'visit' }, icon(I.file, 'ic-sm'), 'اكتب الزيارة'));
  }
  const meta = [statusBadge(a.status), h('span', null, a.type)];
  if (a.status === 'arrived') meta.push(h('span', { 'data-arr': a.id }, waitText(a)));
  if (a.paid) meta.push(nw(money(a.paid)));
  if (p.allergies) meta.push(badge('حساسية: ' + p.allergies, 'bad'));
  return h('li', { class: `q-item is-${a.status}` },
    h('div', { class: 'q-time tnum' }, fmtTime(a.time)),
    h('div', { class: 'grow' },
      h('a', { class: 'q-name', href: `#/patient/${p.id}`, 'data-k': k + 'name' }, p.name),
      h('div', { class: 'q-meta' }, h('span', null, ageText(p.birth)), ...meta),
      acts.length ? h('div', { class: 'q-acts' }, acts) : null));
}

function sendIn(a) {
  if (a.status !== 'arrived') return;
  if (db().appts.some((x) => x.did === a.did && x.date === a.date && x.status === 'in')) { toast('الدكتور مع مريض دلوقتي، استنى لما يخلّص', 'warn'); return; }
  a.status = 'in'; store.save(); toast(`${pat(a.pid).name} دخل للدكتور`);
}
async function markNoShow(a) {
  const p = pat(a.pid);
  const ok = await confirmBox('تسجيل إن المريض ماجاش', `${p.name} كان ميعاده ${fmtTime(a.time)}. لو وصل بعدين تقدر ترجّعه محجوز من جدول المواعيد.`, { ok: 'أيوه، ماجاش' });
  if (!ok || a.status !== 'booked') return;
  a.status = 'noshow'; store.save(); toast('اتسجّل إنه ماجاش');
}

function arrive(a) {
  if (a.status !== 'booked' || a.date !== today()) { toast('الحجز ده مش متاح لتسجيل الوصول', 'warn'); return; }
  const d = doc(a.did); const p = pat(a.pid);
  const fee = feeFor(d, a.type);
  const fAmount = field({ label: 'المبلغ المدفوع (جنيه)', name: 'paid', type: 'number', value: fee, required: true, attrs: { min: 0, max: 20000, step: 5, inputmode: 'numeric' }, hint: `سعر ال${a.type} عند ${d.name}: ${money(fee)}` });
  const fMethod = field({ label: 'طريقة الدفع', name: 'method', type: 'select', options: METHODS, value: 'كاش' });
  formDialog({
    title: `تسجيل وصول ${p.name}`,
    body: [h('p', { class: 'muted wide' }, `${a.type} عند ${d.name} الساعة `, nw(fmtTime(a.time))), fAmount, fMethod],
    okLabel: 'سجّل الوصول', okIcon: I.check,
    onOk: () => {
      const raw = latinDigits(fAmount.input.value).trim();
      const v = Number(raw);
      if (raw === '' || !Number.isFinite(v) || v < 0 || v > 20000) { setError(fAmount, 'اكتب مبلغ من 0 لـ 20,000'); fAmount.input.focus(); return false; }
      if (a.status !== 'booked') { toast('الحجز اتغير من شاشة تانية', 'warn'); return true; }
      a.paid = Math.round(v); a.method = METHODS.includes(fMethod.input.value) ? fMethod.input.value : 'كاش'; a.status = 'arrived'; a.arrivedAt = Date.now();
      store.save(); toast(`${p.name} في الانتظار`); return true;
    },
  });
}

// ------------------------------------------------------------------ visit form
let visitDirty = () => false;
function viewVisit(apptId) {
  visitDirty = () => false;
  const a = db().appts.find((x) => x.id === apptId);
  if (!a) return notFound();
  const p = pat(a.pid); const d = doc(a.did);
  if (a.status !== 'in') {
    const why = {
      booked: 'المريض لسه ماوصلش. سجّل وصوله من الطابور الأول، وبعدها دخّله للدكتور.',
      arrived: 'المريض في الانتظار. دوس «دخل للدكتور» من الطابور الأول.',
      done: 'الزيارة دي اتكتبت خلاص. تقدر تشوفها في ملف المريض.',
      noshow: 'الحجز ده متسجل إن المريض ماجاش.',
      cancelled: 'الحجز ده اتلغى.',
    }[a.status] || 'الحجز ده مش متاح.';
    page('today', 'الزيارة مش متاحة', h('div', { class: 'card' }, empty(EMPTY, 'مينفعش تكتب زيارة للحجز ده', why,
      h('div', { class: 'row-acts' }, h('a', { class: 'btn btn-primary', href: '#/today' }, 'طابور النهارده'), findPat(a.pid) ? h('a', { class: 'btn', href: `#/patient/${p.id}` }, 'ملف المريض') : null))));
    return;
  }
  const last = db().visits.filter((v) => v.pid === p.id).sort((x, y) => y.date.localeCompare(x.date))[0];
  const fC = field({ label: 'الشكوى', name: 'complaint', type: 'textarea', rows: 2, required: true, wide: true, attrs: { maxlength: 600 } });
  const fD = field({ label: 'التشخيص', name: 'diagnosis', required: true, wide: true, attrs: { maxlength: 300 } });
  const fL = field({ label: 'تحاليل أو أشعة مطلوبة', name: 'labs', wide: true, attrs: { maxlength: 300 }, hint: 'اختياري. بتظهر في الروشتة تحت الأدوية' });
  const fN = field({ label: 'ملاحظات للدكتور', name: 'notes', type: 'textarea', rows: 2, wide: true, attrs: { maxlength: 600 }, hint: 'مش بتظهر في الروشتة' });
  const fF = field({ label: 'ميعاد المتابعة', name: 'followUp', type: 'date', attrs: { min: iso(addDays(today(), 1)), max: maxFollowDate() }, hint: 'اختياري، لحد 6 شهور. هتقدر تحجزه بعد الحفظ' });
  const fHint = fF.querySelector('.hint');
  const followNote = () => {
    const v = fF.input.value;
    setError(fF, '');
    if (!v) { fHint.textContent = 'اختياري، لحد 6 شهور. هتقدر تحجزه بعد الحفظ'; return; }
    if (!validDate(v)) { fHint.textContent = ''; return; }
    fHint.textContent = worksOn(d, v) ? fmtDate(v, { day: true, year: true }) : `${fmtDate(v, { day: true, year: true })}. تنبيه: ${d.name} إجازة اليوم ده، ممكن تختار يوم تاني.`;
  };
  fF.input.addEventListener('input', followNote); fF.input.addEventListener('change', followNote);
  const lines = h('div', { class: 'rx-lines' });
  const addBtn = h('button', { class: 'btn btn-sm', type: 'button', onclick: () => { if (lines.children.length >= 20) { toast('أقصى حاجة 20 دوا في الروشتة', 'warn'); return; } const r = addLine(); r.querySelector('input').focus(); } }, icon(I.plus, 'ic-sm'), 'زوّد دوا');
  const addLine = (v = {}) => {
    const row = h('div', { class: 'rx-line' },
      field({ label: 'الدوا (بالإنجليزي)', name: 'drug', value: v.drug, attrs: { dir: 'ltr', autocomplete: 'off', maxlength: 120 } }),
      field({ label: 'الجرعة', name: 'dose', value: v.dose, attrs: { maxlength: 160 } }),
      field({ label: 'المدة', name: 'dur', value: v.dur, attrs: { maxlength: 60 } }),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'شيل السطر ده', onclick: () => {
        const prev = row.previousElementSibling; const next = row.nextElementSibling;
        row.remove();
        const to = (prev || next) ? (prev || next).querySelector('input') : addBtn;
        to.focus();
      } }, icon(I.trash)));
    lines.appendChild(row);
    return row;
  };
  addLine();
  const form = h('form', { class: 'form cols', novalidate: true, onsubmit: (e) => { e.preventDefault(); save(); } },
    fC, fD,
    h('div', { class: 'field wide' }, h('span', { class: 'field-title' }, 'الروشتة'), lines, h('div', null, addBtn)),
    fL, fN, fF,
    h('div', { class: 'wide row-acts' },
      h('button', { class: 'btn btn-primary', type: 'submit' }, icon(I.check), 'احفظ الزيارة'),
      h('button', { class: 'btn btn-ghost', type: 'button', onclick: leave }, 'رجوع للطابور')));
  visitDirty = () => [...form.elements].some((el) => (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && el.value.trim() !== '');
  async function leave() {
    if (visitDirty() && !(await confirmBox('تسيب الزيارة من غير حفظ؟', 'اللي كتبته في الزيارة دي هيضيع.', { ok: 'أيوه، ارجع للطابور', danger: true }))) return;
    visitDirty = () => false;
    router.go('today');
  }

  function save() {
    const data = readForm(form, 600);
    setError(fC, data.complaint ? '' : 'اكتب الشكوى'); setError(fD, data.diagnosis ? '' : 'اكتب التشخيص');
    let fu = data.followUp;
    const fuOk = !fu || (validDate(fu) && fu > today() && fu <= maxFollowDate());
    setError(fF, fuOk ? '' : 'اختار يوم من بكرة لحد 6 شهور قدام');
    if (!data.complaint || !data.diagnosis || !fuOk) { (!data.complaint ? fC : !data.diagnosis ? fD : fF).input.focus(); return; }
    if (a.status !== 'in') { toast('الحجز اتغير من شاشة تانية', 'warn'); return; }
    const rx = [...lines.children].map((row) => {
      const [drug, dose, dur] = [...row.querySelectorAll('input')].map((i) => i.value.trim());
      return { drug: drug.slice(0, 120), dose: dose.slice(0, 160), dur: dur.slice(0, 60) };
    }).filter((x) => x.drug).slice(0, 20);
    if (!fu) fu = '';
    const v = { id: uid('v'), pid: p.id, did: d.id, apptId: a.id, date: a.date, complaint: data.complaint, diagnosis: data.diagnosis.slice(0, 300), rx, labs: data.labs.slice(0, 300), notes: data.notes, followUp: fu };
    db().visits.push(v); a.status = 'done';
    visitDirty = () => false;
    store.save();
    toast('اتحفظت الزيارة');
    router.go('patient', p.id);
  }

  page('today', 'زيارة جديدة',
    pageHead(`زيارة ${p.name}`, [`${a.type} عند ${d.name} · ${fmtDate(a.date, { day: true })} · `, ageText(p.birth)], null, 'كشف شغال'),
    h('div', { class: 'grid g-side' },
      h('section', { class: 'card card-pad', 'aria-label': 'بيانات الزيارة' }, form),
      h('aside', { class: 'card card-pad self-start', 'aria-labelledby': 'sum-h' },
        h('h2', { id: 'sum-h', class: 'h-sm' }, 'ملخص سريع'),
        p.allergies ? h('div', { class: 'alert', role: 'note' }, icon(I.alert), `عنده حساسية من ${p.allergies}`) : null,
        h('p', { class: 'facts' }, h('span', null, 'أمراض مزمنة: ', h('b', null, p.chronic || 'مفيش')), h('span', null, 'فصيلة الدم: ', h('b', { class: 'ltr' }, p.blood || 'غير معروفة'))),
        last ? h('div', { class: 'last-visit' }, h('h3', null, `آخر زيارة: ${fmtDate(last.date, { year: true })}`), h('p', { class: 'muted' }, last.diagnosis),
          h('ul', { class: 'rx' }, last.rx.map((x) => h('li', null, h('span', { class: 'ltr' }, x.drug), x.dose ? h('span', { class: 'muted' }, x.dose) : null))))
          : h('p', { class: 'muted last-visit' }, 'أول زيارة للمريض ده.'))));
  fC.input.focus();
}

// ------------------------------------------------------------------ booking rules
// Returns '' when the booking is allowed, otherwise the reason in plain words.
function bookingProblem(pid, did, date, time, { ignoreId = null, allowPast = false } = {}) {
  const dd = findDoc(did);
  if (!dd) return 'اختار الدكتور';
  if (!validDate(date)) return 'اختار يوم صحيح';
  if (date < today()) return 'اليوم ده فات';
  if (date > maxBookDate()) return 'الحجز متاح لحد 3 شهور قدام بس';
  if (!worksOn(dd, date)) return `${dd.name} إجازة يوم ${dayName(date)}`;
  if (!validTime(time) || !slotsFor(dd).includes(time)) return 'الميعاد ده مش من مواعيد الدكتور';
  if (!allowPast && date === today() && time < nowHHMM()) return 'الميعاد ده فات النهارده، اختار ميعاد بعده';
  if (db().appts.some((x) => x.id !== ignoreId && x.did === did && x.date === date && x.time === time && x.status !== 'cancelled')) return 'الميعاد ده اتحجز، اختار غيره';
  if (pid) {
    const mine = db().appts.filter((x) => x.id !== ignoreId && x.pid === pid && x.date === date && ACTIVE.includes(x.status));
    if (mine.some((x) => x.time === time)) return 'المريض عنده حجز تاني في نفس الميعاد';
    if (mine.some((x) => x.did === did)) return 'المريض محجوز عند نفس الدكتور في اليوم ده';
  }
  return '';
}
function freeSlots(dd, date) {
  if (!dd || !validDate(date) || date < today() || date > maxBookDate() || !worksOn(dd, date)) return [];
  const now = nowHHMM();
  return slotsFor(dd).filter((t) => (date > today() || t >= now) && !db().appts.some((x) => x.did === dd.id && x.date === date && x.time === t && x.status !== 'cancelled'));
}
// First free slot: the preferred doctor from the preferred day, otherwise any doctor from today.
function defaultSlot(didPref, datePref) {
  const T = today();
  const start = datePref && validDate(datePref) && datePref >= T && datePref <= maxBookDate() ? datePref : T;
  const search = (docs, from) => {
    for (let i = 0; i <= daysBetween(from, maxBookDate()); i++) {
      const dt = iso(addDays(from, i));
      for (const dd of docs) { const f = freeSlots(dd, dt); if (f.length) return { did: dd.id, date: dt, time: f[0] }; }
    }
    return null;
  };
  const pref = findDoc(didPref);
  return (pref && search([pref], start)) || search(db().doctors, T) || { did: (pref || db().doctors[0]).id, date: T, time: '' };
}
function defaultDocFor(p) {
  const last = db().visits.filter((v) => v.pid === p.id && findDoc(v.did)).sort((x, y) => y.date.localeCompare(x.date))[0];
  if (last) return last.did;
  const want = ageYears(p.birth) < 14 ? 'أطفال' : 'باطنة';
  return (db().doctors.find((d) => d.short === want) || db().doctors[0]).id;
}
// Name, phone (spaces ignored) or code.
function patientMatch(q, p) {
  const f = fold(q);
  if (!f) return true;
  if (fold(p.name).includes(f)) return true;
  const digits = f.replace(/[\s\-()+]/g, '');
  if (!digits) return false;
  return p.phone.includes(digits) || fold(p.code).replace(/[\s-]/g, '').includes(digits.replace(/-/g, ''));
}

// ------------------------------------------------------------------ schedule
let schedDoc = 'd1'; let weekStart = null; let mobileDay = null;
let schedView = ''; // doctor+week last drawn, to keep the grid's sideways scroll between redraws
const mqNarrow = window.matchMedia('(max-width: 759px)');
mqNarrow.addEventListener('change', () => { if (router.current && router.current.name === 'schedule') viewSchedule(); });

function satOf(date) { const d = toDate(date); return iso(addDays(d, -((d.getDay() + 1) % 7))); }
function weekHasFuture(dd, start) {
  for (let i = 0; i < 7; i++) { const dt = iso(addDays(start, i)); if (dt >= today() && freeOrBookedAhead(dd, dt)) return true; }
  return false;
}
function freeOrBookedAhead(dd, dt) {
  if (!worksOn(dd, dt)) return false;
  const s = slotsFor(dd);
  return dt > today() ? s.length > 0 : s.some((t) => t >= nowHHMM());
}

function viewSchedule() {
  if (!findDoc(schedDoc)) schedDoc = db().doctors[0].id;
  const d = doc(schedDoc);
  if (!weekStart) { // Friday night the week is over: open on next week
    weekStart = satOf(today());
    if (!weekHasFuture(d, weekStart)) weekStart = iso(addDays(weekStart, 7));
  }
  const days = Array.from({ length: 7 }, (_, i) => iso(addDays(weekStart, i)));
  if (!mobileDay || !days.includes(mobileDay)) mobileDay = days.find((x) => x >= today() && freeOrBookedAhead(d, x)) || (days.includes(today()) ? today() : days[0]);
  const T = today(); const now = nowHHMM();
  const head = pageHead('المواعيد', `دوس على أي ميعاد فاضي عشان تحجزه، أو على حجز عشان تشوف تفاصيله. كل ${nMin(d.slot)} ميعاد.`, [
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'الأسبوع اللي فات', 'data-k': 'wk|prev', onclick: () => { weekStart = iso(addDays(weekStart, -7)); mobileDay = null; viewSchedule(); } }, icon(I.back)),
    h('button', { class: 'btn btn-sm', type: 'button', 'data-k': 'wk|this', onclick: () => { weekStart = satOf(T); mobileDay = T; viewSchedule(); } }, 'الأسبوع ده'),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'الأسبوع الجاي', 'data-k': 'wk|next', onclick: () => { weekStart = iso(addDays(weekStart, 7)); mobileDay = null; viewSchedule(); } }, icon(I.next)),
  ], `${fmtDate(days[0])} إلى ${fmtDate(days[6], { year: true })}`);
  const docSeg = kseg('sdoc', db().doctors.map((x) => [x.id, x.short]), schedDoc, (v) => { schedDoc = v; mobileDay = null; viewSchedule(); }, 'اختار الدكتور');
  const narrow = mqNarrow.matches;
  const showDays = narrow ? [mobileDay] : days;
  const daySeg = narrow ? kseg('sday', days.map((x) => [x, `${dayName(x).replace('ال', '')} ${toDate(x).getDate()}`]), mobileDay, (v) => { mobileDay = v; viewSchedule(); }, 'اختار اليوم') : null;

  const legend = h('ul', { class: 'legend', 'aria-label': 'معنى الألوان' },
    h('li', null, h('span', { class: 'lg lg-free' }), 'فاضي'), h('li', null, h('span', { class: 'lg lg-taken' }), 'محجوز'),
    h('li', null, h('span', { class: 'lg lg-miss' }), 'ماجاش أو اتلغى'), h('li', null, h('span', { class: 'lg lg-past' }), 'فات'));

  const grid = h('div', { class: ['week', narrow && 'week-one'] },
    showDays.map((date) => {
      const isToday = date === T;
      const col = h('div', { class: 'day-col' }, h('div', { class: ['day-h', isToday && 'is-today'] }, h('b', null, dayName(date)), fmtDate(date)));
      if (!worksOn(d, date)) { col.append(h('div', { class: 'day-off' }, 'إجازة الدكتور')); return col; }
      for (const time of slotsFor(d)) {
        const here = db().appts.filter((x) => x.did === d.id && x.date === date && x.time === time);
        const past = date < T || (date === T && time < now);
        const a = here.find((x) => x.status !== 'cancelled') || (past ? here.find((x) => x.status === 'cancelled') : null);
        const k = `slot|${date}|${time}`;
        if (a) {
          const p = pat(a.pid);
          col.append(h('button', { type: 'button', class: ['slot', 'taken', past && 'past', 'st-' + a.status], 'data-k': k, onclick: () => apptDialog(a), 'aria-label': `${fmtTime(time)} ${p.name}، ${STATUS[a.status][0]}` },
            h('span', { class: 't tnum' }, fmtTime(time)), h('span', { class: 'p' }, p.name)));
        } else {
          col.append(h('button', { type: 'button', class: ['slot', 'free', past && 'past'], disabled: past, 'data-k': k, onclick: () => bookDialog({ did: d.id, date, time }), 'aria-label': past ? `${fmtTime(time)} فات` : `${fmtTime(time)} فاضي، احجز` },
            h('span', { class: 't tnum' }, fmtTime(time)), h('span', { class: 'p' }, past ? 'فات' : 'فاضي')));
        }
      }
      return col;
    }));
  const prevGrid = content.querySelector('.week');
  const prevLeft = prevGrid ? prevGrid.scrollLeft : 0;
  const view = `${d.id}|${weekStart}|${narrow}`;
  page('schedule', 'المواعيد', head,
    h('div', { class: 'toolbar' }, docSeg, h('span', { class: 'sub' }, `${d.name} · ${d.spec}`)),
    daySeg ? h('div', { class: 'toolbar day-pick' }, daySeg) : null,
    legend, grid);
  if (view === schedView && prevGrid) grid.scrollLeft = prevLeft;
  else if (!narrow && grid.scrollWidth > grid.clientWidth) { // keep today's column in sight on medium screens
    const col = grid.querySelector('.day-h.is-today') || grid.querySelector('.day-h');
    const y = window.scrollY; col.scrollIntoView({ block: 'nearest', inline: 'nearest' }); window.scrollTo(0, y);
  }
  schedView = view;
}

function apptDialog(a) {
  const p = pat(a.pid); const d = doc(a.did);
  const T = today();
  const passed = a.date < T || (a.date === T && a.time < nowHHMM());
  const canRestore = ['noshow', 'cancelled'].includes(a.status) && a.date >= T && !bookingProblem(a.pid, a.did, a.date, a.time, { ignoreId: a.id, allowPast: true });
  let dl;
  // actions that ask first keep this dialog open under the question, then close it when done
  const after = (fn) => () => { fn().then((done) => { if (done) dl.close('ok'); }); return false; };
  const actions = [{ label: 'ملف المريض', kind: 'ghost', onClick: () => router.go('patient', p.id) }];
  if (a.status === 'booked' && a.date >= T) actions.push({ label: 'إلغاء الحجز', kind: 'danger', onClick: after(async () => {
    if (!(await confirmBox('إلغاء الحجز', `هيتلغى حجز ${p.name} ${fmtDate(a.date, { day: true })} الساعة ${fmtTime(a.time)}، والميعاد هيبقى فاضي.`, { ok: 'ألغي الحجز', danger: true }))) return false;
    if (a.status !== 'booked') return true;
    a.status = 'cancelled'; store.save(); toast('اتلغى الحجز والميعاد بقى فاضي'); return true;
  }) });
  if (a.status === 'booked' && a.date === T && passed) actions.push({ label: 'ماجاش', onClick: after(async () => { await markNoShow(a); return true; }) });
  if (canRestore) actions.push({ label: 'رجّعه محجوز', onClick: () => {
    const why = bookingProblem(a.pid, a.did, a.date, a.time, { ignoreId: a.id, allowPast: true });
    if (why) { toast(why, 'warn'); return false; }
    a.status = 'booked'; a.paid = 0; a.method = ''; delete a.arrivedAt; store.save(); toast(`${p.name} رجع محجوز`); return true;
  } });
  if (a.status === 'booked' && a.date === T) actions.push({ label: 'وصل', kind: 'primary', icon: I.door, onClick: () => { setTimeout(() => arrive(a)); return true; } });
  dl = openDialog({
    title: `حجز ${p.name}`, size: 'md',
    body: h('div', { class: 'stack' },
      h('p', null, `${a.type} عند ${d.name}`),
      h('p', { class: 'muted' }, `${fmtDate(a.date, { day: true, year: true })} الساعة `, nw(fmtTime(a.time))),
      h('div', null, statusBadge(a.status), a.paid ? h('span', { class: 'sub' }, '  اتدفع ', nw(money(a.paid))) : null),
      h('p', { class: 'muted' }, 'تليفون: ', h('span', { class: 'num' }, fmtPhone(p.phone))),
      ['noshow', 'cancelled'].includes(a.status) && a.date >= T && !canRestore ? h('p', { class: 'sub' }, 'الميعاد اتحجز لمريض تاني أو المريض عنده حجز في نفس الوقت، فمينفعش يرجع محجوز.') : null),
    actions,
  });
}

// Patient picker + new patient + slot, used from the schedule, the queue and patient files.
function bookDialog(opts = {}) {
  const fixed = !!opts.time;
  let chosen = opts.pid ? findPat(opts.pid) : null;
  let mode = 'find';
  const def = fixed ? { did: opts.did, date: opts.date, time: opts.time } : defaultSlot(opts.did, opts.date);
  const fType = field({ label: 'نوع الزيارة', name: 'type', type: 'select', options: TYPES, value: opts.type || 'كشف' });

  // slot fields live outside the patient part so picking a patient never resets them
  let fDoc = null; let fDate = null; let fTime = null;
  const slotBox = h('div', { class: 'form cols' });
  if (fixed) {
    slotBox.append(h('p', { class: 'muted wide slot-sum' }, `${doc(def.did).name} · ${fmtDate(def.date, { day: true })} · `, nw(fmtTime(def.time))), fType);
  } else {
    fDoc = field({ label: 'الدكتور', name: 'did', type: 'select', options: db().doctors.map((x) => [x.id, `${x.name} (${x.short})`]), value: def.did });
    fDate = field({ label: 'اليوم', name: 'date', type: 'date', value: def.date, attrs: { min: today(), max: maxBookDate() }, hint: ' ' });
    fTime = field({ label: 'الميعاد', name: 'time', type: 'select', options: [] });
    const dateHint = fDate.querySelector('.hint');
    const refresh = () => {
      const dd = findDoc(fDoc.input.value); const dt = fDate.input.value;
      const keep = fTime.input.value || (dt === def.date && dd && dd.id === def.did ? def.time : '');
      setError(fTime, ''); setError(fDate, '');
      dateHint.textContent = validDate(dt) ? fmtDate(dt, { day: true, year: true }) : 'اختار اليوم';
      clear(fTime.input);
      const free = freeSlots(dd, dt);
      if (!validDate(dt) || dt < today() || dt > maxBookDate()) fTime.input.append(h('option', { value: '' }, 'اختار يوم من النهارده لحد 3 شهور'));
      else if (!worksOn(dd, dt)) fTime.input.append(h('option', { value: '' }, 'الدكتور إجازة في اليوم ده'));
      else if (!free.length) fTime.input.append(h('option', { value: '' }, 'مفيش مواعيد فاضية في اليوم ده'));
      else free.forEach((t) => fTime.input.append(h('option', { value: t, selected: t === keep }, fmtTime(t))));
    };
    for (const f of [fDoc, fDate]) { f.input.addEventListener('change', refresh); f.input.addEventListener('input', refresh); }
    refresh();
    slotBox.append(fDoc, fDate, fTime, fType);
  }

  const patBox = h('div', { class: 'stack' });
  let newFields = null;
  function renderFind() {
    const q = h('input', { type: 'search', placeholder: 'اكتب الاسم أو التليفون أو الكود', 'aria-label': 'دوّر على المريض', autocomplete: 'off', maxlength: 60 });
    const results = h('ul', { class: 'list card pick-list', 'aria-label': 'نتايج البحث' });
    let found = [];
    const draw = () => {
      found = db().patients.filter((p) => patientMatch(q.value, p)).slice(0, 8);
      mount(results, found.length ? found.map((p) => h('li', null,
        h('span', { class: 'avatar' }, letter(p.name)),
        h('div', { class: 'grow' }, h('div', { class: 'ellip' }, p.name), h('div', { class: 'sub' }, h('span', { class: 'num' }, p.code), ` · ${ageText(p.birth)}`)),
        h('button', { class: 'btn btn-sm', type: 'button', 'aria-label': `اختار ${p.name}`, onclick: () => pickPatient(p) }, 'اختار'))) : h('li', { class: 'muted' }, 'مفيش مريض بالاسم ده. سجّله كمريض جديد.'));
    };
    q.addEventListener('input', debounce(draw, 120));
    q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); draw(); if (found.length === 1) pickPatient(found[0]); } });
    draw();
    return h('div', { class: 'stack' },
      h('div', { class: 'search' }, icon(I.search), q), results,
      h('button', { class: 'btn btn-sm start', type: 'button', onclick: () => { mode = 'new'; render(); newFields.name.input.focus(); } }, icon(I.plus, 'ic-sm'), 'مريض جديد'));
  }
  function pickPatient(p) {
    chosen = p;
    if (!fixed && !opts.did && fDoc) { // follow the patient's usual doctor if the reception did not pick one yet
      const want = defaultDocFor(p);
      if (fDoc.input.value !== want && !slotTouched) {
        const s = defaultSlot(want);
        autoSet = true; fDoc.input.value = s.did; fDate.input.value = s.date; fDoc.input.dispatchEvent(new Event('change')); autoSet = false;
        if (s.time) fTime.input.value = s.time;
      }
    }
    render();
    patBox.querySelector('button')?.focus();
  }
  let slotTouched = false; let autoSet = false; // once the reception picks a slot, choosing a patient never moves it
  if (fDoc) for (const f of [fDoc, fDate, fTime]) for (const ev of ['change', 'input']) f.input.addEventListener(ev, () => { if (!autoSet) slotTouched = true; });
  function renderNew() {
    newFields = patientFields({});
    return h('div', { class: 'stack' }, h('div', { class: 'form cols' }, ...Object.values(newFields)),
      h('button', { class: 'btn btn-ghost btn-sm start', type: 'button', onclick: () => { mode = 'find'; render(); patBox.querySelector('input')?.focus(); } }, 'رجوع للبحث'));
  }
  function render() {
    if (chosen) {
      mount(patBox, h('div', { class: 'card card-pad picked' }, h('span', { class: 'avatar' }, letter(chosen.name)),
        h('div', { class: 'grow' }, h('b', null, chosen.name), h('div', { class: 'sub' }, h('span', { class: 'num' }, chosen.code), ` · ${ageText(chosen.birth)}`)),
        opts.pid ? null : h('button', { class: 'btn btn-ghost btn-sm', type: 'button', onclick: () => { chosen = null; mode = 'find'; render(); patBox.querySelector('input')?.focus(); } }, 'غيّر')));
    } else mount(patBox, mode === 'find' ? renderFind() : renderNew());
  }
  render();
  formDialog({
    title: 'حجز موعد', size: 'md', formClass: 'stack book-form', body: [patBox, slotBox],
    okLabel: 'احجز', okIcon: I.check,
    onOk: () => {
      const slot = fixed ? def : { did: fDoc.input.value, date: fDate.input.value, time: fTime.input.value };
      if (!fixed && !slot.time) { setError(fTime, 'اختار ميعاد فاضي'); fTime.input.focus(); return false; }
      const type = TYPES.includes(fType.input.value) ? fType.input.value : 'كشف';
      const fail = (why) => { if (fixed) toast(why, 'warn'); else { setError(fTime, why); fTime.input.focus(); } return false; };
      let p = chosen;
      if (!p && mode === 'new') {
        const v = validatePatient(newFields);
        if (!v) return false;
        const why = bookingProblem(null, slot.did, slot.date, slot.time); // check the slot before creating anyone
        if (why) return fail(why);
        p = createPatient(v);
      }
      if (!p) { toast('اختار المريض الأول', 'warn'); patBox.querySelector('input')?.focus(); return false; }
      const why = bookingProblem(p.id, slot.did, slot.date, slot.time);
      if (why) return fail(why);
      db().appts.push({ id: uid('a'), pid: p.id, did: slot.did, date: slot.date, time: slot.time, type, status: 'booked', paid: 0, method: '', note: '' });
      store.save(); toast(`اتحجز ${p.name} ${fmtDate(slot.date, { day: true })} الساعة ${fmtTime(slot.time)}`);
      return true;
    },
  });
}

function patientFields(p) {
  return {
    name: field({ label: 'الاسم بالكامل', name: 'name', value: p.name, required: true, attrs: { maxlength: 80, autocomplete: 'off' } }),
    phone: field({ label: 'الموبايل', name: 'phone', type: 'tel', value: p.phone, required: true, attrs: { inputmode: 'tel', placeholder: '01xxxxxxxxx', maxlength: 16 } }),
    birth: field({ label: 'تاريخ الميلاد', name: 'birth', type: 'date', value: p.birth, required: true, attrs: { max: today(), min: '1910-01-01' } }),
    gender: field({ label: 'النوع', name: 'gender', type: 'select', options: ['ذكر', 'أنثى'], value: p.gender }),
    blood: field({ label: 'فصيلة الدم', name: 'blood', type: 'select', options: ['غير معروفة', ...BLOOD], value: p.blood || 'غير معروفة' }),
    allergies: field({ label: 'حساسية من أدوية أو أكل', name: 'allergies', value: p.allergies, attrs: { maxlength: 80 }, hint: 'سيبها فاضية لو مفيش' }),
    chronic: field({ label: 'أمراض مزمنة', name: 'chronic', value: p.chronic, attrs: { maxlength: 80 } }),
    guardian: field({ label: 'ولي الأمر (للأطفال)', name: 'guardian', value: p.guardian, attrs: { maxlength: 80 } }),
  };
}
function validatePatient(f, existingId) {
  const name = f.name.input.value.trim().replace(/\s+/g, ' ');
  const phone = normPhone(f.phone.input.value);
  const birth = f.birth.input.value;
  setError(f.name, name.length >= 5 && name.length <= 80 && name.includes(' ') ? '' : 'اكتب الاسم بالكامل (اسمين على الأقل)');
  setError(f.phone, phone ? '' : 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015');
  setError(f.birth, validDate(birth) && birth <= today() && birth >= '1910-01-01' ? '' : 'اختار تاريخ ميلاد صحيح');
  if (phone && db().patients.some((p) => p.phone === phone && p.id !== existingId && p.name === name)) setError(f.phone, 'المريض ده متسجل قبل كده بنفس الاسم والرقم');
  const bad = Object.values(f).find((x) => x.classList.contains('has-err'));
  if (bad) { bad.input.focus(); return null; }
  const gender = ['ذكر', 'أنثى'].includes(f.gender.input.value) ? f.gender.input.value : 'ذكر';
  const blood = BLOOD.includes(f.blood.input.value) ? f.blood.input.value : '';
  return {
    name, phone, birth, gender, blood,
    allergies: f.allergies.input.value.trim().slice(0, 80), chronic: f.chronic.input.value.trim().slice(0, 80), guardian: f.guardian.input.value.trim().slice(0, 80),
  };
}
function createPatient(v) {
  const max = Math.max(1000, ...db().patients.map((p) => Number(String(p.code).slice(2)) || 0));
  const p = { id: uid('p'), code: 'M-' + (max + 1), ...v, notes: '', created: today() };
  db().patients.push(p);
  return p;
}

// ------------------------------------------------------------------ patients
let pQuery = ''; let pFilter = 'all';
function viewPatients() {
  const P = db().patients;
  const lastVisit = new Map(); const visitCount = new Map();
  for (const v of db().visits) { visitCount.set(v.pid, (visitCount.get(v.pid) || 0) + 1); if (!lastVisit.has(v.pid) || v.date > lastVisit.get(v.pid)) lastVisit.set(v.pid, v.date); }
  const q = h('input', { type: 'search', value: pQuery, placeholder: 'دوّر بالاسم أو الموبايل أو الكود', 'aria-label': 'دوّر على مريض', autocomplete: 'off', maxlength: 60 });
  const tbody = h('tbody');
  const countEl = h('span', { class: 'sub', 'aria-live': 'polite' });
  const draw = () => {
    pQuery = q.value.slice(0, 60);
    const rows = P.filter((p) => patientMatch(pQuery, p) && (pFilter === 'all' || (pFilter === 'kids' ? ageYears(p.birth) < 14 : pFilter === 'allergy' ? p.allergies : p.chronic)))
      .sort((a, b) => (lastVisit.get(b.id) || '').localeCompare(lastVisit.get(a.id) || '') || a.name.localeCompare(b.name, 'ar'));
    countEl.textContent = nPat(rows.length);
    const shownRows = rows.slice(0, 150);
    mount(tbody, rows.length ? [shownRows.map((p) => h('tr', { class: 'clickable', onclick: (e) => { if (!e.target.closest('a')) router.go('patient', p.id); } },
      h('td', { class: 't-main' }, h('a', { class: 'row-link', href: `#/patient/${p.id}` }, p.name), p.allergies ? h('span', null, ' ', badge('حساسية', 'bad')) : null),
      h('td', { 'data-l': 'الكود' }, h('span', { class: 'num' }, p.code)),
      h('td', { 'data-l': 'السن' }, ageText(p.birth)),
      h('td', { 'data-l': 'الموبايل' }, h('span', { class: 'num' }, fmtPhone(p.phone))),
      h('td', { 'data-l': 'آخر زيارة', class: 'm-hide' }, lastVisit.has(p.id) ? fmtDate(lastVisit.get(p.id)) : h('span', { class: 'muted' }, 'لسه')),
      h('td', { 'data-l': 'الزيارات', class: 't-end m-hide' }, num(visitCount.get(p.id) || 0)))),
    rows.length > shownRows.length ? h('tr', null, h('td', { colspan: 6, class: 'more-note' }, `ظاهر أول 150 من ${nPat(rows.length)}. اكتب في البحث عشان توصل لمريض معين.`)) : null]
      : h('tr', null, h('td', { colspan: 6 }, empty(EMPTY, 'مفيش نتايج', 'جرّب تكتب جزء من الاسم أو آخر 4 أرقام من الموبايل.'))));
  };
  q.addEventListener('input', debounce(draw, 120));
  const filters = seg('pf', [['all', 'الكل'], ['kids', 'أطفال'], ['chronic', 'أمراض مزمنة'], ['allergy', 'عندهم حساسية']], pFilter, (v) => { pFilter = v; draw(); }, 'فلتر المرضى');
  draw();
  page('patients', 'المرضى',
    pageHead('ملفات المرضى', 'كل مريض له ملف واحد فيه زياراته وروشتاته ومواعيده.', [h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'pt|new', onclick: newPatientDialog }, icon(I.plus), 'مريض جديد')]),
    h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon(I.search), q), filters, countEl),
    h('div', { class: 'card tbl-wrap' }, h('table', { class: 'tbl tbl-stack tbl-pat' },
      h('thead', null, h('tr', null, ['الاسم', 'الكود', 'السن', 'الموبايل', 'آخر زيارة', 'الزيارات'].map((t, i) => h('th', { scope: 'col', class: i === 5 ? 't-end' : null }, t)))), tbody)));
  if (pQuery) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}

function newPatientDialog() {
  const f = patientFields({});
  formDialog({
    title: 'مريض جديد', size: 'lg', body: Object.values(f), okLabel: 'احفظ وافتح الملف', okIcon: I.check,
    onOk: () => { const v = validatePatient(f); if (!v) return false; const p = createPatient(v); store.save(); toast('اتسجّل المريض'); setTimeout(() => router.go('patient', p.id)); return true; },
  });
}

function viewPatient(id) {
  const p = findPat(id);
  if (!p) return notFound();
  const T = today();
  const visits = db().visits.filter((v) => v.pid === p.id).sort((a, b) => b.date.localeCompare(a.date));
  const appts = db().appts.filter((a) => a.pid === p.id).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const upcoming = appts.filter((a) => a.date >= T && ACTIVE.includes(a.status)).reverse();
  const totalPaid = sum(appts, (a) => a.paid);
  // the nearest follow-up the doctor asked for that is not booked yet
  const nextFollow = visits.filter((v) => v.followUp && v.followUp >= T && !appts.some((a) => a.date > v.date && a.did === v.did && a.type === 'متابعة' && a.status !== 'cancelled'))
    .sort((x, y) => x.followUp.localeCompare(y.followUp))[0];
  const followBookable = nextFollow && nextFollow.followUp <= maxBookDate();

  const head = h('section', { class: 'card pfile-head' },
    h('span', { class: 'avatar' }, letter(p.name)),
    h('div', null,
      h('span', { class: 'kicker' }, h('span', { class: 'num' }, p.code), ` · مسجل من ${fmtDate(p.created, { year: true })}`),
      h('h1', { class: 'pf-name' }, p.name),
      h('p', { class: 'facts' },
        h('span', null, 'السن: ', h('b', null, ageText(p.birth))),
        h('span', null, 'النوع: ', h('b', null, p.gender)),
        h('span', null, 'الموبايل: ', h('b', { class: 'num' }, fmtPhone(p.phone))),
        h('span', null, 'الدم: ', h('b', { class: p.blood ? 'ltr' : null }, p.blood || 'غير معروفة')),
        p.chronic ? h('span', null, 'مزمن: ', h('b', null, p.chronic)) : null,
        p.guardian ? h('span', null, 'ولي الأمر: ', h('b', null, p.guardian)) : null),
      p.allergies ? h('div', { class: 'alert', role: 'note' }, icon(I.alert), h('span', null, h('b', null, 'تنبيه: '), `عنده حساسية من ${p.allergies}. راجع الروشتة قبل ما تتصرف.`)) : null),
    h('div', { class: 'row-acts' },
      h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'pf|book', onclick: () => bookDialog({ pid: p.id, did: defaultDocFor(p) }) }, icon(I.cal), 'احجز له'),
      h('button', { class: 'btn', type: 'button', 'data-k': 'pf|edit', onclick: () => editPatient(p) }, icon(I.edit), 'تعديل البيانات')));

  const visitList = visits.length ? h('ol', { class: 'timeline' }, visits.map((v) => {
    const d = doc(v.did);
    return h('li', { class: 'visit' },
      h('div', { class: 'visit-top' },
        h('div', null, h('h3', null, v.diagnosis), h('span', { class: 'sub' }, `${fmtDate(v.date, { day: true, year: true })} · ${d.name}`)),
        h('a', { class: 'btn btn-sm', href: `#/rx/${v.id}` }, icon(I.print, 'ic-sm'), 'الروشتة')),
      h('p', { class: 'muted' }, 'الشكوى: ', v.complaint),
      v.rx.length ? h('ul', { class: 'rx' }, v.rx.map((x) => h('li', null, h('span', { class: 'ltr' }, x.drug), x.dose ? h('span', { class: 'muted' }, `${x.dose}${x.dur ? '، ' + x.dur : ''}`) : null))) : null,
      v.labs ? h('p', { class: 'sub' }, 'تحاليل مطلوبة: ', v.labs) : null,
      v.followUp ? h('p', { class: 'sub' }, `متابعة: ${fmtDate(v.followUp, { day: true })}`) : null);
  })) : empty(EMPTY, 'مفيش زيارات لسه', 'أول ما الدكتور يكتب زيارة هتظهر هنا مع الروشتة.');

  const apptList = h('ul', { class: 'list' }, appts.slice(0, 12).map((a) => h('li', null,
    h('div', { class: 'grow' }, h('div', null, `${a.type} عند ${doc(a.did).name}`), h('div', { class: 'sub' }, `${fmtDate(a.date, { day: true })} · `, nw(fmtTime(a.time)))),
    statusBadge(a.status))));

  let nextBox;
  if (upcoming.length) {
    nextBox = h('ul', { class: 'list' }, upcoming.map((a) => h('li', null, h('div', { class: 'grow' }, h('div', null, `${a.type} عند ${doc(a.did).name}`), h('div', { class: 'sub' }, `${fmtDate(a.date, { day: true })} · `, nw(fmtTime(a.time)))), statusBadge(a.status))));
  } else {
    const line = !nextFollow ? 'مفيش مواعيد محجوزة.' : followBookable ? `الدكتور طلب متابعة ${fmtDate(nextFollow.followUp, { day: true })} ولسه متحجزتش.`
      : `الدكتور طلب متابعة ${fmtDate(nextFollow.followUp, { day: true, year: true })}. الحجز بيفتح قبل الميعاد بـ 3 شهور.`;
    nextBox = h('div', { class: 'card-pad' }, h('p', { class: 'muted' }, line),
      h('button', { class: 'btn btn-sm top-gap', type: 'button', 'data-k': 'pf|next', onclick: () => (followBookable
        ? bookDialog({ pid: p.id, did: nextFollow.did, date: nextFollow.followUp, type: 'متابعة' })
        : bookDialog({ pid: p.id, did: defaultDocFor(p) })) }, icon(I.plus, 'ic-sm'), followBookable ? 'احجز المتابعة' : 'احجز موعد'));
  }

  page('patients', p.name,
    h('div', { class: 'toolbar no-print' }, h('a', { class: 'btn btn-ghost btn-sm', href: '#/patients' }, icon(I.back, 'ic-sm'), 'كل المرضى')),
    head,
    h('div', { class: 'grid g-side top-gap' },
      h('section', { class: 'card', 'aria-labelledby': 'vh' }, h('div', { class: 'card-head' }, h('h2', { id: 'vh' }, 'الزيارات والروشتات'), h('span', { class: 'muted' }, nVisit(visits.length))), visitList),
      h('div', { class: 'grid start-col' },
        h('section', { class: 'card', 'aria-labelledby': 'uh' }, h('div', { class: 'card-head' }, h('h2', { id: 'uh' }, 'المواعيد الجاية')), nextBox),
        h('section', { class: 'card', 'aria-labelledby': 'ah' }, h('div', { class: 'card-head' }, h('h2', { id: 'ah' }, 'سجل الحجوزات'), h('span', { class: 'muted' }, 'دفع ', nw(money(totalPaid)))),
          appts.length ? apptList : h('p', { class: 'card-pad muted' }, 'مفيش حجوزات.')))));
}

function editPatient(p) {
  const f = patientFields(p);
  formDialog({
    title: 'تعديل بيانات المريض', size: 'lg', body: Object.values(f), okLabel: 'احفظ', okIcon: I.check,
    onOk: () => { const v = validatePatient(f, p.id); if (!v) return false; Object.assign(p, v); store.save(); toast('اتحفظت البيانات'); return true; },
  });
}

// ------------------------------------------------------------------ prescription
function viewRx(id) {
  const v = db().visits.find((x) => x.id === id);
  if (!v) return notFound();
  const p = pat(v.pid); const d = doc(v.did); const c = db().clinic;
  page('patients', 'روشتة',
    h('div', { class: 'toolbar no-print' },
      h('a', { class: 'btn btn-ghost btn-sm', href: `#/patient/${p.id}` }, icon(I.back, 'ic-sm'), 'ملف المريض'),
      h('button', { class: 'btn btn-primary btn-sm', type: 'button', onclick: () => window.print() }, icon(I.print, 'ic-sm'), 'اطبع الروشتة')),
    h('article', { class: 'rx-sheet', 'aria-label': 'الروشتة' },
      h('header', null,
        h('div', null, h('h1', { class: 'rx-doc' }, d.name), h('p', { class: 'muted' }, d.spec)),
        h('div', { class: 'rx-clinic' }, h('b', null, c.name), h('p', { class: 'muted' }, c.address), h('p', { class: 'muted' }, h('span', { class: 'num' }, c.phone)))),
      h('p', { class: 'rx-who' },
        h('span', null, 'الاسم: ', h('b', null, p.name)), h('span', null, 'السن: ', h('b', null, ageText(p.birth, v.date))), h('span', null, 'التاريخ: ', h('b', null, fmtDate(v.date, { year: true })))),
      h('p', { class: 'muted rx-dx' }, 'التشخيص: ', v.diagnosis),
      h('div', { class: 'rx-sym', 'aria-hidden': 'true' }, 'Rx'),
      v.rx.length ? h('ol', null, v.rx.map((x) => h('li', null, h('b', { class: 'ltr' }, x.drug), h('div', { class: 'muted' }, [x.dose, x.dur].filter(Boolean).join('، ')))))
        : h('p', { class: 'muted' }, 'مفيش أدوية في الزيارة دي.'),
      v.labs ? h('div', { class: 'rx-labs' }, h('b', null, 'تحاليل مطلوبة: '), v.labs) : null,
      v.followUp ? h('p', { class: 'rx-fu' }, 'ميعاد المتابعة: ', h('b', null, fmtDate(v.followUp, { day: true, year: true }))) : null,
      h('footer', null, h('span', null, 'نموذج من نظام تجريبي، البيانات وهمية'), h('span', null, 'توقيع الطبيب: ____________'))));
}

// ------------------------------------------------------------------ money
let mRange = 'today';
function viewMoney() {
  const T = today();
  const from = mRange === 'today' ? T : iso(addDays(T, mRange === 'week' ? -6 : -29));
  const paid = db().appts.filter((a) => a.paid > 0 && a.date >= from && a.date <= T);
  const total = sum(paid, (a) => a.paid);
  const byDoc = db().doctors.map((d) => { const x = paid.filter((a) => a.did === d.id); return { d, n: x.length, v: sum(x, (a) => a.paid), k: x.filter((a) => a.type === 'كشف').length }; });
  const byMethod = METHODS.map((m) => ({ m, v: sum(paid.filter((a) => a.method === m), (a) => a.paid) }));
  const days = Array.from({ length: 14 }, (_, i) => iso(addDays(T, i - 13)));
  const chart = barChart(days.map((dd) => ({ label: fmtDate(dd), short: String(toDate(dd).getDate()), value: sum(db().appts.filter((a) => a.date === dd), (a) => a.paid), hi: dd === T })), { unit: ' ج.م', ariaLabel: 'إيراد آخر 14 يوم' });
  const noshow = db().appts.filter((a) => a.status === 'noshow' && a.date >= from && a.date <= T).length;
  const kashf = paid.filter((a) => a.type === 'كشف'); const fol = paid.filter((a) => a.type === 'متابعة');

  page('money', 'الحسابات',
    pageHead('الحسابات', 'الفلوس اللي اتحصّلت في الاستقبال، متقسمة على الدكاترة وطرق الدفع.', [kseg('mr', [['today', 'النهارده'], ['week', 'آخر 7 أيام'], ['month', 'آخر 30 يوم']], mRange, (v) => { mRange = v; viewMoney(); }, 'الفترة')]),
    h('div', { class: 'stats' },
      stat('إجمالي المتحصّل', tn(money(total)), nPay(paid.length), I.wallet),
      stat('كشوف', num(kashf.length), nw(money(sum(kashf, (a) => a.paid))), I.steth),
      stat('متابعات', num(fol.length), nw(money(sum(fol, (a) => a.paid))), I.file),
      stat('ماجوش', num(noshow), noshow ? 'حجوزات من غير حضور' : 'كله حضر', I.alert)),
    h('div', { class: 'grid g-side-l' },
      h('section', { class: 'card', 'aria-labelledby': 'ch' }, h('div', { class: 'card-head' }, h('h2', { id: 'ch' }, 'الإيراد في آخر 14 يوم'), h('span', { class: 'muted' }, 'العمود الغامق النهارده')), h('div', { class: 'card-pad' }, chart)),
      h('section', { class: 'card', 'aria-labelledby': 'mh' }, h('div', { class: 'card-head' }, h('h2', { id: 'mh' }, 'طرق الدفع')),
        h('ul', { class: 'list' }, byMethod.map((x) => h('li', null, h('span', { class: 'grow' }, x.m), h('b', { class: 'tnum nw' }, money(x.v)), h('span', { class: 'sub pct' }, total ? `${Math.round((x.v / total) * 100)}%` : '0%')))))),
    h('section', { class: 'card tbl-wrap top-gap', 'aria-labelledby': 'dh' },
      h('div', { class: 'card-head' }, h('h2', { id: 'dh' }, 'حسب الدكتور')),
      h('table', { class: 'tbl tbl-stack' },
        h('thead', null, h('tr', null, ['الدكتور', 'عدد المرضى', 'كشوف', 'متابعات', 'المتحصّل'].map((t, i) => h('th', { scope: 'col', class: i > 0 ? 't-end' : null }, t)))),
        h('tbody', null, byDoc.map((x) => h('tr', null,
          h('td', { class: 't-main' }, h('span', { class: 'who' }, h('span', { class: 'dot', style: { color: x.d.color } }), x.d.name)),
          h('td', { class: 't-end', 'data-l': 'عدد المرضى' }, num(x.n)), h('td', { class: 't-end', 'data-l': 'كشوف' }, num(x.k)), h('td', { class: 't-end', 'data-l': 'متابعات' }, num(x.n - x.k)),
          h('td', { class: 't-end', 'data-l': 'المتحصّل' }, h('b', { class: 'tnum nw' }, money(x.v)))))))));
}

// ------------------------------------------------------------------ settings
const dayList = (offs) => DAY_ORDER.filter((x) => offs.includes(x)).map((x) => DAY_NAMES[x]).join('، ');
function viewSettings() {
  const c = db().clinic;
  const fName = field({ label: 'اسم العيادة', name: 'name', value: c.name, required: true, attrs: { maxlength: 40 } });
  const fAddr = field({ label: 'العنوان (بيظهر في الروشتة)', name: 'address', value: c.address, attrs: { maxlength: 90 }, wide: true });
  const fPhone = field({ label: 'تليفون العيادة', name: 'phone', value: c.phone, type: 'tel', attrs: { maxlength: 20 } });
  const form = h('form', { class: 'form cols', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const v = readForm(form, 90);
    setError(fName, v.name ? '' : 'اكتب اسم العيادة');
    if (!v.name) { fName.input.focus(); return; }
    Object.assign(c, { name: v.name.slice(0, 40), address: v.address.slice(0, 90), phone: latinDigits(v.phone).replace(/[^\d +]/g, '').slice(0, 20) });
    store.save(); toast('اتحفظت بيانات العيادة');
  } }, fName, fPhone, fAddr, h('div', { class: 'wide' }, h('button', { class: 'btn btn-primary', type: 'submit', 'data-k': 'set|save' }, 'احفظ البيانات')));

  page('settings', 'الدكاترة والإعدادات',
    pageHead('الدكاترة والإعدادات', 'أسعار الكشف والمتابعة ومواعيد كل دكتور وأيام إجازته. السعر الجديد بيتحسب في أي وصول جديد، وتغيير المواعيد مش بيتقبل لو فيه حجوزات جاية هتبقى برّاها.'),
    h('section', { class: 'card tbl-wrap', 'aria-labelledby': 'doch' },
      h('div', { class: 'card-head' }, h('h2', { id: 'doch' }, 'الدكاترة')),
      h('table', { class: 'tbl tbl-stack tbl-docs' },
        h('thead', null, h('tr', null, ['الدكتور', 'التخصص', 'الكشف', 'المتابعة', 'المواعيد', 'الإجازة'].map((t) => h('th', { scope: 'col' }, t)), h('th', { scope: 'col' }, h('span', { class: 'sr' }, 'تعديل')))),
        h('tbody', null, db().doctors.map((d) => h('tr', null,
          h('td', { class: 't-main' }, h('span', { class: 'who' }, h('span', { class: 'dot', style: { color: d.color } }), d.name)),
          h('td', { 'data-l': 'التخصص', class: 't-wrap' }, d.spec), h('td', { 'data-l': 'الكشف' }, nw(money(d.fee))), h('td', { 'data-l': 'المتابعة' }, nw(money(d.followFee))),
          h('td', { 'data-l': 'المواعيد' }, nw(fmtTime(d.from)), ' إلى ', nw(fmtTime(d.to))), h('td', { 'data-l': 'الإجازة' }, d.off.length ? dayList(d.off) : 'مفيش'),
          h('td', { class: 't-act' }, h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `doc-edit|${d.id}`, onclick: () => editDoctor(d), 'aria-label': `تعديل ${d.name}` }, icon(I.edit, 'ic-sm'), h('span', { class: 'btn-l' }, 'تعديل')))))))),
    h('section', { class: 'card card-pad top-gap', 'aria-labelledby': 'clh' }, h('h2', { id: 'clh', class: 'h-sm' }, 'بيانات العيادة'), form));
}

function editDoctor(d) {
  const fFee = field({ label: 'سعر الكشف (جنيه)', name: 'fee', type: 'number', value: d.fee, required: true, attrs: { min: 0, max: 5000, step: 10, inputmode: 'numeric' } });
  const fFol = field({ label: 'سعر المتابعة (جنيه)', name: 'followFee', type: 'number', value: d.followFee, required: true, attrs: { min: 0, max: 5000, step: 10, inputmode: 'numeric' } });
  const fFrom = field({ label: 'من الساعة', name: 'from', type: 'time', value: d.from, required: true, attrs: { step: 300 } });
  const fTo = field({ label: 'لحد الساعة', name: 'to', type: 'time', value: d.to, required: true, attrs: { step: 300 }, hint: `كل ميعاد ${nMin(d.slot)}` });
  const boxes = DAY_ORDER.map((x) => {
    const id = uid('wd');
    const cb = h('input', { type: 'checkbox', id, name: 'work', value: String(x), checked: !d.off.includes(x) });
    return { x, cb, el: h('label', { class: 'day-chk', for: id }, cb, DAY_NAMES[x]) };
  });
  const daysErr = h('small', { class: 'err', id: uid('de'), 'aria-live': 'polite' });
  const days = h('fieldset', { class: 'field wide days-set', 'aria-describedby': daysErr.id }, h('legend', null, 'أيام الشغل'), h('div', { class: 'day-chks' }, boxes.map((b) => b.el)), daysErr);
  const problem = h('div', { class: 'form-err wide', role: 'alert', tabindex: '-1', hidden: true });
  const fee = (f) => { const raw = latinDigits(f.input.value).trim(); const n = Number(raw); return raw !== '' && Number.isFinite(n) && n >= 0 && n <= 5000 ? Math.round(n) : null; };
  formDialog({
    title: `تعديل ${d.name}`, body: [fFee, fFol, fFrom, fTo, days, problem], okLabel: 'احفظ', okIcon: I.check,
    onOk: () => {
      const fv = fee(fFee); const fo = fee(fFol);
      setError(fFee, fv === null ? 'اكتب سعر من 0 لـ 5,000' : '');
      setError(fFol, fo === null ? 'اكتب سعر من 0 لـ 5,000' : '');
      const from = fFrom.input.value; const to = fTo.input.value;
      let timeErr = '';
      if (!validTime(from) || !validTime(to)) timeErr = 'اختار ميعاد البداية والنهاية';
      else if (toMin(to) - toMin(from) < d.slot) timeErr = `النهاية لازم تكون بعد البداية بـ ${nMin(d.slot)} على الأقل`;
      setError(fTo, timeErr);
      const off = boxes.filter((b) => !b.cb.checked).map((b) => b.x).sort();
      daysErr.textContent = off.length === 7 ? 'اختار يوم شغل واحد على الأقل' : '';
      problem.hidden = true;
      const bad = [fFee, fFol, fTo].find((f) => f.classList.contains('has-err'));
      if (bad || off.length === 7) { (bad ? bad.input : boxes[0].cb).focus(); return false; }
      // Existing bookings must stay on the new grid.
      const next = { ...d, from, to, off };
      const grid = new Set(slotsFor(next));
      const T = today();
      const outside = db().appts.filter((a) => a.did === d.id && a.date >= T && ACTIVE.includes(a.status) && (!worksOn(next, a.date) || !grid.has(a.time)))
        .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      if (outside.length) {
        const f0 = outside[0];
        problem.textContent = `مينفعش تحفظ: عدد الحجوزات الجاية اللي هتبقى برّه المواعيد أو الأيام الجديدة ${num(outside.length)}، أولها ${pat(f0.pid).name} ${fmtDate(f0.date, { day: true })} الساعة ${fmtTime(f0.time)}. الغي الحجوزات دي أو غيّرها الأول، أو اختار مواعيد تشملها.`;
        problem.hidden = false; problem.focus();
        return false;
      }
      Object.assign(d, { fee: fv, followFee: fo, from, to, off });
      store.save(); toast(`اتحفظت بيانات ${d.name}`); return true;
    },
  });
}

function notFound() {
  page('today', 'مش موجود', h('div', { class: 'card' }, empty(EMPTY, 'الصفحة دي مش موجودة', 'ممكن تكون البيانات اترجعت للأصل. ارجع لطابور النهارده.', h('a', { class: 'btn btn-primary', href: '#/today' }, 'طابور النهارده'))));
}

// ------------------------------------------------------------------ start
const router = createRouter({
  today: viewToday, schedule: viewSchedule, patients: viewPatients, patient: viewPatient,
  visit: viewVisit, rx: viewRx, money: viewMoney, settings: viewSettings,
}, 'today');
buildShell();
store.onChange(() => {
  updateBrand();
  if (router.current?.name === 'visit' && visitDirty()) return; // never wipe a visit the doctor is typing
  router.refresh();
});
router.start();
// Keep waiting times fresh without redrawing the screen.
setInterval(() => {
  if (router.current?.name !== 'today') return;
  for (const el of content.querySelectorAll('[data-arr]')) { const a = db().appts.find((x) => x.id === el.dataset.arr); if (a) el.textContent = waitText(a); }
  const lw = content.querySelector('[data-longest]'); if (lw) lw.textContent = longestText();
}, 30000);
