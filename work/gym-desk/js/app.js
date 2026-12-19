import {
  $, h, mount, clear, svg, icon, num, money, fmtDate, fmtTime, toDate, iso, addDays, today, daysBetween, dayName,
  latinDigits, normPhone, fmtPhone, fold, matches, uid, clamp, sum, initials, rng, createStore, createRouter, toast,
  openDialog, confirmBox, field, setError, badge, empty, seg, demoBanner, debounce, copyText, plural,
} from './core.js';
import { MARK, DESK, EMPTY, LOST, WATCH, I } from './art.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

// ------------------------------------------------------------------ constants
// All names, phone numbers and records are invented for the demo.
const STORE_KEY = 'sakhr-gym-demo';
const VERSION = 2;
const GYM = { name: 'نادي صَخر للياقة', short: 'صَخر', open: 6, close: 24, ladiesFrom: 10, ladiesTo: 14 };
const TWO_HOURS = 2 * 60 * 60 * 1000;
const ID_RE = /^m[a-z0-9]{1,40}$/;
const MAX_PAY = 100000;

const PLAN_SEED = [
  { id: 'm1', kind: 'gym', name: 'اشتراك شهري', short: 'شهري', days: 30, price: 650 },
  { id: 'm3', kind: 'gym', name: 'اشتراك 3 شهور', short: '3 شهور', days: 90, price: 1750 },
  { id: 'm6', kind: 'gym', name: 'اشتراك 6 شهور', short: '6 شهور', days: 180, price: 3200 },
  { id: 'y1', kind: 'gym', name: 'اشتراك سنوي', short: 'سنوي', days: 365, price: 5800 },
  { id: 'pt8', kind: 'pt', name: 'تدريب شخصي 8 حصص', short: '8 حصص', days: 30, sessions: 8, price: 2400 },
  { id: 'pt12', kind: 'pt', name: 'تدريب شخصي 12 حصة', short: '12 حصة', days: 45, sessions: 12, price: 3300 },
];
const COACHES = [
  { id: 'c1', name: 'كابتن عمرو حلمي', spec: 'كروس فيت وسيركت', gender: 'm' },
  { id: 'c2', name: 'كابتن ياسمين رشدي', spec: 'زومبا ويوجا', gender: 'f' },
  { id: 'c3', name: 'كابتن محمود سعفان', spec: 'كيك بوكسينج', gender: 'm' },
  { id: 'c4', name: 'كابتن شيماء نبيل', spec: 'كارديو ويوجا', gender: 'f' },
  { id: 'c5', name: 'كابتن مينا ثروت', spec: 'سبينينج وكارديو', gender: 'm' },
];
const CLASS_TYPES = new Map(Object.entries({
  cardio: 'كارديو', cross: 'كروس فيت', zumba: 'زومبا', yoga: 'يوجا', kick: 'كيك بوكسينج', spin: 'سبينينج', hiit: 'سيركت HIIT',
}));
const typeName = (t) => CLASS_TYPES.get(t) || '';
// day: 0 = Saturday ... 6 = Friday (the Egyptian week starts on Saturday)
const CLASS_SEED = [
  ['k1', 'cardio', 'c4', 0, '08:00', 45, 20, 0, 'الاستوديو'], ['k2', 'zumba', 'c2', 0, '11:00', 60, 18, 1, 'الاستوديو'],
  ['k3', 'kick', 'c3', 0, '18:00', 60, 16, 0, 'الاستوديو'], ['k4', 'cross', 'c1', 0, '20:30', 60, 14, 0, 'ساحة الكروس'],
  ['k5', 'spin', 'c5', 1, '07:30', 45, 12, 0, 'ركن العجل'], ['k6', 'yoga', 'c4', 1, '12:00', 60, 12, 1, 'الاستوديو'],
  ['k7', 'spin', 'c5', 1, '18:00', 45, 12, 0, 'ركن العجل'], ['k8', 'cross', 'c1', 1, '19:00', 60, 14, 0, 'ساحة الكروس'],
  ['k9', 'cardio', 'c4', 2, '08:00', 45, 20, 0, 'الاستوديو'], ['k10', 'zumba', 'c2', 2, '11:00', 60, 18, 1, 'الاستوديو'],
  ['k11', 'hiit', 'c1', 2, '19:30', 45, 16, 0, 'ساحة الكروس'], ['k12', 'kick', 'c3', 2, '20:30', 60, 16, 0, 'الاستوديو'],
  ['k13', 'hiit', 'c1', 3, '07:00', 45, 16, 0, 'ساحة الكروس'], ['k14', 'yoga', 'c2', 3, '12:00', 60, 12, 1, 'الاستوديو'],
  ['k15', 'cross', 'c1', 3, '19:00', 60, 14, 0, 'ساحة الكروس'], ['k16', 'cardio', 'c4', 4, '08:00', 45, 20, 0, 'الاستوديو'],
  ['k17', 'zumba', 'c2', 4, '11:00', 60, 18, 1, 'الاستوديو'], ['k18', 'kick', 'c3', 4, '20:00', 60, 16, 0, 'الاستوديو'],
  ['k19', 'spin', 'c5', 5, '08:00', 45, 12, 0, 'ركن العجل'], ['k20', 'hiit', 'c1', 5, '18:30', 45, 16, 0, 'ساحة الكروس'],
  ['k21', 'cross', 'c1', 5, '20:00', 60, 14, 0, 'ساحة الكروس'], ['k22', 'yoga', 'c4', 6, '17:00', 60, 14, 0, 'الاستوديو'],
  ['k23', 'kick', 'c3', 6, '19:00', 60, 16, 0, 'الاستوديو'],
].map(([id, type, coach, day, time, dur, cap, ladies, room]) => ({ id, type, coach, day, time, dur, cap, ladies: !!ladies, room }));

const METHODS = ['كاش', 'فيزا', 'إنستاباي', 'فودافون كاش'];
// Two separate name pools so a member's first, father's and family names always belong together.
const NAMES = {
  mu: {
    m: ['محمد', 'أحمد', 'محمود', 'عمرو', 'كريم', 'يوسف', 'مصطفى', 'حسام', 'طارق', 'شريف', 'زياد', 'عمر', 'إسلام', 'خالد', 'هشام', 'وليد', 'أدهم', 'مازن', 'سيف', 'علي', 'حازم', 'أنس', 'حمزة', 'معاذ', 'عبد الرحمن', 'رامي'],
    f: ['مريم', 'نورهان', 'سارة', 'هبة', 'ياسمين', 'دينا', 'منة', 'رنا', 'آية', 'ملك', 'فرح', 'ندى', 'سلمى', 'بسمة', 'روان', 'جيهان', 'هاجر', 'شهد', 'خلود', 'أسماء'],
    father: ['محمد', 'أحمد', 'سمير', 'عادل', 'نبيل', 'جمال', 'مجدي', 'عاطف', 'حمدي', 'إبراهيم', 'سامي', 'حسن', 'مصطفى', 'عبد الله', 'سيد', 'صلاح'],
    family: ['الشناوي', 'عبد العزيز', 'منصور', 'الجندي', 'البنا', 'عطية', 'الشريف', 'النجار', 'رمضان', 'العدوي', 'الفقي', 'حسانين', 'عبد الحميد', 'السيد', 'الدسوقي', 'سالم', 'شلبي'],
  },
  ch: {
    m: ['مينا', 'بيتر', 'كيرلس', 'أبانوب', 'مارك', 'جورج', 'فادي', 'بيشوي', 'مايكل', 'ريمون', 'جون', 'شادي'],
    f: ['مارينا', 'كارين', 'إيرين', 'ماريان', 'ميرنا', 'نانسي', 'فيرونيا', 'دميانة', 'ساندرا', 'مونيكا'],
    father: ['سمير', 'عادل', 'نبيل', 'رأفت', 'فوزي', 'ناجي', 'فايز', 'مجدي', 'صبري', 'وجيه', 'ماهر', 'نصحي', 'رفعت', 'جرجس', 'عزيز'],
    family: ['حنا', 'جرجس', 'رزق', 'لبيب', 'زكي', 'فهمي', 'بطرس', 'عبد الملاك', 'عبد المسيح', 'ميخائيل', 'غالي', 'وهبة', 'صليب', 'إسكندر', 'تادرس'],
  },
};
const DAY_SHORT = ['سبت', 'أحد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة'];
const DAY_LONG = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
const HOUR_WEIGHT = { 6: 3, 7: 5, 8: 6, 9: 4, 10: 3, 11: 3, 12: 2, 13: 2, 14: 2, 15: 2, 16: 4, 17: 6, 18: 9, 19: 10, 20: 10, 21: 8, 22: 5, 23: 2 };

// Counted nouns (Arabic number agreement goes through plural() from core).
const W = {
  day: ['يوم', 'يومين', 'أيام'], member: ['عضو', 'عضوين', 'أعضاء'], ses: ['حصة', 'حصتين', 'حصص'], time: ['مرة', 'مرتين', 'مرات'],
  seat: ['مكان', 'مكانين', 'أماكن'], op: ['عملية', 'عمليتين', 'عمليات'], min: ['دقيقة', 'دقيقتين', 'دقايق'], visit: ['زيارة', 'زيارتين', 'زيارات'],
  sub: ['اشتراك', 'اشتراكين', 'اشتراكات'], booking: ['حجز', 'حجزين', 'حجوزات'], coach: ['كابتن', 'كابتنين', 'كباتن'],
};
const ONE = { day: 'يوم واحد', member: 'عضو واحد', ses: 'حصة واحدة', time: 'مرة واحدة', seat: 'مكان واحد', op: 'عملية واحدة', visit: 'زيارة واحدة', sub: 'اشتراك واحد', booking: 'حجز واحد' };
// pl(5, 'day') -> '5 أيام', pl(2, 'day') -> 'يومين', pl(1, 'day') -> 'يوم'. cnt() is for a count that stands alone: 1 -> 'يوم واحد'.
const pl = (n, w, zero) => plural(n, W[w], zero);
const cnt = (n, w, zero) => (Math.round(n) === 1 && ONE[w] ? ONE[w] : plural(n, W[w], zero));

const dayIdx = (d) => (toDate(d).getDay() + 1) % 7; // Saturday = 0
const satOf = (d) => iso(addDays(toDate(d), -dayIdx(d)));
const hhmm = (t) => { const d = new Date(t); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const at = (date, time) => { const [H, M] = time.split(':').map(Number); const d = toDate(date); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), H, M).getTime(); };
const isLadiesTime = (d = new Date()) => { const hr = d.getHours(); return dayIdx(d) !== 6 && hr >= GYM.ladiesFrom && hr < GYM.ladiesTo; };
const isOpen = (d = new Date()) => d.getHours() >= GYM.open && d.getHours() < GYM.close;
const hourLabel = (x) => fmtTime(`${String(x).padStart(2, '0')}:00`).replace(':00', '');

// ------------------------------------------------------------------ seed
function seed() {
  const r = rng(1042);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const weighted = (obj) => { const entries = Object.entries(obj); let x = r() * sum(entries, (e) => e[1]); for (const [k, w] of entries) { x -= w; if (x <= 0) return Number(k); } return Number(entries[0][0]); };
  const T = today(); const now = Date.now();
  const plans = PLAN_SEED.map((p) => ({ ...p }));
  const P = new Map(plans.map((p) => [p.id, p]));
  const members = []; const subs = []; const pays = []; const checkins = [];
  const subsOf = new Map();
  const method = () => pick(['كاش', 'كاش', 'كاش', 'فيزا', 'إنستاباي', 'فودافون كاش']);

  const addSub = (mid, plan, start, o = {}) => {
    const s = { id: uid('s'), mid, plan: plan.id, start, end: iso(addDays(start, plan.days - 1)), price: plan.price, freeze: null };
    if (o.freeze) { s.freeze = o.freeze; s.end = iso(addDays(s.end, o.freeze.days)); }
    if (plan.kind === 'pt') { s.coach = o.coach; s.sess = []; }
    subs.push(s);
    if (!subsOf.has(mid)) subsOf.set(mid, []);
    subsOf.get(mid).push(s);
    const amount = o.paid === undefined ? plan.price : o.paid;
    const paidOn = o.paidOn && o.paidOn <= T ? o.paidOn : (start <= T ? start : T);
    if (amount > 0) pays.push({ id: uid('y'), mid, sid: s.id, date: paidOn, amount, method: method(), plan: plan.id });
    return s;
  };
  const frozenOn = (s, date) => s.freeze && s.freeze.days && s.freeze.from <= date && date < iso(addDays(s.freeze.from, s.freeze.days));
  const coveredOn = (mid, date) => (subsOf.get(mid) || []).some((s) => P.get(s.plan).kind === 'gym' && s.start <= date && date <= s.end && !frozenOn(s, date));

  // 126 members with a running subscription, 34 who stopped coming, 10 on a freeze.
  const kinds = shuffle([...Array(126).fill('active'), ...Array(34).fill('expired'), ...Array(10).fill('frozen')]);
  const choice = kinds.map((k) => { const x = r(); const p = x < 0.48 ? 'm1' : x < 0.78 ? 'm3' : x < 0.92 ? 'm6' : 'y1'; return k === 'frozen' && p === 'm1' ? 'm3' : p; });
  // Spread the start days evenly over each plan's length (stratified), so every month has a similar
  // number of renewals and the revenue chart looks like a real, steady gym.
  const groups = new Map();
  kinds.forEach((k, i) => { const key = `${k}|${choice[i]}`; if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); });
  const phase = new Array(kinds.length);
  for (const list of groups.values()) shuffle(list).forEach((i, j) => { phase[i] = (j + r()) / list.length; });

  const names = new Set(); const phones = new Set();
  const makeName = (female, i) => {
    for (let t = 0; t < 80; t++) {
      const pool = r() < 0.2 ? NAMES.ch : NAMES.mu;
      const first = pick(female ? pool.f : pool.m); const father = pick(pool.father);
      if (father === first) continue;
      const name = `${first} ${father} ${pick(pool.family)}`;
      if (!names.has(name)) { names.add(name); return name; }
    }
    const name = `${female ? 'سلمى' : 'كريم'} ${NAMES.mu.father[i % 16]} ${NAMES.mu.family[i % 17]} ${i}`;
    names.add(name); return name;
  };
  const makePhone = () => { let p; do p = '0100555' + String(1000 + Math.floor(r() * 9000)); while (phones.has(p)); phones.add(p); return p; };

  kinds.forEach((kind, i) => {
    const female = r() < 0.4;
    const m = {
      id: 'm' + (i + 1), code: 'S-' + (1001 + i * 2 + (r() < 0.5 ? 0 : 1)), name: makeName(female, i), phone: makePhone(),
      gender: female ? 'f' : 'm', birth: iso(addDays(T, -Math.floor((17 + r() * 38) * 365.25))), joined: T, notes: '',
    };
    members.push(m);
    const plan = P.get(choice[i]);
    let start;
    if (kind === 'active') {
      start = iso(addDays(T, -Math.floor(phase[i] * plan.days)));
      const owes = i % 29 === 7; // a few paid part of the price and still owe the rest
      const cur = addSub(m.id, plan, start, { paidOn: r() < 0.2 ? iso(addDays(start, -1 - Math.floor(r() * 3))) : null, paid: owes ? plan.price - (plan.id === 'm1' ? 250 : 500) : undefined });
      // some renewed a day or three ahead (a few of them today)
      const lead = daysBetween(T, cur.end) + 1; // days until the next one would start
      if (lead <= 3 && r() < 0.3) addSub(m.id, r() < 0.7 ? plan : P.get('m1'), iso(addDays(cur.end, 1)), { paidOn: iso(addDays(T, -Math.floor(r() * (4 - lead)))) });
    } else if (kind === 'frozen') {
      const from = iso(addDays(T, -Math.floor(r() * 8)));
      const fd = 10 + Math.floor(r() * 20);
      start = iso(addDays(from, -(10 + Math.floor(r() * (plan.days - 35)))));
      addSub(m.id, plan, start, { freeze: { from, days: fd } });
    } else {
      const end = iso(addDays(T, -(1 + Math.floor(Math.pow(phase[i], 1.5) * 240))));
      start = iso(addDays(end, -(plan.days - 1)));
      addSub(m.id, plan, start);
    }
    // earlier subscriptions back in time, so history, revenue and attendance look lived-in
    let first = start;
    const stop = iso(addDays(start, -Math.floor(r() * 600)));
    const floor = iso(addDays(T, -420));
    let prevEnd = iso(addDays(start, -1 - (r() < 0.25 ? 2 + Math.floor(r() * 18) : 0)));
    for (;;) {
      const pp = r() < 0.75 ? plan : P.get('m1');
      const ps = iso(addDays(prevEnd, -(pp.days - 1)));
      if (ps < stop || ps < floor) break;
      addSub(m.id, pp, ps, { paidOn: r() < 0.25 ? iso(addDays(ps, -1 - Math.floor(r() * 3))) : null });
      first = ps;
      prevEnd = iso(addDays(ps, -1 - (r() < 0.2 ? 3 + Math.floor(r() * 15) : 0)));
    }
    m.joined = first; // a member since the first subscription
    // personal training packs, one at a time, only while the gym subscription runs
    if (r() < 0.13) {
      const coachId = female ? pick(['c2', 'c4']) : pick(['c1', 'c3', 'c5']);
      let d = iso(addDays(first, Math.floor(r() * 20)));
      while (d <= T) {
        const pp = P.get(r() < 0.6 ? 'pt8' : 'pt12');
        if (!coveredOn(m.id, d) || r() > 0.75) { d = iso(addDays(d, 20 + Math.floor(r() * 30))); continue; }
        const s = addSub(m.id, pp, d, { coach: coachId });
        const done = s.end < T;
        const lastDay = done ? s.end : iso(addDays(T, -1));
        const span = Math.max(0, daysBetween(d, lastDay) + 1);
        const k = Math.min(span, done ? pp.sessions - (r() < 0.25 ? 1 + Math.floor(r() * 2) : 0) : Math.min(pp.sessions - 1, Math.floor(span / 3.4)));
        const days = new Set();
        for (let j = 0; j < k; j++) days.add(iso(addDays(d, Math.min(span - 1, Math.floor(((j + r() * 0.7) * span) / k)))));
        s.sess = [...days].sort();
        d = iso(addDays(s.end, 1 + Math.floor(r() * 25)));
      }
    }
  });

  // attendance for the last 9 weeks, following each member's habit and the subscription dates
  for (const m of members) {
    const freq = 1.6 + r() * 3.8;
    const femaleHours = { 7: 3, 8: 4, 10: 6, 11: 6, 12: 5, 13: 4, 17: 3, 18: 4, 19: 4, 20: 3 };
    const maleHours = { 6: 3, 7: 4, 8: 3, 9: 2, 16: 3, 17: 5, 18: 8, 19: 9, 20: 9, 21: 8, 22: 5, 23: 2 };
    const pref = weighted(m.gender === 'f' ? femaleHours : maleHours);
    for (let off = -63; off <= 0; off++) {
      const date = iso(addDays(T, off));
      if (!coveredOn(m.id, date) || r() > freq / 7) continue;
      let hr = r() < 0.75 ? pref + Math.round(r() * 2 - 1) : weighted(HOUR_WEIGHT);
      hr = clamp(hr, GYM.open, 23);
      if (m.gender === 'm' && hr >= GYM.ladiesFrom && hr < GYM.ladiesTo && dayIdx(date) !== 6) hr += 5;
      const t = at(date, `${String(hr).padStart(2, '0')}:${String(Math.floor(r() * 60)).padStart(2, '0')}`);
      if (t > now - 4 * 60000) continue;
      checkins.push({ mid: m.id, t });
    }
  }
  // today should look like a normal day at any hour: every hour that already passed gets at least its usual
  // share of visits (the current hour pro rata), so "in the gym now" follows the evening rush. Women only in ladies hours.
  const nowD = new Date(now); const nowH = nowD.getHours();
  if (nowH >= GYM.open && iso(now) === T) {
    const came = new Set(checkins.filter((c) => iso(c.t) === T).map((c) => c.mid));
    const pool = members.filter((m) => coveredOn(m.id, T) && !came.has(m.id));
    for (let hr = GYM.open; hr <= nowH && pool.length; hr++) {
      const from = at(T, `${String(hr).padStart(2, '0')}:00`);
      const to = Math.min(from + 3600000, now - 5 * 60000);
      if (to <= from) break;
      const share = (to - from) / 3600000;
      const have = checkins.filter((c) => c.t >= from && c.t < from + 3600000).length;
      let need = Math.round(HOUR_WEIGHT[hr] * 0.75 * share) - have;
      const ladies = isLadiesTime(new Date(from));
      for (let guard = 0; need > 0 && guard < 60; guard++) {
        const cand = ladies ? pool.filter((m) => m.gender === 'f') : pool;
        if (!cand.length) break;
        const m = cand[Math.floor(r() * cand.length)];
        pool.splice(pool.indexOf(m), 1);
        checkins.push({ mid: m.id, t: from + Math.floor(r() * (to - from)) }); need--;
      }
    }
  }
  checkins.sort((a, b) => a.t - b.t);

  // class bookings for this week and a few early ones for next week
  const classes = CLASS_SEED.map((c) => ({ ...c }));
  const bookings = [];
  const sat = satOf(T);
  for (let w = 0; w < 2; w++) {
    for (const c of classes) {
      const date = iso(addDays(sat, w * 7 + c.day));
      const past = at(date, c.time) < now;
      const fill = w === 1 ? r() * 0.3 : ['k8', 'k20'].includes(c.id) ? 1 : past ? 0.6 + r() * 0.4 : 0.3 + r() * 0.6;
      const pool = members.filter((m) => coveredOn(m.id, date) && (!c.ladies || m.gender === 'f'));
      if (!pool.length) continue;
      const n = Math.min(c.cap, Math.round(c.cap * fill));
      const picked = new Set();
      for (let k = 0; k < n * 3 && picked.size < n; k++) picked.add(pick(pool).id);
      for (const mid of picked) bookings.push({ id: uid('b'), cid: c.id, date, mid });
    }
  }

  return {
    seedDay: T, nextCode: Math.max(...members.map((m) => Number(m.code.slice(2)))) + 1,
    gym: { name: GYM.name, address: 'شارع طه حسين، بجوار مدرسة الفرير (عنوان وهمي)', phone: '0100 555 0000' },
    plans, coaches: COACHES.map((c) => ({ ...c })), classes, members, subs, pays, checkins, bookings, ui: { tips: true },
  };
}

