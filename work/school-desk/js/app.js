import {
  $, h, mount, svg, icon, num, fmtDate, fmtTime, toDate, iso, addDays, today, dayName, monthName,
  latinDigits, normPhone, fmtPhone, matches, uid, sum, clamp, rng, createStore, createRouter, toast, openDialog,
  confirmBox, field, setError, badge, empty, seg, demoBanner, debounce, copyText, nowHHMM, plural, daysBetween,
} from './core.js';
import { MARK, DESK, WALL, TRAY, WEEKEND, HERO, EMPTY, SEAL, I } from './art.js';

// ------------------------------------------------------------------ constants
// Every name, phone number and grade below is invented for the demo.
const STORE_KEY = 'fajr-school-demo';
const VERSION = 2;
const MAX_STUDENTS = 600; const MAX_NOTES = 3000; // the same caps validData checks

// out: subjects a student has to pass, but that stay outside the total (as on an Egyptian prep report card)
const SUBJECTS = [['ar', 'عربي'], ['en', 'إنجليزي'], ['math', 'رياضيات'], ['sci', 'علوم'], ['soc', 'دراسات اجتماعية'], ['rel', 'تربية دينية'], ['ict', 'حاسب آلي']];
const OUT = new Set(['rel', 'ict']);
const SUBJ = Object.fromEntries(SUBJECTS);
const hasSubj = (k) => typeof k === 'string' && Object.hasOwn(SUBJ, k);
const CORE = SUBJECTS.filter(([k]) => !OUT.has(k));
// Official holidays that can fall on school days (month-day).
const HOLIDAYS = { '10-06': 'عيد القوات المسلحة', '01-07': 'عيد الميلاد المجيد', '04-25': 'عيد تحرير سيناء', '05-01': 'عيد العمال' };
const ATT = { p: ['حاضر', 'ok'], a: ['غايب', 'bad'], l: ['متأخر', 'warn'] };
const REL = ['الأب', 'الأم', 'الجد', 'الجدة', 'العم', 'الخال'];
const FEMALE_REL = new Set(['الأم', 'الجدة']);
const N_DAY = ['يوم', 'يومين', 'أيام'];
const N_STU = ['طالب', 'طالبين', 'طلاب'];
const N_CLS = ['فصل', 'فصلين', 'فصول'];
const N_BOY = ['ولد', 'ولدين', 'ولاد'];
const N_GIRL = ['بنت', 'بنتين', 'بنات'];
const N_NOTE = ['ملاحظة', 'ملاحظتين', 'ملاحظات'];
const N_GRADE = ['درجة', 'درجتين', 'درجات'];
const missTxt = (n) => (n === 1 ? 'درجة ناقصة' : n === 2 ? 'درجتين ناقصين' : `${plural(n, N_GRADE)} ناقصة`);
// counted noun with the right agreement; 1 reads "طالب واحد"
const cnt = (n, forms, one = 'واحد', zero) => (Math.round(n) === 1 ? `${forms[0]} ${one}` : plural(n, forms, zero || `0 ${forms[2]}`));

const CLASSES = [
  { id: 'c1', name: 'أولى إعدادي (أ)', short: 'أولى أ', grade: 1, n: 27, teacher: 'أ. سامية فؤاد', tg: 'f', room: 'الدور الأول، فصل 3' },
  { id: 'c2', name: 'أولى إعدادي (ب)', short: 'أولى ب', grade: 1, n: 25, teacher: 'أ. هشام النجار', tg: 'm', room: 'الدور الأول، فصل 4' },
  { id: 'c3', name: 'تانية إعدادي (أ)', short: 'تانية أ', grade: 2, n: 28, teacher: 'أ. منى رشدي', tg: 'f', room: 'الدور التاني، فصل 7' },
  { id: 'c4', name: 'تالتة إعدادي (أ)', short: 'تالتة أ', grade: 3, n: 26, teacher: 'أ. عماد ميخائيل', tg: 'm', room: 'الدور التالت، فصل 10' },
];
const NAMES = {
  mus: {
    m: ['محمد', 'أحمد', 'يوسف', 'عمر', 'مصطفى', 'كريم', 'زياد', 'حسام', 'آدم', 'مازن', 'سليم', 'إياد', 'علي', 'حمزة', 'عبد الرحمن', 'ياسين', 'مالك', 'سيف', 'أنس', 'معاذ'],
    f: ['مريم', 'نور', 'سارة', 'ملك', 'جنى', 'فاطمة', 'ياسمين', 'رحمة', 'ليلى', 'منة', 'هنا', 'فرح', 'حبيبة', 'جودي', 'تقى', 'سلمى', 'شهد', 'رقية', 'لوجين', 'آية'],
    fa: ['محمد', 'أحمد', 'محمود', 'خالد', 'عادل', 'أشرف', 'هاني', 'وائل', 'شريف', 'طارق', 'إيهاب', 'رامي', 'حسن', 'ياسر', 'مجدي', 'عمرو', 'حسين', 'سامح'],
    last: ['عبد الله', 'السيد', 'إبراهيم', 'منصور', 'الشريف', 'رمضان', 'شحاتة', 'عزت', 'النجار', 'الجمال', 'سليمان', 'البدري', 'عوض', 'فهمي', 'القاضي', 'سعد', 'عبد العزيز', 'حجازي'],
    mom: ['سحر', 'هالة', 'منى', 'إيمان', 'رشا', 'دعاء', 'أمل', 'نهى', 'ولاء', 'شيماء'],
  },
  chr: {
    m: ['مينا', 'بيشوي', 'مارك', 'أبانوب', 'بولا', 'كيرلس', 'يوساب', 'فادي'],
    f: ['مارينا', 'كارين', 'مادونا', 'ساندي', 'ماريان', 'إيريني', 'جوليا', 'فيرونيا'],
    fa: ['جرجس', 'ماجد', 'عماد', 'نبيل', 'رفعت', 'صبحي', 'سمير', 'ناصف'],
    last: ['حنا', 'عبد المسيح', 'فوزي', 'لطفي', 'زكي', 'حبيب', 'بطرس', 'غالي'],
    mom: ['ماري', 'سوزان', 'نيفين', 'ميرفت', 'كريستين', 'هايدي'],
  },
};

// ------------------------------------------------------------------ calendar
// The school follows the Egyptian calendar: term one from the third Saturday of September to mid
// January, term two from the first week of February to late May. Friday and Saturday are off.
const isISO = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(toDate(s).getTime()) && iso(s) === s;
const isWeekend = (d) => { const g = toDate(d).getDay(); return g === 5 || g === 6; };
const holidayOf = (d) => { const k = String(d).slice(5); return Object.hasOwn(HOLIDAYS, k) ? HOLIDAYS[k] : null; };
const isSchoolDay = (d) => !isWeekend(d) && !holidayOf(d);
function stepSchoolDay(date, dir) { // next (+1) or previous (-1) school day, or null
  let x = date;
  for (let i = 0; i < 20; i++) { x = iso(addDays(x, dir)); if (isSchoolDay(x)) return x; }
  return null;
}
const onOrAfter = (d) => (isSchoolDay(d) ? d : stepSchoolDay(d, 1));
const onOrBefore = (d) => (isSchoolDay(d) ? d : stepSchoolDay(d, -1));
function nthWeekday(y, m, wd, n) { // nth weekday (0 = Sunday) of a month, as an ISO date
  let d = new Date(y, m, 1);
  while (d.getDay() !== wd) d = addDays(d, 1);
  return iso(addDays(d, 7 * (n - 1)));
}
function termPlan(id, y) { // y is the year the academic year starts in
  const assess = (m1, m2, fin) => [
    { key: 'm1', name: `تقييم ${monthName(toDate(m1).getMonth())}`, max: 15, date: m1 },
    { key: 'm2', name: `تقييم ${monthName(toDate(m2).getMonth())}`, max: 15, date: m2 },
    { key: 'cw', name: 'أعمال السنة', max: 20, date: null },
    { key: 'fx', name: 'امتحان آخر الترم', max: 50, date: fin },
  ];
  if (id === 't1') {
    return { id, y, name: 'الترم الأول', start: onOrAfter(iso(addDays(nthWeekday(y, 8, 6, 3), 1))), end: onOrBefore(`${y + 1}-01-15`),
      assess: assess(onOrAfter(`${y}-10-22`), onOrAfter(`${y}-11-24`), onOrAfter(`${y + 1}-01-10`)) };
  }
  return { id, y, name: 'الترم التاني', start: onOrAfter(iso(addDays(nthWeekday(y + 1, 1, 6, 1), 1))), end: onOrBefore(`${y + 1}-05-28`),
    assess: assess(onOrAfter(`${y + 1}-03-17`), onOrAfter(`${y + 1}-04-21`), onOrAfter(`${y + 1}-05-20`)) };
}
function termFor(T) { // the term running on T, or the last one that ran before it
  const y = toDate(T).getFullYear();
  const list = [termPlan('t1', y - 1), termPlan('t2', y - 1), termPlan('t1', y)];
  return list.filter((t) => t.start <= T).pop();
}
const dayCache = new Map();
function schoolDays(from, to) {
  const k = from + '|' + to;
  if (dayCache.has(k)) return dayCache.get(k);
  const out = [];
  for (let x = from, i = 0; x <= to && i < 400; x = iso(addDays(x, 1)), i++) if (isSchoolDay(x)) out.push(x);
  dayCache.set(k, out);
  return out;
}
const minDate = (a, b) => (a < b ? a : b);
const maxDate = (a, b) => (a > b ? a : b);
// The working date: today while the term runs, its last day during a break or the summer.
const asOf = () => minDate(today(), db().term.end);
const termOver = () => today() > db().term.end;
function lastSchoolDay() { const d = asOf(); return isSchoolDay(d) ? d : stepSchoolDay(d, -1); }
const held = (a, until = asOf()) => a.date === null || a.date <= until;
// course work has no date: it collects all term long and is due with the final exam
const due = (a, until = asOf()) => (a.date === null ? db().term.assess[3].date <= until : a.date <= until);
const yearTxt = (y) => `\u2066${y} / ${y + 1}\u2069`;

