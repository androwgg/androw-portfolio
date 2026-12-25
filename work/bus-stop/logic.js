// A microbus leaves when it is full, not on a timetable. No DOM here.
export const CAP = 14;
export const L = (d, id) => d.lines.find((x) => x.id === id);
export const left = (l) => CAP - l.cars[0].t.length;
/** Minutes until the car at the front is full, from how fast people have been coming. */
export const eta = (l) => Math.max(1, Math.ceil(left(l) / l.rate));
function depart(d, l) { const c = l.cars.shift(); d.log.unshift({ to: l.to, car: c.n, at: d.now }); d.log.length = Math.min(d.log.length, 5); l.cars.push({ n: d.next++, t: [] }); }
export function book(d, id, seats) {
  const l = L(d, id), t = l.cars[0].t; if (!seats.length) return { er: 'اختار كرسي الأول' };
  if (new Set(seats).size !== seats.length || seats.some((x) => !(x >= 1 && x <= CAP))) return { er: 'رقم الكرسي مش مظبوط' };
  if (seats.some((x) => t.includes(x))) return { er: 'الكرسي ده اتاخد حالًا، اختار غيره' };
  t.push(...seats); const car = l.cars[0].n, full = t.length === CAP; if (full) depart(d, l); return { car, full, sum: seats.length * l.fare };
}
/** Moves the clock and seats the people who would have come. */
export function tick(d, min) {
  const gone = [];
  for (let m = 0; m < min; m++) { d.now++; for (const l of d.lines) { l.acc += l.rate; while (l.acc >= 1) { l.acc -= 1; const t = l.cars[0].t; for (let i = 1; i <= CAP; i++) if (!t.includes(i)) { t.push(i); break; } if (t.length === CAP) { depart(d, l); gone.push(l.to); } } } }
  return gone;
}
export const hm = (n) => `${String(Math.floor(n / 60) % 24).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
export const seed = () => ({ v: 1, now: 460, next: 41, log: [{ to: 'ملوي', car: 9, at: 451 }, { to: 'سمالوط', car: 22, at: 444 }], lines: [
  { id: 'mal', to: 'ملوي', fare: 25, rate: 0.6, acc: 0, bay: 1, cars: [{ n: 12, t: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12] }, { n: 18, t: [] }, { n: 27, t: [] }] },
  { id: 'sam', to: 'سمالوط', fare: 20, rate: 0.8, acc: 0, bay: 2, cars: [{ n: 31, t: [1, 2, 4, 5, 6, 9] }, { n: 7, t: [] }] },
  { id: 'ben', to: 'بني مزار', fare: 30, rate: 0.4, acc: 0, bay: 3, cars: [{ n: 15, t: [1, 3, 4, 5, 6, 7, 8, 10] }, { n: 33, t: [] }] },
  { id: 'abo', to: 'أبو قرقاص', fare: 15, rate: 0.7, acc: 0, bay: 4, cars: [{ n: 24, t: [3, 4, 6] }, { n: 11, t: [] }] },
  { id: 'cai', to: 'القاهرة', fare: 140, rate: 0.25, acc: 0, bay: 5, cars: [{ n: 5, t: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] }, { n: 40, t: [] }] }] });
