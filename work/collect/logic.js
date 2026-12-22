import { iso, day } from '../_kit/kit.js';
export const STAGES = [
  { id: 'soon', name: 'قبل الميعاد', from: -3, to: -1, msg: 'أهلاً {الاسم}، بنفكرك إن قسط {المبلغ} بتاع {السلعة} ميعاده {التاريخ}. شكراً لالتزامك.' },
  { id: 'due', name: 'يوم الميعاد', from: 0, to: 0, msg: 'أهلاً {الاسم}، النهارده ميعاد قسط {المبلغ} بتاع {السلعة}. تقدر تدفع في المحل أو على المحفظة.' },
  { id: 'late1', name: 'متأخر لحد أسبوع', from: 1, to: 7, msg: 'أهلاً {الاسم}، قسط {المبلغ} عدّى ميعاده بـ{الأيام}. لو فيه ظرف كلمنا ونحدد يوم يناسبك.' },
  { id: 'late2', name: 'متأخر لحد شهر', from: 8, to: 30, msg: '{الاسم}، عليك {المتأخر} متأخرين من {التاريخ}. محتاجين نتفق على ميعاد سداد خلال يومين.' },
  { id: 'late3', name: 'أكتر من شهر', from: 31, to: 9999, msg: '{الاسم}، المتأخر عليك وصل {المتأخر}. برجاء المرور على المحل لتسوية الحساب.' }];
const DAY = 864e5; export const diff = (a, b) => Math.round((Date.parse(a + 'T12:00') - Date.parse(b + 'T12:00')) / DAY);
const addM = (d, n) => { const [y, m, dd] = d.split('-').map(Number), last = new Date(y, m - 1 + n + 1, 0).getDate(); return iso(new Date(y, m - 1 + n, Math.min(dd, last), 12)); };
/** equal instalments in whole pounds; the last one takes the rounding so the total is exact */
export function plan({ price, down, months, rate = 0, start }) {
  const base = price - down, total = Math.round(base * (1 + rate / 100)), each = Math.floor(total / months / 5) * 5;
  return Array.from({ length: months }, (_, i) => ({ n: i + 1, date: addM(start, i), amt: i === months - 1 ? total - each * (months - 1) : each, paid: 0 }));
}
export const left = (c) => c.plan.reduce((a, p) => a + p.amt - p.paid, 0);
export function status(c, today) {
  const open = c.plan.filter((p) => p.paid < p.amt), next = open[0]; if (!next) return { done: true, days: -999, late: 0, next: null, stage: null };
  const days = diff(today, next.date), late = open.filter((p) => p.date < today).reduce((a, p) => a + p.amt - p.paid, 0);
  return { done: false, days, late, next, stage: STAGES.find((s) => days >= s.from && days <= s.to) || null };
}
/** a payment fills the oldest instalments first */
export function pay(c, amt, today) { let r = Math.min(Math.round(amt), left(c)); if (!(r > 0)) return null; const cov = []; const paid = r; for (const p of c.plan) { if (!r) break; const need = p.amt - p.paid; if (!need) continue; const x = Math.min(need, r); p.paid += x; r -= x; cov.push([p.n, x, p.paid >= p.amt]); } c.promise = null; const rec = { no: 0, amt: paid, date: today, cov, left: left(c) }; c.recs.push(rec); return rec; }
export const seed = () => {
  const T = iso(day(0)), at = (off, months) => iso(day(off - 0, new Date(addM(T, -months) + 'T12:00'))), C = (id, name, phone, item, price, down, months, off, paidN, since) => { const c = { id, name, phone, item, price, down, plan: plan({ price, down, months, rate: 15, start: at(off, since) }), recs: [], sent: null, promise: null, notes: [] }; c.plan.slice(0, paidN).forEach((p) => { p.paid = p.amt; }); return c; };
  return { v: 2, sel: 'k3', no: 214, tab: 'today', msgs: Object.fromEntries(STAGES.map((s) => [s.id, s.msg])), clients: [
    C('k1', 'أم يوسف', '01000000021', 'غسالة أوتوماتيك', 14500, 2500, 12, 2, 4, 4), C('k2', 'رضا منصور', '01000000022', 'شاشة 50 بوصة', 13200, 3000, 10, 0, 3, 3), C('k3', 'حسين عطية', '01000000023', 'تلاجة 16 قدم', 24000, 4000, 12, -5, 5, 5), C('k4', 'نجلاء حمدي', '01000000024', 'بوتاجاز 5 شعلة', 11800, 1800, 10, -19, 2, 2), C('k5', 'سعيد غالي', '01000000025', 'تكييف 1.5 حصان', 26500, 6500, 12, -8, 2, 4), C('k6', 'مريم كمال', '01000000026', 'موبايل', 9600, 1600, 8, 11, 6, 6), C('k7', 'عادل توفيق', '01000000027', 'سخان غاز', 6400, 1400, 5, -40, 5, 5), C('k8', 'هناء زكي', '01000000028', 'مكنسة', 4800, 800, 6, -1, 1, 1)] };
};