// ------------------------------------------------------------------ seed
function seed() {
  const r = rng(2026);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const gauss = () => { const u = Math.max(1e-9, r()); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r()); };
  const T = today();
  const term = termFor(T);
  const start = term.start;
  const until = minDate(T, term.end);
  const finalDone = term.assess[3].date <= until;
  const usedPhones = new Set();
  const phone = () => { let p; do { p = '0100555' + String(1000 + Math.floor(r() * 9000)); } while (usedPhones.has(p)); usedPhones.add(p); return p; };
  const students = []; const prof = {};
  let seq = 0;
  for (const c of CLASSES) {
    const names = new Set();
    const seats = Array.from({ length: c.n }, (_, i) => i + 1).sort(() => r() - 0.5);
    for (let i = 0; i < c.n; i++) {
      const pool = r() < 0.2 ? NAMES.chr : NAMES.mus;
      const gender = r() < 0.5 ? 'f' : 'm';
      let name; let father; let last; let tries = 0;
      do { father = pick(pool.fa); last = pick(pool.last); name = `${pick(pool[gender])} ${father} ${last}`; tries++; } while (names.has(name) && tries < 20);
      names.add(name);
      const mom = r() < 0.16;
      const age = 11 + c.grade + 0.2 + r() * 0.95;
      seq++;
      const s = {
        id: 's' + seq, code: 'FJ-' + (2400 + seq * 3), name, gender,
        birth: iso(addDays(T, -Math.round(age * 365.25))), cls: c.id, seat: seats[i],
        guardian: mom ? `${pick(pool.mom)} ${pick(pool.last)}` : `${father} ${last}`, rel: mom ? 'الأم' : 'الأب',
        phone: phone(), notes: '', since: start, hist: [{ cls: c.id, from: start, seat: seats[i] }],
      };
      students.push(s);
      prof[s.id] = { abs: 0.018 + r() * 0.03, late: 0.02 + r() * 0.04, ability: clamp(0.75 + gauss() * 0.12, 0.42, 0.99), aff: SUBJECTS.map(() => (r() - 0.5) * 0.22) };
    }
    const inClass = students.filter((s) => s.cls === c.id);
    const chosen = [...inClass].sort(() => r() - 0.5);
    for (const s of chosen.slice(0, 2)) { prof[s.id].abs = 0.15 + r() * 0.1; prof[s.id].chronic = true; prof[s.id].ability -= 0.06; }
    prof[chosen[2].id].late = 0.28; prof[chosen[2].id].lateKid = true;
    prof[chosen[3].id].ability = 0.5; prof[chosen[3].id].weak = true;
    prof[chosen[4].id].ability = 0.96; prof[chosen[4].id].top = true;
  }
  // one student moved from أولى (ب) to أولى (أ) in the middle of the term
  const days = schoolDays(start, until);
  let moved = null;
  if (days.length > 30) {
    moved = students.filter((s) => s.cls === 'c2' && !prof[s.id].chronic && !prof[s.id].top && !prof[s.id].weak)[3];
    if (moved) {
      const from = days[days.length - 26];
      const seat = Math.max(...students.filter((s) => s.cls === 'c1').map((s) => s.seat)) + 1;
      moved.cls = 'c1'; moved.seat = seat; moved.hist.push({ cls: 'c1', from, seat });
    }
  }
  const clsOn = (s, d) => { let c = null; for (const e of s.hist) if (e.from <= d) c = e.cls; return c; };

  // attendance for every school day of the term so far; today stays open for the first two classes
  const att = {};
  const prevAbs = {};
  for (const d of days) {
    for (const c of CLASSES) {
      if (d === T && (c.id === 'c1' || c.id === 'c2')) continue;
      const rec = { p: [], a: [], l: [], t: `07:${String(48 + Math.floor(r() * 11)).padStart(2, '0')}` };
      for (const s of students) {
        if (clsOn(s, d) !== c.id) continue;
        const p = prof[s.id];
        const pa = prevAbs[s.id] ? (p.chronic ? 0.55 : 0.22) : p.abs;
        if (r() < pa) { rec.a.push(s.id); prevAbs[s.id] = true; } else { prevAbs[s.id] = false; (r() < p.late ? rec.l : rec.p).push(s.id); }
      }
      att[`${c.id}|${d}`] = rec;
    }
  }

  // grades for the assessments that already happened (course work only once the final exam is done)
  const grades = {};
  for (const s of students) {
    const p = prof[s.id]; const row = {};
    SUBJECTS.forEach(([sk], si) => {
      row[sk] = term.assess.map((a) => {
        if (a.date === null ? !finalDone : a.date > until) return null;
        if (a.date !== null && r() < 0.008) return null; // a few grades not entered yet
        const f = clamp(p.ability + p.aff[si] + (r() - 0.5) * 0.16 + (OUT.has(sk) ? 0.06 : 0), 0.12, 1);
        return Math.round(f * a.max * 2) / 2;
      });
    });
    grades[s.id] = row;
  }

  // a few teacher notes, written by the class teacher or a subject teacher
  const notes = [];
  const g = (s, m, f) => (s.gender === 'f' ? f : m);
  const noteDay = (back) => { let d = iso(addDays(until, -back)); if (!isSchoolDay(d)) d = stepSchoolDay(d, -1); return d < start ? start : d; };
  const subjTeacher = { ar: 'أ. سامية فؤاد', en: 'أ. ريهام عادل', math: 'أ. شريف منصور', sci: 'أ. نادية لطفي', soc: 'أ. هشام النجار', rel: 'أ. هشام النجار', ict: 'أ. مايكل صبحي' };
  for (const c of CLASSES) {
    for (const s of students.filter((x) => x.cls === c.id)) {
      const p = prof[s.id];
      if (p.chronic) notes.push({ id: uid('n'), sid: s.id, date: noteDay(8 + Math.floor(r() * 20)), by: c.teacher, text: `اتواصلت مع ولي الأمر بخصوص الغياب المتكرر، واتفقنا نتابع ${g(s, 'حضوره', 'حضورها')} أسبوع بأسبوع.` });
      if (p.weak) {
        const wi = CORE.map(([k], i) => [k, p.aff[i]]).sort((a, b) => a[1] - b[1])[0][0];
        notes.push({ id: uid('n'), sid: s.id, date: noteDay(5 + Math.floor(r() * 15)), by: subjTeacher[wi], text: g(s, `محتاج يحضر مجموعة التقوية في ${SUBJ[wi]}، مستواه في التقييمات الأخيرة نازل.`, `محتاجة تحضر مجموعة التقوية في ${SUBJ[wi]}، مستواها في التقييمات الأخيرة نازل.`) });
      }
      if (p.top) notes.push({ id: uid('n'), sid: s.id, date: noteDay(3 + Math.floor(r() * 25)), by: c.teacher, text: g(s, 'من أحسن الطلاب في المشاركة، وبيساعد زمايله في الحصة. يستاهل شهادة تقدير آخر الترم.', 'من أحسن الطالبات في المشاركة، وبتساعد زمايلها في الحصة. تستاهل شهادة تقدير آخر الترم.') });
      if (p.lateKid) notes.push({ id: uid('n'), sid: s.id, date: noteDay(10 + Math.floor(r() * 10)), by: c.teacher, text: g(s, 'بيتأخر عن طابور الصبح كتير، اتنبه عليه وهنبلغ ولي الأمر لو اتكرر.', 'بتتأخر عن طابور الصبح كتير، اتنبه عليها وهنبلغ ولي الأمر لو اتكرر.') });
    }
  }
  if (moved) notes.push({ id: uid('n'), sid: moved.id, date: moved.hist[1].from, by: 'أ. سامية فؤاد', text: g(moved, 'اتنقل من أولى (ب) لأولى (أ) بناءً على طلب ولي الأمر، واتقعد في آخر الفصل لحد ما يتعود.', 'اتنقلت من أولى (ب) لأولى (أ) بناءً على طلب ولي الأمر، واتقعدت في آخر الفصل لحد ما تتعود.') });

  return {
    seedDay: T,
    school: { name: 'مدارس الفجر الخاصة', stage: 'المرحلة الإعدادية', address: 'شارع المدارس، حي الجامعة (عنوان وهمي)', phone: '0100 555 0000' },
    user: { name: 'أ. سامية فؤاد', role: 'مدرّسة عربي ورائدة أولى (أ)' },
    term,
    classes: CLASSES.map(({ n, ...c }) => c), students, att, grades, notes,
  };
}

// A stored copy is only used when every part of it has the expected shape and size; anything else reseeds.
function validData(d) {
  try {
    if (!d || d.seedDay !== today()) return false;
    const str = (x, max = 120) => typeof x === 'string' && x.length <= max;
    const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
    const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
    if (!obj(d.school) || !str(d.school.name, 80) || !str(d.school.stage, 60) || !str(d.school.address, 120) || !str(d.school.phone, 20)) return false;
    if (!obj(d.user) || !str(d.user.name, 60) || !str(d.user.role, 80)) return false;
    const t = d.term;
    if (!obj(t) || (t.id !== 't1' && t.id !== 't2') || !str(t.name, 30) || !int(t.y, 2000, 2100) || !isISO(t.start) || !isISO(t.end) || t.start >= t.end) return false;
    if (daysBetween(t.start, t.end) > 200 || !Array.isArray(t.assess) || t.assess.length !== 4) return false;
    if (!t.assess.every((a, i) => obj(a) && str(a.key, 8) && str(a.name, 40) && int(a.max, 1, 100) && (a.date === null ? i === 2 : i !== 2 && isISO(a.date)))) return false;
    if (sum(t.assess, (a) => a.max) !== 100) return false;
    if (!Array.isArray(d.classes) || !d.classes.length || d.classes.length > 12) return false;
    if (!d.classes.every((c) => obj(c) && str(c.id, 8) && /^c\d{1,2}$/.test(c.id) && str(c.name, 40) && str(c.short, 20) && str(c.teacher, 40) && str(c.room, 60) && (c.tg === 'm' || c.tg === 'f') && int(c.grade, 1, 3))) return false;
    const cids = new Set(d.classes.map((c) => c.id));
    if (cids.size !== d.classes.length) return false;
    if (!Array.isArray(d.students) || d.students.length > MAX_STUDENTS) return false;
    const sids = new Set();
    for (const s of d.students) {
      if (!obj(s) || !str(s.id, 24) || sids.has(s.id) || !str(s.code, 16) || !str(s.name, 60) || !(s.gender === 'm' || s.gender === 'f')) return false;
      if (!isISO(s.birth) || !cids.has(s.cls) || !int(s.seat, 1, 999) || !str(s.guardian, 60) || !REL.includes(s.rel) || !/^01[0125]\d{8}$/.test(s.phone) || !str(s.notes, 300) || !isISO(s.since)) return false;
      if (!Array.isArray(s.hist) || !s.hist.length || s.hist.length > 20) return false;
      let prev = '';
      for (const e of s.hist) { if (!obj(e) || !cids.has(e.cls) || !isISO(e.from) || e.from <= prev || !int(e.seat, 1, 999)) return false; prev = e.from; }
      const lastE = s.hist[s.hist.length - 1];
      if (s.hist[0].from !== s.since || lastE.cls !== s.cls || lastE.seat !== s.seat) return false;
      sids.add(s.id);
    }
    if (!obj(d.att)) return false;
    const keys = Object.keys(d.att);
    if (keys.length > 4000) return false;
    for (const k of keys) {
      const [c, day] = k.split('|');
      const v = d.att[k];
      if (!cids.has(c) || !isISO(day) || !obj(v) || !str(v.t, 5) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(v.t)) return false;
      for (const part of ['p', 'a', 'l']) if (!Array.isArray(v[part]) || v[part].length > 120 || !v[part].every((x) => str(x, 24))) return false;
    }
    if (!obj(d.grades) || Object.keys(d.grades).length > 600) return false;
    for (const row of Object.values(d.grades)) {
      if (!obj(row)) return false;
      for (const [sk, arr] of Object.entries(row)) {
        if (!hasSubj(sk) || !Array.isArray(arr) || arr.length !== 4) return false;
        if (!arr.every((x, i) => x === null || (typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= t.assess[i].max && Number.isInteger(x * 2)))) return false;
      }
    }
    if (!Array.isArray(d.notes) || d.notes.length > MAX_NOTES) return false;
    if (!d.notes.every((n) => obj(n) && str(n.id, 24) && str(n.sid, 24) && str(n.text, 300) && str(n.by, 60) && isISO(n.date))) return false;
    return true;
  } catch (e) { return false; }
}

const store = createStore(STORE_KEY, VERSION, seed, validData);
const db = () => store.data;
const klass = (id) => db().classes.find((c) => c.id === id) || null;
const stu = (id) => db().students.find((s) => s.id === id) || null;

// ------------------------------------------------------------------ helpers
const g = (s, m, f) => (s.gender === 'f' ? f : m);
function tokens(name) { // joins "عبد" with the word after it
  const w = String(name || '').trim().split(/\s+/); const out = [];
  for (let i = 0; i < w.length; i++) { if (w[i] === 'عبد' && w[i + 1]) { out.push(w[i] + ' ' + w[i + 1]); i++; } else if (w[i]) out.push(w[i]); }
  return out;
}
const shortName = (name) => tokens(name).slice(0, 2).join(' ');
const firstName = (name) => tokens(name)[0] || '';
// one letter on the avatar; a lone alef reads as a bar, so names starting with alef keep two letters joined
const initial = (name) => { const t = String(name || '').trim(); return /^[اأإآ]/.test(t) ? t.slice(0, 2) : (t[0] || ''); };
const fmtG = (v) => (v === null || v === undefined ? '' : Number.isInteger(v) ? String(v) : v.toFixed(1));
// Percents are floored so the number shown never contradicts a threshold (84.6 reads 84%, below 85%).
// The percent sign stays after the number inside Arabic text (LTR isolate).
const pctTxt = (p) => `\u2066${Math.floor(Number(p) + 1e-9)}%\u2069`;
function ageYears(birth) { const b = toDate(birth); const n = toDate(today()); let y = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) y--; return y; }

// a student's class and seat on a given day (students can move between classes)
function entryAt(s, d) { let e = null; for (const x of s.hist) { if (x.from <= d) e = x; else break; } return e; }
const clsAt = (s, d) => { const e = entryAt(s, d); return e ? e.cls : null; };
const seatOn = (s, d) => { const e = d ? entryAt(s, d) : null; return e ? e.seat : s.seat; };
function roster(cid, date) { // students of a class today, or on a past day
  const list = date ? db().students.filter((s) => clsAt(s, date) === cid) : db().students.filter((s) => s.cls === cid);
  return list.sort((a, b) => seatOn(a, date) - seatOn(b, date));
}

// attendance: a saved day lists who was present, absent and late; anyone missing was never marked
const akey = (c, d) => `${c}|${d}`;
const recOf = (c, d) => { const k = akey(c, d); return c && Object.hasOwn(db().att, k) ? db().att[k] : null; };
const stateIn = (r, sid) => (r.a.includes(sid) ? 'a' : r.l.includes(sid) ? 'l' : r.p.includes(sid) ? 'p' : null);
function dayState(s, d) { // 'p' | 'a' | 'l' | null (not taken or not marked) | 'pre' (before enrolment)
  const c = clsAt(s, d);
  if (!c) return 'pre';
  const r = recOf(c, d);
  return r ? stateIn(r, s.id) : null;
}
function attStats(s, from, to) {
  const t = db().term;
  const days = schoolDays(maxDate(s.since, from || t.start), minDate(to || asOf(), asOf()));
  let n = 0; let a = 0; let l = 0;
  for (const d of days) {
    const st = dayState(s, d);
    if (st === 'p' || st === 'a' || st === 'l') { n++; if (st === 'a') a++; else if (st === 'l') l++; }
  }
  return { n, a, l, p: n - a - l, rate: n ? ((n - a) / n) * 100 : null };
}

