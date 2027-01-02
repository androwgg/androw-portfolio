// Splits the rise between two bills into days, use and price. The three parts add up to the whole difference.
export function split(a, b) {
  if (![a, b].every((x) => x.kwh > 0 && x.days > 0 && x.sum > 0)) return null;
  const ua = a.kwh / a.days, ub = b.kwh / b.days, ra = a.sum / a.kwh, rb = b.sum / b.kwh;
  const parts = { days: (b.days - a.days) * ua * ra, use: (ub - ua) * b.days * ra, price: (rb - ra) * b.kwh }, diff = b.sum - a.sum;
  const top = Object.entries(parts).sort((x, y) => (diff >= 0 ? 1 : -1) * (y[1] - x[1]))[0][0];
  return { ...parts, diff, pct: diff / a.sum * 100, ua, ub, ra, rb, top };
}
export const SAY = { days: ['أيامها أكتر', 'الفاتورة دي غطّت أيام أكتر، فمتقارنش الرقمين ببعض على طول.'], use: ['إنت بتستهلك أكتر', 'الاستهلاك في اليوم زاد. ابدأ بالتكييف والسخان والتلاجة.'], price: ['سعر الكيلو زاد', 'يا إما التعريفة اتغيرت، يا إما استهلاكك دخّلك شريحة أغلى.'] };
/** devices that could explain the extra use per day */
export const GEAR = [['تكييف 1.5 حصان', 1.3], ['سخان كهربا', 1.2], ['دفاية', 2], ['غسالة', 0.5], ['مكواة', 1.1]];
export const hours = (extra, kw) => extra > 0 ? extra / kw : 0;
export const reading = (bill, meter) => meter > 0 && bill > 0 ? Math.round(bill - meter) : null;
export const seed = () => ({ v: 1, a: { kwh: 310, days: 30, sum: 560 }, b: { kwh: 455, days: 34, sum: 1010 }, br: 18240, mr: 18172 });
