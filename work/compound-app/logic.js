import { iso, day } from '../_kit/kit.js';
export const FEE = 350;
export const REQ = { new: 'اتبعت', work: 'الفني شغال', done: 'خلص' };
export const totals = (d) => { const paid = d.units.filter((u) => u.paid).length, back = d.units.reduce((a, u) => a + u.owe, 0), col = paid * FEE + d.extra, spent = d.exp.reduce((a, e) => a + e.amt, 0); return { paid, back, col, due: d.units.length * FEE, spent, bal: d.open + col - spent }; };
/** settles this month and any older months in one go */
export function payUnit(d, n) { const u = d.units.find((x) => x.n === n); if (!u || (u.paid && !u.owe)) return 0; const old = u.owe, amt = old + (u.paid ? 0 : FEE); d.extra += old; u.owe = 0; u.paid = true; return amt; }
export function addExp(d, t, amt) { amt = Math.round(Number(amt)); if (!t.trim() || !(amt > 0)) return 'اكتب البند والمبلغ'; if (amt > totals(d).bal) return 'المبلغ أكبر من رصيد الصندوق'; d.exp.unshift({ t: t.trim(), amt, date: iso(day(0)), no: ++d.no }); return null; }
export function pass(d, name, date, rnd = Math.random) { let c; do c = String(1000 + Math.floor(rnd() * 9000)); while (d.vis.some((v) => v.code === c)); const v = { code: c, name: name.trim(), date, unit: d.me, in: null }; d.vis.unshift(v); return v; }
export function gate(d, code, today) { const v = d.vis.find((x) => x.code === code.trim()); if (!v) return { ok: false, t: 'الكود ده مش موجود' }; if (v.in) return { ok: false, t: 'الكود اتستخدم قبل كده' }; if (v.date !== today) return { ok: false, t: 'التصريح مش ليوم النهارده' }; return { ok: true, v, t: `${v.name}، زيارة لشقة ${v.unit}` }; }
export const seed = () => ({ v: 1, me: 7, tab: 'home', open: 2150, extra: 0, no: 88,
  units: [['م. سامح', 1, 0], ['أسرة فوزي', 1, 0], ['د. ليلى', 1, 0], ['أ. رأفت', 0, 350], ['أم كريم', 1, 0], ['أ. وائل', 1, 0], ['أ. طارق', 0, 0], ['أسرة شنودة', 1, 0], ['أ. ماهر', 0, 700], ['م. نهى', 1, 0], ['أ. جمال', 1, 0], ['أسرة الديب', 0, 0]].map(([name, p, owe], i) => ({ n: i + 1, name, paid: !!p, owe })),
  exp: [['صيانة الأسانسير الشهرية', 900, -3], ['كهربا السلم والموتور', 640, -6], ['مرتب عم حسن (الحراسة)', 1500, -9], ['منظفات', 185, -12]].map(([t, amt, o], i) => ({ t, amt, date: iso(day(o)), no: 88 - i })),
  req: [{ id: 'r1', t: 'لمبة الدور التالت محروقة', unit: 8, st: 'work', date: iso(day(-1)) }, { id: 'r2', t: 'تسريب ميه عند العداد', unit: 7, st: 'new', date: iso(day(0)) }, { id: 'r3', t: 'باب العمارة بيقفل بصعوبة', unit: 2, st: 'done', date: iso(day(-8)) }],
  vis: [{ code: '4172', name: 'فني تكييف', date: iso(day(0)), unit: 7, in: null }, { code: '2980', name: 'أحمد (قريب)', date: iso(day(-2)), unit: 7, in: '6:20 م' }],
  poll: { q: 'نركّب كاميرات على المدخل بـ 4,800 جنيه؟', yes: [1, 2, 5, 8, 10], no: [4, 11] } });
