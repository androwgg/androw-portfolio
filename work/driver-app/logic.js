export const ST = { wait: 'مستني', done: 'اتسلم', ret: 'رجع', late: 'اتأجل' };
export const WHY = ['العميل مش بيرد', 'رفض يستلم', 'العنوان غلط', 'المنتج مش زي ما طلب'];
export const next = (d) => d.stops.find((s) => s.st === 'wait');
export function sums(d) { const f = (k) => d.stops.filter((s) => s.st === k), cash = f('done').reduce((a, s) => a + (s.pre ? 0 : s.amt), 0); return { done: f('done').length, ret: f('ret').length, late: f('late').length, wait: f('wait').length, cash, hand: cash + d.float - d.spent.reduce((a, x) => a + x.amt, 0) }; }
export function finish(d, id, st, x = {}) { const s = d.stops.find((a) => a.id === id); if (!s || s.st !== 'wait') return false; if (st === 'done' && !x.sign) return false; if (st !== 'done' && !x.why) return false; Object.assign(s, { st, at: x.at || '', sign: x.sign || null, why: x.why || null }); d.settled = null; return true; }
/** what the driver hands over against what the system expects */
export function settle(d, given) { const exp = sums(d).hand, diff = Math.round(given) - exp; return { exp, given: Math.round(given), diff, ok: diff === 0 }; }
export const move = (d, id, by) => { const w = d.stops.filter((s) => s.st === 'wait'), i = w.findIndex((s) => s.id === id), t = w[i + by]; if (!t) return; const a = d.stops.indexOf(w[i]), b = d.stops.indexOf(t); [d.stops[a], d.stops[b]] = [d.stops[b], d.stops[a]]; };
const S = (id, name, area, addr, amt, x, y, o = {}) => ({ id, name, area, addr, amt, x, y, pre: false, st: 'wait', at: '', phone: '010000000' + id.slice(1), ...o });
const SG = 'M20 60C40 20 55 20 60 50S85 85 100 40 130 30 150 55 180 60 210 38';
export const seed = () => ({ v: 1, tab: 'route', float: 200, settled: null, spent: [{ t: 'بنزين', amt: 120 }], stops: [
  S('s51', 'منى صبحي', 'الدقي', '12 شارع المثال، الدور 3', 640, 86, 330, { st: 'done', at: '10:15 ص', sign: SG }), S('s52', 'عمر فريد', 'المهندسين', '5 شارع المثال، شقة 9', 1150, 150, 262, { st: 'done', at: '10:50 ص', sign: SG }), S('s53', 'سهام نجيب', 'العجوزة', '31 شارع المثال', 420, 246, 282, { st: 'ret', at: '11:20 ص', why: 'العميل مش بيرد' }),
  S('s54', 'كيرلس عادل', 'الزمالك', '8 شارع المثال، الدور 1', 890, 330, 220, { note: 'يتصل قبلها بعشر دقايق' }), S('s55', 'هدير مصطفى', 'وسط البلد', '44 شارع المثال، مكتب 12', 1320, 430, 250, { pre: true }), S('s56', 'بسمة لبيب', 'السيدة زينب', '3 حارة المثال', 275, 500, 330), S('s57', 'محمود زاهر', 'المنيل', '19 شارع المثال، شقة 4', 760, 410, 372)] });