// ------------------------------------------------------------------ store and guards
// Everything read from localStorage is untrusted: shapes, ids, references and number ranges are all checked,
// and anything off falls back to a fresh seed instead of crashing or hanging the page.
const isStr = (x, max = 600) => typeof x === 'string' && x.length <= max;
const isInt = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
const isDate = (x) => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && x >= '1900-01-01' && x <= '2200-12-31' && iso(x) === x;
const isTime = (x) => typeof x === 'string' && /^(0[6-9]|1\d|2[0-3]):[0-5]\d$/.test(x);
const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const SEED_PLAN = new Map(PLAN_SEED.map((p) => [p.id, p]));
const LIMITS = { members: 3000, subs: 30000, pays: 30000, checkins: 200000, bookings: 20000, classes: 200 };
function validData(d) {
  try {
    if (d.seedDay !== today() || !isInt(d.nextCode, 1000, 999999)) return false;
    for (const k of ['plans', 'coaches', 'classes', 'members', 'subs', 'pays', 'checkins', 'bookings']) if (!Array.isArray(d[k])) return false;
    for (const [k, max] of Object.entries(LIMITS)) if (d[k].length > max) return false;
    if (!isObj(d.gym) || !isStr(d.gym.name, 60) || !isObj(d.ui)) return false;
    const plans = new Map(); const coaches = new Set(); const classes = new Set(); const memberIds = new Set(); const codes = new Set(); const subIds = new Set();
    if (d.plans.length !== PLAN_SEED.length) return false;
    for (const p of d.plans) {
      if (!isObj(p) || !SEED_PLAN.has(p.id) || plans.has(p.id) || SEED_PLAN.get(p.id).kind !== p.kind || !isStr(p.name, 60) || !isStr(p.short, 30)) return false;
      if (!isInt(p.price, 1, MAX_PAY) || !isInt(p.days, 1, 400)) return false;
      if (p.kind === 'pt' && !isInt(p.sessions, 1, 50)) return false;
      plans.set(p.id, p);
    }
    for (const c of d.coaches) { if (!isObj(c) || !isStr(c.id, 8) || coaches.has(c.id) || !isStr(c.name, 60) || !isStr(c.spec, 60)) return false; coaches.add(c.id); }
    for (const c of d.classes) {
      if (!isObj(c) || !isStr(c.id, 8) || classes.has(c.id) || !CLASS_TYPES.has(c.type) || !coaches.has(c.coach) || !isInt(c.day, 0, 6) || !isTime(c.time)) return false;
      if (!isInt(c.dur, 15, 180) || !isInt(c.cap, 1, 60) || typeof c.ladies !== 'boolean' || !isStr(c.room, 40)) return false;
      classes.add(c.id);
    }
    let maxCode = 0;
    for (const m of d.members) {
      if (!isObj(m) || !isStr(m.id, 42) || !ID_RE.test(m.id) || memberIds.has(m.id) || !/^S-\d{4,6}$/.test(m.code) || codes.has(m.code)) return false;
      if (!isStr(m.name, 80) || !m.name.trim() || !/^01[0125]\d{8}$/.test(m.phone) || !['m', 'f'].includes(m.gender) || !isDate(m.birth) || !isDate(m.joined) || m.joined > today() || ageYears(m.birth) < 5 || ageYears(m.birth) > 110 || !isStr(m.notes, 600)) return false;
      if (m.archived !== undefined && typeof m.archived !== 'boolean') return false;
      memberIds.add(m.id); codes.add(m.code); maxCode = Math.max(maxCode, Number(m.code.slice(2)));
    }
    if (d.nextCode <= maxCode) return false;
    for (const s of d.subs) {
      if (!isObj(s) || !isStr(s.id, 20) || subIds.has(s.id) || !memberIds.has(s.mid) || !plans.has(s.plan)) return false;
      if (!isDate(s.start) || !isDate(s.end) || s.start > s.end || daysBetween(s.start, s.end) > 800 || !isInt(s.price, 0, MAX_PAY)) return false;
      if (s.freeze !== null && !(isObj(s.freeze) && isDate(s.freeze.from) && isInt(s.freeze.days, 0, 30))) return false;
      const p = plans.get(s.plan);
      if (p.kind === 'pt') {
        if (!coaches.has(s.coach) || !Array.isArray(s.sess) || s.sess.length > p.sessions || !s.sess.every(isDate) || new Set(s.sess).size !== s.sess.length) return false;
      } else if (s.sess !== undefined) return false;
      subIds.add(s.id);
    }
    return d.pays.every((p) => isObj(p) && isStr(p.id, 20) && memberIds.has(p.mid) && subIds.has(p.sid) && isDate(p.date) && isInt(p.amount, 1, MAX_PAY) && METHODS.includes(p.method) && plans.has(p.plan))
      && d.checkins.every((c) => isObj(c) && memberIds.has(c.mid) && isInt(c.t, 1, 4e12))
      && d.bookings.every((b) => isObj(b) && isStr(b.id, 20) && classes.has(b.cid) && isDate(b.date) && memberIds.has(b.mid));
  } catch (e) { return false; }
}
const store = createStore(STORE_KEY, VERSION, seed, validData);
const db = () => store.data;

// Derived indexes (Maps, so a crafted id such as "__proto__" can never reach Object.prototype), rebuilt after every change.
let cache = null;
store.onChange(() => { cache = null; });
// Save; false only when another open tab saved first (the core then reloads the data and says so).
// When the browser blocks storage the change still lives in memory, so it counts as done.
function commit() { cache = null; const ok = store.save(); return ok || !store.persistent; }
function idx() {
  if (cache) return cache;
  const D = db();
  const group = (list, key) => { const m = new Map(); for (const x of list) { const k = x[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };
  const plan = new Map(D.plans.map((p) => [p.id, p]));
  const member = new Map(D.members.map((m) => [m.id, m]));
  const coachM = new Map(D.coaches.map((c) => [c.id, c]));
  const cls = new Map(D.classes.map((c) => [c.id, c]));
  const subsBy = group(D.subs, 'mid'); const checksBy = group(D.checkins, 'mid'); const paysBy = group(D.pays, 'mid');
  for (const l of subsBy.values()) l.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  for (const l of checksBy.values()) l.sort((a, b) => a.t - b.t);
  const paidBySub = new Map();
  for (const p of D.pays) paidBySub.set(p.sid, (paidBySub.get(p.sid) || 0) + p.amount);
  cache = { plan, member, coach: coachM, cls, subsBy, checksBy, paysBy, paidBySub, state: new Map() };
  return cache;
}
const planOf = (id) => idx().plan.get(id) || db().plans[0];
// Member ids come from the URL too: only real ids of the form m + letters/digits are looked up.
const mem = (id) => (typeof id === 'string' && ID_RE.test(id) ? idx().member.get(id) || null : null);
const liveMem = (id) => { const m = mem(id); return m && !m.archived ? m : null; };
const liveMembers = () => db().members.filter((m) => !m.archived);
const coach = (id) => idx().coach.get(id) || null;
const coachName = (id) => (coach(id) || { name: 'كابتن' }).name;
const clsOf = (id) => idx().cls.get(id) || null;
const lastCheck = (mid) => { const l = idx().checksBy.get(mid); return l && l.length ? l[l.length - 1] : null; };
const paidFor = (s) => idx().paidBySub.get(s.id) || 0;
const dueOf = (s) => Math.max(0, s.price - paidFor(s));
const used = (s) => (Array.isArray(s.sess) ? s.sess.length : 0);

// Membership state: the gym subscription that covers today, the queued one, freeze, days left and money owed.
function freezeEnd(s) { return s.freeze ? iso(addDays(s.freeze.from, s.freeze.days)) : ''; }
function freezeDaysIn(s, a, b) { // frozen days of s between dates a and b (inclusive)
  if (!s.freeze || !s.freeze.days || a > b) return 0;
  const fa = s.freeze.from; const fb = iso(addDays(fa, s.freeze.days - 1));
  const lo = fa > a ? fa : a; const hi = fb < b ? fb : b;
  return lo > hi ? 0 : daysBetween(lo, hi) + 1;
}
const subLen = (s) => daysBetween(s.start, s.end) + 1 - (s.freeze ? s.freeze.days : 0); // training days, freeze not counted
function state(m) {
  const I_ = idx();
  const hit = I_.state.get(m.id);
  if (hit) return hit;
  const T = today();
  const all = I_.subsBy.get(m.id) || [];
  const gym = all.filter((s) => planOf(s.plan).kind === 'gym');
  const cur = gym.find((s) => s.start <= T && T <= s.end) || null;
  const next = gym.find((s) => s.start > T) || null;
  const last = gym.length ? gym.reduce((a, b) => (b.end > a.end ? b : a)) : null;
  // the oldest pack that still has sessions is used first
  const pt = all.find((s) => planOf(s.plan).kind === 'pt' && s.start <= T && T <= s.end && used(s) < planOf(s.plan).sessions) || null;
  let status; let daysLeft = 0; let left = 0; let len = 0;
  if (cur) {
    daysLeft = daysBetween(T, cur.end);
    left = daysLeft - freezeDaysIn(cur, iso(addDays(T, 1)), cur.end);
    len = subLen(cur);
    if (cur.freeze && cur.freeze.days > 0 && cur.freeze.from <= T && T < freezeEnd(cur)) status = 'frozen';
    else status = daysLeft < 7 && !next ? 'soon' : 'active';
  } else if (next) { status = 'upcoming'; len = subLen(next); } else status = 'expired';
  const due = sum(all, dueOf);
  const st = { status, cur, next, last, pt, daysLeft, left, len, all, due };
  I_.state.set(m.id, st);
  return st;
}
const STATUS = {
  active: ['ساري', 'ok'], soon: ['هينتهي قريب', 'warn'], expired: ['منتهي', 'bad'], frozen: ['متجمد', 'info'], upcoming: ['لسه مبدأش', 'neutral'],
};
const statusBadge = (s) => h('span', { class: `badge b-${STATUS[s][1]}` }, h('span', { class: 'dot' }), STATUS[s][0]);
const dueBadge = (n) => h('span', { class: 'badge b-due' }, icon(I.wallet, 'ic-xs'), `عليه ${money(n)}`);
const isValid = (s) => s === 'active' || s === 'soon';

function ageYears(birth) { const b = toDate(birth); const n = new Date(); let y = n.getFullYear() - b.getFullYear(); if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) y--; return y; }
const firstName = (m) => m.name.split(' ')[0];
function lastVisitText(mid) {
  const c = lastCheck(mid);
  if (!c) return 'لسه مجاش';
  const d = iso(c.t); const n = daysBetween(d, today());
  if (n === 0) return `النهارده ${fmtTime(hhmm(c.t))}`;
  if (n === 1) return `امبارح ${fmtTime(hhmm(c.t))}`;
  if (n < 11) return `من ${pl(n, 'day')}`;
  return fmtDate(d, { year: d.slice(0, 4) !== today().slice(0, 4) });
}
function leftText(st) {
  if (st.status === 'expired') { const n = st.last ? daysBetween(st.last.end, today()) : 0; return st.last ? (n === 1 ? 'خلص امبارح' : `خلص من ${pl(n, 'day')}`) : 'مفيش اشتراك'; }
  if (st.status === 'upcoming') return `يبدأ ${fmtDate(st.next.start)}`;
  if (st.status === 'frozen') return `${cnt(st.left, 'day')} بعد التجميد`;
  if (st.daysLeft === 0) return 'آخر يوم النهارده';
  return cnt(st.left, 'day');
}

// ------------------------------------------------------------------ shell
const NAV = [
  ['desk', 'الاستقبال', I.desk],
  ['members', 'الأعضاء', I.users],
  ['classes', 'جدول الحصص', I.watch],
  ['plans', 'الباقات والأسعار', I.plans],
  ['reports', 'التقارير', I.chart],
];
const TABS = [['desk', 'الاستقبال', I.desk], ['members', 'الأعضاء', I.users], ['classes', 'الحصص', I.watch], ['plans', 'الباقات', I.plans], ['reports', 'التقارير', I.chart]];

const app = $('#app');
const content = h('main', { id: 'main', class: 'content', tabindex: '-1' });
const titleEl = h('span', { class: 'top-title' });
const clockEl = h('span', { class: 'clock' });
const navLinks = {}; const tabLinks = {};
let soonBadge;

function brand() {
  return h('a', { class: 'brand', href: '#/desk' },
    h('span', { class: 'brand-mark' }, svg(MARK)),
    h('span', { class: 'brand-name' }, db().gym.name, h('span', { class: 'brand-sub' }, 'الاستقبال والاشتراكات')));
}
function tickClock() { const d = new Date(); clockEl.textContent = `${dayName(d)} ${fmtDate(d)} · ${fmtTime(hhmm(d.getTime()))}`; }

function buildShell() {
  soonBadge = h('span', { class: 'nav-n', hidden: true });
  const side = h('aside', { class: 'side', 'aria-label': 'القائمة' },
    brand(),
    h('nav', { 'aria-label': 'أقسام النظام' }, h('ul', { class: 'nav' }, NAV.map(([k, l, ic]) => {
      navLinks[k] = h('a', { href: '#/' + k }, icon(ic), l, k === 'members' ? soonBadge : null);
      return h('li', null, navLinks[k]);
    }))),
    h('div', { class: 'side-foot' },
      h('span', { class: 'side-hours' }, icon(I.clock, 'ic-sm'), `مفتوح من ${num(GYM.open)} ص لـ 12 بالليل`),
      h('span', null, 'دخلت باسم: موظف الاستقبال'), h('span', null, 'وردية المسا')));
  tickClock();
  const top = h('header', { class: 'topbar' }, brand(), titleEl, h('div', { class: 'top-tools' }, clockEl,
    h('button', { class: 'btn btn-primary btn-sm top-new', type: 'button', onclick: () => newMemberDialog() }, icon(I.userPlus, 'ic-sm'), 'عضو جديد')));
  const tabbar = h('nav', { class: 'tabbar', 'aria-label': 'أقسام النظام' }, TABS.map(([k, l, ic]) => (tabLinks[k] = h('a', { href: '#/' + k }, icon(ic), l))));
  mount(app, demoBanner(store), h('div', { class: 'shell' }, side, h('div', { class: 'main' }, top, content)), tabbar);
}

function setActive(key, title) {
  for (const [k, a] of [...Object.entries(navLinks), ...Object.entries(tabLinks)]) {
    if (k === key) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  document.body.dataset.route = key;
  titleEl.textContent = title;
  document.title = `${title} | ${db().gym.name} (نسخة تجريبية)`;
  const soon = liveMembers().filter((m) => state(m).status === 'soon').length;
  soonBadge.hidden = !soon; soonBadge.textContent = num(soon);
  soonBadge.setAttribute('aria-label', `${cnt(soon, 'sub')} هينتهي خلال أسبوع`);
  soonBadge.title = 'اشتراكات هتنتهي خلال أسبوع';
}

// ---- keeping keyboard focus across re-renders
// Controls that survive a redraw carry data-k ("area|id|action"). After a save or a dialog closes, the control
// with the same key gets focus back; if it is gone, another control of the same record ("area|id|"), then the
// fallbacks listed in data-kf on an ancestor, then the page heading. Focus never stays on <body>.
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
function focusFallback() { const h1 = content.querySelector('h1'); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); } else content.focus({ preventScroll: true }); }
// When a dialog closes and the control that opened it was redrawn meanwhile, send focus to its new copy.
document.addEventListener('close', (e) => {
  if (!(e.target instanceof HTMLDialogElement)) return;
  setTimeout(() => {
    if (document.querySelector('dialog[open]')) return;
    const ae = document.activeElement;
    if (!ae || ae === document.body || !document.contains(ae)) { if (!restoreFocus()) focusFallback(); }
  }, 0);
}, true);