// grades: one row of four marks per subject per student
const EMPTY_ROW = Object.freeze([null, null, null, null]);
const gradeRow = (s, sk) => { const gr = db().grades; const row = Object.hasOwn(gr, s.id) ? gr[s.id] : null; return row && Object.hasOwn(row, sk) ? row[sk] : EMPTY_ROW; };
function rowFor(s, sk) { // creates the row when a grade is typed
  const gr = db().grades;
  if (!Object.hasOwn(gr, s.id)) gr[s.id] = {};
  if (!Object.hasOwn(gr[s.id], sk)) gr[s.id][sk] = [null, null, null, null];
  return gr[s.id][sk];
}
function rating(p) {
  if (p >= 85) return ['ممتاز', 'gold'];
  if (p >= 75) return ['جيد جدًا', 'acc'];
  if (p >= 65) return ['جيد', 'ok'];
  if (p >= 50) return ['مقبول', 'warn'];
  return ['ضعيف', 'bad'];
}
// Total of the marks of assessments held up to `until`, out of their maximum. A missing mark of an
// assessment that was due is not counted in the total or the maximum, and is reported as missing.
function resultOf(row, until = asOf()) {
  const A = db().term.assess; let tot = 0; let max = 0; let miss = 0;
  row.forEach((v, i) => {
    const a = A[i];
    if (!held(a, until)) return;
    if (typeof v === 'number') { tot += v; max += a.max; } else if (due(a, until)) miss++;
  });
  return { tot, max, miss, pct: max ? (tot / max) * 100 : null };
}
const subjResult = (s, sk, until) => resultOf(gradeRow(s, sk), until);
function avgOf(s, until) { // average of the subjects inside the total
  const ps = CORE.map(([k]) => subjResult(s, k, until).pct).filter((x) => x !== null);
  return ps.length ? sum(ps) / ps.length : null;
}
const missingOf = (s, until) => sum(SUBJECTS, ([k]) => subjResult(s, k, until).miss);
function followUp(s, st) {
  const out = [];
  const a = st || attStats(s);
  if (a.rate !== null && a.rate < 85) out.push({ kind: 'att', text: `حضور ${pctTxt(a.rate)}` });
  for (const [k, l] of SUBJECTS) { const r = subjResult(s, k); if (r.pct !== null && r.pct < 50) out.push({ kind: 'grade', text: `${l} ${pctTxt(r.pct)}` }); }
  const miss = missingOf(s);
  if (miss) out.push({ kind: 'miss', text: missTxt(miss) });
  return out;
}
const fuTone = (f) => (f.kind === 'att' ? 'warn' : 'bad');
const fuBadge = (f) => h('span', { class: ['badge', 'b-' + fuTone(f), f.kind === 'miss' && 'b-miss'] }, f.text);
const ratingBadge = (p) => { const [t, tone] = rating(p); return badge(t, tone); };

// Writes to storage. quiet=true skips the re-render (used while typing grades).
// Returns false when another open tab saved first (the screen then shows that tab's data).
let quiet = false;
function persist(q = false) { quiet = q; const ok = store.save(); quiet = false; if (!ok && q) router.refresh(); return ok; }

// ------------------------------------------------------------------ shell
const NAV = [
  ['attendance', 'الحضور والغياب', I.att],
  ['grades', 'الدرجات', I.grades],
  ['students', 'الطلاب', I.users],
  ['classes', 'الفصول', I.school],
];
const TABS = [['attendance', 'الحضور', I.att], ['grades', 'الدرجات', I.grades], ['students', 'الطلاب', I.users], ['classes', 'الفصول', I.school]];

const app = $('#app');
const content = h('main', { id: 'main', class: 'content', tabindex: '-1' });
const titleEl = h('span', { class: 'top-title' });
const navLinks = {}; const tabLinks = {};
let topNew = null;

function brand() {
  return h('a', { class: 'brand', href: '#/attendance' },
    h('span', { class: 'brand-mark' }, svg(MARK)),
    h('span', { class: 'brand-name' }, db().school.name, h('span', { class: 'brand-sub' }, db().school.stage)));
}

function termBox() {
  const t = db().term;
  const total = schoolDays(t.start, t.end).length;
  const done = schoolDays(t.start, asOf()).length;
  const over = termOver();
  return h('div', { class: 'side-term' },
    h('span', { class: 'side-term-l' }, `${t.name} · `, yearTxt(t.y)),
    h('span', null, over ? `خلص ${fmtDate(t.end, { year: true })}` : `بدأ ${fmtDate(t.start, { year: true })}`),
    h('span', { class: 'term-bar', role: 'img', 'aria-label': over ? 'الترم خلص' : `عدّى ${plural(done, N_DAY)} دراسة من ${num(total)}` },
      h('span', { style: { inlineSize: `${clamp((done / Math.max(1, total)) * 100, 0, 100)}%` } })),
    h('span', { class: 'term-sub' }, over ? `${plural(total, N_DAY)} دراسة` : `اليوم ${num(done)} من ${num(total)} يوم دراسة`));
}

function buildShell() {
  const side = h('aside', { class: 'side', 'aria-label': 'القائمة' },
    brand(),
    h('nav', { 'aria-label': 'أقسام النظام' }, h('ul', { class: 'nav' }, NAV.map(([k, l, ic]) => {
      navLinks[k] = h('a', { href: '#/' + k }, icon(ic), l);
      return h('li', null, navLinks[k]);
    }))),
    termBox(),
    h('div', { class: 'side-foot' }, h('span', null, 'دخلت باسم: ', h('b', null, db().user.name)), h('span', null, db().user.role)));
  const clock = h('span', { class: 'clock' }, fmtDate(today(), { day: true, year: true }));
  topNew = h('button', { class: 'btn btn-primary btn-sm', type: 'button', dataset: { fk: 'top-new' }, onclick: () => studentDialog() }, icon(I.plus), 'طالب جديد');
  const top = h('header', { class: 'topbar' }, brand(), titleEl, h('div', { class: 'top-tools' }, clock, topNew));
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, TABS.map(([k, l, ic]) => (tabLinks[k] = h('a', { href: '#/' + k }, icon(ic), l))));
  mount(app, demoBanner(store), h('div', { class: 'shell' }, side, h('div', { class: 'main' }, top, content)), tabbar);
}

function setActive(key, title) {
  for (const [k, a] of [...Object.entries(navLinks), ...Object.entries(tabLinks)]) {
    if (k === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  // the students page has its own "new student" button
  if (topNew) topNew.hidden = key === 'students' && router.current && router.current.name === 'students';
  titleEl.textContent = title;
  document.title = `${title} | ${db().school.name} (نسخة تجريبية)`;
}

// Renders a screen. Keeps keyboard focus on the same control when the screen redraws (data-fk).
let lastRoute = '';
let pendingFocus = null;
function page(key, title, ...kids) {
  setActive(key, title);
  const fk = pendingFocus || (document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.fk : null);
  pendingFocus = null;
  const y = window.scrollY;
  mount(content, ...kids);
  const route = location.hash;
  const changed = route !== lastRoute;
  if (changed) { lastRoute = route; window.scrollTo(0, 0); } else window.scrollTo(0, y);
  const again = fk ? findKey(fk) : null;
  if (again) again.focus({ preventScroll: true });
  else if (changed || document.activeElement === document.body || !document.contains(document.activeElement)) {
    if (!document.querySelector('dialog[open]')) content.focus({ preventScroll: true });
  }
}
function findKey(k) {
  const el = content.querySelector(`[data-fk="${CSS.escape(k)}"]`);
  return el && !el.disabled && !el.closest('[hidden]') ? el : null;
}
// Puts focus back on a control after a dialog closed or a list redrew (falls back to the page heading).
function refocus(...keys) {
  setTimeout(() => {
    if (document.querySelector('dialog[open]')) return;
    for (const k of keys) { const el = k && findKey(k); if (el) { el.focus({ preventScroll: true }); return; } }
    const h1 = content.querySelector('h1');
    if (h1) { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); } else content.focus({ preventScroll: true });
  });
}

function pageHead(title, sub, actions, kicker) {
  return h('div', { class: 'phead' }, h('div', null, kicker ? h('span', { class: 'kicker' }, kicker) : null, h('h1', null, title), sub ? h('p', null, sub) : null), actions ? h('div', { class: 'actions' }, actions) : null);
}
function stat(l, v, s, ic, tone) { return h('div', { class: ['stat', tone && 'stat-' + tone] }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), l), h('div', { class: 'v' }, v), s ? h('div', { class: 's' }, s) : null); }
function fkSeg(box, name) { box.querySelectorAll('input').forEach((i) => { i.dataset.fk = `${name}-${i.value}`; }); return box; }
const classSeg = (name, value, onChange, withAll) => fkSeg(seg(name, [...(withAll ? [['all', 'كل الفصول']] : []), ...db().classes.map((c) => [c.id, c.short])], value, onChange, 'اختار الفصل'), name);
// one calm line while the school is on its mid-year break or summer holiday
function termNote() {
  if (!termOver()) return null;
  const t = db().term;
  return h('p', { class: 'term-note', role: 'note' }, icon(I.cal, 'ic-sm'),
    h('span', null, `${t.name} خلص ${fmtDate(t.end, { day: true, year: true })}، والنظام بيعرض لحد آخر يوم دراسي فيه.`));
}

// ------------------------------------------------------------------ attendance (signature screen)
let attCls = null; let attDate = null;
const drafts = new Map(); // unsaved marks per class and day
const goAtt = (c, d) => router.go('attendance', c, d);

function dayIssue(date) {
  const t = db().term;
  if (date > today()) return { title: 'اليوم ده لسه ماجاش', text: 'الحضور بيتاخد في نفس اليوم أو بعده، مش قبله.' };
  if (date > t.end) return { title: `${t.name} خلص`, text: `آخر يوم دراسي فيه كان ${fmtDate(t.end, { day: true, year: true })}، ومفيش حضور بعده.` };
  if (date < t.start) return { title: 'الترم لسه مكانش بدأ', text: `الدراسة في ${t.name} بدأت ${fmtDate(t.start, { day: true, year: true })}.` };
  if (isWeekend(date)) return { title: `يوم ${dayName(date)} إجازة`, text: 'الجمعة والسبت إجازة أسبوعية، مفيش حضور في اليوم ده.' };
  const hol = holidayOf(date);
  if (hol) return { title: `إجازة رسمية: ${hol}`, text: 'المدرسة قافلة في اليوم ده، مفيش حضور يتاخد.' };
  return null;
}

