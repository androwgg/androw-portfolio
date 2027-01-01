// A sale that really ends. The same clock decides the banner, the price and the day after.
export const H = 36e5, D = 24 * H;
export const seed = () => ({ v: 1, was: 900, now: 640, hours: 72, left: 14, at: 40, past: [0, 0, 0] });
export function phase(d, at = d.at) {
  const end = d.hours, l = end - at;
  if (at < 0) return { p: 'before', price: d.was, l: -at }; if (l <= 0) return { p: 'over', price: d.was, l: 0 }; if (d.left <= 0) return { p: 'sold', price: d.was, l: 0 };
  return { p: l <= 6 ? 'last' : 'on', price: d.now, l };
}
export const parts = (h) => { const m = Math.max(0, Math.round(h * 60)); return [Math.floor(m / 1440), Math.floor(m / 60) % 24, m % 60]; };
/** Things that make a timer a lie. */
export function honest(d) {
  const o = [], n = d.past.filter(Boolean).length;
  if (n >= 2) o.push('العرض اتكرر في أغلب الأسابيع اللي فاتت. ده بقى سعرك العادي، مش عرض.');
  if (d.now >= d.was) o.push('سعر العرض مش أقل من السعر الأصلي.'); else if ((d.was - d.now) / d.was < .05) o.push('الخصم أقل من 5%، العدّاد هيبان أكبر من العرض.');
  if (d.hours > 24 * 14) o.push('أكتر من أسبوعين؟ محدش هيستعجل على عرض طويل كده.');
  return o;
}