let lastRoute = ''; let shownDay = today(); let shownOpen = isOpen();
function page(key, title, ...kids) {
  setActive(key, title);
  const y = window.scrollY;
  const route = location.hash;
  const same = route === lastRoute;
  const ae = document.activeElement;
  const hadFocus = same && content.contains(ae) && ae !== content;
  shownDay = today(); shownOpen = isOpen();
  mount(content, ...kids);
  if (!same) {
    lastRoute = route; focusMemo = null;
    window.scrollTo(0, 0);
    if (!document.querySelector('dialog[open]') && (document.activeElement === document.body || !content.contains(document.activeElement))) content.focus({ preventScroll: true });
  } else {
    window.scrollTo(0, y);
    if (hadFocus && !content.contains(document.activeElement) && !restoreFocus()) focusFallback();
  }
}
function pageHead(title, sub, actions, kicker) {
  return h('div', { class: 'phead' }, h('div', null, kicker ? h('span', { class: 'kicker' }, kicker) : null, h('h1', null, title), sub ? h('p', null, sub) : null), actions ? h('div', { class: 'actions' }, actions) : null);
}
function stat(l, v, s, ic, hot) { return h('div', { class: ['stat', hot && 'stat-hot'] }, h('div', { class: 'l' }, icon(ic, 'ic-sm'), l), h('div', { class: 'v' }, v), s ? h('div', { class: 's' }, s) : null); }
function avatar(m, cls) { return h('span', { class: ['avatar', cls, m.gender === 'f' && 'av-f'], 'aria-hidden': 'true' }, initials(m.name)); }
// Segmented control whose radios keep their focus across a redraw.
function kseg(name, options, value, onChange, label) {
  const box = seg(name, options, value, onChange, label);
  box.querySelectorAll('input').forEach((i) => { i.dataset.k = `seg|${name}|${i.value}`; });
  return box;
}
// Dialog with a form: Enter in any field runs the primary action (the footer button is the form's submit button).
function formDialog({ title, size, body, okLabel, okIcon, onOk, formClass = 'form cols', extra }) {
  const id = uid('fm');
  const form = h('form', { id, class: formClass, novalidate: true, onsubmit: (e) => e.preventDefault() }, body);
  return openDialog({ title, size, body: extra ? [form, extra] : form, actions: [{ label: 'رجوع', kind: 'ghost' }, { label: okLabel, kind: 'primary', icon: okIcon, submit: true, form: id, onClick: onOk }] });
}
// Number fields are text fields with a numeric keyboard, so Arabic-Indic digits (٠-٩) work too.
function numField(o) {
  return field({ ...o, type: 'text', dir: 'ltr', attrs: { inputmode: o.decimal ? 'decimal' : 'numeric', autocomplete: 'off', maxlength: o.maxlength || 7, ...(o.attrs || {}) } });
}
function readInt(fld, min, max, msg) {
  const raw = latinDigits(fld.input.value).replace(/[\s,٬]/g, '');
  const v = /^\d+$/.test(raw) ? Number(raw) : NaN;
  const ok = Number.isInteger(v) && v >= min && v <= max;
  setError(fld, ok ? '' : (raw === '' ? 'الخانة دي مطلوبة' : msg || `اكتب رقم من ${num(min)} لـ ${num(max)}`));
  return ok ? v : null;
}
// Status line inside a dialog (toasts would hide behind the modal layer).
function dlgStatus() { return h('p', { class: 'dlg-status', role: 'status', 'aria-live': 'polite' }); }
function say(el, msg, tone = 'ok') { el.textContent = msg; el.className = `dlg-status ds-${tone}`; }

// ------------------------------------------------------------------ check-in rules
function checkInBlock(m) {
  const st = state(m);
  if (st.status === 'expired') return { kind: 'expired', text: st.last ? `الاشتراك خلص ${fmtDate(st.last.end, { day: true })}. لازم يجدد قبل ما يدخل.` : 'مفيش اشتراك متسجل للعضو ده.' };
  if (st.status === 'frozen') return { kind: 'frozen', text: `الاشتراك متجمد لحد ${fmtDate(addDays(freezeEnd(st.cur), -1), { day: true })}. فك التجميد الأول لو هيتمرن النهارده.` };
  if (st.status === 'upcoming') return { kind: 'upcoming', text: `الاشتراك بيبدأ ${fmtDate(st.next.start, { day: true })}، لسه مبدأش.` };
  const c = lastCheck(m.id);
  const now = Date.now();
  if (c && now - c.t < TWO_HOURS && now >= c.t && iso(c.t) === today()) {
    const mins = Math.max(0, Math.round((now - c.t) / 60000));
    return { kind: 'recent', text: `اتسجّل دخوله الساعة ${fmtTime(hhmm(c.t))} (من ${mins < 1 ? 'أقل من دقيقة' : pl(mins, 'min')}). مينفعش يتسجل تاني قبل ما تعدي ساعتين.`, at: c };
  }
  if (!isOpen()) return { kind: 'closed', text: `الجيم مقفول دلوقتي. الدخول متاح من ${num(GYM.open)} الصبح لحد 12 بالليل.` };
  return null;
}
function doCheckIn(m) {
  const block = checkInBlock(m);
  if (block) { toast(block.text, 'warn'); return false; }
  db().checkins.push({ mid: m.id, t: Date.now() });
  if (!commit()) return false;
  toast(`اتسجّل دخول ${m.name}، أهلا يا ${firstName(m)}`);
  return true;
}
function undoCheckIn(m) {
  const c = lastCheck(m.id);
  if (!c || Date.now() - c.t > TWO_HOURS) return;
  const i = db().checkins.lastIndexOf(c);
  if (i >= 0) db().checkins.splice(i, 1);
  if (commit()) toast('اتلغى تسجيل الدخول ده');
}

// ------------------------------------------------------------------ lookup
function lookup(q) {
  const s = latinDigits(q).trim();
  if (!s) return [];
  const M = liveMembers();
  const out = [];
  const add = (m) => { if (m && !out.includes(m)) out.push(m); };
  const code = s.match(/^(?:[sS]|ص|س)?\s*-?\s*(\d{3,6})$/);
  if (code) M.filter((m) => m.code.slice(2) === code[1]).forEach(add);
  const digits = s.replace(/\D/g, '');
  if (/^[\d\s+\-()]+$/.test(s) && digits.length >= 4) {
    const full = normPhone(s);
    M.filter((m) => (full && m.phone === full) || m.phone.endsWith(digits)).forEach(add);
    M.filter((m) => m.code.slice(2).startsWith(digits)).forEach(add);
  } else if (!code) {
    const f = fold(s);
    M.filter((m) => fold(m.name).startsWith(f) || fold(m.name).split(' ').some((w) => w.startsWith(f))).forEach(add);
    M.filter((m) => matches(s, m.name, m.code)).forEach(add);
  }
  return out;
}

// ------------------------------------------------------------------ desk (check-in)
let deskQuery = ''; let deskSel = null; let deskFocus = true; let deskJust = null; let logAll = false;
const LOG_MAX = 12;
const finePointer = window.matchMedia('(pointer: fine)');

// Sample codes so a visitor can try each case right away (clear, typical members, nobody who owes money).
function deskSamples() {
  const all = liveMembers().map((m) => ({ m, st: state(m) })).filter((x) => !x.st.due && !x.st.next);
  const best = {
    active: all.filter((x) => x.st.status === 'active' && !x.st.pt).sort((a, b) => b.st.left - a.st.left || a.m.code.localeCompare(b.m.code))[0],
    soon: all.filter((x) => x.st.status === 'soon').sort((a, b) => a.st.daysLeft - b.st.daysLeft || a.m.code.localeCompare(b.m.code))[0],
    expired: all.filter((x) => x.st.status === 'expired' && x.st.last).sort((a, b) => b.st.last.end.localeCompare(a.st.last.end) || a.m.code.localeCompare(b.m.code))[0],
    frozen: all.filter((x) => x.st.status === 'frozen').sort((a, b) => a.m.code.localeCompare(b.m.code))[0],
  };
  return ['active', 'soon', 'expired', 'frozen'].filter((s) => best[s]).map((s) => [best[s].m, s]);
}

let deskParamSeen = ''; let lastPassId = '';
function viewDesk(pid) {
  if (pid && pid !== deskParamSeen) { deskParamSeen = pid; if (liveMem(pid)) { deskSel = pid; deskFocus = false; } }
  const T = today(); const now = Date.now();
  const sel = deskSel ? liveMem(deskSel) : null;
  if (deskSel && !sel) deskSel = null;
  const samples = deskSamples();
  const example = (samples.find(([, s]) => s === 'active') || samples[0] || [null])[0];

  const input = h('input', {
    type: 'search', id: 'scan', class: 'scan-in', value: deskQuery, autocomplete: 'off', spellcheck: 'false', maxlength: 40,
    placeholder: example ? `مثلا ${example.code}` : 'الكود أو الموبايل', 'aria-describedby': 'scan-hint', enterkeyhint: 'search', 'data-k': 'desk|scan',
  });
  const results = h('ul', { class: 'scan-results', 'aria-label': 'نتايج البحث', hidden: true });
  const drawResults = () => {
    if (!input.isConnected) return;
    deskQuery = input.value.slice(0, 40);
    const found = lookup(deskQuery);
    const show = deskQuery.trim() && !(found.length === 1 && sel && found[0] === sel);
    results.hidden = !show;
    if (!show) { clear(results); return; }
    mount(results, found.length ? found.slice(0, 6).map((m) => {
      const st = state(m);
      return h('li', null, h('button', { type: 'button', class: 'scan-hit', onclick: () => choose(m) },
        avatar(m, 'av-sm'),
        h('span', { class: 'grow' }, h('span', { class: 'hit-name ellip' }, m.name), h('span', { class: 'sub' }, h('span', { class: 'num' }, m.code), ' · ', planOf((st.cur || st.last || {}).plan || 'm1').short)),
        statusBadge(st.status)));
    }) : h('li', { class: 'scan-none' }, 'مفيش عضو بالبيانات دي. اتأكد من الكود أو جرّب آخر 4 أرقام من الموبايل.'));
  };
  const choose = (m) => { deskSel = m.id; deskQuery = ''; deskJust = null; deskFocus = false; viewDesk(); const btn = $('#pass-go'); if (btn && !btn.disabled) btn.focus(); else $('#pass-name a')?.focus(); };
  input.addEventListener('input', debounce(drawResults, 90));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const found = lookup(input.value);
      if (found.length === 1) choose(found[0]);
      else if (found.length > 1) { drawResults(); const first = results.querySelector('button'); if (first) first.focus(); }
      else { drawResults(); }
    } else if (e.key === 'ArrowDown') {
      const first = results.querySelector('button'); if (first) { e.preventDefault(); first.focus(); }
    } else if (e.key === 'Escape' && input.value) { input.value = ''; drawResults(); }
  });
  results.addEventListener('keydown', (e) => {
    const btns = [...results.querySelectorAll('button')]; const i = btns.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' && i < btns.length - 1) { e.preventDefault(); btns[i + 1].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? btns[i - 1] : input).focus(); }
  });

  const scan = h('section', { class: 'card scan', 'aria-labelledby': 'scan-h' },
    h('div', { class: 'scan-top' },
      h('h2', { id: 'scan-h' }, h('label', { for: 'scan' }, 'امسح كارت العضو أو اكتب الكود')),
      h('span', { class: 'sub', id: 'scan-hint' }, 'الكود أو الموبايل أو الاسم', h('span', { class: 'enter-hint' }, '، وبعدين Enter'))),
    h('div', { class: 'scan-row' },
      h('div', { class: 'scan-field' }, icon(I.desk, 'ic scan-ic'), input),
      h('button', { class: 'btn btn-primary btn-lg scan-btn', type: 'button', 'data-k': 'desk|find', onclick: () => { const f = lookup(input.value); if (f.length === 1) choose(f[0]); else { drawResults(); input.focus(); } } }, icon(I.search), 'دوّر')),
    results,
    samples.length ? h('div', { class: 'samples' }, h('span', { class: 'sub' }, 'جرّب:'), samples.map(([m, s]) => h('button', { type: 'button', class: 'chip', 'data-k': `desk|sample|${s}`, onclick: () => choose(m) }, h('span', { class: 'num' }, m.code), h('span', { class: `chip-dot t-${s}` }), STATUS[s][0]))) : null);

  if (!sel) lastPassId = '';
  const main = h('div', { class: 'desk-main' }, scan, sel ? passCard(sel) : deskEmpty());
  page('desk', 'الاستقبال',
    h('div', { class: 'phead desk-head' },
      h('div', null, h('span', { class: 'kicker' }, `${dayName(T)} ${fmtDate(T, { year: true })}`), h('h1', null, 'الاستقبال'),
        h('p', { class: 'ladies' }, icon(I.info, 'ic-sm'), `مواعيد السيدات: من ${num(GYM.ladiesFrom)} ص لـ ${num(GYM.ladiesTo - 12)} م كل يوم ما عدا الجمعة`,
          isLadiesTime() ? h('span', { class: 'badge b-acc' }, 'شغالة دلوقتي') : null))),
    h('div', { class: 'desk-grid' }, main, livePanel(now)));
  if (deskQuery) drawResults();
  if (deskFocus && finePointer.matches) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
}

function deskEmpty() {
  return h('section', { class: 'card desk-empty', 'aria-label': 'مفيش عضو مختار' },
    svg(DESK, 'desk-art'),
    h('div', { class: 'desk-empty-t' }, h('h2', null, 'جاهز للي داخل'), h('p', { class: 'muted' }, 'أول ما تمسح الكارت هيظهر كارت العضو هنا: الباقة، الأيام الباقية، وآخر مرة جه. لو الاشتراك منتهي النظام هيمنع الدخول ويطلب التجديد.')));
}

// The ring: training days left out of the plan length, drawn like a weight plate with notches.
function ring(st) {
  const s = document.createElementNS(SVG_NS, 'svg');
  s.setAttribute('viewBox', '0 0 140 140'); s.setAttribute('class', `ring ring-${st.status}`); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  const mk = (tag, attrs) => { const e = document.createElementNS(SVG_NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); s.appendChild(e); return e; };
  mk('circle', { cx: 70, cy: 70, r: 66, class: 'ring-rim' });
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    mk('line', { x1: 70 + Math.cos(a) * 61, y1: 70 + Math.sin(a) * 61, x2: 70 + Math.cos(a) * 64, y2: 70 + Math.sin(a) * 64, class: 'ring-tick' });
  }
  mk('circle', { cx: 70, cy: 70, r: 52, class: 'ring-track' });
  const C = 2 * Math.PI * 52;
  const frac = st.status === 'expired' ? 0 : st.status === 'upcoming' ? 1 : clamp((st.left + (st.status === 'frozen' ? 0 : 1)) / Math.max(1, st.len), 0, 1);
  const arc = mk('circle', { cx: 70, cy: 70, r: 52, class: 'ring-arc', 'stroke-dasharray': C.toFixed(2), transform: 'rotate(-90 70 70)' });
  arc.style.setProperty('--c', C.toFixed(2));
  arc.style.strokeDashoffset = (C * (1 - frac)).toFixed(2);
  if (frac <= 0) arc.style.opacity = '0';
  mk('circle', { cx: 70, cy: 70, r: 38, class: 'ring-hub' });
  return s;
}
const leftWord = (n) => (n >= 3 && n <= 10 ? 'أيام باقية' : 'يوم باقي');