function viewAttendance(cParam, dParam) {
  const C = db().classes;
  const cOk = cParam !== undefined && C.some((c) => c.id === cParam);
  const dOk = dParam !== undefined && isISO(dParam);
  if ((cParam !== undefined && !cOk) || (dParam !== undefined && !dOk)) { // a broken link: open the last school day instead
    const cls = cOk ? cParam : (C.some((c) => c.id === attCls) ? attCls : C[0].id);
    location.replace(`#/attendance/${encodeURIComponent(cls)}/${dOk ? dParam : lastSchoolDay()}`);
    return;
  }
  if (cOk) attCls = cParam;
  if (!attCls || !C.some((c) => c.id === attCls)) attCls = C[0].id;
  if (dOk) attDate = dParam;
  if (!attDate) attDate = lastSchoolDay();
  const c = klass(attCls); const date = attDate;
  const issue = dayIssue(date);
  const lsd = lastSchoolDay();
  const t = db().term;

  const prev = stepSchoolDay(date, -1); const next = stepSchoolDay(date, 1);
  const dateIn = h('input', { type: 'date', value: date, min: t.start, max: asOf(), 'aria-label': 'تاريخ الحضور', class: 'date-in', dataset: { fk: 'att-date' } });
  dateIn.addEventListener('change', () => { const v = dateIn.value; if (isISO(v)) goAtt(c.id, v); });
  const tools = h('div', { class: 'toolbar att-tools' },
    classSeg('acls', c.id, (v) => goAtt(v, date)),
    h('div', { class: 'datenav', role: 'group', 'aria-label': 'اليوم' },
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'اليوم الدراسي اللي قبله', disabled: !prev || prev < t.start, dataset: { fk: 'att-prev' }, onclick: () => goAtt(c.id, prev) }, icon(I.back)),
      dateIn,
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'اليوم الدراسي اللي بعده', disabled: !next || next > asOf(), dataset: { fk: 'att-next' }, onclick: () => goAtt(c.id, next) }, icon(I.next))),
    !issue && lsd && date !== lsd ? h('button', { class: 'btn btn-sm', type: 'button', dataset: { fk: 'att-last' }, onclick: () => goAtt(c.id, lsd) }, icon(I.cal, 'ic-sm'), lsd === today() ? 'النهارده' : 'آخر يوم دراسي') : null);

  const head = pageHead(`حضور ${c.name}`, issue ? null : 'علّم على كل طالب، أو دوس «الكل حاضر» وبعدين غيّر الغايبين والمتأخرين بس.', null, `${c.teacher} · ${c.room}`);

  if (issue) {
    page('attendance', 'الحضور والغياب', head, termNote(), tools,
      h('section', { class: 'card calm' }, svg(WEEKEND, 'calm-art'), h('div', null,
        h('span', { class: 'kicker' }, fmtDate(date, { day: true, year: true })),
        h('h2', null, issue.title), h('p', { class: 'muted' }, issue.text),
        lsd && lsd !== date ? h('button', { class: 'btn btn-primary', type: 'button', dataset: { fk: 'att-go-last' }, onclick: () => goAtt(c.id, lsd) }, icon(I.cal), lsd === today() ? 'روح لحضور النهارده' : 'روح لآخر يوم دراسي') : null)));
    return;
  }

  const students = roster(c.id, date);
  const key = akey(c.id, date);
  const saved = recOf(c.id, date);
  const base = {};
  students.forEach((s) => { base[s.id] = saved ? stateIn(saved, s.id) : null; });
  const cur = () => drafts.get(key) || base;
  const isDirty = () => { const d = drafts.get(key); return !!d && students.some((s) => d[s.id] !== base[s.id]); };

  // live pieces updated without redrawing the room
  const chalkCount = h('span', { class: 'chalk-count' });
  const countsBox = h('div', { class: 'att-counts', 'aria-live': 'polite' });
  const stateLine = h('span', { class: 'att-state' });
  const absentBox = h('div');
  const seatEls = {};

  function counts() {
    const m = cur(); const o = { p: 0, a: 0, l: 0, n: 0 };
    students.forEach((s) => { const v = m[s.id]; if (v) o[v]++; else o.n++; });
    return o;
  }
  function refresh() {
    const o = counts();
    chalkCount.textContent = `حاضر ${o.p}    غايب ${o.a}    متأخر ${o.l}`;
    mount(countsBox,
      h('span', { class: 'cnt cnt-p' }, h('b', null, num(o.p)), ' حاضر'),
      h('span', { class: 'cnt cnt-a' }, h('b', null, num(o.a)), ' غايب'),
      h('span', { class: 'cnt cnt-l' }, h('b', null, num(o.l)), ' متأخر'),
      o.n ? h('span', { class: 'cnt cnt-n' }, h('b', null, num(o.n)), ' من غير علامة') : null);
    const dirty = isDirty();
    stateLine.textContent = dirty ? 'فيه تعديلات لسه متحفظتش'
      : saved ? (o.n ? `اتسجل الساعة ${fmtTime(saved.t)}، و${o.n === 1 ? 'فيه طالب واحد اتضاف بعدها ولسه من غير علامة' : `فيه ${plural(o.n, N_STU)} اتضافوا بعدها ولسه من غير علامة`}` : `اتسجل الساعة ${fmtTime(saved.t)}`)
        : 'الحضور لسه ماتخدش';
    stateLine.classList.toggle('is-dirty', dirty || (!!saved && o.n > 0));
    discardBtn.hidden = !dirty;
    saveBtn.textContent = '';
    saveBtn.append(icon(I.check), saved ? 'احفظ التعديل' : 'احفظ الحضور');
    mount(absentBox, absentPanel());
  }
  function pick(sid, v) {
    if (!drafts.has(key)) drafts.set(key, { ...base });
    drafts.get(key)[sid] = v;
    const el = seatEls[sid];
    el.classList.remove('st-p', 'st-a', 'st-l', 'st-none'); el.classList.add('st-' + v);
    refresh();
  }
  function setAll(onlyUnmarked) {
    const m = { ...cur() };
    students.forEach((s) => { if (!onlyUnmarked || !m[s.id]) m[s.id] = 'p'; });
    drafts.set(key, m);
    viewAttendance(c.id, date);
  }
  function allPresent() {
    const m = cur();
    const marked = students.filter((s) => m[s.id] === 'a' || m[s.id] === 'l').length;
    const open = students.filter((s) => !m[s.id]).length;
    if (!marked) { setAll(false); refocus('att-save'); return; }
    const who = marked === 1 ? 'فيه طالب واحد متعلّم عليه غياب أو تأخير' : `فيه ${plural(marked, N_STU)} متعلّم عليهم غياب أو تأخير`;
    openDialog({
      title: 'الكل حاضر؟', size: 'sm',
      body: h('p', { class: 'muted' }, open ? `${who}. تحب ${marked === 1 ? 'تخليه حاضر هو' : 'تخليهم حاضرين هما'} كمان، ولا تعلّم الباقي بس؟` : `${who}. ${marked === 1 ? 'هيتغيّر' : 'هيتغيّروا'} لحاضر.`),
      actions: open ? [
        { label: 'رجوع', kind: 'ghost' },
        { label: 'الكل حاضر', kind: '', onClick: () => setAll(false) },
        { label: 'علّم الباقي حاضر', kind: 'primary', onClick: () => setAll(true) },
      ] : [
        { label: 'رجوع', kind: 'ghost' },
        { label: 'خليهم كلهم حاضرين', kind: 'primary', onClick: () => setAll(false) },
      ],
      onClose: (v) => refocus(v === 'ok' ? 'att-save' : 'att-all'),
    });
  }
  function save() {
    const m = cur();
    const left = students.filter((s) => !m[s.id]);
    if (left.length) {
      toast(`فاضل ${left.length === 1 ? 'طالب واحد' : plural(left.length, N_STU)} من غير علامة. علّم ${left.length === 1 ? 'عليه' : 'عليهم'} الأول أو دوس «الكل حاضر».`, 'warn');
      const first = seatEls[left[0].id].querySelector('input');
      if (first) first.focus();
      return;
    }
    if (saved && !isDirty()) { toast('الحضور متسجل ومفيش تعديل جديد يتحفظ'); return; }
    const pick3 = (v) => students.filter((s) => m[s.id] === v).map((s) => s.id);
    db().att[key] = { p: pick3('p'), a: pick3('a'), l: pick3('l'), t: nowHHMM() };
    drafts.delete(key);
    if (!persist()) return;
    toast(`اتحفظ حضور ${c.name} ليوم ${fmtDate(date, { day: true })}`);
  }
  function streak(sid) { // days absent in a row up to this date
    let n = 0; let d = date;
    const s = stu(sid);
    for (let i = 0; i < 40 && d && d >= t.start; i++) {
      const st = d === date ? cur()[sid] : dayState(s, d);
      if (st !== 'a') break;
      n++; d = stepSchoolDay(d, -1);
    }
    return n;
  }
  function absentPanel() {
    const m = cur();
    const abs = students.filter((s) => m[s.id] === 'a');
    const late = students.filter((s) => m[s.id] === 'l');
    const marked = students.some((s) => m[s.id]);
    return h('section', { class: 'card absent', 'aria-labelledby': 'abs-h' },
      h('div', { class: 'card-head' }, h('h2', { id: 'abs-h' }, 'الغياب ورسايل أولياء الأمور'), h('span', { class: 'muted' }, abs.length ? `${num(abs.length)} غايب` : 'مفيش غياب')),
      abs.length ? h('ul', { class: 'list abs-list' }, abs.map((s) => {
        const n = streak(s.id);
        const msg = parentMessage(s, c, date, n);
        return h('li', null,
          h('span', { class: 'avatar av-bad' }, initial(s.name)),
          h('div', { class: 'grow' },
            h('div', { class: 'abs-name' }, h('a', { class: 'row-link', href: `#/student/${s.id}` }, s.name), n >= 2 ? badge(`غايب ${plural(n, N_DAY)} ورا بعض`, 'bad') : null),
            h('div', { class: 'sub' }, `ولي الأمر: ${s.rel}، ${s.guardian} · `, h('span', { class: 'num' }, fmtPhone(s.phone))),
            h('details', { class: 'msg-prev' }, h('summary', null, 'شوف نص الرسالة'), h('p', null, msg))),
          h('button', { class: 'btn btn-sm', type: 'button', dataset: { fk: 'copy-' + s.id }, onclick: async () => { const ok = await copyText(msg); toast(ok ? `اتنسخت رسالة ولي أمر ${firstName(s.name)}، ابعتها من موبايلك` : 'المتصفح مش سامح بالنسخ، افتح «شوف نص الرسالة» وانسخها بإيدك', ok ? 'ok' : 'warn'); } }, icon(I.copy, 'ic-sm'), 'انسخ رسالة لولي الأمر'));
      })) : h('div', { class: 'abs-empty' }, icon(marked ? I.check : I.att), h('p', null, marked ? 'مفيش غياب لحد دلوقتي، الفصل كامل.' : 'أول ما تعلّم على حد غايب هيظهر هنا، ومعاه رسالة جاهزة لولي الأمر.')),
      late.length ? h('p', { class: 'late-line' }, h('b', null, 'متأخرين: '), late.map((s) => shortName(s.name)).join('، ')) : null);
  }

  const discardBtn = h('button', { class: 'btn btn-ghost', type: 'button', hidden: true, dataset: { fk: 'att-undo' }, onclick: () => { drafts.delete(key); viewAttendance(c.id, date); toast('رجعت العلامات زي ما كانت متسجلة'); refocus('att-all'); } }, icon(I.undo), 'رجّع زي ما كان');
  const saveBtn = h('button', { class: 'btn btn-primary', type: 'button', dataset: { fk: 'att-save' }, onclick: save });

  // the room: blackboard and teacher's desk in front, benches of two facing them
  const board = h('div', { class: 'board', 'aria-hidden': 'true' },
    h('div', { class: 'board-face' },
      h('span', { class: 'chalk-date' }, fmtDate(date, { day: true })),
      h('span', { class: 'chalk-title' }, c.name),
      chalkCount),
    h('div', { class: 'tray' }, svg(TRAY, 'tray-art')));
  const front = h('div', { class: 'front' }, h('div', { class: 'wall', 'aria-hidden': 'true' }, svg(WALL, 'wall-art')), board, h('div', { class: 'tdesk', 'aria-hidden': 'true' }, svg(DESK, 'desk-art'), h('span', null, 'مكتب المدرّس')));
  const benches = [];
  for (let i = 0; i < students.length; i += 2) {
    benches.push(h('div', { class: 'bench' }, students.slice(i, i + 2).map((s) => (seatEls[s.id] = seatCard(s, seatOn(s, date), cur()[s.id], !!saved, pick)))));
  }
  const room = students.length
    ? h('section', { class: 'room', 'aria-label': `قاعة ${c.name}` }, front, h('div', { class: 'floor' }, benches))
    : h('section', { class: 'card' }, empty(EMPTY, 'مفيش طلاب في الفصل ده', 'ضيف طلاب من صفحة الطلاب وهيظهروا هنا في أماكنهم.', h('button', { class: 'btn btn-primary', type: 'button', onclick: () => studentDialog(null, c.id) }, icon(I.plus), 'طالب جديد')));

  const bar = students.length ? h('div', { class: 'att-bar' },
    h('div', { class: 'att-info' }, countsBox, stateLine),
    h('div', { class: 'att-acts' },
      h('button', { class: 'btn', type: 'button', dataset: { fk: 'att-all' }, onclick: allPresent }, icon(I.check), 'الكل حاضر'),
      discardBtn, saveBtn)) : null;

  page('attendance', 'الحضور والغياب', head, termNote(), tools, room, bar, students.length ? absentBox : null);
  refresh();
}

function seatCard(s, seatNo, st, savedDay, onPick) {
  const opts = [['p', 'حاضر', I.check], ['a', 'غايب', I.x], ['l', 'متأخر', I.clock]];
  const group = h('div', { class: 'tri', role: 'radiogroup', 'aria-label': `${s.name}، مقعد ${seatNo}` });
  for (const [v, l, ic] of opts) {
    const id = uid('r');
    group.append(
      h('input', { type: 'radio', name: 'att-' + s.id, id, value: v, checked: st === v, dataset: { fk: `att-${s.id}-${v}` }, onchange: () => onPick(s.id, v) }),
      h('label', { for: id, class: 'tri-' + v }, icon(ic, 'ic-sm'), h('span', null, l)));
  }
  return h('div', { class: ['seat', st ? 'st-' + st : savedDay && 'st-none'] },
    h('a', { class: 'seat-top', href: `#/student/${s.id}`, title: s.name, 'aria-label': `ملف ${s.name}` },
      h('span', { class: 'avatar' }, initial(s.name)),
      h('span', { class: 'grow' },
        h('span', { class: 'seat-name' }, shortName(s.name)),
        h('span', { class: 'seat-no' }, savedDay && !st ? 'اتضاف بعد الحفظ' : `مقعد ${num(seatNo)}`))),
    group);
}

const ORD = { 2: 'تاني', 3: 'تالت', 4: 'رابع', 5: 'خامس', 6: 'سادس', 7: 'سابع', 8: 'تامن', 9: 'تاسع', 10: 'عاشر' };
function parentMessage(s, c, date, streakN) {
  const fem = FEMALE_REL.has(s.rel);
  const isToday = date === today();
  const lines = [
    `أهلًا يا ${fem ? 'أستاذة' : 'أستاذ'} ${firstName(s.guardian)}،`,
    `${fem ? 'معاكي' : 'معاك'} ${c.teacher} من ${db().school.name}، ${c.tg === 'f' ? 'رائدة' : 'رائد'} فصل ${c.name}.`,
    `حبيت أطمّن على ${firstName(s.name)} عشان ${g(s, 'كان غايب', 'كانت غايبة')} ${isToday ? 'النهارده' : `يوم ${fmtDate(date, { day: true })}`}.`,
  ];
  const ask = fem ? 'ياريت تطمّنينا' : 'ياريت تطمّنا';
  if (isToday && !termOver()) {
    const nx = stepSchoolDay(date, 1);
    const when = nx && daysBetween(date, nx) === 1 ? 'بكرة' : nx ? `يوم ${dayName(nx)}` : 'قريب';
    lines.push(`لو فيه ظرف أو تعب ${ask}، وإن شاء الله ${g(s, 'نشوفه', 'نشوفها')} في المدرسة ${when}.`);
  } else lines.push(`لو كان فيه ظرف أو تعب ${ask}.`);
  if (streakN >= 2) lines.push(`ده ${Object.hasOwn(ORD, streakN) ? `اليوم ال${ORD[streakN]}` : `اليوم رقم ${streakN}`} غياب ورا بعض، فياريت نتكلم عشان ${g(s, 'ميفوتوش', 'ميفوتهاش')} دروس.`);
  lines.push('شكرًا لحضرتك.');
  return lines.join('\n');
}

// ------------------------------------------------------------------ grades
let grCls = null; let grSub = 'ar';
const goGrades = (c, sk) => router.go('grades', c, sk);

