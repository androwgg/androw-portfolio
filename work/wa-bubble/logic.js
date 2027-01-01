// When is somebody there to answer? Hours may run past midnight.
import { t12 } from '../_kit/kit.js';
export const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const seed = () => ({ v: 1, from: 10, to: 22, off: [5], open: 'أهلًا! بنرد عليك دلوقتي.', shut: 'إحنا قافلين، سيب رسالتك.', phone: '01000000000', side: 'left', day: 2, min: 23 * 60 + 15 });
/** Is the shop open at this minute, and if not, when next? A night shift belongs to the day it began on. */
export function when(d, day, min) {
  const a = d.from * 60, b = d.to * 60 + (d.to <= d.from ? 1440 : 0), on = (x) => !d.off.includes((x + 7) % 7);
  for (const [x, m] of [[day, min], [day - 1, min + 1440]]) if (on(x) && m >= a && m < b) return { open: true, left: b - m };
  for (let i = 0; i < 8; i++) if (on(day + i) && (i || min < a)) return { open: false, in: i * 1440 + a - min, day: (day + i) % 7, far: i };
  return { open: false, in: null };
}
const hm = (h) => t12(String(h % 24).padStart(2, '0') + ':00');
export function say(d, day, min) {
  const w = when(d, day, min); if (w.open) return { ...w, t: d.open, s: w.left <= 60 ? `فاضل ${w.left} دقيقة ونقفل` : 'متصلين دلوقتي' };
  return { ...w, t: d.shut, s: w.in === null ? 'المواعيد مش متحددة' : `هنرد ${w.far === 0 ? 'النهارده' : w.far === 1 ? 'بكرة' : 'يوم ' + DAYS[w.day]} من ${hm(d.from)}` };
}
/** The week as 24 x 7 cells for the strip under the preview. */
export const week = (d) => DAYS.map((_, i) => Array.from({ length: 24 }, (_, q) => when(d, i, q * 60).open));