function passCard(m) {
  const st = state(m);
  const block = checkInBlock(m);
  const p = st.cur ? planOf(st.cur.plan) : st.next ? planOf(st.next.plan) : st.last ? planOf(st.last.plan) : null;
  const visits30 = (idx().checksBy.get(m.id) || []).filter((c) => c.t > Date.now() - 30 * 86400000).length;
  const male = m.gender === 'm';
  let center; let ringLabel;
  if (st.status === 'expired') { center = [h('b', { class: 'ring-n ring-n-sm' }, 'منتهي'), h('span', null, 'لازم يجدد')]; ringLabel = 'الاشتراك منتهي'; }
  else if (st.status === 'upcoming') { center = [h('b', { class: 'ring-n ring-n-sm' }, fmtDate(st.next.start)), h('span', null, 'يبدأ')]; ringLabel = `الاشتراك يبدأ ${fmtDate(st.next.start)}`; }
  else if (st.status !== 'frozen' && st.daysLeft === 0) { center = [h('b', { class: 'ring-n ring-n-sm' }, 'آخر يوم'), h('span', { class: 'ring-of' }, `من ${pl(st.len, 'day')}`)]; ringLabel = `النهارده آخر يوم من ${pl(st.len, 'day')}`; }
  else {
    center = [h('b', { class: 'ring-n' }, num(st.left)), h('span', null, st.status === 'frozen' ? 'يوم بعد التجميد' : leftWord(st.left)), h('span', { class: 'ring-of' }, `من ${pl(st.len, 'day')}`)];
    ringLabel = `${st.status === 'frozen' ? 'بعد التجميد ' : ''}باقي ${cnt(st.left, 'day')} من ${pl(st.len, 'day')}`;
  }

  const alerts = [];
  if (deskJust && deskJust.mid === m.id && block && block.kind === 'recent') {
    alerts.push(h('div', { class: 'pass-ok', role: 'status' }, icon(I.check), h('span', null, h('b', null, `اتسجّل الدخول ${fmtTime(hhmm(block.at.t))}. `), `أهلا يا ${firstName(m)}، اكتب الكود اللي بعده في الخانة اللي فوق.`)));
  } else if (block) {
    alerts.push(h('div', { class: `pass-alert pa-${block.kind}`, role: 'note' }, icon(block.kind === 'frozen' ? I.snow : block.kind === 'recent' || block.kind === 'closed' ? I.clock : I.alert), h('span', null, block.text)));
  }
  if (st.due) alerts.push(h('div', { class: 'pass-alert pa-due', role: 'note' }, icon(I.wallet), h('span', null, h('b', null, `عليه ${money(st.due)} `), 'باقي من تمن الاشتراك. استلمهم منه وسجّلهم هنا.')));
  if (male && isLadiesTime() && !block) alerts.push(h('div', { class: 'pass-alert pa-ladies', role: 'note' }, icon(I.info), h('span', null, `دلوقتي مواعيد السيدات في الصالة الرئيسية. الرجالة يتمرنوا في صالة الحديد بس لحد ${num(GYM.ladiesTo - 12)} الضهر.`)));
  if (st.status === 'soon' && !block) alerts.push(h('div', { class: 'pass-alert pa-soon', role: 'note' }, icon(I.alert), h('span', null, st.daysLeft === 0 ? 'النهارده آخر يوم في الاشتراك. فكّره يجدد.' : `فاضل ${pl(st.daysLeft, 'day')} على نهاية الاشتراك. فكّره يجدد.`)));

  const K = 'pass|go';
  let primary;
  if (!block) primary = h('button', { id: 'pass-go', 'data-k': K, class: 'btn btn-primary btn-xl', type: 'button', onclick: () => { deskJust = { mid: m.id }; deskFocus = true; deskQuery = ''; if (!doCheckIn(m)) { deskJust = null; deskFocus = false; } } }, icon(I.enter, 'ic flip'), 'سجّل الدخول');
  else if (block.kind === 'expired') primary = h('button', { id: 'pass-go', 'data-k': K, class: 'btn btn-primary btn-xl', type: 'button', onclick: () => renewDialog(m) }, icon(I.renew), 'جدّد الاشتراك');
  else if (block.kind === 'frozen') primary = h('button', { id: 'pass-go', 'data-k': K, class: 'btn btn-xl', type: 'button', onclick: () => unfreeze(m) }, icon(I.snow), 'فك التجميد');
  else if (block.kind === 'recent') primary = h('button', { id: 'pass-go', class: 'btn btn-xl btn-done', type: 'button', disabled: true }, icon(I.check), 'اتسجّل دخوله');
  else if (block.kind === 'closed') primary = h('button', { id: 'pass-go', class: 'btn btn-xl', type: 'button', disabled: true }, icon(I.clock), 'الجيم مقفول دلوقتي');
  else primary = h('button', { id: 'pass-go', class: 'btn btn-xl', type: 'button', disabled: true }, icon(I.clock), 'لسه مبدأش');

  const ptLine = st.pt ? (() => { const pp = planOf(st.pt.plan); return h('div', { class: 'pass-pt' }, icon(I.bolt, 'ic-sm'), h('span', null, `تدريب شخصي مع ${coachName(st.pt.coach)}: `, h('b', null, `باقي ${num(pp.sessions - used(st.pt))} من ${pl(pp.sessions, 'ses')}`))); })() : null;
  const dueFact = st.due ? h('div', null, h('dt', null, 'عليه'), h('dd', { class: 'dd-due' }, h('span', { class: 'tnum' }, money(st.due)))) : null;

  const fresh = lastPassId !== m.id; lastPassId = m.id;
  return h('section', { class: ['card', 'pass', `pass-${st.status}`, fresh && 'pass-new'], 'aria-labelledby': 'pass-name', 'data-kf': 'pass|undo pass|more pass|open' },
    h('div', { class: 'pass-band' },
      avatar(m, 'av-lg'),
      h('div', { class: 'grow pass-id' },
        h('span', { class: 'pass-code num' }, m.code),
        h('h2', { id: 'pass-name' }, h('a', { href: `#/member/${m.id}`, class: 'pass-link' }, m.name)),
        h('span', { class: 'sub' }, p ? p.name : 'مفيش باقة', ' · ', `${num(ageYears(m.birth))} سنة`)),
      statusBadge(st.status),
      h('button', { class: 'icon-btn pass-x', type: 'button', 'aria-label': 'اقفل كارت العضو', onclick: () => { deskSel = null; deskJust = null; deskFocus = true; viewDesk(); if (!finePointer.matches) $('#scan')?.focus(); } }, icon(I.x))),
    h('div', { class: 'pass-body' },
      h('div', { class: 'ring-wrap', role: 'img', 'aria-label': ringLabel }, ring(st), h('div', { class: 'ring-c' }, center)),
      h('dl', { class: 'pass-facts' },
        h('div', null, h('dt', null, st.status === 'expired' ? 'خلص يوم' : st.status === 'upcoming' ? 'يبدأ يوم' : 'بيخلص يوم'), h('dd', null, st.cur ? fmtDate(st.cur.end, { day: true }) : st.status === 'upcoming' ? fmtDate(st.next.start, { day: true }) : st.last ? fmtDate(st.last.end, { day: true }) : 'مفيش')),
        h('div', null, h('dt', null, 'آخر زيارة'), h('dd', null, lastVisitText(m.id))),
        h('div', null, h('dt', null, 'زيارات آخر 30 يوم'), h('dd', null, h('span', { class: 'tnum' }, num(visits30)))),
        dueFact || h('div', null, h('dt', null, 'الموبايل'), h('dd', null, h('span', { class: 'num' }, fmtPhone(m.phone)))),
        st.next && st.status !== 'upcoming' ? h('div', { class: 'wide' }, h('dt', null, 'تجديد جاهز'), h('dd', null, `${planOf(st.next.plan).name} من ${fmtDate(st.next.start)}`)) : null)),
    ptLine,
    alerts.length ? h('div', { class: 'pass-alerts' }, alerts) : null,
    h('div', { class: 'pass-acts' }, primary,
      h('div', { class: 'pass-more' },
        block && block.kind === 'recent' ? h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'data-k': 'pass|undo', onclick: () => undoCheckIn(m) }, icon(I.undo, 'ic-sm'), 'الغي الدخول ده') : null,
        st.due ? h('button', { class: 'btn btn-sm', type: 'button', 'data-k': 'pass|due', onclick: () => collectDialog(m) }, icon(I.wallet, 'ic-sm'), 'استلم الباقي') : null,
        ['soon', 'expired'].includes(st.status) ? copyReminderBtn(m, 'btn-sm', 'pass|copy') : null,
        h('a', { class: 'btn btn-ghost btn-sm', href: `#/member/${m.id}`, 'data-k': 'pass|open' }, 'افتح الملف', icon(I.next, 'ic-sm')))));
}

function livePanel(now) {
  const T = today();
  const open = isOpen(new Date(now));
  const todays = db().checkins.filter((c) => iso(c.t) === T && c.t <= now && liveMem(c.mid)).sort((a, b) => b.t - a.t);
  // after closing nobody is inside, whatever the last two hours say
  const inGym = open ? db().checkins.filter((c) => now - c.t < TWO_HOURS && c.t <= now && iso(c.t) === T && liveMem(c.mid)).length : 0;
  const hr = new Date(now).getHours();
  const byHour = new Map();
  for (let i = GYM.open; i <= 23; i++) byHour.set(i, 0);
  todays.forEach((c) => { const x = new Date(c.t).getHours(); if (byHour.has(x)) byHour.set(x, byHour.get(x) + 1); });
  const peak = [...byHour].reduce((a, b) => (b[1] > a[1] ? b : a), [0, 0]);
  const maxH = Math.max(3, ...byHour.values());
  const strip = h('div', { class: 'hours', role: 'img', 'aria-label': `الدخول النهارده بالساعة: ${[...byHour].filter(([, v]) => v).map(([k, v]) => `${hourLabel(k)} ${num(v)}`).join('، ') || 'لسه مفيش'}` },
    [...byHour].map(([k, v]) => {
      const bar = h('span', { class: ['hr', k === hr && 'hr-now', k > hr && 'hr-fut'] });
      bar.style.setProperty('--v', String(v / maxH));
      return bar;
    }));
  const row = (c) => {
    const m = liveMem(c.mid); if (!m) return null;
    const st = state(m);
    return h('li', null, h('button', { type: 'button', class: 'log-row', 'data-k': `log|${m.id}|${c.t}`, onclick: () => { deskSel = m.id; deskJust = null; deskFocus = false; viewDesk(); const b = $('#pass-go'); if (b && !b.disabled) b.focus(); else $('#pass-name a')?.focus(); } },
      h('span', { class: 'log-t tnum' }, fmtTime(hhmm(c.t))),
      h('span', { class: 'grow ellip' }, m.name),
      h('span', { class: 'log-p' }, planOf((st.cur || st.last || { plan: 'm1' }).plan).short)));
  };
  const lists = [];
  const shownToday = logAll ? todays : todays.slice(0, LOG_MAX);
  lists.push(todays.length ? h('ol', { class: 'log', 'aria-label': 'دخول النهارده' }, shownToday.map(row))
    : h('p', { class: 'log-empty' }, hr < GYM.open ? `الجيم لسه مفتحش، بيفتح ${num(GYM.open)} الصبح. أول دخول هيظهر هنا.` : 'لسه محدش دخل النهارده.'));
  if (todays.length > LOG_MAX) lists.push(h('button', { type: 'button', class: 'log-more', 'data-k': 'log|more', 'aria-expanded': String(logAll), onclick: () => { logAll = !logAll; deskFocus = false; viewDesk(); } }, logAll ? 'اعرض آخر 12 بس' : `اعرض كل اللي دخلوا النهارده (${num(todays.length)})`));
  if (todays.length < 5) {
    const y = iso(addDays(T, -1));
    const ev = db().checkins.filter((c) => iso(c.t) === y && new Date(c.t).getHours() >= 17 && liveMem(c.mid)).sort((a, b) => b.t - a.t).slice(0, 14);
    if (ev.length) lists.push(h('h3', { class: 'log-h' }, 'امبارح بالليل'), h('ol', { class: 'log log-old', 'aria-label': 'دخول امبارح بالليل' }, ev.map(row)));
  }
  return h('aside', { class: 'card live', 'aria-labelledby': 'live-h' },
    h('div', { class: 'live-top' },
      h('h2', { id: 'live-h' }, 'النهارده في الجيم'),
      open ? h('div', { class: 'live-big' }, h('b', { class: 'tnum' }, num(inGym)), h('span', null, 'في الجيم دلوقتي تقريبا', h('small', null, 'اللي دخلوا في آخر ساعتين')))
        : h('div', { class: 'live-big live-closed' }, icon(I.clock, 'ic live-ic'), h('span', null, 'الجيم مقفول دلوقتي', h('small', null, `بيفتح ${num(GYM.open)} الصبح، والدخول بيتقفل 12 بالليل`)))),
    h('div', { class: 'live-mini' },
      h('div', null, h('span', null, 'دخول النهارده'), h('b', { class: 'tnum' }, num(todays.length))),
      h('div', null, h('span', null, 'أزحم ساعة'), h('b', { class: 'tnum' }, peak[1] ? fmtTime(`${String(peak[0]).padStart(2, '0')}:00`) : 'لسه'))),
    strip,
    h('div', { class: 'hours-l', 'aria-hidden': 'true' }, h('span', null, '6 ص'), h('span', null, '12 م'), h('span', null, '6 م'), h('span', null, '11 م')),
    h('div', { class: 'log-wrap' }, ...lists));
}

// ------------------------------------------------------------------ reminder text
function reminderText(m) {
  const st = state(m); const f = m.gender === 'f';
  const p = planOf((st.cur || st.last || { plan: 'm1' }).plan);
  const hi = `أهلا يا ${firstName(m)}، معاك ${db().gym.name}.`;
  const canRenew = f ? 'تقدري تجددي' : 'تقدر تجدد';
  if (st.status === 'expired' && st.last) {
    return `${hi} ${f ? 'وحشتينا' : 'وحشتنا'} في الجيم. ${p.name} خلص يوم ${fmtDate(st.last.end, { day: true })}، و${canRenew} من الاستقبال في أي وقت من ${num(GYM.open)} الصبح لـ 12 بالليل. مستنيينك.`;
  }
  if (st.cur) {
    const left = st.daysLeft === 0 ? 'النهارده آخر يوم فيه' : `فاضل عليه ${pl(st.daysLeft, 'day')} وبيخلص يوم ${fmtDate(st.cur.end, { day: true })}`;
    return `${hi} حبينا نفكرك إن ${p.name} ${left}. ${canRenew} من الاستقبال عشان التمرين ميقفش. شكرا ليك${f ? 'ي' : ''}.`;
  }
  return `${hi} الاشتراك الجديد بيبدأ يوم ${st.next ? fmtDate(st.next.start, { day: true }) : 'قريب'}، مستنيينك.`;
}
function copyReminderBtn(m, size = '', key = 'copy') {
  return h('button', { class: ['btn', size], type: 'button', 'data-k': key, onclick: async () => {
    const ok = await copyText(reminderText(m));
    toast(ok ? `اتنسخت رسالة التذكير لـ ${firstName(m)}، الصقها في الشات` : 'المتصفح منع النسخ. جرّب تاني', ok ? 'ok' : 'warn');
  } }, icon(I.copy, 'ic-sm'), 'انسخ رسالة تذكير');
}

// ------------------------------------------------------------------ members
let mQuery = ''; let mFilter = 'all'; let mLimit = 30;
const FILTERS = [['all', 'الكل'], ['valid', 'ساري'], ['soon', 'هينتهي خلال أسبوع'], ['expired', 'منتهي'], ['frozen', 'متجمد'], ['due', 'عليهم فلوس']];
const inFilter = (st, f) => f === 'all' || (f === 'valid' ? isValid(st.status) : f === 'due' ? st.due > 0 : st.status === f);

function viewMembers() {
  const M = liveMembers();
  const counts = new Map(FILTERS.map(([k]) => [k, M.filter((m) => inFilter(state(m), k)).length]));
  const filterList = FILTERS.filter(([k]) => k !== 'due' || counts.get('due') || mFilter === 'due');
  const q = h('input', { type: 'search', value: mQuery, placeholder: 'دوّر بالاسم أو الموبايل أو الكود', 'aria-label': 'دوّر على عضو', autocomplete: 'off', maxlength: 40, 'data-k': 'mem|q' });
  const tbody = h('tbody');
  const countEl = h('span', { class: 'sub', 'aria-live': 'polite' });
  const more = h('button', { type: 'button', class: 'btn btn-block more-btn', 'data-k': 'mem|more', onclick: () => { mLimit += 30; draw(); } });
  const draw = () => {
    mQuery = q.value.slice(0, 40);
    const s = latinDigits(mQuery).replace(/[\s\-()]/g, '');
    const rows = M.filter((m) => inFilter(state(m), mFilter) && (matches(mQuery, m.name, m.code) || (s.length >= 3 && /^\d+$/.test(s) && m.phone.includes(s))))
      .map((m) => ({ m, st: state(m), lc: lastCheck(m.id) }))
      .sort((a, b) => (mFilter === 'soon' ? a.st.daysLeft - b.st.daysLeft : mFilter === 'due' ? b.st.due - a.st.due : (b.lc ? b.lc.t : 0) - (a.lc ? a.lc.t : 0)));
    countEl.textContent = cnt(rows.length, 'member', 'مفيش أعضاء');
    more.hidden = rows.length <= mLimit;
    more.textContent = `اعرض ${num(Math.min(30, rows.length - mLimit))} كمان (من ${num(rows.length)})`;
    mount(tbody, rows.length ? rows.slice(0, mLimit).map(({ m, st }) => {
      const p = st.cur || st.next || st.last;
      return h('tr', { class: 'clickable', onclick: (e) => { if (!e.target.closest('a,button')) router.go('member', m.id); } },
        h('td', { class: 't-main' }, h('span', { class: 'who' }, avatar(m, 'av-sm'), h('span', { class: 'who-t' }, h('a', { class: 'row-link', href: `#/member/${m.id}`, 'data-k': `mem|${m.id}` }, m.name), h('span', { class: 'sub num who-code' }, m.code)))),
        h('td', { 'data-l': 'الباقة', class: 'c-plan' }, p ? planOf(p.plan).short : 'مفيش'),
        h('td', { 'data-l': 'الحالة', class: 'c-status' }, h('span', { class: 'st-cell' }, statusBadge(st.status), st.due ? dueBadge(st.due) : null)),
        h('td', { 'data-l': 'باقي', class: 'c-left' }, h('span', { class: ['left', st.status === 'soon' && 'left-soon'] }, leftText(st))),
        h('td', { 'data-l': 'آخر زيارة', class: 'c-visit' }, lastVisitText(m.id)),
        h('td', { 'data-l': 'الموبايل', class: 't-end c-phone' }, h('span', { class: 'num' }, fmtPhone(m.phone))));
    }) : h('tr', null, h('td', { colspan: 6 }, empty(EMPTY, 'مفيش أعضاء هنا', mQuery ? 'جرّب جزء من الاسم أو آخر 4 أرقام من الموبايل.' : 'مفيش أعضاء في الفلتر ده دلوقتي.'))));
  };
  q.addEventListener('input', debounce(() => { mLimit = 30; draw(); }, 120));
  const filters = kseg('mf', filterList.map(([k, l]) => [k, l, counts.get(k)]), mFilter, (v) => { mFilter = v; mLimit = 30; draw(); }, 'فلتر الأعضاء');
  draw();
  page('members', 'الأعضاء',
    pageHead('الأعضاء', 'كل عضو له ملف فيه اشتراكه وفلوسه وحضوره. دوس على أي اسم عشان تفتحه.', [h('button', { class: 'btn btn-primary head-new', type: 'button', 'data-k': 'mem|new', onclick: () => newMemberDialog() }, icon(I.userPlus), 'عضو جديد')]),
    h('div', { class: 'toolbar' }, h('div', { class: 'search' }, icon(I.search), q), countEl),
    h('div', { class: 'toolbar seg-scroll' }, filters),
    h('div', { class: 'card tbl-wrap' }, h('table', { class: 'tbl tbl-stack mtbl' },
      h('caption', { class: 'sr' }, 'قائمة الأعضاء'),
      h('thead', null, h('tr', null, ['العضو', 'الباقة', 'الحالة', 'باقي', 'آخر زيارة', 'الموبايل'].map((t, i) => h('th', { scope: 'col', class: i === 5 ? 't-end' : null }, t)))), tbody)), more);
  if (mQuery && document.activeElement !== q && (!document.activeElement || !content.contains(document.activeElement) || document.activeElement === content)) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
}