function viewGrades(cParam, sParam) {
  const C = db().classes;
  const cOk = cParam !== undefined && C.some((c) => c.id === cParam);
  const sOk = sParam !== undefined && hasSubj(sParam);
  if ((cParam !== undefined && !cOk) || (sParam !== undefined && !sOk)) {
    const cls = cOk ? cParam : (C.some((c) => c.id === grCls) ? grCls : C[0].id);
    location.replace(`#/grades/${encodeURIComponent(cls)}/${sOk ? sParam : grSub}`);
    return;
  }
  if (cOk) grCls = cParam;
  if (!grCls || !C.some((c) => c.id === grCls)) grCls = C[0].id;
  if (sOk) grSub = sParam;
  const c = klass(grCls); const sk = grSub;
  const A = db().term.assess;
  const list = roster(c.id);
  const T = asOf();
  const open = A.map((a) => held(a, T)); // a mark can be typed only once the assessment happened
  const outside = OUT.has(sk);

  const msg = h('p', { class: 'grade-msg', role: 'alert' });
  const status = h('span', { class: 'save-state', 'aria-live': 'polite' }, 'كل الدرجات محفوظة');
  const missLine = h('p', { class: 'miss-line' });
  const cellsOut = {};
  const footCells = [];
  const inputs = [];

  function parse(raw, max) {
    const t = latinDigits(raw).replace(/[٫,]/g, '.').trim();
    if (t === '') return { ok: true, v: null };
    if (!/^\d{1,3}(\.[05])?$/.test(t)) return { ok: false };
    const v = Number(t);
    return v >= 0 && v <= max ? { ok: true, v } : { ok: false };
  }
  function drawRow(s) {
    const o = cellsOut[s.id]; const res = resultOf(gradeRow(s, sk), T);
    mount(o.tot, res.pct !== null
      ? h('span', null, h('b', { class: 'tnum' }, fmtG(res.tot)), res.max < 100 ? h('small', null, ` من ${res.max}`) : null)
      : h('span', { class: 'muted' }, 'لسه'),
    res.miss ? h('small', { class: 'miss-t' }, missTxt(res.miss)) : null);
    mount(o.pct, res.pct !== null ? h('span', { class: 'tnum' }, pctTxt(res.pct)) : '');
    mount(o.rate, res.pct !== null ? ratingBadge(res.pct) : '');
    A.forEach((a, i) => {
      const cell = o.cells[i];
      if (!cell) return;
      const isMiss = due(a, T) && gradeRow(s, sk)[i] === null;
      cell.classList.toggle('miss', isMiss);
      const inp = cell.querySelector('input');
      if (inp) inp.placeholder = isMiss ? 'ناقص' : '';
    });
  }
  function drawFoot() {
    A.forEach((a, i) => {
      const vals = open[i] ? list.map((s) => gradeRow(s, sk)[i]).filter((v) => typeof v === 'number') : [];
      footCells[i].textContent = vals.length ? fmtG(Math.round((sum(vals) / vals.length) * 10) / 10) : '';
    });
    const pcts = list.map((s) => resultOf(gradeRow(s, sk), T).pct).filter((x) => x !== null);
    footCells[4].textContent = pcts.length ? pctTxt(sum(pcts) / pcts.length) : '';
    const miss = sum(list, (s) => resultOf(gradeRow(s, sk), T).miss);
    missLine.textContent = miss ? `فيه ${miss === 1 ? 'درجة واحدة ناقصة متعلّم عليها' : `${missTxt(miss)} متعلّم ${miss === 2 ? 'عليهم' : 'عليها'}`} بالأحمر. الدرجة الناقصة مش داخلة في المجموع ولا في النسبة لحد ما تتكتب.` : '';
    missLine.hidden = !miss;
  }
  function commit(inp) {
    const s = stu(inp.dataset.sid); const i = Number(inp.dataset.c); const a = A[i];
    if (!s || !a || !open[i]) return true;
    const p = parse(inp.value, a.max);
    const cell = inp.closest('td');
    if (!p.ok) {
      inp.setAttribute('aria-invalid', 'true'); cell.classList.add('bad');
      msg.textContent = `درجة «${a.name}» لـ ${shortName(s.name)} لازم تكون رقم من 0 لـ ${a.max} (ينفع نص درجة زي 12.5). الخانة دي ماتحفظتش.`;
      status.textContent = 'فيه خانة غلط ماتحفظتش';
      return false;
    }
    inp.removeAttribute('aria-invalid'); cell.classList.remove('bad');
    if (!content.querySelector('.gtbl td.bad')) msg.textContent = '';
    const before = gradeRow(s, sk)[i];
    if (before !== p.v) {
      rowFor(s, sk)[i] = p.v; inp.value = fmtG(p.v);
      if (!persist(true)) return false;
      drawRow(s); drawFoot(); drawStats();
      status.textContent = p.v === null ? `اتمسحت درجة ${shortName(s.name)}` : `اتحفظت درجة ${shortName(s.name)}`;
    } else inp.value = fmtG(p.v);
    return true;
  }
  function move(r, col, dc = 0) { // dc: walk across columns, skipping assessments that did not happen yet
    if (!inputs[r]) return;
    let k = col;
    if (dc) { do { k += dc; } while (k >= 0 && k < A.length && !inputs[r][k]); }
    const t = inputs[r][k];
    if (t) { t.focus(); t.select(); }
  }
  function onKey(e) {
    const inp = e.target; const r = Number(inp.dataset.r); const col = Number(inp.dataset.c);
    const len = inp.value.length; const s0 = inp.selectionStart; const s1 = inp.selectionEnd;
    const all = s0 === 0 && s1 === len;
    if (e.key === 'Enter') { e.preventDefault(); if (commit(inp)) move(r + (e.shiftKey ? -1 : 1), col); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (commit(inp)) move(r + 1, col); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (commit(inp)) move(r - 1, col); }
    // right to left: the next column sits to the left
    else if (e.key === 'ArrowLeft' && (all || s0 === 0)) { e.preventDefault(); if (commit(inp)) move(r, col, 1); }
    else if (e.key === 'ArrowRight' && (all || s1 === len)) { e.preventDefault(); if (commit(inp)) move(r, col, -1); }
    else if (e.key === 'Escape') { e.preventDefault(); const s = stu(inp.dataset.sid); inp.value = fmtG(gradeRow(s, sk)[col]); commit(inp); inp.select(); }
  }

  const tbody = h('tbody', null, list.map((s, r) => {
    const row = gradeRow(s, sk);
    inputs[r] = [];
    const cells = A.map((a, i) => {
      if (!open[i]) {
        inputs[r].push(null);
        return h('td', { class: 'gcell gsoon' }, h('span', { class: 'gsoon-box', title: `ميعاده ${fmtDate(a.date)}` }, 'لسه', h('span', { class: 'sr' }, `، ${a.name} ميعاده ${fmtDate(a.date)}`)));
      }
      const inp = h('input', {
        type: 'text', inputmode: 'decimal', dir: 'ltr', class: 'gin', value: fmtG(row[i]), maxlength: 5, autocomplete: 'off',
        'aria-label': `${s.name}، ${a.name} من ${a.max}`, dataset: { sid: s.id, r: String(r), c: String(i), fk: `g-${s.id}-${i}` },
        onkeydown: onKey, onchange: (e) => commit(e.target), onfocus: (e) => e.target.select(),
      });
      inputs[r].push(inp);
      return h('td', { class: 'gcell' }, inp);
    });
    cellsOut[s.id] = { cells, tot: h('td', { class: 'gtot' }), pct: h('td', { class: 'gpct' }), rate: h('td', { class: 'grate' }) };
    return h('tr', null,
      h('th', { scope: 'row', class: 'gname' }, h('span', { class: 'gwho' }, h('span', { class: 'gseat tnum' }, num(s.seat)), h('a', { class: 'row-link', href: `#/student/${s.id}`, title: s.name }, shortName(s.name)))),
      cells, cellsOut[s.id].tot, cellsOut[s.id].pct, cellsOut[s.id].rate);
  }));
  A.forEach(() => footCells.push(h('td', { class: 'tnum' })));
  footCells.push(h('td', { class: 'tnum' }));
  const whenTxt = (a) => (a.date === null ? 'بتتجمع طول الترم' : a.date > T ? `ميعاده ${fmtDate(a.date)}` : `اتعمل ${fmtDate(a.date)}`);
  const thead = h('thead', null, h('tr', null,
    h('th', { scope: 'col', class: 'gname' }, 'الطالب'),
    A.map((a, i) => h('th', { scope: 'col', class: ['gh', a.date === null && 'gh-cw'] }, h('span', { class: 'gh-n' }, a.name), h('span', { class: 'gh-m' }, `من ${a.max}`), h('span', { class: ['gh-d', !open[i] && 'later'] }, whenTxt(a)))),
    h('th', { scope: 'col' }, 'المجموع'), h('th', { scope: 'col' }, 'النسبة'), h('th', { scope: 'col' }, 'التقدير')));
  const tfoot = h('tfoot', null, h('tr', null, h('th', { scope: 'row', class: 'gname' }, 'متوسط الفصل'), footCells.slice(0, 4), h('td'), footCells[4], h('td')));

  const statsBox = h('div', { class: 'stats' });
  function drawStats() {
    const res = list.map((s) => [s, resultOf(gradeRow(s, sk), T)]).filter((x) => x[1].pct !== null);
    const avg = res.length ? sum(res, (x) => x[1].pct) / res.length : null;
    const best = res.slice().sort((a, b) => b[1].pct - a[1].pct)[0];
    mount(statsBox,
      stat('متوسط الفصل', avg === null ? 'لسه' : pctTxt(avg), avg === null ? 'مفيش درجات' : rating(avg)[0], I.chart),
      stat('أعلى نسبة', best ? pctTxt(best[1].pct) : 'لسه', best ? shortName(best[0].name) : 'مفيش درجات', I.star, 'gold'),
      stat('ممتاز', num(res.filter((x) => x[1].pct >= 85).length), `من ${cnt(list.length, N_STU)}`, I.check),
      stat('محتاجين دعم', num(res.filter((x) => x[1].pct < 50).length), `أقل من ${pctTxt(50)}`, I.alert));
  }
  const doneMax = sum(A.filter((a, i) => open[i] && a.date !== null), (a) => a.max);
  const sub = SUBJECTS.map(([k, l]) => [k, OUT.has(k) ? `${l} *` : l]);

  page('grades', 'الدرجات',
    pageHead(`درجات ${SUBJ[sk]}`, `${c.name} · ${c.teacher}. اكتب الدرجة واضغط Enter تنزل للي تحته، والأسهم بتتنقل بين الخانات.`, null, 'كشف الدرجات'),
    termNote(),
    h('div', { class: 'toolbar' }, classSeg('gcls', c.id, (v) => goGrades(v, sk))),
    h('div', { class: 'toolbar subj-tools' }, fkSeg(seg('gsub', sub, sk, (v) => goGrades(c.id, v), 'اختار المادة'), 'gsub'),
      h('span', { class: 'sub' }, '* مادة نجاح ورسوب، خارج المجموع')),
    statsBox,
    h('section', { class: 'card sheet-card', 'aria-labelledby': 'gt-h' },
      h('div', { class: 'card-head' }, h('div', null, h('h2', { id: 'gt-h' }, `${SUBJ[sk]}، ${c.name}`, outside ? h('span', { class: 'out-tag' }, 'خارج المجموع') : null),
        h('p', { class: 'muted' }, A[3].date <= T ? 'كل التقييمات اتعملت، المجموع من 100.'
          : `النسبة محسوبة من التقييمات اللي اتعملت لحد دلوقتي (${num(doneMax)} من 100)، وأعمال السنة بتتحسب أول ما تتكتب.`)), status),
      missLine,
      list.length ? h('div', { class: 'sheet', tabindex: '-1' }, h('table', { class: 'gtbl' }, h('caption', { class: 'sr' }, `درجات ${SUBJ[sk]} لفصل ${c.name}`), thead, tbody, tfoot))
        : empty(EMPTY, 'مفيش طلاب في الفصل ده', 'ضيف طلاب وهتقدر تكتب درجاتهم هنا.'),
      msg),
    h('div', { class: 'legend' }, h('span', { class: 'muted' }, 'التقدير:'),
      [['ممتاز', 85, 'وأكتر', 'gold'], ['جيد جدًا', 75, '', 'acc'], ['جيد', 65, '', 'ok'], ['مقبول', 50, '', 'warn']].map(([n, p, tail, tone]) => badge(tail ? `${n} ${pctTxt(p)} ${tail}` : `${n} من ${pctTxt(p)}`, tone)),
      badge(`ضعيف أقل من ${pctTxt(50)}`, 'bad')));
  list.forEach(drawRow); drawFoot(); drawStats();
}

