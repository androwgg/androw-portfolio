// Cold store rules. A slot holds 40 sacks. No DOM here.
export const SLOT = 40, SLOTS = 24, RATE = 12;
export const GOODS = { potato: { n: 'بطاطس تقاوي', lo: 2, hi: 5, sens: 1 }, onion: { n: 'بصل', lo: 0, hi: 3 }, garlic: { n: 'توم', lo: 0, hi: 3 }, orange: { n: 'برتقال', lo: 3, hi: 8 }, apple: { n: 'تفاح', lo: 0, hi: 4, gas: 1 }, carrot: { n: 'جزر', lo: 0, hi: 3, sens: 1 } };
export const inRoom = (d, r) => d.lots.filter((x) => x.room === r);
const used = (d, r) => new Set(inRoom(d, r).flatMap((x) => x.slots));
export const free = (d, r) => SLOTS - used(d, r).size;
const pick = (d, r, k) => { const u = used(d, r), o = []; for (let i = 0; o.length < k; i++) if (!u.has(i)) o.push(i); return o; };
/** Why this crop cannot go in this room, or null. */
export function no(d, r, good) {
  const g = GOODS[good], t = d.rooms[r].t; if (t < g.lo || t > g.hi) return `عنبر ${r} على ${t}°، و${g.n} عايز من ${g.lo}° لـ ${g.hi}°`;
  for (const x of inRoom(d, r)) { const o = GOODS[x.good]; if ((g.gas && o.sens) || (g.sens && o.gas)) return `${g.n} ما ينفعش مع ${o.n} في عنبر ${r}، غاز التفاح بيضرّه`; }
  return null;
}
export function put(d, { who, good, n }) {
  who = String(who || '').trim(); if (!who) return { er: 'اكتب اسم التاجر' }; if (!(Number.isInteger(n) && n > 0 && n <= SLOT * SLOTS)) return { er: `عدد الشكاير من 1 لـ ${SLOT * SLOTS}` };
  const k = Math.ceil(n / SLOT), rs = Object.keys(d.rooms), g = GOODS[good], fit = rs.filter((r) => !no(d, r, good));
  if (!fit.length) return { er: no(d, rs.find((r) => d.rooms[r].t >= g.lo && d.rooms[r].t <= g.hi) || rs[0], good) };
  const has = (r) => +inRoom(d, r).some((x) => x.good === good), room = fit.filter((r) => free(d, r) >= k).sort((a, b) => has(b) - has(a) || free(d, b) - free(d, a))[0];
  if (!room) return { er: 'مفيش مكان يكفي الكمية دي في عنبر مناسب' };
  const lot = { id: d.next++, who, good, n, room, slots: pick(d, room, k), days: 0 }; d.lots.push(lot); return { lot };
}
/** A started month counts as a whole one. */
export const months = (days) => Math.max(1, Math.ceil(days / 30));
export const rent = (lot, n = lot.n) => n * RATE * months(lot.days);
export function take(d, id, n) {
  const x = d.lots.find((l) => l.id === id); if (!x || !(Number.isInteger(n) && n > 0)) return { er: 'اكتب عدد الشكاير' }; if (n > x.n) return { er: `عنده ${x.n} شيكارة بس` };
  const sum = rent(x, n); x.n -= n; x.slots.length = Math.ceil(x.n / SLOT); if (!x.n) d.lots = d.lots.filter((l) => l !== x); return { sum };
}
export const alarm = (d, r) => { const t = d.rooms[r].t; return [...new Set(inRoom(d, r).filter((x) => t < GOODS[x.good].lo || t > GOODS[x.good].hi).map((x) => GOODS[x.good].n))]; };
export function seed() {
  const d = { v: 1, next: 201, rooms: { A: { t: 4 }, B: { t: 1 }, C: { t: 6 }, D: { t: 2 } }, lots: [] };
  for (const [who, good, n, room, days] of [['الحاج عطية', 'potato', 320, 'A', 74], ['شركة المثال', 'potato', 240, 'A', 31], ['أولاد سعيد', 'onion', 280, 'B', 48], ['م. رأفت', 'garlic', 120, 'B', 12], ['الحاج عطية', 'orange', 200, 'C', 9], ['فكهاني النور', 'apple', 360, 'D', 65]]) d.lots.push({ id: d.next++, who, good, n, room, slots: pick(d, room, Math.ceil(n / SLOT)), days });
  return d;
}