// Shared member fields for new and edit.
function memberFields(m = {}) {
  return {
    name: field({ label: 'الاسم بالكامل', name: 'name', value: m.name, required: true, attrs: { maxlength: 60, autocomplete: 'off' } }),
    phone: field({ label: 'الموبايل', name: 'phone', type: 'tel', value: m.phone, required: true, attrs: { inputmode: 'tel', placeholder: '01xxxxxxxxx', maxlength: 16, autocomplete: 'off' } }),
    gender: field({ label: 'النوع', name: 'gender', type: 'select', options: [['m', 'ذكر'], ['f', 'أنثى']], value: m.gender || 'm' }),
    birth: field({ label: 'تاريخ الميلاد', name: 'birth', type: 'date', value: m.birth, required: true, attrs: { max: iso(addDays(today(), -12 * 365)), min: '1935-01-01' } }),
  };
}
function validateMember(f, existingId) {
  const name = f.name.input.value.trim().replace(/\s+/g, ' ');
  const phone = normPhone(f.phone.input.value);
  const birth = f.birth.input.value;
  setError(f.name, name.length >= 5 && name.length <= 60 && name.includes(' ') ? '' : 'اكتب الاسم بالكامل (اسمين على الأقل)');
  setError(f.phone, phone ? '' : 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015');
  if (phone) { const dup = liveMembers().find((m) => m.phone === phone && m.id !== existingId); if (dup) setError(f.phone, `الرقم ده متسجل باسم ${dup.name} (${dup.code})`); }
  const age = isDate(birth) ? ageYears(birth) : -1;
  setError(f.birth, age >= 12 && age <= 90 ? '' : 'اختار تاريخ ميلاد صحيح (السن من 12 لـ 90 سنة)');
  const gender = ['m', 'f'].includes(f.gender.input.value) ? f.gender.input.value : 'm';
  const bad = Object.values(f).find((x) => x.classList.contains('has-err'));
  if (bad) { bad.input.focus(); return null; }
  return { name, phone, birth, gender };
}

// Paid now: defaults to the full price and can't go over it; anything less is saved as money the member still owes.
function payFields(price) {
  const fPaid = numField({ label: 'المدفوع دلوقتي (جنيه)', name: 'paid', value: price, required: true, hint: `من 0 لحد ${money(price)}. لو دفع أقل، الباقي بيتسجل عليه.` });
  const fMethod = field({ label: 'طريقة الدفع', name: 'method', type: 'select', options: METHODS, value: 'كاش' });
  const setPrice = (p) => { fPaid.input.value = p; fPaid.querySelector('.hint').textContent = `من 0 لحد ${money(p)}. لو دفع أقل، الباقي بيتسجل عليه.`; setError(fPaid, ''); };
  const read = (p) => readInt(fPaid, 0, p, `اكتب مبلغ من 0 لحد ${money(p)} (تمن الباقة)`);
  const method = () => (METHODS.includes(fMethod.input.value) ? fMethod.input.value : 'كاش');
  return { fPaid, fMethod, setPrice, read, method };
}
const payLine = (price, paidRaw) => {
  const v = Number(latinDigits(paidRaw).replace(/[\s,٬]/g, ''));
  return Number.isFinite(v) && v >= 0 && v < price ? ` هيتسجل عليه ${money(price - Math.round(v))}.` : '';
};

function newMemberDialog() {
  const f = memberFields({});
  const gymPlans = db().plans.filter((p) => p.kind === 'gym');
  const fPlan = field({ label: 'الباقة', name: 'plan', type: 'select', options: gymPlans.map((p) => [p.id, `${p.name} (${money(p.price)})`]), value: 'm1' });
  const minStart = iso(addDays(today(), -30)); const maxStart = iso(addDays(today(), 60));
  const fStart = field({ label: 'يبدأ من', name: 'start', type: 'date', value: today(), required: true, attrs: { min: minStart, max: maxStart } });
  const pay = payFields(planOf('m1').price);
  const preview = h('p', { class: 'form-note wide', 'aria-live': 'polite' });
  const curPlan = () => gymPlans.find((x) => x.id === fPlan.input.value) || gymPlans[0];
  const upd = () => {
    const p = curPlan(); const s = fStart.input.value;
    preview.textContent = isDate(s) ? `${p.name}: من ${fmtDate(s, { day: true })} لحد ${fmtDate(addDays(s, p.days - 1), { day: true, year: true })}. السعر ${money(p.price)}.${payLine(p.price, pay.fPaid.input.value)}` : 'اختار تاريخ البداية.';
  };
  fPlan.input.addEventListener('change', () => { pay.setPrice(curPlan().price); upd(); });
  fStart.input.addEventListener('change', upd); pay.fPaid.input.addEventListener('input', upd); upd();
  formDialog({
    title: 'عضو جديد', size: 'lg', okLabel: 'احفظ وافتح الملف', okIcon: I.check,
    body: [...Object.values(f), h('h3', { class: 'form-sec wide' }, 'الاشتراك والدفع'), fPlan, fStart, pay.fPaid, pay.fMethod, preview],
    onOk: () => {
      const v = validateMember(f);
      if (!v) return false;
      const start = fStart.input.value;
      const okStart = isDate(start) && start >= minStart && start <= maxStart;
      setError(fStart, okStart ? '' : 'تاريخ البداية من 30 يوم فاتوا لحد 60 يوم جايين');
      const p = curPlan();
      const paid = pay.read(p.price);
      if (!okStart) { fStart.input.focus(); return false; }
      if (paid === null) { pay.fPaid.input.focus(); return false; }
      const D = db();
      const m = { id: uid('m'), code: 'S-' + D.nextCode, ...v, joined: start, notes: '' };
      D.nextCode += 1;
      D.members.push(m);
      const s = { id: uid('s'), mid: m.id, plan: p.id, start, end: iso(addDays(start, p.days - 1)), price: p.price, freeze: null };
      D.subs.push(s);
      if (paid > 0) D.pays.push({ id: uid('y'), mid: m.id, sid: s.id, date: today(), amount: paid, method: pay.method(), plan: p.id });
      if (!commit()) return true;
      toast(paid < p.price ? `اتسجّل ${m.name} بكود ${m.code}، وعليه ${money(p.price - paid)}` : `اتسجّل ${m.name} بكود ${m.code}`);
      setTimeout(() => router.go('member', m.id));
      return true;
    },
  });
}

// ------------------------------------------------------------------ subscription actions
function renewDialog(m, preset) {
  const st = state(m);
  const T = today();
  const plans = db().plans;
  const fPlan = field({ label: 'الباقة', name: 'plan', type: 'select', options: plans.map((p) => [p.id, `${p.name} (${money(p.price)})`]), value: preset || (st.last ? st.last.plan : 'm1') });
  const fCoach = field({ label: 'الكابتن', name: 'coach', type: 'select', options: db().coaches.map((c) => [c.id, `${c.name} (${c.spec})`]), value: m.gender === 'f' ? 'c2' : 'c1' });
  const curPlan = () => plans.find((x) => x.id === fPlan.input.value) || null;
  const pay = payFields((curPlan() || plans[0]).price);
  const note = h('p', { class: 'form-note wide', 'aria-live': 'polite' });
  const startFor = (p) => {
    if (p.kind === 'pt') return T;
    const gym = st.all.filter((s) => planOf(s.plan).kind === 'gym' && s.end >= T);
    return gym.length ? iso(addDays(gym.reduce((a, b) => (b.end > a.end ? b : a)).end, 1)) : T;
  };
  const upd = () => {
    const p = curPlan() || plans[0]; const s = startFor(p);
    fCoach.hidden = p.kind !== 'pt';
    note.textContent = (p.kind === 'pt'
      ? `${pl(p.sessions, 'ses')} صالحين ${pl(p.days, 'day')}، من النهارده لحد ${fmtDate(addDays(s, p.days - 1), { day: true })}. حصة واحدة في اليوم.`
      : `${s === T ? 'هيبدأ من النهارده' : `هيبدأ بعد الاشتراك الحالي، يوم ${fmtDate(s, { day: true })}`} ويخلص ${fmtDate(addDays(s, p.days - 1), { day: true, year: true })}.`) + payLine(p.price, pay.fPaid.input.value);
  };
  fPlan.input.addEventListener('change', () => { pay.setPrice((curPlan() || plans[0]).price); setError(fPlan, ''); upd(); });
  pay.fPaid.input.addEventListener('input', upd);
  upd();
  formDialog({
    title: `تجديد اشتراك ${m.name}`, okLabel: 'جدّد واستلم الفلوس', okIcon: I.check,
    body: [h('div', { class: 'wide' }, fPlan), fCoach, pay.fPaid, pay.fMethod, note],
    onOk: () => {
      const p = curPlan();
      if (!p) { setError(fPlan, 'اختار باقة'); return false; }
      const now = state(m);
      if (p.kind === 'pt' && !isValid(now.status)) { setError(fPlan, 'التدريب الشخصي محتاج اشتراك جيم ساري الأول. جدّد الاشتراك الأول.'); fPlan.input.focus(); return false; }
      if (p.kind === 'pt' && now.pt) { const left = planOf(now.pt.plan).sessions - used(now.pt); setError(fPlan, `لسه عنده باقة تدريب شخصي فيها ${cnt(left, 'ses')} لحد ${fmtDate(now.pt.end)}. خلّصها الأول قبل باقة جديدة.`); fPlan.input.focus(); return false; }
      setError(fPlan, '');
      const paid = pay.read(p.price);
      if (paid === null) { pay.fPaid.input.focus(); return false; }
      const start = startFor(p);
      const s = { id: uid('s'), mid: m.id, plan: p.id, start, end: iso(addDays(start, p.days - 1)), price: p.price, freeze: null };
      if (p.kind === 'pt') { s.coach = coach(fCoach.input.value) ? fCoach.input.value : 'c1'; s.sess = []; }
      db().subs.push(s);
      if (paid > 0) db().pays.push({ id: uid('y'), mid: m.id, sid: s.id, date: T, amount: paid, method: pay.method(), plan: p.id });
      if (!commit()) return true;
      const owe = paid < p.price ? `، وعليه ${money(p.price - paid)}` : '';
      toast(p.kind === 'pt' ? `اتسجّل ${p.name} لـ ${firstName(m)}${owe}` : `اتجدد الاشتراك لحد ${fmtDate(s.end, { year: true })}${owe}`);
      return true;
    },
  });
}

// Collect what a member still owes, oldest subscription first.
function collectDialog(m) {
  const st = state(m);
  if (!st.due) return;
  const owing = st.all.filter((s) => dueOf(s) > 0);
  const fAmt = numField({ label: 'المبلغ اللي استلمته (جنيه)', name: 'amount', value: st.due, required: true, hint: `عليه ${money(st.due)} في المجموع` });
  const fMethod = field({ label: 'طريقة الدفع', name: 'method', type: 'select', options: METHODS, value: 'كاش' });
  formDialog({
    title: `استلام الباقي من ${m.name}`, size: 'md', okLabel: 'استلم وسجّل', okIcon: I.check,
    body: [h('ul', { class: 'list owe-list wide' }, owing.map((s) => h('li', null, h('span', { class: 'grow' }, planOf(s.plan).name, h('span', { class: 'sub block' }, `من ${fmtDate(s.start, { year: true })} · التمن ${money(s.price)}`)), h('b', { class: 'tnum' }, money(dueOf(s)))))), fAmt, fMethod],
    onOk: () => {
      const amount = readInt(fAmt, 1, st.due, `اكتب مبلغ من 1 لحد ${money(st.due)}`);
      if (amount === null) { fAmt.input.focus(); return false; }
      const method = METHODS.includes(fMethod.input.value) ? fMethod.input.value : 'كاش';
      let rest = amount;
      for (const s of owing) {
        if (!rest) break;
        const part = Math.min(rest, dueOf(s));
        db().pays.push({ id: uid('y'), mid: m.id, sid: s.id, date: today(), amount: part, method, plan: s.plan });
        rest -= part;
      }
      if (!commit()) return true;
      const leftOver = st.due - amount;
      toast(leftOver ? `اتسجّل ${money(amount)}، ولسه عليه ${money(leftOver)}` : `اتسجّل ${money(amount)}، وكده مفيش عليه حاجة`);
      return true;
    },
  });
}

// shift the queued subscriptions that come after `after` by n days (freeze moves everything)
function shiftQueued(m, after, n) {
  for (const s of db().subs) if (s.mid === m.id && s !== after && planOf(s.plan).kind === 'gym' && s.start > after.start) { s.start = iso(addDays(s.start, n)); s.end = iso(addDays(s.end, n)); }
}
function freezeDialog(m) {
  const st = state(m); const s = st.cur;
  if (!s) return;
  if (s.freeze) { toast('الاشتراك ده اتجمد قبل كده. التجميد مرة واحدة بس في كل اشتراك.', 'warn'); return; }
  const fFrom = field({ label: 'يبدأ التجميد من', name: 'from', type: 'date', value: today(), required: true, attrs: { min: today(), max: s.end } });
  const fDays = numField({ label: 'عدد الأيام', name: 'days', value: 14, required: true, maxlength: 2, hint: 'من 7 لـ 30 يوم، مرة واحدة في الاشتراك' });
  const note = h('p', { class: 'form-note wide', 'aria-live': 'polite' });
  const dval = () => { const raw = latinDigits(fDays.input.value).trim(); return /^\d+$/.test(raw) ? Number(raw) : NaN; };
  const upd = () => { const d = dval(); note.textContent = d >= 7 && d <= 30 ? `الاشتراك هيتمد ${pl(d, 'day')} ويخلص ${fmtDate(addDays(s.end, d), { day: true, year: true })} بدل ${fmtDate(s.end)}.` : 'اكتب عدد أيام من 7 لـ 30.'; };
  fDays.input.addEventListener('input', upd); upd();
  formDialog({
    title: `تجميد اشتراك ${m.name}`, size: 'md', okLabel: 'جمّد الاشتراك', okIcon: I.snow,
    body: [fFrom, fDays, note],
    onOk: () => {
      const from = fFrom.input.value;
      const okFrom = isDate(from) && from >= today() && from <= s.end;
      setError(fFrom, okFrom ? '' : `اختار يوم من النهارده لحد ${fmtDate(s.end)}`);
      const d = readInt(fDays, 7, 30, 'عدد الأيام من 7 لـ 30');
      if (!okFrom) { fFrom.input.focus(); return false; }
      if (d === null) { fDays.input.focus(); return false; }
      s.freeze = { from, days: d }; s.end = iso(addDays(s.end, d)); shiftQueued(m, s, d);
      if (!commit()) return true;
      toast(from === today() ? `اتجمد الاشتراك ${pl(d, 'day')}` : `التجميد هيبدأ ${fmtDate(from, { day: true })}`);
      return true;
    },
  });
}
// A freeze that has not started yet is cancelled completely (it does not use up the one freeze);
// a running one ends today and the unused days come off the end.
async function unfreeze(m) {
  const s = state(m).cur;
  if (!s || !s.freeze || !s.freeze.days) return;
  const T = today();
  if (s.freeze.from > T) {
    const ok = await confirmBox('الغي التجميد', `التجميد المجدول من ${fmtDate(s.freeze.from, { day: true })} (${pl(s.freeze.days, 'day')}) هيتلغي، والاشتراك هيرجع يخلص ${fmtDate(addDays(s.end, -s.freeze.days), { day: true })}. تقدر تجمّده تاني بعدين.`, { ok: 'الغي التجميد' });
    if (!ok) return;
    const back = s.freeze.days;
    s.freeze = null; s.end = iso(addDays(s.end, -back)); shiftQueued(m, s, -back);
    if (commit()) toast('اتلغى التجميد');
    return;
  }
  const done = Math.max(0, daysBetween(s.freeze.from, T));
  if (done >= s.freeze.days) return;
  const back = s.freeze.days - done;
  const ok = await confirmBox('فك التجميد', done ? `اتجمد ${pl(done, 'day')}. هيرجع الاشتراك شغال من النهارده، والأيام اللي متجمدتش (${pl(back, 'day')}) هتتشال من آخره.` : 'التجميد هيتلغي والاشتراك يفضل زي ما كان. التجميد هيتحسب إنه اتستخدم.', { ok: 'فك التجميد' });
  if (!ok) return;
  s.freeze.days = done; s.end = iso(addDays(s.end, -back)); shiftQueued(m, s, -back);
  if (commit()) toast('الاشتراك رجع شغال');
}
// Personal training: one session a day, confirmed first, and today's session can be taken back.
async function usePtSession(m) {
  const pt = state(m).pt;
  if (!pt) return;
  const p = planOf(pt.plan); const T = today();
  if (pt.sess.includes(T)) { toast('اتسجلت حصة النهارده بالفعل', 'warn'); return; }
  if (used(pt) >= p.sessions) { toast('الحصص خلصت', 'warn'); return; }
  const ok = await confirmBox('تسجيل حصة تدريب شخصي', `هتتسجل حصة النهارده مع ${coachName(pt.coach)}، وتبقى الحصة ${num(used(pt) + 1)} من ${pl(p.sessions, 'ses')}.`, { ok: 'سجّل الحصة' });
  if (!ok) return;
  pt.sess.push(T);
  if (commit()) toast(`اتسجلت الحصة ${num(used(pt))} من ${num(p.sessions)}`);
}
function undoPtSession(m, s) {
  const T = today();
  if (!s.sess.includes(T)) return;
  s.sess = s.sess.filter((d) => d !== T);
  if (commit()) toast('اتلغت حصة النهارده');
}

// ------------------------------------------------------------------ member profile
const noteDrafts = new Map(); // unsaved notes survive a redraw (for example when another tab saved first)
let payAll = false; let payFor = ''; const PAY_MAX = 6;

function viewMember(id) {
  const m = mem(id);
  if (!m) return notFound();
  if (m.archived) return archivedPage(m);
  if (payFor !== m.id) { payFor = m.id; payAll = false; }
  const st = state(m); const T = today();
  const block = checkInBlock(m);
  const checks = idx().checksBy.get(m.id) || [];
  const pays = (idx().paysBy.get(m.id) || []).slice().sort((a, b) => b.date.localeCompare(a.date));

  // header actions follow the desk: check in, or the "already checked in" state with an undo
  const acts = [];
  if (!block) acts.push(h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'pf|in', onclick: () => doCheckIn(m) }, icon(I.enter, 'ic flip'), 'سجّل الدخول'));
  else if (block.kind === 'recent') acts.push(h('button', { class: 'btn btn-done', type: 'button', disabled: true }, icon(I.check), 'اتسجّل دخوله'), h('button', { class: 'btn btn-ghost', type: 'button', 'data-k': 'pf|undo', onclick: () => undoCheckIn(m) }, icon(I.undo, 'ic-sm'), 'الغي الدخول ده'));
  else if (block.kind === 'expired') acts.push(h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'pf|renew', onclick: () => renewDialog(m) }, icon(I.renew), 'جدّد الاشتراك'));
  else if (block.kind === 'closed') acts.push(h('button', { class: 'btn', type: 'button', disabled: true }, icon(I.clock), 'الجيم مقفول دلوقتي'));
  if (st.due) acts.push(h('button', { class: 'btn', type: 'button', 'data-k': 'pf|due', onclick: () => collectDialog(m) }, icon(I.wallet), 'استلم الباقي'));
  if (['soon', 'expired'].includes(st.status)) acts.push(copyReminderBtn(m, '', 'pf|copy'));
  acts.push(h('button', { class: 'btn', type: 'button', 'data-k': 'pf|edit', onclick: () => editMember(m) }, icon(I.edit), 'تعديل البيانات'));

  const head = h('section', { class: 'card mhead', 'data-kf': 'pf|edit' },
    avatar(m, 'av-xl'),
    h('div', { class: 'grow' },
      h('span', { class: 'kicker' }, h('span', { class: 'num' }, m.code), ` · عضو من ${fmtDate(m.joined, { year: true })}`),
      h('div', { class: 'mhead-name' }, h('h1', null, m.name), statusBadge(st.status), st.due ? dueBadge(st.due) : null),
      h('p', { class: 'facts' },
        h('span', null, 'الموبايل: ', h('b', { class: 'num' }, fmtPhone(m.phone))),
        h('span', null, 'السن: ', h('b', null, `${num(ageYears(m.birth))} سنة`)),
        h('span', null, 'النوع: ', h('b', null, m.gender === 'f' ? 'أنثى' : 'ذكر')),
        h('span', null, 'آخر زيارة: ', h('b', null, lastVisitText(m.id)))),
      block && block.kind === 'recent' ? h('p', { class: 'mhead-ok', role: 'status' }, icon(I.check, 'ic-sm'), `اتسجّل دخوله النهارده الساعة ${fmtTime(hhmm(block.at.t))}.`) : null),
    h('div', { class: 'mhead-acts' }, acts));

  // the subscription that matters now: running, else the queued one, else the last one
  const s = st.cur || (st.status === 'upcoming' ? st.next : st.last);
  let subCard;
  if (!s) subCard = h('div', { class: 'card-pad' }, h('p', { class: 'muted' }, 'مفيش اشتراك.'), h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'sub|renew', onclick: () => renewDialog(m) }, 'اشترك'));
  else {
    const p = planOf(s.plan);
    const total = daysBetween(s.start, s.end) + 1;
    const passed = clamp(daysBetween(s.start, T) + 1, 0, total);
    const bar = h('div', { class: 'prog', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(passed), 'aria-label': `عدّى ${cnt(passed, 'day', 'لسه مبدأش')} من ${pl(total, 'day')}` }, h('span', { class: `prog-in prog-${st.status}` }));
    bar.firstChild.style.width = `${(passed / total) * 100}%`;
    const fz = s.freeze;
    const kicker = st.status === 'expired' ? 'آخر اشتراك' : st.status === 'upcoming' ? `الاشتراك الجاي · يبدأ ${fmtDate(s.start, { day: true })}` : 'الاشتراك الحالي';
    const bigN = st.status === 'expired' ? null : st.status === 'upcoming' ? st.len : st.left;
    const bigL = st.status === 'expired' ? '' : st.status === 'upcoming' ? (bigN >= 3 && bigN <= 10 ? 'أيام' : 'يوم') : st.status === 'frozen' ? 'يوم بعد التجميد' : leftWord(bigN);
    const subDue = dueOf(s);
    const freezeBtn = st.status === 'frozen' ? h('button', { class: 'btn', type: 'button', 'data-k': 'sub|frz', onclick: () => unfreeze(m) }, icon(I.snow), 'فك التجميد')
      : fz && fz.days && fz.from > T ? h('button', { class: 'btn', type: 'button', 'data-k': 'sub|frz', onclick: () => unfreeze(m) }, icon(I.snow), 'الغي التجميد')
        : st.cur && !fz ? h('button', { class: 'btn', type: 'button', 'data-k': 'sub|frz', onclick: () => freezeDialog(m) }, icon(I.snow), 'جمّد الاشتراك')
          : st.cur ? h('span', { class: 'sub' }, 'التجميد اتستخدم في الاشتراك ده') : null;
    subCard = h('div', { class: 'card-pad sub-card', 'data-kf': 'sub|renew' },
      h('div', { class: 'sub-top' },
        h('div', null, h('span', { class: 'kicker' }, kicker), h('h2', { class: 'sub-plan' }, p.name)),
        bigN === null ? h('div', { class: 'sub-left' }, h('b', { class: 'sub-left-x' }, 'منتهي'), h('span', null, daysBetween(s.end, T) === 1 ? 'من امبارح' : `من ${pl(daysBetween(s.end, T), 'day')}`))
          : st.cur && st.status !== 'frozen' && st.daysLeft === 0 ? h('div', { class: 'sub-left' }, h('b', { class: 'sub-left-x sub-left-last' }, 'آخر يوم'), h('span', null, 'النهارده'))
            : h('div', { class: 'sub-left' }, h('b', { class: 'tnum' }, num(bigN)), h('span', null, bigL))),
      bar,
      h('div', { class: 'sub-dates' }, h('span', null, 'من ', h('b', null, fmtDate(s.start, { year: true }))), h('span', null, 'لحد ', h('b', null, fmtDate(s.end, { year: true })))),
      fz && fz.days ? h('p', { class: 'sub-note' }, icon(I.snow, 'ic-sm'), `${st.status === 'frozen' ? 'متجمد' : fz.from > T ? 'تجميد مجدول' : 'اتجمد'} ${pl(fz.days, 'day')} من ${fmtDate(fz.from)}${st.status === 'frozen' ? ` لحد ${fmtDate(addDays(freezeEnd(s), -1))}` : ''}، والأيام دي اتضافت على آخر الاشتراك`) : fz ? h('p', { class: 'sub-note' }, icon(I.snow, 'ic-sm'), 'التجميد اتلغى بعد ما بدأ، ومينفعش يتجمد تاني في الاشتراك ده.') : null,
      subDue ? h('p', { class: 'sub-note sub-due' }, icon(I.wallet, 'ic-sm'), `دفع ${money(paidFor(s))} من ${money(s.price)}، وعليه ${money(subDue)}`) : null,
      st.next && st.status !== 'upcoming' ? h('p', { class: 'sub-note' }, icon(I.renew, 'ic-sm'), `تجديد جاهز: ${planOf(st.next.plan).name} من ${fmtDate(st.next.start)}`) : null,
      h('div', { class: 'sub-acts' },
        h('button', { class: ['btn', st.status === 'expired' || st.status === 'soon' ? 'btn-primary' : null], type: 'button', 'data-k': 'sub|renew', onclick: () => renewDialog(m) }, icon(I.renew), st.status === 'expired' ? 'جدّد الاشتراك' : 'جدّد مقدما'),
        freezeBtn,
        st.pt ? null : h('button', { class: 'btn btn-ghost', type: 'button', 'data-k': 'sub|pt', onclick: () => renewDialog(m, 'pt8') }, icon(I.bolt), 'تدريب شخصي')));
  }

  // personal training card: the pack in use, or the one that took today's session, or the latest
  const ptAll = st.all.filter((x) => planOf(x.plan).kind === 'pt').sort((a, b) => b.start.localeCompare(a.start));
  const ptToday = ptAll.find((x) => x.sess.includes(T)) || null;
  const ptCur = st.pt || ptToday || ptAll[0];
  const ptCard = ptCur ? (() => {
    const p = planOf(ptCur.plan); const usedN = used(ptCur); const live = st.pt === ptCur; const doneToday = !!ptToday;
    return h('section', { class: 'card', 'aria-labelledby': 'pth', 'data-kf': 'pt|use pt|undo pf|edit' },
      h('div', { class: 'card-head' }, h('h2', { id: 'pth' }, 'التدريب الشخصي'), live ? badge(`صالح لحد ${fmtDate(ptCur.end)}`, 'acc') : badge(usedN >= p.sessions ? 'الحصص خلصت' : 'الباقة خلصت', 'neutral')),
      h('div', { class: 'card-pad pt-card' },
        h('p', null, `${p.name} مع `, h('b', null, coachName(ptCur.coach))),
        h('div', { class: 'sessions', role: 'img', 'aria-label': `اتدرب ${num(usedN)} من ${pl(p.sessions, 'ses')}` }, Array.from({ length: p.sessions }, (_, i) => h('span', { class: ['ses', i < usedN && 'ses-on', i === usedN - 1 && doneToday && ptToday === ptCur && 'ses-today'] }))),
        h('p', { class: 'sub' }, `اتدرب ${num(usedN)} من ${num(p.sessions)}، باقي ${num(p.sessions - usedN)}`),
        doneToday ? h('div', { class: 'pt-acts' }, h('button', { class: 'btn btn-sm btn-done', type: 'button', disabled: true }, icon(I.check, 'ic-sm'), 'اتسجلت حصة النهارده'),
          h('button', { class: 'btn btn-ghost btn-sm', type: 'button', 'data-k': 'pt|undo', onclick: () => undoPtSession(m, ptToday) }, icon(I.undo, 'ic-sm'), 'الغي حصة النهارده'))
          : live ? h('button', { class: 'btn btn-sm', type: 'button', 'data-k': 'pt|use', onclick: () => usePtSession(m) }, icon(I.check, 'ic-sm'), 'سجّل حصة النهارده') : null));
  })() : null;

  const payTable = pays.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack ptbl' },
    h('caption', { class: 'sr' }, 'المدفوعات'),
    h('thead', null, h('tr', null, ['التاريخ', 'الباقة', 'طريقة الدفع', 'المبلغ'].map((t, i) => h('th', { scope: 'col', class: i === 3 ? 't-end' : null }, t)))),
    h('tbody', null, (payAll ? pays : pays.slice(0, PAY_MAX)).map((p) => h('tr', null,
      h('td', { class: 't-main' }, fmtDate(p.date, { year: true })), h('td', { 'data-l': 'الباقة', class: 'c-plan' }, planOf(p.plan).name),
      h('td', { 'data-l': 'طريقة الدفع', class: 'c-method' }, p.method), h('td', { 'data-l': 'المبلغ', class: 't-end c-amt' }, h('b', { class: 'tnum' }, money(p.amount))))))),
    pays.length > PAY_MAX ? h('button', { type: 'button', class: 'log-more', 'data-k': 'pay|more', 'aria-expanded': String(payAll), onclick: () => { payAll = !payAll; viewMember(m.id); } }, payAll ? `اعرض آخر ${num(PAY_MAX)} بس` : `اعرض كل المدفوعات (${num(pays.length)})`) : null)
    : h('p', { class: 'card-pad muted' }, 'مفيش مدفوعات متسجلة.');

  const notes = h('textarea', { id: 'm-notes', rows: 4, maxlength: 500, dir: 'auto', placeholder: 'مثلا: عنده إصابة في الركبة، بيحب يتمرن مع كابتن عمرو', 'data-k': 'nt|text' });
  notes.value = noteDrafts.has(m.id) ? noteDrafts.get(m.id) : (m.notes || '');
  notes.addEventListener('input', () => noteDrafts.set(m.id, notes.value));
  const notesStatus = h('span', { class: 'sub', role: 'status', 'aria-live': 'polite' });
  const notesCard = h('section', { class: 'card', 'aria-labelledby': 'nh' },
    h('div', { class: 'card-head' }, h('h2', { id: 'nh' }, h('label', { for: 'm-notes' }, 'ملاحظات'))),
    h('div', { class: 'card-pad notes' }, notes, h('div', { class: 'notes-row' }, h('button', { class: 'btn btn-sm', type: 'button', 'data-k': 'nt|save', onclick: () => {
      const v = notes.value.trim().slice(0, 500);
      const target = mem(m.id); if (!target) return;
      target.notes = v;
      if (!commit()) return; // the draft stays in the box
      noteDrafts.delete(m.id);
      const st2 = $('#notes-status'); if (st2) st2.textContent = 'اتحفظت الملاحظات';
    } }, icon(I.check, 'ic-sm'), 'احفظ الملاحظات'), Object.assign(notesStatus, { id: 'notes-status' }))));

  const recent = checks.slice(-8).reverse();
  const myBookings = db().bookings.filter((b) => b.mid === m.id && clsOf(b.cid) && at(b.date, clsOf(b.cid).time) > Date.now()).sort((a, b) => a.date.localeCompare(b.date) || clsOf(a.cid).time.localeCompare(clsOf(b.cid).time));

  page('members', m.name,
    h('div', { class: 'toolbar' }, h('a', { class: 'btn btn-ghost btn-sm', href: '#/members' }, icon(I.back, 'ic-sm'), 'كل الأعضاء')),
    head,
    h('div', { class: 'grid g-side prof' },
      h('div', { class: 'grid col' },
        h('section', { class: `card sub-wrap sw-${st.status}`, 'aria-label': 'الاشتراك' }, subCard),
        ptCard,
        heatmap(m, checks),
        h('section', { class: 'card', 'aria-labelledby': 'ph' }, h('div', { class: 'card-head' }, h('h2', { id: 'ph' }, 'المدفوعات'), h('span', { class: 'muted tnum' }, `الإجمالي ${money(sum(pays, (p) => p.amount))}`)), payTable)),
      h('div', { class: 'grid col' },
        notesCard,
        h('section', { class: 'card', 'aria-labelledby': 'rh' }, h('div', { class: 'card-head' }, h('h2', { id: 'rh' }, 'آخر زيارات')),
          recent.length ? h('ul', { class: 'list visits' }, recent.map((c) => h('li', null, h('span', { class: 'grow' }, `${dayName(iso(c.t))} ${fmtDate(iso(c.t))}`), h('span', { class: 'tnum sub' }, fmtTime(hhmm(c.t))))))
            : h('p', { class: 'card-pad muted' }, 'لسه مجاش ولا مرة.')),
        h('section', { class: 'card', 'aria-labelledby': 'bh' }, h('div', { class: 'card-head' }, h('h2', { id: 'bh' }, 'حصص محجوزة')),
          myBookings.length ? h('ul', { class: 'list' }, myBookings.map((b) => { const c = clsOf(b.cid); return h('li', null, h('span', { class: 'grow' }, typeName(c.type), h('span', { class: 'sub block' }, `${dayName(b.date)} ${fmtDate(b.date)} · ${fmtTime(c.time)}`))); }))
            : h('div', { class: 'card-pad' }, h('p', { class: 'muted' }, 'مفيش حصص محجوزة.'), h('a', { class: 'btn btn-sm mt', href: '#/classes' }, icon(I.watch, 'ic-sm'), 'جدول الحصص'))))));
}