// ------------------------------------------------------------------ students
const isPhone = () => window.matchMedia('(max-width: 719px)').matches;
let sQuery = ''; let sCls = null; let sFilter = 'all'; let sLimit = 0;
const PAGE = 30;
function studentMatch(q, s) {
  const digits = latinDigits(q).replace(/[\s\-+()]/g, '');
  if (/^\d{4,}$/.test(digits)) return s.phone.includes(digits) || s.code.replace(/\D/g, '').includes(digits);
  return matches(q, s.name, s.code, s.guardian);
}
function viewStudents() {
  if (sCls === null) sCls = isPhone() ? db().classes[0].id : 'all'; // a phone opens one class at a time
  if (sCls !== 'all' && !klass(sCls)) sCls = 'all';
  if (!sLimit) sLimit = PAGE;
  const all = db().students;
  const info = new Map(all.map((s) => { const st = attStats(s); return [s.id, { st, avg: avgOf(s), fu: followUp(s, st) }]; }));
  const q = h('input', { type: 'search', value: sQuery, placeholder: 'دوّر بالاسم أو الكود أو موبايل ولي الأمر', 'aria-label': 'دوّر على طالب', autocomplete: 'off', maxlength: 60, dataset: { fk: 's-q' } });
  const tbody = h('tbody');
  const countEl = h('span', { class: 'sub', 'aria-live': 'polite' });
  const moreBox = h('div', { class: 'more-box' });
  const draw = (focusFrom) => {
    sQuery = q.value.slice(0, 60);
    const rows = all.filter((s) => (sCls === 'all' || s.cls === sCls) && (sFilter === 'all' || info.get(s.id).fu.length) && studentMatch(sQuery, s))
      .sort((a, b) => (a.cls === b.cls ? a.seat - b.seat : a.cls.localeCompare(b.cls)));
    countEl.textContent = rows.length ? cnt(rows.length, N_STU) : '';
    const shown = rows.slice(0, sLimit);
    mount(tbody, shown.length ? shown.map((s, i) => {
      const x = info.get(s.id);
      return h('tr', { class: 'clickable', onclick: (e) => { if (!e.target.closest('a,button')) router.go('student', s.id); } },
        h('td', { class: 't-main' }, h('span', { class: 'who' }, h('span', { class: 'avatar' }, initial(s.name)),
          h('span', null, h('a', { class: 'row-link', href: `#/student/${s.id}`, dataset: { fk: 'srow-' + i } }, s.name), h('span', { class: 'sub num' }, s.code)))),
        h('td', { 'data-l': 'الفصل', class: 's-cls' }, klass(s.cls).short),
        h('td', { 'data-l': 'الحضور' }, x.st.rate === null ? h('span', { class: 'muted' }, 'لسه') : meter(x.st.rate, x.st.rate < 85)),
        h('td', { 'data-l': 'الدرجات' }, x.avg === null ? h('span', { class: 'muted' }, 'لسه') : h('span', { class: 'avg' }, h('span', { class: 'tnum' }, pctTxt(x.avg)), ratingBadge(x.avg))),
        h('td', { 'data-l': 'ولي الأمر', class: 's-guard' }, h('span', { class: 'gcol' }, h('span', null, s.guardian), h('span', { class: 'sub num' }, fmtPhone(s.phone)))),
        h('td', { 'data-l': 'المتابعة', class: ['s-fu', !x.fu.length && 's-fu-ok'] }, x.fu.length ? h('span', { class: 'chips' }, x.fu.map(fuBadge)) : h('span', { class: 'muted' }, 'تمام')));
    }) : h('tr', null, h('td', { colspan: 6 }, empty(EMPTY, 'مفيش طلاب بالشكل ده', 'جرّب تكتب جزء من الاسم أو آخر 4 أرقام من الموبايل، أو شيل الفلتر.'))));
    const left = rows.length - shown.length;
    mount(moreBox, left > 0 ? h('button', { class: 'btn', type: 'button', dataset: { fk: 's-more' }, onclick: () => { const from = sLimit; sLimit += PAGE; draw(from); } },
      `اعرض كمان (${left === 1 ? 'فاضل طالب واحد' : `فاضل ${plural(left, N_STU)}`})`) : null);
    if (focusFrom !== undefined) refocus('srow-' + focusFrom, 's-q');
  };
  q.addEventListener('input', debounce(() => { sLimit = PAGE; draw(); }, 120));
  const fuCount = all.filter((s) => (sCls === 'all' || s.cls === sCls) && info.get(s.id).fu.length).length;
  draw();
  page('students', 'الطلاب',
    pageHead('ملفات الطلاب', 'كل طالب له ملف واحد فيه حضوره ودرجاته وملاحظات المدرّسين وبيانات ولي الأمر.', [h('button', { class: 'btn btn-primary', type: 'button', dataset: { fk: 's-new' }, onclick: () => studentDialog(null, sCls !== 'all' ? sCls : undefined) }, icon(I.plus), 'طالب جديد')]),
    termNote(),
    h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon(I.search), q), classSeg('scls', sCls, (v) => { sCls = v; sLimit = PAGE; viewStudents(); }, true)),
    h('div', { class: 'toolbar' }, fkSeg(seg('sfu', [['all', 'كل الطلاب'], ['follow', 'محتاجين متابعة', fuCount]], sFilter, (v) => { sFilter = v; sLimit = PAGE; draw(); }, 'فلتر المتابعة'), 'sfu'),
      h('span', { class: 'sub' }, `محتاجين متابعة: حضور أقل من ${pctTxt(85)}، مادة أقل من ${pctTxt(50)}، أو درجات ناقصة`), countEl),
    h('div', { class: 'card tbl-wrap' }, h('table', { class: 'tbl tbl-stack stbl' },
      h('caption', { class: 'sr' }, 'قايمة الطلاب'),
      h('thead', null, h('tr', null, ['الطالب', 'الفصل', 'الحضور', 'متوسط الدرجات', 'ولي الأمر', 'المتابعة'].map((t) => h('th', { scope: 'col' }, t)))), tbody), moreBox));
  if (sQuery && document.activeElement !== q && !document.querySelector('dialog[open]')) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}

function meter(p, low) {
  return h('span', { class: ['meter', low && 'low'] }, h('span', { class: 'meter-bar' }, h('span', { style: { inlineSize: `${clamp(p, 0, 100)}%` } })), h('span', { class: 'tnum' }, pctTxt(p)));
}

