// Business rules for the Miftah office desk, as small pure functions (no DOM, no storage),
// so they can be unit-tested with node. Dates are 'YYYY-MM-DD' strings, times 'HH:MM'.

export const pad = (n) => String(n).padStart(2, '0');
export const toMin = (t) => { const m = /^(\d{2}):(\d{2})$/.exec(String(t || '')); return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
export const fromMin = (m) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
export const isIso = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  return m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m - 1);
};
export const isTime = (t) => Number.isFinite(toMin(t));

// ---------- calendar (computed in UTC so no time zone or daylight saving shift can move a day)
export function daysInMonth(y, m0) { return new Date(Date.UTC(y, m0 + 1, 0)).getUTCDate(); }
const parts = (s) => s.split('-').map(Number);
const fromUTC = (t) => { const d = new Date(t); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const utc = (s) => { const [y, m, d] = parts(s); return Date.UTC(y, m - 1, d); };
export function addDaysIso(s, n) { return fromUTC(utc(s) + n * 86400000); }
export function diffDays(a, b) { return Math.round((utc(b) - utc(a)) / 86400000); } // b - a in days
export function weekday(s) { return new Date(utc(s)).getUTCDay(); } // 0 Sunday .. 6 Saturday
// The office week starts on Saturday.
export function weekStart(s) { return addDaysIso(s, -((weekday(s) + 1) % 7)); }
// n months after a date, keeping the day of the month when it exists and using the month's last day
// when it does not (31 Jan + 1 month = 28 or 29 Feb, and + 2 months = 31 Mar again, because the
// anchor day stays 31).
export function addMonthsIso(s, n, anchorDay) {
  const [y, m, d] = parts(s);
  const day = anchorDay || d;
  const t = (m - 1) + n;
  const ny = y + Math.floor(t / 12);
  const nm = ((t % 12) + 12) % 12;
  return `${ny}-${pad(nm + 1)}-${pad(Math.min(day, daysInMonth(ny, nm)))}`;
}
export const monthKey = (s) => s.slice(0, 7); // 'YYYY-MM'
export function monthShift(ym, n) { return addMonthsIso(`${ym}-01`, n).slice(0, 7); }

// ---------- installments
export const FREQ_MONTHS = Object.freeze({ m: 1, q: 3 });
export const FREQ = Object.freeze(Object.assign(Object.create(null), { m: 'شهري', q: 'كل 3 شهور' }));

// Splits a sale price into a down payment and equal installments in whole pounds.
// Whatever is left over from rounding goes on the last installment, so the total is exact.
export function buildSchedule({ price, downPct, years, freq, start }) {
  price = Number(price); downPct = Number(downPct); years = Number(years);
  if (!Number.isSafeInteger(price) || price <= 0 || price > 1e9) throw new Error('price');
  if (!Number.isFinite(downPct) || downPct < 0 || downPct > 90) throw new Error('downPct');
  if (!Number.isInteger(years) || years < 1 || years > 10) throw new Error('years');
  if (!Object.prototype.hasOwnProperty.call(FREQ_MONTHS, freq)) throw new Error('freq');
  if (!isIso(start)) throw new Error('start');
  const down = Math.round(price * downPct / 100);
  const rest = price - down;
  const step = FREQ_MONTHS[freq];
  const n = years * (12 / step);
  const base = Math.floor(rest / n);
  const anchor = parts(start)[2];
  const items = [];
  for (let i = 0; i < n; i++) {
    items.push({ n: i + 1, due: addMonthsIso(start, i * step, anchor), amt: i === n - 1 ? rest - base * (n - 1) : base });
  }
  return { down, items };
}
export const scheduleTotal = (plan) => plan.down + plan.items.reduce((t, x) => t + x.amt, 0);

// 'paid' | 'overdue' | 'week' (due within the next 7 days) | 'later'
export function itemState(item, todayIso) {
  if (item.paid) return 'paid';
  const d = diffDays(todayIso, item.due);
  if (d < 0) return 'overdue';
  if (d <= 7) return 'week';
  return 'later';
}
export const daysLate = (item, todayIso) => (item.paid ? 0 : Math.max(0, diffDays(item.due, todayIso)));

// ---------- commission
// Sale: a percentage of the price from each side (buyer and seller). Rent: months of rent from each side.
export function commission({ kind, price, pct, months, sides }) {
  const s = sides === 2 ? 2 : 1;
  price = Math.max(0, Number(price) || 0);
  const perSide = kind === 'rent' ? Math.round(price * Math.max(0, Number(months) || 0)) : Math.round(price * Math.max(0, Number(pct) || 0) / 100);
  return { perSide, total: perSide * s, sides: s };
}

// ---------- viewings
// Two viewings clash when the same agent has less than `buffer` minutes between them (travel time),
// when the same unit is shown to two clients at overlapping times, or when the same client would have to
// be in two places (two viewings closer than the travel buffer, even with different agents and units).
export function findClash(list, cand, buffer = 15) {
  const a0 = toMin(cand.time);
  const a1 = a0 + cand.dur;
  for (const v of list) {
    if (!v || v.id === cand.id || v.status === 'cancel' || v.date !== cand.date) continue;
    const b0 = toMin(v.time);
    const b1 = b0 + v.dur;
    if (v.agent === cand.agent && a0 < b1 + buffer && b0 < a1 + buffer) return { v, why: 'agent' };
    if (v.unit === cand.unit && a0 < b1 && b0 < a1) return { v, why: 'unit' };
    if (cand.lead && v.lead === cand.lead && a0 < b1 + buffer && b0 < a1 + buffer) return { v, why: 'lead' };
  }
  return null;
}
// hours: array indexed by weekday, each null (closed) or ['HH:MM','HH:MM'].
export function inHours(hours, cand) {
  const hr = hours[weekday(cand.date)];
  if (!hr) return false;
  const s = toMin(cand.time);
  return s >= toMin(hr[0]) && s + cand.dur <= toMin(hr[1]);
}
// The first start time on that day (on a 15 minute grid) with no clash, at or after `from`.
export function nextFree(list, cand, hours, buffer = 15, from) {
  const hr = hours[weekday(cand.date)];
  if (!hr) return null;
  for (let m = Math.max(toMin(hr[0]), from === undefined ? 0 : Math.ceil(from / 15) * 15); m + cand.dur <= toMin(hr[1]); m += 15) {
    const c = { ...cand, time: fromMin(m) };
    if (!findClash(list, c, buffer)) return c.time;
  }
  return null;
}
// The free start time closest to the one asked for (15 minute grid, inside office hours, not before
// `notBefore`). On a tie the later time wins (t+15 before t-15).
export function nearestFree(list, cand, hours, buffer = 15, notBefore) {
  const hr = hours[weekday(cand.date)];
  if (!hr) return null;
  const lo = Math.max(toMin(hr[0]), notBefore === undefined ? 0 : Math.ceil(notBefore / 15) * 15);
  const hi = toMin(hr[1]) - cand.dur;
  const want = Number.isFinite(toMin(cand.time)) ? Math.round(toMin(cand.time) / 15) * 15 : lo;
  const ok = (m) => m >= lo && m <= hi && !findClash(list, { ...cand, time: fromMin(m) }, buffer);
  for (let d = 0; d <= 24 * 60; d += 15) {
    if (ok(want + d)) return fromMin(want + d);
    if (d && ok(want - d)) return fromMin(want - d);
    if (want + d > hi && want - d < lo) break;
  }
  return null;
}
// Where a viewing stands at a moment: 'cancel', 'done', 'later' (not started), 'now' (started, not over)
// or 'past' (over and nobody recorded the result).
export function viewingPhase(v, todayIso, nowMin) {
  if (v.status === 'cancel') return 'cancel';
  if (v.status === 'done') return 'done';
  const s = toMin(v.time);
  if (v.date > todayIso || (v.date === todayIso && s > nowMin)) return 'later';
  if (v.date === todayIso && s + v.dur > nowMin) return 'now';
  return 'past';
}
// A result can only be recorded once the viewing has started.
export const canRecordResult = (v, todayIso, nowMin) => v.status !== 'cancel' && (v.status === 'done' || viewingPhase(v, todayIso, nowMin) !== 'later');

// Start times for the sample viewings of today, placed around the time the demo is opened so the
// dashboard shows finished, running and coming viewings: [{ time, role: 'past' | 'now' | 'next' }].
// Before opening every one is still to come; after closing (or in the last hour) they are spread over the day.
export function todaySlots(nowMin, open, close, n = 8, dur = 45) {
  const q = (m) => Math.floor(m / 15) * 15;
  const spread = (a, b, k) => {
    if (k <= 0 || b < a) return [];
    if (k === 1) return [q((a + b) / 2)];
    const step = (b - a) / (k - 1);
    return Array.from({ length: k }, (_, i) => q(a + i * step));
  };
  const last = close - dur;
  if (nowMin < open) return spread(open + 30, last, n).map((m) => ({ time: fromMin(m), role: 'next' }));
  const s0 = Math.max(open, q(nowMin) - 15); // the running one
  const futA = s0 + 60;
  const pastB = s0 - 60;
  const futCap = futA <= last ? Math.floor((last - futA) / 30) + 1 : 0;
  const pastCap = pastB >= open ? Math.floor((pastB - open) / 30) + 1 : 0;
  if (nowMin >= close || s0 > last || futCap === 0) {
    // Late in the day: everything already happened (the last one may still be running).
    const runLast = nowMin < close && s0 <= last;
    const past = spread(open + 30, runLast ? Math.min(pastB, last) : Math.min(last, q(nowMin) - dur - 15), runLast ? n - 1 : n).map((m) => ({ time: fromMin(m), role: 'past' }));
    return runLast ? [...past, { time: fromMin(s0), role: 'now' }] : past;
  }
  let nPast = Math.min(pastCap, 3);
  let nFut = Math.min(futCap, n - 1 - nPast);
  nPast = Math.min(pastCap, n - 1 - nFut);
  const out = [
    ...spread(open, pastB, nPast).map((m) => ({ time: fromMin(m), role: 'past' })),
    { time: fromMin(s0), role: 'now' },
    ...spread(futA, last, nFut).map((m) => ({ time: fromMin(m), role: 'next' })),
  ];
  return out;
}

// ---------- matching units to what a client wants
// Hard rules: same deal kind, unit still available, price at most 10% over the budget,
// at least the rooms asked for, a type and district from the client's lists (an empty list means any).
export function matchUnits(lead, units) {
  const out = [];
  for (const u of units) {
    if (u.status !== 'avail' || u.deal !== lead.want) continue;
    if (lead.types.length && !lead.types.includes(u.type)) continue;
    if (lead.districts.length && !lead.districts.includes(u.district)) continue;
    const roomy = ['شقة', 'دوبلكس', 'فيلا'].includes(u.type);
    if (roomy && u.rooms < lead.minRooms) continue;
    if (u.price > lead.budgetMax * 1.1) continue;
    if (lead.want === 'sale' && lead.pay === 'inst' && u.pay !== 'inst') continue;
    const reasons = [];
    let score = 0;
    const f = lead.g === 'f'; // a woman client: "طالباه / طالبة"
    if (lead.districts.length) { reasons.push(`في ${u.district} اللي ${f ? 'طالباه' : 'طالبه'}`); score += 3; } else reasons.push(`في ${u.district}`);
    if (lead.types.length) { reasons.push(`${u.type} زي ما ${f ? 'طالبة' : 'طالب'}`); score += 2; }
    if (roomy && lead.minRooms) { reasons.push(u.rooms > lead.minRooms ? `${u.rooms} أوض، أكتر من المطلوب` : `${u.rooms} أوض زي المطلوب`); score += u.rooms === lead.minRooms ? 2 : 1; }
    let over = 0;
    if (u.price > lead.budgetMax) { over = Math.round((u.price / lead.budgetMax - 1) * 100); reasons.push(`أعلى من الميزانية بـ ${over}%`); score -= 2; }
    else if (u.price < lead.budgetMin) { reasons.push('أقل من الميزانية'); score += 1; }
    else { reasons.push('السعر جوه الميزانية'); score += 4; }
    if (lead.want === 'sale' && lead.pay === 'inst') { reasons.push(`بالتقسيط زي ما ${f ? 'طالبة' : 'طالب'}`); score += 2; }
    out.push({ unit: u, score, reasons, over });
  }
  return out.sort((a, b) => b.score - a.score || a.unit.price - b.unit.price);
}

// ---------- rent contracts
// Rent goes up by pct each full year from the contract start; the month 'YYYY-MM' is due on its due day.
export function rentFor(c, ym) {
  const due = rentDue(c, ym);
  let years = 0;
  while (addMonthsIso(c.start, 12 * (years + 1)) <= due) years++;
  return Math.round(c.rent * Math.pow(1 + (Number(c.inc) || 0) / 100, years));
}
export function rentDue(c, ym) {
  const [y, m] = ym.split('-').map(Number);
  return `${ym}-${pad(Math.min(c.dueDay, daysInMonth(y, m - 1)))}`;
}
// Months of the contract whose due date is on or before the given day and inside the contract.
export function rentMonths(c, uptoIso) {
  const out = [];
  let ym = monthKey(c.start);
  for (let i = 0; i < 240; i++) {
    const due = rentDue(c, ym);
    if (due > uptoIso || due > c.end) break;
    if (due >= c.start) out.push(ym);
    ym = monthShift(ym, 1);
  }
  return out;
}
export function rentArrears(c, todayIso) {
  const paid = new Set(c.pays.map((p) => p.ym));
  return rentMonths(c, todayIso).filter((ym) => !paid.has(ym));
}

// ---------- deals pipeline
export const STAGES = Object.freeze(['interest', 'viewing', 'nego', 'deposit', 'contract', 'closed']);
export const stageIndex = (s) => STAGES.indexOf(s);
// Returns '' when the move is allowed, or the reason it is not.
export function moveError(deal, to, deals, unit) {
  if (!STAGES.includes(to)) return 'مرحلة مش معروفة';
  if (deal.stage === 'closed') return 'الصفقة اتقفلت خلاص';
  if (deal.stage === 'lost') return 'الصفقة دي اتلغت';
  if (!unit) return 'الوحدة مش موجودة';
  if (Math.abs(stageIndex(to) - stageIndex(deal.stage)) !== 1) return 'الصفقة بتتنقل مرحلة واحدة كل مرة';
  if (stageIndex(to) > stageIndex(deal.stage)) {
    if (unit.status === 'closed') return 'الوحدة دي اتباعت أو اتأجرت خلاص';
    if (unit.status === 'off' || unit.status === 'out') return 'الوحدة دي مسحوبة أو اتقفلت برا المكتب';
    if (stageIndex(to) >= stageIndex('deposit')) {
      const other = deals.find((x) => x.id !== deal.id && x.unit === deal.unit && ['deposit', 'contract'].includes(x.stage));
      if (other) return 'الوحدة محجوزة لعميل تاني بعربون';
    }
    if (to === 'deposit' && !(deal.deposit > 0)) return 'اكتب مبلغ العربون الأول';
    if (to === 'closed' && !(deal.price > 0)) return 'اكتب السعر اللي اتفقتوا عليه';
  }
  return '';
}

// ---------- rent contract ending
// The end date to store when a contract is ended today. A contract that has not started yet ends on its
// own start day (it never ran), so the end can never fall before the start.
export function endContractDate(c, todayIso) {
  if (c.start > todayIso) return c.start;
  return c.end > todayIso ? todayIso : c.end;
}

// ---------- installment plans
// A plan only counts while its deal is signed (contract) or closed. A cancelled deal's plan is not shown.
export function planIsLive(plan, deals) {
  const d = deals.find((x) => x.id === plan.deal);
  return !!d && (d.stage === 'contract' || d.stage === 'closed');
}

export function avgDays(pairs) {
  const v = pairs.filter(([a, b]) => isIso(a) && isIso(b)).map(([a, b]) => diffDays(a, b));
  return v.length ? Math.round(v.reduce((t, x) => t + x, 0) / v.length) : 0;
}