// A member taken off the lists: the file is kept so past payments still count in the reports, and it can come back.
function archivedPage(m) {
  page('members', m.name, h('div', { class: 'toolbar' }, h('a', { class: 'btn btn-ghost btn-sm', href: '#/members' }, icon(I.back, 'ic-sm'), 'كل الأعضاء')),
    empty(LOST, `${m.name} متشال من القوايم`, `الملف ده اتشال من الأعضاء والاستقبال. مدفوعاته (${money(sum(idx().paysBy.get(m.id) || [], (p) => p.amount))}) لسه محسوبة في التقارير.`,
      h('button', { class: 'btn btn-primary', type: 'button', 'data-k': 'arc|back', onclick: () => {
        const t = mem(m.id); if (!t) return;
        t.archived = false;
        if (commit()) toast(`رجع ${t.name} لقايمة الأعضاء`);
      } }, icon(I.undo), 'رجّع العضو')));
}

// 12 weeks of attendance: 7 rows (Saturday to Friday) by 12 columns, oldest week first.
function heatmap(m, checks) {
  const T = today();
  const start = iso(addDays(satOf(T), -77));
  const byDay = new Map();
  for (const c of checks) { const d = iso(c.t); if (d >= start && d <= T) byDay.set(d, (byDay.get(d) || 0) + 1); }
  const visits = sum([...byDay.values()]);
  const daysCame = byDay.size;
  const weeksDone = Math.max(1, (daysBetween(m.joined > start ? m.joined : start, T) + 1) / 7);
  const grid = h('div', { class: 'heat', 'aria-hidden': 'true' });
  for (let row = 0; row < 7; row++) {
    grid.append(h('span', { class: 'heat-l' }, row % 2 === 0 ? DAY_SHORT[row] : ''));
    for (let w = 0; w < 12; w++) {
      const d = iso(addDays(start, w * 7 + row));
      const n = byDay.get(d) || 0;
      const fut = d > T;
      grid.append(h('span', { class: ['cell', fut ? 'cell-fut' : n ? 'cell-1' : 'cell-0', d === T && 'cell-today'], title: fut ? '' : `${dayName(d)} ${fmtDate(d)}: ${n ? 'جه' : 'مجاش'}` }));
    }
  }
  const wk = [0, 0, 0, 0, 0, 0, 0];
  for (const d of byDay.keys()) wk[dayIdx(d)]++;
  const fav = wk.indexOf(Math.max(...wk));
  const perWeek = daysCame / weeksDone;
  const summary = daysCame
    ? `جه ${pl(daysCame, 'time')} في آخر 12 أسبوع، يعني حوالي ${perWeek.toFixed(1)} مرة في الأسبوع. أكتر يوم بيجي فيه ${DAY_LONG[fav]}.`
    : 'مجاش ولا مرة في آخر 12 أسبوع.';
  return h('section', { class: 'card', 'aria-labelledby': 'hh' },
    h('div', { class: 'card-head' }, h('h2', { id: 'hh' }, 'الحضور في آخر 12 أسبوع'), h('span', { class: 'muted' }, cnt(visits, 'visit', 'مفيش زيارات'))),
    h('div', { class: 'card-pad heat-wrap' },
      h('div', { class: 'heat-box' }, grid,
        h('div', { class: 'heat-legend', 'aria-hidden': 'true' }, h('span', { class: 'cell cell-0' }), h('span', null, 'مجاش'), h('span', { class: 'cell cell-1' }), h('span', null, 'جه'), h('span', { class: 'cell cell-0 cell-today' }), h('span', null, 'النهارده'), h('span', { class: 'heat-dir' }, 'الأسابيع من اليمين للشمال، الأحدث على الشمال'))),
      h('div', { class: 'heat-side' },
        h('dl', { class: 'heat-stats' },
          h('div', null, h('dt', null, 'أيام الحضور'), h('dd', { class: 'tnum' }, num(daysCame))),
          h('div', null, h('dt', null, 'في الأسبوع'), h('dd', { class: 'tnum' }, daysCame ? perWeek.toFixed(1) : '0')),
          h('div', null, h('dt', null, 'أكتر يوم'), h('dd', null, daysCame ? DAY_LONG[fav] : 'مفيش'))),
        h('p', { class: 'heat-sum' }, summary))));
}