// add / edit dialog
const NAME_RE = /^[\p{L}\p{M}\s']+$/u;
function studentFields(s, defCls) {
  const T = today();
  const minB = iso(addDays(T, -Math.round(19 * 365.25))); const maxB = iso(addDays(T, -Math.round(9 * 365.25)));
  const t = db().term;
  const f = {
    name: field({ label: 'اسم الطالب بالكامل', name: 'name', value: s.name, required: true, wide: true, attrs: { maxlength: 60, autocomplete: 'off' }, hint: 'اسم الطالب واسم الأب والعيلة، بالحروف بس' }),
    gender: field({ label: 'النوع', name: 'gender', type: 'select', required: true, options: [['', 'اختار'], ['m', 'ولد'], ['f', 'بنت']], value: s.gender || '' }),
    birth: field({ label: 'تاريخ الميلاد', name: 'birth', type: 'date', value: s.birth, required: true, attrs: { min: minB, max: maxB } }),
    cls: field({ label: 'الفصل', name: 'cls', type: 'select', options: db().classes.map((c) => [c.id, c.name]), value: s.cls || defCls || db().classes[0].id, hint: s.id ? 'لو غيّرت الفصل، الطالب هياخد مقعد جديد، وحضوره ودرجاته اللي فاتت بيفضلوا في ملفه.' : null }),
  };
  if (!s.id) f.since = field({ label: 'أول يوم حضور', name: 'since', type: 'date', value: lastSchoolDay(), required: true, attrs: { min: t.start, max: asOf() }, hint: 'الطالب بيظهر في كشف الحضور من اليوم ده.' });
  Object.assign(f, {
    guardian: field({ label: 'اسم ولي الأمر', name: 'guardian', value: s.guardian, required: true, attrs: { maxlength: 60, autocomplete: 'off' } }),
    rel: field({ label: 'صلة القرابة', name: 'rel', type: 'select', options: REL, value: s.rel || 'الأب' }),
    phone: field({ label: 'موبايل ولي الأمر', name: 'phone', type: 'tel', value: s.phone ? fmtPhone(s.phone) : '', required: true, attrs: { inputmode: 'tel', placeholder: '01xxxxxxxxx', maxlength: 16, autocomplete: 'off' } }),
    notes: field({ label: 'ملاحظات عامة', name: 'notes', type: 'textarea', value: s.notes, wide: true, attrs: { maxlength: 300 }, hint: 'حساسية، ظرف صحي، أو أي حاجة المدرّسين لازم يعرفوها. سيبها فاضية لو مفيش.' }),
  });
  // errors clear as soon as the field is fixed
  for (const x of Object.values(f)) x.input.addEventListener(x.input.tagName === 'SELECT' ? 'change' : 'input', () => { if (x.classList.contains('has-err')) setError(x, ''); });
  return f;
}
const clean = (v, max) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, max);
function validateStudent(f, existing) {
  const name = clean(f.name.input.value, 60);
  const guardian = clean(f.guardian.input.value, 60);
  const phone = normPhone(f.phone.input.value);
  const birth = f.birth.input.value;
  const cls = f.cls.input.value;
  const gender = f.gender.input.value;
  const minB = f.birth.input.min; const maxB = f.birth.input.max;
  const words = (x) => x.split(' ').filter(Boolean).length;
  setError(f.name, !NAME_RE.test(name || 'x') ? 'الاسم بالحروف بس، من غير أرقام أو رموز' : name.length < 6 || words(name) < 3 ? 'اكتب الاسم التلاتي (اسم الطالب والأب والعيلة)' : '');
  setError(f.gender, gender === 'm' || gender === 'f' ? '' : 'اختار ولد ولا بنت');
  setError(f.guardian, !NAME_RE.test(guardian || 'x') ? 'الاسم بالحروف بس، من غير أرقام أو رموز' : guardian.length < 5 || words(guardian) < 2 ? 'اكتب اسم ولي الأمر (اسمين على الأقل)' : '');
  setError(f.phone, phone ? '' : 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015');
  setError(f.birth, isISO(birth) && birth >= minB && birth <= maxB ? '' : 'اختار تاريخ ميلاد مناسب لسن الإعدادي');
  let since = null;
  if (f.since) {
    since = f.since.input.value;
    setError(f.since, isISO(since) && since >= f.since.input.min && since <= f.since.input.max ? '' : `اختار يوم من ${fmtDate(f.since.input.min)} لـ ${fmtDate(f.since.input.max)}`);
  }
  if (!f.name.classList.contains('has-err') && db().students.some((x) => x.cls === cls && x.name === name && (!existing || x.id !== existing.id))) setError(f.name, 'فيه طالب بنفس الاسم في الفصل ده');
  const bad = Object.values(f).find((x) => x.classList.contains('has-err'));
  if (bad) { bad.input.focus(); return null; }
  return {
    name, guardian, phone, birth, since, cls: klass(cls) ? cls : db().classes[0].id, gender,
    rel: REL.includes(f.rel.input.value) ? f.rel.input.value : 'الأب',
    notes: String(f.notes.input.value || '').trim().slice(0, 300),
  };
}
// seats once used in a class stay taken, so a student who moved out and back never shares a number
const nextSeat = (cid, except) => Math.max(0, ...db().students.filter((s) => s.id !== except).flatMap((s) => s.hist.filter((e) => e.cls === cid).map((e) => e.seat))) + 1;
// A move starts on the last school day, unless the student was already marked in the old class that day.
function moveStudent(s, cls) {
  const lsd = lastSchoolDay();
  const oldRec = recOf(s.cls, lsd);
  let from = oldRec && stateIn(oldRec, s.id) ? stepSchoolDay(lsd, 1) : lsd;
  const seat = nextSeat(cls, s.id);
  const lastE = s.hist[s.hist.length - 1];
  if (from <= lastE.from) { lastE.cls = cls; lastE.seat = seat; from = lastE.from; } else s.hist.push({ cls, from, seat });
  // moving back on the same day undoes the move instead of adding a step
  if (s.hist.length > 1 && s.hist[s.hist.length - 2].cls === cls && s.hist[s.hist.length - 1].from === from) { s.hist.pop(); }
  const e = s.hist[s.hist.length - 1];
  s.cls = e.cls; s.seat = e.seat;
  return from;
}

function studentDialog(s, defCls) {
  const f = studentFields(s || {}, defCls);
  const formId = uid('sf');
  let dlg = null;
  const submit = (e) => {
    e.preventDefault();
    const v = validateStudent(f, s);
    if (!v) return;
    if (!s && db().students.length >= MAX_STUDENTS) { setError(f.name, 'النسخة التجريبية بتشيل لحد 600 طالب، احذف طالب الأول'); f.name.input.focus(); return; }
    const { since, ...data } = v;
    if (s) {
      const moved = data.cls !== s.cls;
      if (moved && s.hist.length >= 20) { setError(f.cls, 'الطالب ده اتنقل كتير في النسخة التجريبية، مينفعش يتنقل تاني'); f.cls.input.focus(); return; }
      const { cls, ...rest } = data;
      Object.assign(s, rest);
      const from = moved ? moveStudent(s, cls) : null;
      if (!persist()) { dlg.close('x'); return; }
      toast(moved ? `اتحفظ، و${shortName(s.name)} في ${klass(s.cls).name} من ${fmtDate(from, { day: true })}` : 'اتحفظت البيانات');
      dlg.close('ok');
      refocus('sf-edit');
    } else {
      const max = Math.max(2400, ...db().students.map((x) => Number(x.code.replace(/\D/g, '')) || 0));
      const seat = nextSeat(data.cls);
      const ns = { id: uid('s'), code: 'FJ-' + (max + 3), ...data, seat, since, hist: [{ cls: data.cls, from: since, seat }] };
      db().students.push(ns);
      if (!persist()) { dlg.close('x'); return; }
      dlg.close('ok');
      toast(`اتسجل ${shortName(ns.name)} في ${klass(ns.cls).name}`);
      router.go('student', ns.id);
    }
  };
  dlg = openDialog({
    title: s ? `تعديل بيانات ${shortName(s.name)}` : 'طالب جديد', size: 'lg',
    body: h('form', { id: formId, class: 'form cols', novalidate: true, onsubmit: submit }, ...Object.values(f)),
    actions: [{ label: 'رجوع', kind: 'ghost' }, { label: s ? 'احفظ' : 'احفظ وافتح الملف', kind: 'primary', icon: I.check, submit: true, form: formId, close: false }],
  });
}

// ------------------------------------------------------------------ student file
function viewStudent(id) {
  const s = stu(id);
  if (!s) return notFound();
  const c = klass(s.cls);
  const st = attStats(s);
  const fu = followUp(s, st);
  const avg = avgOf(s);
  const notes = db().notes.filter((n) => n.sid === s.id).sort((a, b) => b.date.localeCompare(a.date));
  const moves = s.hist.slice(1).map((e, i) => `اتنقل من ${klass(s.hist[i].cls).name} لـ ${klass(e.cls).name} يوم ${fmtDate(e.from, { day: true })}`);

  const head = h('section', { class: 'card sfile-head' },
    h('span', { class: 'avatar av-lg' }, initial(s.name)),
    h('div', { class: 'grow' },
      h('span', { class: 'kicker' }, h('span', { class: 'num' }, s.code), ` · ${c.name} · مقعد ${num(s.seat)}`),
      h('h1', null, s.name),
      h('p', { class: 'facts' },
        h('span', null, 'السن: ', h('b', null, `${num(ageYears(s.birth))} سنة`)),
        h('span', null, 'النوع: ', h('b', null, g(s, 'ولد', 'بنت'))),
        h('span', null, 'الميلاد: ', h('b', null, fmtDate(s.birth, { year: true }))),
        h('span', null, 'رائد الفصل: ', h('b', null, c.teacher))),
      moves.length ? h('p', { class: 'moves' }, icon(I.next, 'ic-sm'), h('span', null, g(s, moves.join('، '), moves.join('، ').replace(/اتنقل /g, 'اتنقلت ')))) : null,
      fu.length ? h('div', { class: 'alert', role: 'note' }, icon(I.alert), h('span', null, h('b', null, g(s, 'محتاج متابعة: ', 'محتاجة متابعة: ')), fu.map((x) => x.text).join('، '))) : null),
    h('div', { class: 'head-acts' },
      h('a', { class: 'btn btn-primary', href: `#/report/${s.id}`, dataset: { fk: 'sf-report' } }, icon(I.print), 'الشهادة الشهرية'),
      h('button', { class: 'btn', type: 'button', dataset: { fk: 'sf-edit' }, onclick: () => studentDialog(s) }, icon(I.edit), 'تعديل'),
      h('button', { class: 'btn btn-ghost danger-text', type: 'button', dataset: { fk: 'sf-del' }, onclick: () => deleteStudent(s) }, icon(I.trash), 'حذف')));

  // grades per subject
  let anyGrade = false;
  const gradeList = h('ul', { class: 'subj-list' }, SUBJECTS.map(([k, l]) => {
    const r = subjResult(s, k);
    if (r.pct !== null) anyGrade = true;
    return h('li', { class: OUT.has(k) ? 'subj-out' : null },
      h('span', { class: 'subj-n' }, l, OUT.has(k) ? h('small', null, 'خارج المجموع') : null),
      h('span', { class: 'subj-bar', role: 'img', 'aria-label': r.pct !== null ? `${l}: ${pctTxt(r.pct)}` : `${l}: لسه مفيش درجات` }, r.pct !== null ? h('span', { class: 'tone-' + rating(r.pct)[1], style: { inlineSize: `${clamp(r.pct, 0, 100)}%` } }) : null),
      h('span', { class: 'subj-v' }, r.pct !== null ? h('span', null, h('b', { class: 'tnum' }, pctTxt(r.pct)), h('small', { class: 'muted' }, ` ${fmtG(r.tot)} من ${r.max}`)) : h('span', { class: 'muted' }, 'لسه'),
        r.miss ? h('small', { class: 'miss-t' }, missTxt(r.miss)) : null),
      r.pct !== null ? ratingBadge(r.pct) : h('span'));
  }));
  const missAll = missingOf(s);

  // the last 30 school days as a strip
  const recent = schoolDays(db().term.start, asOf()).slice(-30);
  let anyPre = false;
  const strip = h('ol', { class: 'strip', 'aria-label': 'الحضور في آخر 30 يوم دراسي' }, recent.map((d) => {
    const v = dayState(s, d);
    if (v === 'pre') anyPre = true;
    const label = v === 'pre' ? 'قبل التسجيل' : v ? ATT[v][0] : 'الحضور ماتخدش';
    return h('li', { class: ['day', v === 'pre' ? 'd-pre' : v ? 'd-' + v : 'd-none'], title: `${fmtDate(d, { day: true })}: ${label}` },
      h('span', { 'aria-hidden': 'true' }, num(toDate(d).getDate())), h('span', { class: 'sr' }, `${fmtDate(d, { day: true })}: ${label}`));
  }));

  const noteIn = field({ label: 'ملاحظة جديدة', name: 'note', type: 'textarea', rows: 2, attrs: { maxlength: 300, placeholder: 'مثلا: اتحسن في الواجبات الأسبوع ده', dataset: { fk: 'note-in' } } });
  noteIn.input.addEventListener('input', () => { if (noteIn.classList.contains('has-err')) setError(noteIn, ''); });
  const noteForm = h('form', { class: 'note-form', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    const t = String(noteIn.input.value || '').trim().slice(0, 300);
    if (t.length < 3) { setError(noteIn, 'اكتب الملاحظة الأول (3 حروف على الأقل)'); noteIn.input.focus(); return; }
    if (db().notes.length >= MAX_NOTES) { setError(noteIn, 'النسخة التجريبية وصلت لأقصى عدد ملاحظات، امسح ملاحظة قديمة الأول'); noteIn.input.focus(); return; }
    db().notes.push({ id: uid('n'), sid: s.id, date: asOf(), by: db().user.name, text: t });
    pendingFocus = 'note-in';
    if (!persist()) return;
    toast('اتضافت الملاحظة');
  } }, noteIn, h('div', null, h('button', { class: 'btn btn-sm', type: 'submit', dataset: { fk: 'note-add' } }, icon(I.plus, 'ic-sm'), 'ضيف الملاحظة')));
  const noteList = notes.length ? h('ol', { class: 'notes' }, notes.map((n, i) => h('li', null,
    h('div', { class: 'note-top' }, h('span', { class: 'sub' }, `${fmtDate(n.date, { day: true, year: true })} · ${n.by}`),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': `امسح ملاحظة ${fmtDate(n.date)}`, dataset: { fk: 'note-del-' + i }, onclick: async () => {
        if (!(await confirmBox('مسح الملاحظة', 'الملاحظة دي هتتمسح من ملف الطالب.', { ok: 'امسح', danger: true }))) return;
        db().notes = db().notes.filter((x) => x.id !== n.id);
        if (!persist()) return;
        toast('اتمسحت الملاحظة');
        refocus('note-del-' + i, 'note-del-' + (i - 1), 'note-in');
      } }, icon(I.trash, 'ic-sm'))),
    h('p', null, n.text)))) : h('p', { class: 'muted pad' }, 'مفيش ملاحظات لسه.');

  const rateBox = st.rate === null
    ? h('div', { class: 'big-rate is-empty' }, h('b', null, 'مفيش أيام لسه'), h('span', { class: 'muted' }, 'النسبة بتظهر بعد أول يوم حضور'))
    : h('div', { class: 'big-rate' }, h('b', { class: 'tnum' }, pctTxt(st.rate)), h('span', { class: 'muted' }, 'نسبة الحضور'));
  const secGrades = h('section', { class: 'card sf-grades', 'aria-labelledby': 'sg-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'sg-h' }, 'الدرجات في المواد'), avg !== null ? h('span', { class: 'muted' }, 'المتوسط ', h('span', { class: 'tnum' }, pctTxt(avg))) : null),
    gradeList,
    anyGrade || missAll ? h('p', { class: 'sub pad-x subj-note' }, 'النسبة من التقييمات اللي اتعملت لحد دلوقتي. المتوسط من غير المواد اللي خارج المجموع',
      missAll ? '، والدرجة الناقصة مش داخلة فيه لحد ما تتكتب.' : '.') : h('p', { class: 'sub pad-x subj-note' }, 'لسه مفيش تقييمات اتعملت من وقت ما الطالب اتسجل.'));
  const secNotes = h('section', { class: 'card sf-notes', 'aria-labelledby': 'sn-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'sn-h' }, 'ملاحظات المدرّسين'), h('span', { class: 'muted' }, notes.length ? cnt(notes.length, N_NOTE, 'واحدة') : 'لسه مفيش')),
    h('div', { class: 'card-pad' }, noteForm), noteList);
  const secAtt = h('section', { class: 'card sf-att', 'aria-labelledby': 'sa-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'sa-h' }, 'الحضور'), h('span', { class: 'muted' }, `من ${fmtDate(maxDate(s.since, db().term.start))}`)),
    h('div', { class: 'card-pad att-sum' }, rateBox,
      h('ul', { class: 'att-nums' },
        h('li', null, h('b', { class: 'tnum' }, num(st.p)), ' حاضر'), h('li', null, h('b', { class: 'tnum' }, num(st.l)), ' متأخر'), h('li', null, h('b', { class: 'tnum' }, num(st.a)), ' غايب'))),
    h('div', { class: 'pad-x' }, h('h3', { class: 'mini-h' }, 'آخر 30 يوم دراسي'), strip,
      h('p', { class: 'strip-key' }, h('span', { class: 'k k-p' }, 'حاضر'), h('span', { class: 'k k-l' }, 'متأخر'), h('span', { class: 'k k-a' }, 'غايب'), h('span', { class: 'k k-none' }, 'ماتخدش'), anyPre ? h('span', { class: 'k k-pre' }, 'قبل التسجيل') : null)));
  const secGuard = h('section', { class: 'card sf-guard', 'aria-labelledby': 'sp-h' },
    h('div', { class: 'card-head' }, h('h2', { id: 'sp-h' }, 'ولي الأمر')),
    h('div', { class: 'card-pad guard' },
      h('p', null, h('b', null, s.guardian), h('span', { class: 'muted' }, ` (${s.rel})`)),
      h('p', { class: 'guard-phone' }, icon(I.phone, 'ic-sm'), h('span', { class: 'num' }, fmtPhone(s.phone)),
        h('button', { class: 'btn btn-sm', type: 'button', dataset: { fk: 'sf-copy' }, onclick: async () => { const ok = await copyText(s.phone); toast(ok ? 'اتنسخ الرقم' : 'المتصفح مش سامح بالنسخ', ok ? 'ok' : 'warn'); } }, icon(I.copy, 'ic-sm'), 'انسخ الرقم')),
      h('div', { class: 'gen-notes' }, h('h3', { class: 'mini-h' }, 'ملاحظات عامة'), h('p', { class: s.notes ? '' : 'muted' }, s.notes || 'مفيش.'))));

  page('students', s.name,
    h('div', { class: 'toolbar no-print' }, h('a', { class: 'btn btn-ghost btn-sm', href: '#/students', dataset: { fk: 'sf-back' } }, icon(I.back, 'ic-sm'), 'كل الطلاب')),
    head,
    h('div', { class: 'grid g-side sf-grid' },
      h('div', { class: 'grid sf-col' }, secGrades, secNotes),
      h('div', { class: 'grid sf-col' }, secAtt, secGuard)));
}

async function deleteStudent(s) {
  if (!(await confirmBox(`حذف ${shortName(s.name)}`, 'هيتمسح ملف الطالب كله: الدرجات والملاحظات وسجل الحضور بتاعه. مينفعش ترجع فيها.', { ok: 'احذف الطالب', danger: true }))) return;
  const d = db();
  if (!d.students.includes(s)) return;
  d.students = d.students.filter((x) => x.id !== s.id);
  d.notes = d.notes.filter((n) => n.sid !== s.id);
  if (Object.hasOwn(d.grades, s.id)) delete d.grades[s.id];
  for (const r of Object.values(d.att)) { r.p = r.p.filter((x) => x !== s.id); r.a = r.a.filter((x) => x !== s.id); r.l = r.l.filter((x) => x !== s.id); }
  for (const m of drafts.values()) delete m[s.id];
  lastRoute = '';
  location.hash = '#/students';
  if (!persist()) return;
  toast(`اتحذف ملف ${shortName(s.name)}`);
}

// ------------------------------------------------------------------ monthly report card (printable)
function monthsOfTerm(from) {
  const t = db().term; const end = asOf();
  const first = minDate(maxDate(from || t.start, t.start), end);
  const out = []; const a = toDate(first); const b = toDate(end);
  let y = a.getFullYear(); let m = a.getMonth();
  while ((y < b.getFullYear() || (y === b.getFullYear() && m <= b.getMonth())) && out.length < 14) {
    out.push(`${y}-${String(m + 1).padStart(2, '0')}`);
    m++; if (m > 11) { m = 0; y++; }
  }
  return out;
}
// "13 من 15" held together on one line (no-break spaces), so narrow report columns never split a mark
const ofTxt = (v, max) => `${fmtG(v)}\u00a0من\u00a0${max}`;
const monthLabel = (ym) => `${monthName(Number(ym.slice(5)) - 1)} ${ym.slice(0, 4)}`;

function viewReport(id, ymParam) {
  const s = stu(id);
  if (!s) return notFound();
  const A = db().term.assess; const T = asOf();
  const months = monthsOfTerm(s.since);
  // by default the latest month that had a monthly assessment
  const withA = months.filter((m) => A.some((a) => a.date && a.date.slice(0, 7) === m && a.date <= T && a.date >= s.since));
  const def = withA.length ? withA[withA.length - 1] : months[months.length - 1];
  if (ymParam !== undefined && !months.includes(ymParam)) { location.replace(`#/report/${encodeURIComponent(s.id)}/${def}`); return; }
  const ym = ymParam || def;
  const sc = db().school; const t = db().term;
  const mStart = `${ym}-01`;
  const mEnd = iso(new Date(Number(ym.slice(0, 4)), Number(ym.slice(5)), 0));
  const until = minDate(mEnd, T);
  const c = klass(clsAt(s, until) || s.cls);
  const st = attStats(s, maxDate(mStart, t.start), until);
  const monthNotes = db().notes.filter((n) => n.sid === s.id && n.date >= mStart && n.date <= mEnd).sort((a, b) => a.date.localeCompare(b.date)).slice(-3);
  const avg = avgOf(s, until);
  const inMonth = A.map((a, i) => [a, i]).filter(([a]) => a.date && a.date >= mStart && a.date <= mEnd);

  const monthSel = h('select', { 'aria-label': 'اختار الشهر', class: 'month-sel', dataset: { fk: 'rep-month' } }, months.map((m) => h('option', { value: m, selected: m === ym }, monthLabel(m))));
  monthSel.addEventListener('change', () => router.go('report', s.id, monthSel.value));

  const rows = SUBJECTS.map(([k, l]) => {
    const row = gradeRow(s, k);
    const r = resultOf(row, until);
    const monthTxt = inMonth.map(([a, i]) => (typeof row[i] === 'number' ? ofTxt(row[i], a.max) : a.date > T ? `ميعاده ${fmtDate(a.date)}` : 'ناقص')).join('، ');
    return h('tr', { class: OUT.has(k) ? 'rep-out' : null },
      h('th', { scope: 'row' }, l, OUT.has(k) ? h('small', null, ' (خارج المجموع)') : null),
      inMonth.length ? h('td', { class: monthTxt.includes('ناقص') ? 'rep-miss' : null }, monthTxt) : null,
      h('td', null, r.pct !== null ? ofTxt(r.tot, r.max) : 'لسه', r.miss ? h('small', { class: 'miss-t' }, ` (${missTxt(r.miss)})`) : null),
      h('td', null, r.pct !== null ? h('span', { class: 'tnum' }, pctTxt(r.pct)) : ''),
      h('td', null, r.pct !== null ? rating(r.pct)[0] : 'لسه'));
  });
  const heads = ['المادة', inMonth.length ? `تقييم ${monthName(Number(ym.slice(5)) - 1)}` : null, 'المجموع لحد آخر الشهر', 'النسبة', 'التقدير'].filter(Boolean);

  page('students', 'الشهادة الشهرية',
    h('div', { class: 'toolbar no-print' },
      h('a', { class: 'btn btn-ghost btn-sm', href: `#/student/${s.id}`, dataset: { fk: 'rep-back' } }, icon(I.back, 'ic-sm'), 'ملف الطالب'),
      h('label', { class: 'inline-l' }, h('span', null, 'الشهر'), monthSel),
      h('button', { class: 'btn btn-primary btn-sm', type: 'button', dataset: { fk: 'rep-print' }, onclick: () => window.print() }, icon(I.print, 'ic-sm'), 'اطبع الشهادة')),
    h('article', { class: 'report', 'aria-label': 'الشهادة الشهرية' },
      h('header', { class: 'rep-head' },
        svg(SEAL, 'rep-seal'),
        h('div', { class: 'grow' }, h('p', { class: 'rep-school' }, sc.name), h('p', { class: 'muted' }, `${sc.stage} · ${sc.address}`)),
        h('div', { class: 'rep-title' }, h('h1', null, 'تقرير شهري'), h('p', null, monthLabel(ym)), h('p', { class: 'muted' }, `${t.name} · `, yearTxt(t.y)))),
      h('dl', { class: 'rep-fields' },
        h('div', null, h('dt', null, 'اسم الطالب'), h('dd', null, s.name)),
        h('div', null, h('dt', null, 'الفصل'), h('dd', null, c.name)),
        h('div', null, h('dt', null, 'الكود'), h('dd', null, h('span', { class: 'num' }, s.code))),
        h('div', null, h('dt', null, 'رائد الفصل'), h('dd', null, c.teacher))),
      h('h2', { class: 'rep-h' }, 'الدرجات'),
      inMonth.length ? null : h('p', { class: 'rep-lead muted' }, `مفيش تقييمات شهرية في ${monthLabel(ym)}، الجدول بيعرض المجموع لحد آخر الشهر.`),
      h('div', { class: 'rep-scroll' }, h('table', { class: 'rep-tbl' },
        h('thead', null, h('tr', null, heads.map((x) => h('th', { scope: 'col' }, x)))),
        h('tbody', null, rows),
        h('tfoot', null, h('tr', null, h('th', { scope: 'row' }, 'المتوسط العام'), inMonth.length ? h('td') : null, h('td', null, h('small', { class: 'muted' }, 'من غير المواد اللي خارج المجموع')),
          h('td', null, avg === null ? '' : h('span', { class: 'tnum' }, pctTxt(avg))), h('td', null, avg === null ? 'لسه' : rating(avg)[0]))))),
      h('h2', { class: 'rep-h' }, 'الحضور في الشهر'),
      h('ul', { class: 'rep-att' },
        h('li', null, h('span', null, 'أيام دراسة'), h('b', { class: 'tnum' }, num(st.n))),
        h('li', null, h('span', null, 'حضر'), h('b', { class: 'tnum' }, num(st.p))),
        h('li', null, h('span', null, 'اتأخر'), h('b', { class: 'tnum' }, num(st.l))),
        h('li', null, h('span', null, 'غاب'), h('b', { class: 'tnum' }, num(st.a))),
        h('li', null, h('span', null, 'نسبة الحضور'), st.rate === null ? h('b', { class: 'rep-none' }, 'مفيش أيام') : h('b', { class: 'tnum' }, pctTxt(st.rate)))),
      h('h2', { class: 'rep-h' }, 'ملاحظات المدرّسين'),
      monthNotes.length ? h('ul', { class: 'rep-notes' }, monthNotes.map((n) => h('li', null, n.text, h('small', { class: 'muted' }, ` (${n.by})`)))) : h('p', { class: 'rep-notes muted' }, 'مفيش ملاحظات الشهر ده.'),
      h('div', { class: 'signs' }, ['رائد الفصل', 'مدير المدرسة', 'ولي الأمر'].map((x) => h('div', null, h('span', { class: 'sign-line' }), h('span', null, x)))),
      h('p', { class: 'rep-foot' }, 'نموذج تجريبي من نظام مدارس الفجر. كل الأسماء والدرجات وهمية.')));
}

// ------------------------------------------------------------------ classes overview
function viewClasses() {
  const ref = lastSchoolDay();
  const isToday = ref === today();
  const all = db().students;
  const info = new Map(all.map((s) => { const st = attStats(s); return [s.id, { st, avg: avgOf(s), fu: followUp(s, st) }]; }));
  let presentAll = 0; let countedAll = 0;
  const cards = db().classes.map((c) => {
    const list = roster(c.id);
    const day = ref ? roster(c.id, ref) : [];
    const r = ref ? recOf(c.id, ref) : null;
    const marks = day.map((s) => (r ? stateIn(r, s.id) : null));
    const present = marks.filter((m) => m === 'p' || m === 'l').length;
    const absent = marks.filter((m) => m === 'a').length;
    const open = marks.filter((m) => m === null).length;
    if (r) { presentAll += present; countedAll += present + absent; }
    const avgs = list.map((s) => info.get(s.id).avg).filter((x) => x !== null);
    const avg = avgs.length ? sum(avgs) / avgs.length : null;
    const fu = list.filter((s) => info.get(s.id).fu.length);
    const top = list.filter((s) => info.get(s.id).avg !== null).sort((a, b) => info.get(b.id).avg - info.get(a.id).avg)[0];
    const boys = list.filter((s) => s.gender === 'm').length;
    const girls = list.length - boys;
    return h('section', { class: 'card ccard', 'aria-labelledby': 'cc-' + c.id },
      h('div', { class: 'ccard-head' },
        h('div', { class: 'grow' }, h('h2', { id: 'cc-' + c.id }, c.name), h('span', { class: 'sub' }, `${c.teacher} · ${c.room}`)),
        h('span', { class: 'ctag' }, c.short)),
      h('div', { class: 'cmetrics' },
        h('div', null, h('span', { class: 'cm-l' }, 'الطلاب'), h('b', { class: 'tnum' }, num(list.length)), h('span', { class: 'sub' }, `${cnt(boys, N_BOY)} · ${cnt(girls, N_GIRL, 'واحدة')}`)),
        h('div', null, h('span', { class: 'cm-l' }, `حضور ${isToday ? 'النهارده' : 'آخر يوم'}`),
          r ? h('b', { class: 'tnum' }, `${num(present)} من ${num(day.length)}`) : h('b', { class: 'cm-pend' }, 'لسه ماتخدش'),
          r ? h('span', { class: 'sub' }, `${num(absent)} غايب`, open ? `، ${num(open)} من غير علامة` : '') : h('a', { class: 'sub-link', href: `#/attendance/${c.id}/${ref}` }, 'خده دلوقتي')),
        h('div', null, h('span', { class: 'cm-l' }, 'متوسط الدرجات'), h('b', { class: 'tnum' }, avg === null ? 'لسه' : pctTxt(avg)), avg === null ? null : ratingBadge(avg))),
      top ? h('p', { class: 'honor' }, icon(I.star, 'ic-sm'), h('span', null, `${g(top, 'الأول', 'الأولى')} على الفصل: `, h('a', { class: 'row-link', href: `#/student/${top.id}` }, shortName(top.name)), ' بمتوسط ', h('span', { class: 'tnum' }, pctTxt(info.get(top.id).avg)))) : null,
      h('div', { class: 'cfollow' },
        h('h3', { class: 'mini-h' }, 'محتاجين متابعة ', h('span', { class: 'tnum' }, `(${num(fu.length)})`)),
        fu.length ? h('ul', null, fu.slice(0, 4).map((s) => h('li', null, h('a', { class: 'row-link', href: `#/student/${s.id}` }, shortName(s.name)), h('span', { class: 'chips' }, info.get(s.id).fu.map(fuBadge)))))
          : h('p', { class: 'muted' }, 'مفيش حد محتاج متابعة دلوقتي.'),
        fu.length > 4 ? h('button', { class: 'linkish', type: 'button', onclick: () => { sCls = c.id; sFilter = 'follow'; sQuery = ''; sLimit = PAGE; router.go('students'); } }, `شوف ${fu.length <= 10 ? `الـ ${num(fu.length)}` : num(fu.length)} كلهم`) : null),
      h('div', { class: 'cacts' },
        h('a', { class: 'btn btn-primary btn-sm', href: `#/attendance/${c.id}/${ref}` }, icon(I.att, 'ic-sm'), 'الحضور'),
        h('a', { class: 'btn btn-sm', href: `#/grades/${c.id}/${grSub}` }, icon(I.grades, 'ic-sm'), 'الدرجات'),
        h('button', { class: 'btn btn-sm', type: 'button', onclick: () => { sCls = c.id; sFilter = 'all'; sQuery = ''; sLimit = PAGE; router.go('students'); } }, icon(I.users, 'ic-sm'), 'الطلاب')));
  });
  const avgs = all.map((s) => info.get(s.id).avg).filter((x) => x !== null);
  const fuAll = all.filter((s) => info.get(s.id).fu.length).length;
  const pendings = db().classes.filter((c) => ref && !recOf(c.id, ref)).length;
  const nC = db().classes.length;
  const t = db().term;
  let lead;
  if (termOver()) lead = `${t.name} خلص، والأرقام هنا لحد آخر يوم دراسي فيه (${fmtDate(ref, { day: true, year: true })}).`;
  else if (isToday) lead = pendings ? `فيه ${pendings === 1 ? 'فصل واحد لسه حضوره ماتخدش' : `${plural(pendings, N_CLS)} لسه حضورهم ماتخدش`} النهارده.` : 'حضور كل الفصول اتسجل النهارده.';
  else lead = `النهارده ${dayName(today())}، إجازة. الأرقام هنا من آخر يوم دراسي (${fmtDate(ref, { day: true })}).`;

  page('classes', 'الفصول',
    h('section', { class: 'card band' },
      h('div', null,
        h('span', { class: 'kicker' }, `${fmtDate(today(), { day: true, year: true })} · ${t.name} `, yearTxt(t.y)),
        h('h1', null, 'الفصول'),
        h('p', null, lead),
        h('div', { class: 'actions' }, h('a', { class: 'btn btn-primary', href: '#/attendance' }, icon(I.att), 'خد الحضور'), h('a', { class: 'btn', href: '#/students' }, icon(I.search), 'دوّر على طالب'))),
      svg(HERO, 'band-art')),
    h('div', { class: 'stats' },
      stat('عدد الطلاب', num(all.length), `في ${nC === 1 ? 'فصل واحد' : plural(nC, N_CLS)}`, I.users),
      stat(`الحضور ${isToday ? 'النهارده' : 'آخر يوم'}`, countedAll ? pctTxt((presentAll / countedAll) * 100) : 'لسه', countedAll ? `${num(presentAll)} من ${cnt(countedAll, N_STU)}` : 'ماتخدش', I.att),
      stat('متوسط الدرجات', avgs.length ? pctTxt(sum(avgs) / avgs.length) : 'لسه', 'مواد المجموع في كل الفصول', I.chart),
      stat('محتاجين متابعة', num(fuAll), 'حضور أو درجات', I.alert, 'warn')),
    h('div', { class: 'grid g2' }, cards));
}

function notFound(key = 'students') {
  page(key, 'مش موجود', h('section', { class: 'card' }, empty(EMPTY, 'الصفحة دي مش موجودة', 'ممكن يكون الطالب اتحذف أو البيانات اترجعت للأصل.', h('a', { class: 'btn btn-primary', href: '#/students' }, 'كل الطلاب'))));
}

// ------------------------------------------------------------------ start
const router = createRouter({
  attendance: viewAttendance, grades: viewGrades, students: viewStudents, student: viewStudent,
  report: viewReport, classes: viewClasses,
}, 'attendance');
buildShell();
let lastData = store.data;
store.onChange(() => {
  if (store.data !== lastData) { // reset, or another tab saved: rebuild everything and keep focus near where it was
    const inBanner = !!(document.activeElement && document.activeElement.closest && document.activeElement.closest('.demo'));
    lastData = store.data; drafts.clear(); dayCache.clear(); buildShell();
    if (!quiet) router.refresh();
    if (inBanner || document.activeElement === document.body) {
      setTimeout(() => {
        if (document.querySelector('dialog[open]')) return;
        const b = document.querySelector('.demo button');
        if (inBanner && b) b.focus(); else content.focus({ preventScroll: true });
      });
    }
    return;
  }
  if (!quiet) router.refresh();
});
router.start();
