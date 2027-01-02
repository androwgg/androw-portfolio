// A discount is measured against the lowest price of the 30 days before the sale, not against the crossed-out number.
export const BACK = 30;
export function judge(p) {
  const before = p.days.slice(-BACK), low = Math.min(...before), claim = Math.round((1 - p.now / p.was) * 100), real = Math.round((1 - p.now / low) * 100), up = before.at(-1) > low ? Math.round((before.at(-1) / low - 1) * 100) : 0;
  const k = real <= 0 ? 'fake' : real < claim * 0.6 ? 'puffed' : 'good';
  return { low, claim, real, up, k, save: low - p.now, lowAt: p.days.lastIndexOf(low) };
}
const flat = (pairs) => pairs.flatMap(([n, v]) => Array(n).fill(v));
export const ITEMS = [
  { id: 'fan', t: 'مروحة عمود', was: 2400, now: 1680, days: flat([[40, 1650], [14, 1600], [6, 2400]]) },
  { id: 'pot', t: 'طقم حلل 9 قطع', was: 5200, now: 3900, days: flat([[20, 5100], [40, 5200]]) },
  { id: 'phone', t: 'سماعة بلوتوث', was: 1800, now: 1080, days: flat([[30, 1290], [20, 1250], [10, 1800]]) }];
export const SAY = { fake: ['ده مش خصم', 'السعر اتعلّى قبل العرض، وبعدين "اتخصم".'], puffed: ['فيه خصم، بس مش زي المكتوب', 'الرقم المشطوب أعلى من السعر اللي كان بيتباع بيه.'], good: ['خصم حقيقي', 'السعر أقل من أرخص سعر في آخر 30 يوم.'] };
/** his own item: three numbers are enough */
export const own = (q) => q.was > 0 && q.now > 0 && q.low > 0 && q.now <= q.was ? { id: 'own', t: q.t, was: q.was, now: q.now, days: Array(60).fill(q.low) } : null;
export const seed = () => ({ v: 1, id: 'fan', own: { t: 'حاجتك', was: 1000, now: 700, low: 750 } });