function editMember(m) {
  const f = memberFields(m);
  const danger = h('div', { class: 'danger-zone' }, h('div', null, h('b', null, 'شيل العضو من القوايم'), h('p', { class: 'sub' }, 'هيختفي من الأعضاء والاستقبال، وحجوزات الحصص الجاية هتتلغي. مدفوعاته هتفضل محسوبة في التقارير، وتقدر ترجّعه من ملفه.')),
    h('button', { class: 'btn btn-danger btn-sm', type: 'button', onclick: async (e) => {
      const dlg = e.target.closest('dialog');
      if (!(await confirmBox(`شيل ${m.name}`, `${m.name} هيتشال من قايمة الأعضاء والاستقبال، وحجوزاته في الحصص الجاية هتتلغي. مدفوعاته هتفضل في التقارير زي ما هي.`, { ok: 'شيله من القوايم', danger: true }))) return;
      const D = db(); const t = mem(m.id); if (!t) return;
      const now = Date.now();
      t.archived = true;
      D.bookings = D.bookings.filter((b) => !(b.mid === t.id && clsOf(b.cid) && at(b.date, clsOf(b.cid).time) > now));
      if (deskSel === t.id) deskSel = null;
      if (dlg && dlg.open) dlg.close('x');
      if (!commit()) return;
      toast(`اتشال ${t.name} من القوايم، ومدفوعاته لسه في التقارير`); router.go('members');
    } }, icon(I.trash, 'ic-sm'), 'شيل العضو'));
  formDialog({
    title: 'تعديل بيانات العضو', size: 'lg', okLabel: 'احفظ', okIcon: I.check, body: Object.values(f), extra: danger,
    onOk: () => {
      const v = validateMember(f, m.id); if (!v) return false;
      const t = mem(m.id); if (!t) return true;
      Object.assign(t, v);
      if (commit()) toast('اتحفظت البيانات');
      return true;
    },
  });
}

// ------------------------------------------------------------------ plans
// Each plan is drawn as a weight plate: the longer the plan, the bigger the plate, with its length printed on the face.
// Personal training plates are red bumpers sized by the number of sessions.
function plate(p, sizeIdx) {
  const s = document.createElementNS(SVG_NS, 'svg');
  s.setAttribute('viewBox', '0 0 140 140'); s.setAttribute('class', `plate${p.kind === 'pt' ? ' plate-pt' : ''}`); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
  const mk = (tag, attrs, text) => { const e = document.createElementNS(SVG_NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); if (text) e.textContent = text; s.appendChild(e); return e; };
  const R = [47, 53, 59, 65][sizeIdx] ?? 53;
  const c = 70;
  mk('ellipse', { cx: c, cy: c + R + 2, rx: R * 0.8, ry: 3.5, class: 'pl-shadow' });
  mk('circle', { cx: c, cy: c, r: R, class: 'pl-body' });
  mk('circle', { cx: c, cy: c, r: R - 4.5, class: 'pl-lip' });
  const ticks = Math.round(R * 0.9);
  for (let i = 0; i < ticks; i++) {
    const a = (i / ticks) * Math.PI * 2;
    mk('line', { x1: c + Math.cos(a) * (R - 2.2), y1: c + Math.sin(a) * (R - 2.2), x2: c + Math.cos(a) * (R - 0.6), y2: c + Math.sin(a) * (R - 0.6), class: 'pl-knurl' });
  }
  const inner = R * 0.47;
  mk('circle', { cx: c, cy: c, r: inner, class: 'pl-groove' });
  mk('path', { d: `M${c - R * 0.8} ${c - R * 0.36}A${R * 0.88} ${R * 0.88} 0 0 1 ${c - R * 0.36} ${c - R * 0.8}`, class: 'pl-shine' });
  // printed face: the number above the hub, the unit below it
  const months = Math.round(p.days / 30);
  const big = p.kind === 'pt' ? String(p.sessions) : months >= 12 ? '1' : String(months);
  const unit = p.kind === 'pt' ? (p.sessions >= 3 && p.sessions <= 10 ? 'حصص' : 'حصة') : months >= 12 ? 'سنة' : months === 1 ? 'شهر' : 'شهور';
  const band = (R - 4.5 + inner) / 2;
  mk('text', { x: c, y: c - band + R * 0.1, 'text-anchor': 'middle', class: 'pl-num', 'font-size': (R * 0.32).toFixed(1) }, big);
  mk('text', { x: c, y: c + band + R * 0.08, 'text-anchor': 'middle', class: 'pl-unit', 'font-size': Math.max(10.5, R * 0.2).toFixed(1) }, unit);
  mk('circle', { cx: c, cy: c, r: inner * 0.62, class: 'pl-hub' });
  mk('circle', { cx: c, cy: c, r: inner * 0.27, class: 'pl-hole' });
  return s;
}
function memberWord(n, pt) {
  if (!n) return pt ? 'مفيش حد بيتدرب عليها دلوقتي' : 'مفيش حد مشترك فيها دلوقتي';
  const tail = pt ? (n === 1 || n > 10 ? 'بيتدرب دلوقتي' : 'بيتدربوا دلوقتي') : (n === 1 ? 'مشترك فيها' : n === 2 || n <= 10 ? 'مشتركين فيها' : 'مشترك فيها');
  return [n > 2 ? h('b', { class: 'tnum' }, num(n)) : null, `${n > 2 ? ' ' + (n <= 10 ? 'أعضاء' : 'عضو') : n === 1 ? 'عضو واحد' : 'عضوين'} ${tail}`];
}
function viewPlans() {
  const counts = new Map();
  const bump = (k) => counts.set(k, (counts.get(k) || 0) + 1);
  for (const m of liveMembers()) {
    const st = state(m);
    if (st.cur) bump(st.cur.plan);
    if (st.pt) bump(st.pt.plan);
  }
  const gym = db().plans.filter((p) => p.kind === 'gym'); const pts = db().plans.filter((p) => p.kind === 'pt');
  const monthly = gym[0].price;
  const card = (p, i) => {
    const months = Math.round(p.days / 30);
    const perMonth = p.kind === 'gym' && months > 1 ? p.price / months : 0;
    const save = perMonth ? Math.round((1 - perMonth / monthly) * 100) : 0;
    const sizeIdx = p.kind === 'pt' ? (p.sessions > 8 ? 2 : 0) : i;
    return h('article', { class: ['card', 'plan', p.kind === 'pt' && 'plan-pt'], 'aria-labelledby': `pl-${p.id}` },
      h('div', { class: 'plan-art' }, plate(p, sizeIdx), h('span', { class: 'plan-kg' }, p.kind === 'gym' ? (months >= 12 ? 'سنة' : months === 1 ? 'شهر' : `${months} شهور`) : pl(p.sessions, 'ses'))),
      h('div', { class: 'plan-body' },
        h('h3', { id: `pl-${p.id}` }, p.name),
        h('p', { class: 'plan-price' }, h('b', { class: 'num' }, num(p.price)), h('span', null, 'جنيه')),
        h('p', { class: 'sub' }, p.kind === 'pt' ? `${pl(p.sessions, 'ses')} صالحين ${pl(p.days, 'day')} · الحصة بـ ${money(p.price / p.sessions)}` : perMonth ? `يعني ${money(perMonth)} في الشهر${save > 0 ? `، توفير ${num(save)}% عن الشهري` : ''}` : `${pl(p.days, 'day')}، تتجدد كل شهر`),
        h('div', { class: 'plan-foot' },
          h('span', { class: 'plan-n' }, memberWord(counts.get(p.id) || 0, p.kind === 'pt')),
          h('button', { class: 'btn btn-sm', type: 'button', 'data-k': `plan|${p.id}`, onclick: () => editPrice(p), 'aria-label': `عدّل سعر ${p.name}` }, icon(I.edit, 'ic-sm'), 'عدّل السعر'))));
  };
  page('plans', 'الباقات والأسعار',
    pageHead('الباقات والأسعار', 'أي تعديل في السعر بيتطبق على الاشتراكات الجديدة والتجديد بس. الاشتراكات الحالية بتفضل بسعرها.'),
    h('h2', { class: 'sec-h' }, 'اشتراكات الجيم'),
    h('div', { class: 'plans' }, gym.map(card)),
    h('h2', { class: 'sec-h' }, 'التدريب الشخصي'),
    h('div', { class: 'plans plans-pt' }, pts.map(card)),
    h('section', { class: 'card coaches', 'aria-labelledby': 'coh' },
      h('div', { class: 'card-head' }, h('h2', { id: 'coh' }, 'الكباتن'), h('span', { class: 'muted' }, pl(db().coaches.length, 'coach'))),
      h('ul', { class: 'list' }, db().coaches.map((c) => {
        const n = db().classes.filter((k) => k.coach === c.id).length;
        const pt = liveMembers().filter((m) => state(m).pt && state(m).pt.coach === c.id).length;
        return h('li', null, h('span', { class: 'avatar av-sm av-coach', 'aria-hidden': 'true' }, initials(c.name.replace('كابتن ', ''))),
          h('span', { class: 'grow' }, h('b', null, c.name), h('span', { class: 'sub block' }, c.spec)),
          h('span', { class: 'sub coach-load' }, `${cnt(n, 'ses', 'مفيش حصص')} في الأسبوع${pt ? ` · تدريب شخصي مع ${cnt(pt, 'member')}` : ''}`));
      }))));
}
function editPrice(p) {
  const f = numField({ label: 'السعر الجديد (جنيه)', name: 'price', value: p.price, required: true, hint: `السعر الحالي ${money(p.price)}` });
  formDialog({
    title: `سعر ${p.name}`, size: 'sm', okLabel: 'احفظ السعر', okIcon: I.check, formClass: 'form', body: f,
    onOk: () => {
      const v = readInt(f, 1, MAX_PAY, `اكتب سعر من 1 لـ ${num(MAX_PAY)} جنيه`);
      if (v === null) { f.input.focus(); return false; }
      const t = idx().plan.get(p.id); if (!t) return true;
      t.price = v;
      if (commit()) toast(`سعر ${t.name} بقى ${money(v)}`);
      return true;
    },
  });
}

