// Opening hours that know the day, a holiday, Ramadan and shifts past midnight.
import { t12 } from '../_kit/kit.js';
export const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const seed = () => ({ v: 1, H: [[9, 23], [9, 23], [9, 23], [9, 23], [9, 25], null, [12, 25]], R: [[13, 17], [20, 26]], ram: false, hol: false, day: 4, min: 22 * 60 + 20 });
/** Shifts of a day as [from, to] in hours; past 24 is the next morning. */
export const shifts = (d, day) => { day = (day + 7) % 7; if (d.ram) return d.R; const q = d.H[day]; return q ? [q] : []; };
export function at(d, day = d.day, min = d.min) {
  const S = []; for (let i = -1; i <= 7; i++) if (!(i === 0 && d.hol)) for (const [a, b] of shifts(d, day + i)) S.push([a * 60 + i * 1440, b * 60 + i * 1440]);
  S.sort((x, y) => x[0] - y[0]); const on = S.find(([a, b]) => min >= a && min < b); if (on) return { open: true, left: on[1] - min, till: on[1] };
  const nx = S.find(([a]) => a > min); return { open: false, next: nx ? nx[0] : null, in: nx ? nx[0] - min : null };
}
export const clock = (m) => { m = ((m % 1440) + 1440) % 1440; return t12(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`); };
const span = (m) => m < 60 ? `${m} دقيقة` : m % 60 ? `${Math.floor(m / 60)} س و${m % 60} د` : m / 60 === 1 ? 'ساعة' : m / 60 === 2 ? 'ساعتين' : `${m / 60} ${m / 60 > 10 ? 'ساعة' : 'ساعات'}`;
export function line(d) {
  const r = at(d); if (r.open) return [r.left <= 60 ? `بنقفل بعد ${span(r.left)}` : `لحد ${clock(r.till)}`, r.left <= 60 ? 'soon' : 'yes'];
  if (r.next === null) return ['مفيش مواعيد', 'no']; const k = Math.floor(r.next / 1440); return [`هنفتح ${k === 0 ? 'النهارده' : k === 1 ? 'بكرة' : DAYS[(d.day + k) % 7]} ${clock(r.next)}`, 'no'];
}
