// Business rules for the car rental desk. Pure functions only (no DOM, no storage),
// so the same code runs in the page and in the node unit tests.
export const MIN = 60000;
export const HOUR = 3600000;
export const DAY = 86400000;

const n0 = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
const pos = (v) => Math.max(0, n0(v));
const whole = (v) => Math.max(0, Math.round(n0(v)));

// Wall clock time between two moments: a daylight saving change in between does not add or
// remove an hour (10:00 to 10:00 three days later is always 72 hours on the office clock).
export function wallMs(fromMs, toMs) {
  const a = n0(fromMs); const b = n0(toMs);
  const off = (ms) => { const o = new Date(ms).getTimezoneOffset(); return Number.isFinite(o) ? o : 0; };
  return b - a - (off(b) - off(a)) * MIN;
}

// Rental days: every started 24 hour block counts as a day, but the first `graceMin`
// minutes of a new block are free. 24h -> 1, 25h -> 1 (grace), 25h 1m -> 2. Never less than 1.
export function rentalDays(pickMs, retMs, graceMin = 60) {
  const dur = wallMs(pickMs, retMs);
  if (!(dur > 0)) return 0;
  const full = Math.floor(dur / DAY);
  const rem = dur - full * DAY;
  return Math.max(1, full + (rem > pos(graceMin) * MIN ? 1 : 0));
}

// Rent for a number of days. From 7 days on, whole weeks use the weekly rate when that is cheaper,
// and the leftover days are capped at one more week.
export function basePrice(days, daily, weekly) {
  const d = whole(days);
  const dr = pos(daily);
  const wr = pos(weekly);
  const byDay = d * dr;
  if (!(wr > 0)) return { amount: byDay, mode: 'day', weeks: 0, restDays: d };
  // Under a week the price never goes above one week's price (an owner can set a weekly price below 6 days).
  if (d < 7) return d > 0 && wr < byDay ? { amount: wr, mode: 'week', weeks: 1, restDays: 0 } : { amount: byDay, mode: 'day', weeks: 0, restDays: d };
  const weeks = Math.floor(d / 7);
  const rest = d % 7;
  const restCost = Math.min(rest * dr, wr);
  const byWeek = weeks * wr + restCost;
  if (byWeek < byDay) {
    const restAsWeek = rest > 0 && rest * dr >= wr;
    return { amount: byWeek, mode: 'week', weeks: restAsWeek ? weeks + 1 : weeks, restDays: restAsWeek ? 0 : rest };
  }
  return { amount: byDay, mode: 'day', weeks: 0, restDays: d };
}

// Full price of a contract.
// o: {pick, ret, grace, daily, weekly, extras:{seat,driver2,ins}, prices:{seat,driver2,ins}, deliveryOut, deliveryIn, deliveryFee, kmPerDay}
export function quote(o) {
  const days = rentalDays(o.pick, o.ret, o.grace ?? 60);
  const base = basePrice(days, o.daily, o.weekly);
  const ex = o.extras || {};
  const pr = o.prices || {};
  const lines = ['seat', 'driver2', 'ins'].filter((k) => ex[k]).map((k) => ({ k, perDay: whole(pr[k]), days, amount: whole(pr[k]) * days }));
  const xTotal = lines.reduce((t, l) => t + l.amount, 0);
  const legs = (o.deliveryOut ? 1 : 0) + (o.deliveryIn ? 1 : 0);
  const delivery = legs * whole(o.deliveryFee);
  return {
    days, base: base.amount, mode: base.mode, weeks: base.weeks, restDays: base.restDays,
    lines, xTotal, legs, delivery, total: base.amount + xTotal + delivery,
    kmAllow: days * whole(o.kmPerDay),
  };
}

// ---------- availability
// A block is {id, start, end, kind: 'rent' | 'maint'}. After every rental the car needs `bufferMs`
// for cleaning before the next pickup, and a new rental also needs that buffer before the next block.
export function clash(block, start, end, bufferMs) {
  const buf = pos(bufferMs);
  if (block.kind === 'maint') return start < block.end && block.start < end;
  return start < block.end + buf && block.start < end + buf;
}
export function findConflict(blocks, start, end, bufferMs, ignoreId) {
  const list = blocks.filter((b) => b.id !== ignoreId && b.end > b.start).sort((a, b) => a.start - b.start);
  return list.find((b) => clash(b, start, end, bufferMs)) || null;
}
// Earliest start at or after `from` where a rental of `durMs` fits.
export function nextFreeStart(blocks, from, durMs, bufferMs, ignoreId) {
  const list = blocks.filter((b) => b.id !== ignoreId && b.end > b.start).sort((a, b) => a.start - b.start);
  let s = from;
  for (let guard = 0; guard < list.length + 2; guard++) {
    const hit = list.find((b) => clash(b, s, s + durMs, bufferMs));
    if (!hit) return s;
    s = hit.end + (hit.kind === 'maint' ? 0 : pos(bufferMs));
  }
  return s;
}