// ------------------------------------------------------------------ classes
let weekOff = null; let mobileDay = null;
const mqNarrow = window.matchMedia('(max-width: 899px)');
mqNarrow.addEventListener('change', () => { if (router.current && router.current.name === 'classes') viewClasses(); });
const classStart = (c, date) => at(date, c.time);
const classEndHM = (c) => { const [H, M] = c.time.split(':').map(Number); const t = H * 60 + M + c.dur; return `${String(Math.floor(t / 60) % 24).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const booked = (c, date) => db().bookings.filter((b) => b.cid === c.id && b.date === date);

function viewClasses() {
  const T = today();
  if (weekOff === null) { // after the week's last class, open on next week
    const sat0 = satOf(T);
    weekOff = db().classes.some((c) => classStart(c, iso(addDays(sat0, c.day))) > Date.now()) ? 0 : 1;
  }
  const sat = iso(addDays(satOf(T), weekOff * 7));
  const days = Array.from({ length: 7 }, (_, i) => iso(addDays(sat, i)));
  if (!mobileDay || !days.includes(mobileDay)) mobileDay = days.includes(T) ? T : days[0];
  const narrow = mqNarrow.matches;
  const shown = narrow ? [mobileDay] : days;
  const totalBooked = days.reduce((t, d) => t + sum(db().classes.filter((c) => c.day === dayIdx(d)), (c) => booked(c, d).length), 0);
  const totalCap = days.reduce((t, d) => t + sum(db().classes.filter((c) => c.day === dayIdx(d)), (c) => c.cap), 0);
  const grid = h('div', { class: ['week', narrow && 'week-one'] }, shown.map((date) => {
    const list = db().classes.filter((c) => c.day === dayIdx(date)).sort((a, b) => a.time.localeCompare(b.time));
    return h('div', { class: 'day-col' },
      h('div', { class: ['day-h', date === T && 'is-today'] }, h('b', null, dayName(date)), h('span', null, fmtDate(date))),
      list.length ? list.map((c) => classBlock(c, date)) : h('p', { class: 'day-off' }, 'مفيش حصص'));
  }));
  page('classes', 'جدول الحصص',
    h('div', { class: 'phead' },
      h('div', { class: 'phead-art' }, svg(WATCH, 'watch-art'), h('div', null, h('span', { class: 'kicker' }, `${fmtDate(days[0])} إلى ${fmtDate(days[6], { year: true })}`), h('h1', null, 'جدول الحصص'),
        h('p', null, `${cnt(totalBooked, 'booking', 'مفيش حجوزات')} من ${pl(totalCap, 'seat')}. دوس على أي حصة عشان تحجز لعضو أو تلغي حجز.`))),
      h('div', { class: 'actions' }, kseg('wk', [[0, 'الأسبوع ده'], [1, 'الأسبوع الجاي']], weekOff, (v) => { weekOff = Number(v); mobileDay = null; viewClasses(); }, 'الأسبوع'))),
    narrow ? h('div', { class: 'toolbar seg-scroll' }, kseg('cday', days.map((d) => [d, `${DAY_SHORT[dayIdx(d)]} ${toDate(d).getDate()}`]), mobileDay, (v) => { mobileDay = v; viewClasses(); }, 'اختار اليوم')) : null,
    h('div', { class: 'legend' }, h('span', null, h('span', { class: 'lg lg-ladies' }), 'حصة سيدات'), h('span', null, h('span', { class: 'lg lg-full' }), 'كاملة'), h('span', null, h('span', { class: 'lg lg-past' }), 'خلصت')),
    grid);
}
function classBlock(c, date) {
  const n = booked(c, date).length; const past = classStart(c, date) < Date.now(); const full = n >= c.cap;
  const bar = h('span', { class: 'cap' }, h('span', { class: 'cap-in' }));
  bar.firstChild.style.width = `${Math.min(100, (n / c.cap) * 100)}%`;
  return h('button', { type: 'button', 'data-k': `cls|${c.id}|${date}`, class: ['cls', `ct-${c.type}`, c.ladies && 'cls-ladies', past && 'cls-past', full && 'cls-full'], onclick: () => classDialog(c, date),
    'aria-label': `${typeName(c.type)} ${fmtTime(c.time)} مع ${coachName(c.coach)}، محجوز ${num(n)} من ${num(c.cap)}${c.ladies ? '، سيدات' : ''}${past ? '، خلصت' : full ? '، كاملة' : ''}` },
    h('span', { class: 'cls-t tnum' }, fmtTime(c.time)),
    h('span', { class: 'cls-name' }, typeName(c.type), c.ladies ? h('span', { class: 'cls-tag' }, 'سيدات') : null),
    h('span', { class: 'cls-coach ellip' }, `ك. ${coachName(c.coach).replace('كابتن ', '').split(' ')[0]}`),
    h('span', { class: 'cls-cap' }, bar, h('span', { class: 'num' }, `${num(n)}/${num(c.cap)}`)));
}
function classDialog(c, date) {
  const body = h('div', { class: 'cd' });
  const status = dlgStatus();
  let q = '';
  let dlg = null;
  const render = () => {
    const list = booked(c, date);
    const past = classStart(c, date) < Date.now();
    const full = list.length >= c.cap;
    const bar = h('span', { class: 'cap cap-lg' }, h('span', { class: 'cap-in' }));
    bar.firstChild.style.width = `${Math.min(100, (list.length / c.cap) * 100)}%`;
    const search = h('input', { type: 'search', value: q, placeholder: 'اسم العضو أو الكود أو الموبايل', 'aria-label': 'دوّر على عضو عشان تحجزله', autocomplete: 'off', maxlength: 40 });
    const res = h('ul', { class: 'list cd-res', 'aria-label': 'نتايج' });
    const drawRes = () => {
      q = search.value.slice(0, 40);
      if (!q.trim()) { mount(res, h('li', { class: 'muted' }, 'اكتب اسم أو كود عشان تلاقي العضو.')); return; }
      const found = lookup(q).slice(0, 6);
      mount(res, found.length ? found.map((m) => {
        const already = list.some((b) => b.mid === m.id);
        const why = bookReason(c, date, m, list);
        return h('li', null, avatar(m, 'av-sm'), h('span', { class: 'grow' }, h('span', { class: 'block ellip' }, m.name), h('span', { class: 'sub' }, h('span', { class: 'num' }, m.code), why && !already ? ` · ${why}` : '')),
          already ? badge('محجوز', 'ok') : h('button', { class: 'btn btn-sm', type: 'button', disabled: !!why, onclick: () => { book(c, date, m); } }, 'احجز'));
      }) : h('li', { class: 'muted' }, 'مفيش عضو بالبيانات دي.'));
    };
    search.addEventListener('input', debounce(drawRes, 100));
    drawRes();
    mount(body,
      h('div', { class: 'cd-info' },
        h('p', null, h('b', null, coachName(c.coach)), ` · ${c.room} · ${pl(c.dur, 'min')}`),
        h('p', { class: 'muted' }, `${dayName(date)} ${fmtDate(date, { year: true })} من ${fmtTime(c.time)} لـ ${fmtTime(classEndHM(c))}`),
        c.ladies ? h('p', null, badge('حصة سيدات', 'acc')) : null),
      h('div', { class: 'cd-cap' }, bar, h('span', null, h('b', { class: 'num' }, `${num(list.length)}/${num(c.cap)}`), past ? '' : full ? ' كاملة' : ` باقي ${pl(c.cap - list.length, 'seat')}`)),
      h('h3', { class: 'cd-h' }, past ? 'كانوا حاجزين' : 'المحجوزين'),
      list.length ? h('ul', { class: 'list cd-list' }, list.map((b) => {
        const m = mem(b.mid); if (!m) return null;
        return h('li', null, avatar(m, 'av-sm'), m.archived ? h('span', { class: 'grow ellip' }, m.name) : h('a', { class: 'grow ellip row-link', href: `#/member/${m.id}`, onclick: () => { if (dlg) dlg.close('x'); } }, m.name),
          past ? null : h('button', { class: 'icon-btn', type: 'button', 'aria-label': `الغي حجز ${m.name}`, onclick: () => cancelBooking(b, m) }, icon(I.x)));
      })) : h('p', { class: 'muted' }, past ? 'محدش كان حاجز.' : 'لسه محدش حجز.'),
      past ? h('p', { class: 'sub cd-past' }, 'الحصة دي خلصت، مينفعش تحجز أو تلغي فيها.')
        : full ? h('p', { class: 'cd-full', role: 'note' }, icon(I.alert, 'ic-sm'), 'الحصة كاملة. الغي حجز عشان تفضي مكان.')
          : h('div', { class: 'cd-add' }, h('h3', { class: 'cd-h' }, 'احجز لعضو'), h('div', { class: 'search' }, icon(I.search), search), res),
      status);
  };
  function book(cls, d, m) {
    const list = booked(cls, d);
    const why = bookReason(cls, d, m, list);
    if (why) { say(status, why, 'warn'); return; }
    db().bookings.push({ id: uid('b'), cid: cls.id, date: d, mid: m.id });
    if (!commit()) { if (dlg && dlg.open) dlg.close('x'); return; }
    q = ''; render(); say(status, `اتحجز ${m.name} في ${typeName(cls.type)}`);
    const inp = body.querySelector('input[type=search]'); if (inp) inp.focus(); else body.querySelector('.icon-btn, a')?.focus();
  }
  function cancelBooking(b, m) {
    db().bookings = db().bookings.filter((x) => x.id !== b.id);
    if (!commit()) { if (dlg && dlg.open) dlg.close('x'); return; }
    render(); say(status, `اتلغى حجز ${m.name}`);
    const inp = body.querySelector('input[type=search]'); if (inp) inp.focus(); else (body.querySelector('.cd-list .icon-btn') || dlg.querySelector('.dlg-foot .btn'))?.focus();
  }
  render();
  dlg = openDialog({ title: `${typeName(c.type)} · ${dayName(date)} ${fmtTime(c.time)}`, body, size: 'md', actions: [{ label: 'تمام', kind: 'primary' }] }).el;
}
function bookReason(c, date, m, list) {
  if (classStart(c, date) < Date.now()) return 'الحصة خلصت';
  if (list.length >= c.cap) return 'الحصة كاملة';
  if (list.some((b) => b.mid === m.id)) return 'محجوز بالفعل';
  if (c.ladies && m.gender !== 'f') return 'الحصة للسيدات بس';
  const st = state(m);
  const gym = st.all.filter((s) => planOf(s.plan).kind === 'gym');
  const cover = gym.find((s) => s.start <= date && date <= s.end);
  if (!cover) return 'مفيش اشتراك ساري يوم الحصة';
  if (cover.freeze && cover.freeze.days && cover.freeze.from <= date && date < freezeEnd(cover)) return 'الاشتراك متجمد يوم الحصة';
  return '';
}

// ------------------------------------------------------------------ reports
let soonAll = false; const SOON_MAX = 8;
function viewReports() {
  const T = today();
  const ym = T.slice(0, 7);
  const lastD = new Date(toDate(T).getFullYear(), toDate(T).getMonth() - 1, 1);
  const lym = iso(lastD).slice(0, 7);
  const pays = db().pays.filter((p) => p.date <= T);
  const thisM = pays.filter((p) => p.date.slice(0, 7) === ym);
  const lastM = pays.filter((p) => p.date.slice(0, 7) === lym);
  const dom = toDate(T).getDate();
  const lastSame = lastM.filter((p) => Number(p.date.slice(8)) <= dom);
  const rThis = sum(thisM, (p) => p.amount); const rLast = sum(lastM, (p) => p.amount); const rSame = sum(lastSame, (p) => p.amount);
  const diff = rSame ? Math.round(((rThis - rSame) / rSame) * 100) : 0;
  const newThis = db().members.filter((m) => m.joined.slice(0, 7) === ym && m.joined <= T).length;
  const newLast = db().members.filter((m) => m.joined.slice(0, 7) === lym).length;
  const owed = sum(liveMembers(), (m) => state(m).due);
  const since30 = Date.now() - 30 * 86400000;
  const c30 = db().checkins.filter((c) => c.t >= since30 && c.t <= Date.now());
  const monthLabel = (s) => fmtDate(s + '-01').split(' ')[1];

  // last 6 months of money actually received
  const months = Array.from({ length: 6 }, (_, i) => iso(new Date(toDate(T).getFullYear(), toDate(T).getMonth() - 5 + i, 1)).slice(0, 7));
  const monthRev = months.map((mo) => ({ mo, v: sum(pays.filter((p) => p.date.slice(0, 7) === mo), (p) => p.amount) }));
  const maxRev = Math.max(1, ...monthRev.map((x) => x.v));
  const revChart = h('div', { class: 'mcols', role: 'img', 'aria-label': `الإيراد في آخر 6 شهور: ${monthRev.map((x) => `${monthLabel(x.mo)} ${money(x.v)}${x.mo === ym ? ' لحد النهارده' : ''}`).join('، ')}` },
    monthRev.map((x) => {
      const bar = h('span', { class: ['col-bar', x.mo === ym && 'col-hi'] }); bar.style.height = `${Math.max(2, (x.v / maxRev) * 100)}%`;
      return h('div', { class: ['col-i', x.mo === ym && 'col-now'], 'aria-hidden': 'true' }, h('span', { class: 'col-v tnum' }, (x.v / 1000).toFixed(1).replace('.0', '')), h('span', { class: 'col-track' }, bar), h('span', { class: 'col-l' }, monthLabel(x.mo)));
    }));

  // revenue by plan this month (plans with no sales this month are left out)
  const byPlan = db().plans.map((p) => ({ p, v: sum(thisM.filter((x) => x.plan === p.id), (x) => x.amount), n: thisM.filter((x) => x.plan === p.id).length })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const maxPlan = Math.max(1, ...byPlan.map((x) => x.v));

  // check-ins by hour (average per day, last 30 days)
  const hours = Array.from({ length: 24 - GYM.open }, (_, i) => i + GYM.open);
  const perHour = new Map(hours.map((x) => [x, 0]));
  c30.forEach((c) => { const x = new Date(c.t).getHours(); if (perHour.has(x)) perHour.set(x, perHour.get(x) + 1); });
  const peakH = hours.reduce((a, b) => (perHour.get(b) > perHour.get(a) ? b : a), GYM.open);
  const maxHr = Math.max(0.1, ...hours.map((x) => perHour.get(x) / 30));
  const hourChart = h('div', { class: 'hchart', role: 'img', 'aria-label': `متوسط الدخول في اليوم حسب الساعة، أزحم ساعة ${hourLabel(peakH)}: ${hours.map((x) => `${hourLabel(x)} ${(perHour.get(x) / 30).toFixed(1)}`).join('، ')}` },
    h('div', { class: 'hc-bars', 'aria-hidden': 'true' }, hours.map((x) => {
      const v = perHour.get(x) / 30;
      const bar = h('span', { class: ['hc-bar', x === peakH && 'hc-hi'] }); bar.style.height = `${Math.max(2, (v / maxHr) * 100)}%`;
      return h('span', { class: 'hc-col', title: `${hourLabel(x)}: ${v.toFixed(1)} في اليوم` }, bar);
    })),
    h('div', { class: 'hc-axis', 'aria-hidden': 'true' }, hours.map((x) => h('span', null, (x - GYM.open) % 3 === 0 ? hourLabel(x) : ''))));

  // expiring within 7 days
  const soon = liveMembers().map((m) => ({ m, st: state(m) })).filter((x) => x.st.status === 'soon').sort((a, b) => a.st.daysLeft - b.st.daysLeft);

  page('reports', 'التقارير',
    pageHead('تقارير المدير', `الأرقام محسوبة من الفلوس اللي اتدفعت فعلا والحضور المتسجل في النظام لحد ${fmtTime(hhmm(Date.now()))} النهارده.`, null, `${fmtDate(T, { day: true, year: true })}`),
    h('div', { class: 'stats' },
      stat('إيراد الشهر ده', h('span', { class: 'tnum' }, money(rThis)), !rSame ? 'مفيش مقارنة' : dom < 5 ? `أول أيام الشهر · نفس الأيام اللي فاتت ${money(rSame)}` : diff === 0 ? 'زي نفس الفترة الشهر اللي فات' : `${diff > 0 ? 'أعلى' : 'أقل'} بـ ${num(Math.abs(diff))}% من نفس الفترة الشهر اللي فات`, I.wallet, true),
      stat('الشهر اللي فات', h('span', { class: 'tnum' }, money(rLast)), cnt(lastM.length, 'op', 'مفيش عمليات دفع'), I.chart),
      stat('أعضاء جدد', h('span', { class: 'tnum' }, num(newThis)), `الشهر ده · اللي فات ${num(newLast)}`, I.userPlus),
      stat('دخول في اليوم', h('span', { class: 'tnum' }, num(c30.length / 30)), 'متوسط آخر 30 يوم', I.pulse)),
    owed ? h('p', { class: 'owed-note' }, icon(I.wallet, 'ic-sm'), `فلوس لسه على الأعضاء: ${money(owed)}. مش محسوبة في الإيراد لحد ما تتدفع.`, h('a', { class: 'linkish', href: '#/members', onclick: () => { mFilter = 'due'; mQuery = ''; } }, 'شوف مين')) : null,
    h('div', { class: 'grid g2' },
      h('section', { class: 'card', 'aria-labelledby': 'r1' }, h('div', { class: 'card-head' }, h('h2', { id: 'r1' }, 'الإيراد في آخر 6 شهور'), h('span', { class: 'muted' }, 'بالألف جنيه، والعمود الملوّن هو الشهر ده')), h('div', { class: 'card-pad' }, revChart)),
      h('section', { class: 'card', 'aria-labelledby': 'r2' }, h('div', { class: 'card-head' }, h('h2', { id: 'r2' }, 'إيراد الشهر ده حسب الباقة'), h('span', { class: 'muted tnum' }, money(rThis))),
        byPlan.length ? h('ul', { class: 'hbars' }, byPlan.map((x) => {
          const fill = h('span', { class: ['hb-in', x.p.kind === 'pt' && 'hb-pt'] }); fill.style.width = `${(x.v / maxPlan) * 100}%`;
          return h('li', null, h('div', { class: 'hb-top' }, h('span', null, x.p.name), h('b', { class: 'tnum' }, money(x.v))), h('span', { class: 'hb' }, fill), h('span', { class: 'sub' }, `${cnt(x.n, 'op')} · ${rThis ? Math.round((x.v / rThis) * 100) : 0}%`));
        })) : h('p', { class: 'card-pad muted' }, 'مفيش مبيعات الشهر ده لسه.'))),
    h('div', { class: 'grid g2w mt16' },
      h('section', { class: 'card', 'aria-labelledby': 'r3' }, h('div', { class: 'card-head' }, h('h2', { id: 'r3' }, 'الزحمة حسب الساعة'), h('span', { class: 'muted' }, `متوسط آخر 30 يوم · الأزحم ${hourLabel(peakH)}`)),
        h('div', { class: 'card-pad' }, hourChart, h('p', { class: 'sub chart-note' }, 'كل عمود هو متوسط اللي دخلوا في الساعة دي في اليوم، من 6 الصبح لـ 11 بالليل.'))),
      h('section', { class: 'card', 'aria-labelledby': 'r4' }, h('div', { class: 'card-head' }, h('h2', { id: 'r4' }, 'اشتراكات هتخلص خلال أسبوع'), h('span', { class: 'muted' }, cnt(soon.length, 'member', 'مفيش'))),
        soon.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl tbl-stack stbl' },
          h('caption', { class: 'sr' }, 'اشتراكات هتخلص خلال أسبوع'),
          h('thead', null, h('tr', null, ['العضو', 'الباقة', 'باقي', ''].map((t, i) => h('th', { scope: 'col', class: i === 3 ? 't-end' : null }, t || h('span', { class: 'sr' }, 'تذكير'))))),
          h('tbody', null, (soonAll ? soon : soon.slice(0, SOON_MAX)).map(({ m, st }) => h('tr', null,
            h('td', { class: 't-main' }, h('a', { class: 'row-link', href: `#/member/${m.id}`, 'data-k': `rep|${m.id}|open` }, m.name)),
            h('td', { 'data-l': 'الباقة', class: 'c-plan' }, planOf(st.cur.plan).short),
            h('td', { 'data-l': 'باقي', class: 'c-left' }, h('span', { class: 'left left-soon' }, leftText(st))),
            h('td', { class: 't-end c-act', 'data-l': '' }, copyReminderBtn(m, 'btn-sm', `rep|${m.id}|copy`)))))))
          : h('p', { class: 'card-pad muted' }, 'مفيش اشتراكات هتخلص الأسبوع ده.'),
        soon.length > SOON_MAX ? h('button', { type: 'button', class: 'log-more', 'data-k': 'rep|more', 'aria-expanded': String(soonAll), onclick: () => { soonAll = !soonAll; viewReports(); } }, soonAll ? `اعرض أول ${num(SOON_MAX)} بس` : `اعرض الكل (${num(soon.length)})`) : null)));
}

// ------------------------------------------------------------------ not found and start
function notFound() {
  page('desk', 'مش موجود', empty(LOST, 'الصفحة دي مش موجودة', 'ممكن يكون الرابط غلط أو البيانات اترجعت للأصل.', h('a', { class: 'btn btn-primary', href: '#/desk' }, 'رجوع للاستقبال')));
}

const router = createRouter({
  desk: viewDesk, members: viewMembers, member: viewMember, plans: viewPlans, classes: viewClasses, reports: viewReports,
}, 'desk');
buildShell();
store.onChange(() => router.refresh());
router.start();

// Keep the clock and the live panel fresh. A new day, opening or closing time always redraws (keeping focus on the same control);
// otherwise the desk redraws only when nobody is typing and no dialog is open.
setInterval(() => {
  tickClock();
  if (document.querySelector('dialog[open]')) return;
  const a = document.activeElement;
  const typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && a.value;
  if (today() !== shownDay || isOpen() !== shownOpen) {
    if (typing) return;
    deskFocus = !!a && a.id === 'scan';
    router.refresh();
    return;
  }
  if (typing) return;
  if (router.current?.name === 'desk' && (!a || a === document.body || a === content || a.id === 'scan')) { deskFocus = !!a && a.id === 'scan'; router.refresh(); }
}, 30000);