// ---------- return settlement
// Hours late, after a grace period. Up to the grace nothing; after it every started hour counts.
export function lateHoursFrom(plannedMs, actualMs, graceMin = 60) {
  const m = wallMs(plannedMs, actualMs) / MIN;
  if (!(m > pos(graceMin))) return 0;
  return Math.ceil(m / 60);
}
// Late fee: hourly, but a day's worth of hours never costs more than one day. Each full 24 hours is a day.
// daysCharged counts full days plus a partial day that hit the cap, for the km allowance.
export function lateFee(hours, hourly, daily) {
  const h = whole(hours);
  const hr = pos(hourly);
  const dr = pos(daily);
  const days = Math.floor(h / 24);
  const rem = h % 24;
  const remFee = Math.min(rem * hr, dr);
  return { amount: days * dr + remFee, daysCharged: days + (rem > 0 && rem * hr >= dr && dr > 0 ? 1 : 0) };
}
export const hourlyLate = (daily, pct) => Math.round((pos(daily) * pos(pct)) / 100 / 5) * 5;
// Fuel: eighths missing times the price of an eighth of the tank, plus a fixed refill service fee.
export function fuelCharge(outE, inE, tankL, literPrice, serviceFee) {
  const short = Math.max(0, whole(outE) - whole(inE));
  const perEighth = Math.round((pos(tankL) * pos(literPrice)) / 8);
  return { short, perEighth, amount: short ? short * perEighth + whole(serviceFee) : 0 };
}
export function kmCharge(kmOut, kmIn, allow, pricePerKm) {
  const driven = Math.max(0, whole(kmIn) - whole(kmOut));
  const over = Math.max(0, driven - whole(allow));
  return { driven, over, amount: over * pos(pricePerKm) };
}

// Everything owed when the car comes back, against the deposit held.
// s: {total, rentPaid, deposit, kmOut, kmIn, kmAllow, kmPerDay, kmPrice, lateHours, hourly, daily,
//     fuelOut, fuelIn, tank, literPrice, fuelFee, damages:[{cost}]}
export function settle(s) {
  const late = lateFee(s.lateHours, s.hourly, s.daily);
  const allow = whole(s.kmAllow) + late.daysCharged * whole(s.kmPerDay);
  const km = kmCharge(s.kmOut, s.kmIn, allow, s.kmPrice);
  const fuel = fuelCharge(s.fuelOut, s.fuelIn, s.tank, s.literPrice, s.fuelFee);
  const damage = (s.damages || []).reduce((t, d) => t + whole(d && d.cost), 0);
  const rentDue = Math.max(0, whole(s.total) - whole(s.rentPaid));
  // Rent paid above the contract total (a contract that was shortened) is owed back, like the deposit.
  const credit = Math.max(0, whole(s.rentPaid) - whole(s.total));
  const extra = km.amount + late.amount + fuel.amount + damage;
  const charges = extra + rentDue;
  const deposit = whole(s.deposit);
  const pool = deposit + credit;
  const applied = Math.min(pool, charges);
  return {
    driven: km.driven, allow, overKm: km.over, kmCharge: km.amount,
    lateHours: whole(s.lateHours), lateFee: late.amount, lateDays: late.daysCharged,
    fuelShort: fuel.short, fuelCharge: fuel.amount, damageCharge: damage, rentDue, credit,
    extra, charges, deposit, applied, refund: pool - applied, owe: charges - applied,
  };
}

// ---------- reports
// Busy time inside [from, to): intervals are merged first so two overlapping records never count twice.
export function busyMs(intervals, from, to) {
  const xs = intervals.map(([a, b]) => [Math.max(a, from), Math.min(b, to)]).filter(([a, b]) => b > a).sort((p, q) => p[0] - q[0]);
  let total = 0; let curA = null; let curB = null;
  for (const [a, b] of xs) {
    if (curB === null || a > curB) { if (curB !== null) total += curB - curA; curA = a; curB = b; } else curB = Math.max(curB, b);
  }
  if (curB !== null) total += curB - curA;
  return total;
}
export const utilization = (intervals, from, to) => (to > from ? busyMs(intervals, from, to) / (to - from) : 0);

// ---------- maintenance due
// Calendar day difference between two YYYY-MM-DD strings, safe across daylight saving changes.
export function dayDiff(aIso, bIso) {
  const p = (s) => { const [y, m, d] = String(s).split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((p(bIso) - p(aIso)) / DAY);
}
export function oilDue(km, lastOilKm, every = 10000, soonKm = 1000) {
  const next = whole(lastOilKm) + whole(every);
  const left = next - whole(km);
  return { next, left, state: left <= 0 ? 'over' : left <= soonKm ? 'soon' : 'ok' };
}
export function dateDue(expIso, todayIso, soonDays = 30) {
  const left = dayDiff(todayIso, expIso);
  return { left, state: left < 0 ? 'over' : left <= soonDays ? 'soon' : 'ok' };
}
