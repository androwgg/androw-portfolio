// Business rules for the barbershop desk, as small pure functions (no DOM, no storage).
// Times inside a day are minutes from midnight of the shop's working day. A day that closes
// after midnight keeps going past 1440 (01:00 the next morning is 1500 on the same working day).
// Money is whole Egyptian pounds; commissions are kept in piasters (pound x 100) so the math is exact.

export const SLOT = 15;
export const DAY = 1440;
export const MIN = 60000;
export const METHODS = ['cash', 'visa', 'vf', 'ipa'];
// Visits that hold a barber's time. Cancelled and no-show visits free it.
export const BLOCKING = ['pending', 'booked', 'chair', 'done', 'paid'];

const pad = (n) => String(n).padStart(2, '0');
export const isoOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function dateOf(iso) { const [y, m, d] = String(iso).split('-').map(Number); return new Date(y, m - 1, d); }
export function addDaysIso(iso, n) { const d = dateOf(iso); return isoOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)); }
export const weekday = (iso) => dateOf(iso).getDay();
export function tsOf(iso, min) { const d = dateOf(iso); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, min).getTime(); }
export const minOf = (iso, ms) => (ms - tsOf(iso, 0)) / MIN;
export const isIso = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && isoOf(dateOf(s)) === s;
// Saturday starts the week, like most shops in Egypt.
export const weekStart = (iso) => addDaysIso(iso, -((weekday(iso) + 1) % 7));
export const monthStart = (iso) => `${iso.slice(0, 8)}01`;

// '14:30' <-> 870. Minutes past midnight wrap around for display.
export function hm(min) { const m = ((Math.round(min) % DAY) + DAY) % DAY; return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; }
export function parseHm(s) { const m = /^(\d{1,2}):(\d{2})$/.exec(String(s || '').trim()); if (!m) return NaN; const v = Number(m[1]) * 60 + Number(m[2]); return Number(m[1]) < 24 && Number(m[2]) < 60 ? v : NaN; }
// 870 -> '2:30 م', 1440 -> '12:00 ص' (midnight), 1500 -> '1:00 ص'.
export function fmtMin(min) {
  const m = ((Math.round(min) % DAY) + DAY) % DAY;
  const H = Math.floor(m / 60);
  return `${((H + 11) % 12) + 1}:${pad(m % 60)} ${H < 12 ? 'ص' : 'م'}`;
}
export const ceilTo = (n, step) => Math.ceil(n / step) * step;
// A booking blocks whole 15 minute steps: 20 minutes of work hold 30 minutes of the grid.
export const blockLen = (dur) => Math.max(SLOT, ceilTo(Math.max(0, Number(dur) || 0), SLOT));

// ---------- opening hours
// hours: array indexed by JS weekday (0 Sunday) of [open, close] or null for a closed day.
export function hoursOn(iso, hours) {
  const h = hours[weekday(iso)];
  return Array.isArray(h) && h[0] < h[1] ? h : null;
}
// Which working day a moment belongs to: 00:30 on Friday is still Thursday if Thursday closes at 01:00.
export function bizAt(ms, hours) {
  const d = new Date(ms);
  const cal = isoOf(d);
  const m = d.getHours() * 60 + d.getMinutes();
  const prev = addDaysIso(cal, -1);
  const ph = hoursOn(prev, hours);
  if (ph && ph[1] > DAY && m + DAY < ph[1]) return { date: prev, min: m + DAY, open: true };
  const h = hoursOn(cal, hours);
  return { date: cal, min: m, open: !!h && m >= h[0] && m < h[1] };
}

// ---------- demo clock decision (see app.js): pure, so it can be tested
// For a visitor arriving at real time T: run live during the busy evening, otherwise show a working day
// on a demo clock from `simAt`, until `cap` (30 minutes before closing). `until` is the real moment the
// decision stops applying (the end of the shown working day), so a later decision always shows a later day.
const HOUR_MS = 3600000;
export function simMinute(day, hours, simAt = 1170) {
  const hr = hoursOn(day, hours);
  if (!hr) return null;
  if (simAt >= hr[0] + 90 && simAt <= hr[1] - 90) return simAt;
  return ceilTo(hr[0] + (hr[1] - hr[0]) * 0.6, 15);
}
function nextShownDay(fromTs, hours, simAt) {
  const cd = isoOf(new Date(fromTs));
  for (let i = 0; i < 9; i++) {
    const d = addDaysIso(cd, i);
    const hr = hoursOn(d, hours);
    if (hr && tsOf(d, hr[1]) > fromTs && simMinute(d, hours, simAt) !== null) return d;
  }
  return null;
}
function simOn(day, why, T, hours, simAt) {
  const hr = hoursOn(day, hours);
  return { mode: 'sim', why, at: T, until: tsOf(day, hr[1]), day, ar: T, as: tsOf(day, simMinute(day, hours, simAt)), cap: tsOf(day, hr[1] - 30) };
}
export function decideClock(T, hours, { simAt = 1170, busyFrom = 1020 } = {}) {
  const b = bizAt(T, hours);
  const hr = hoursOn(b.date, hours);
  if (b.open && hr) {
    const busyStart = Math.min(busyFrom, hr[1] - 150);
    const closeTs = tsOf(b.date, hr[1]);
    if (b.min >= busyStart && b.min < hr[1] - 30) return { mode: 'live', why: '', at: T, until: closeTs };
    if (b.min < busyStart) return simOn(b.date, 'early', T, hours, simAt);
    const d = nextShownDay(closeTs, hours, simAt);
    return d ? simOn(d, 'late', T, hours, simAt) : { mode: 'live', why: '', at: T, until: closeTs };
  }
  const d = nextShownDay(T, hours, simAt);
  return d ? simOn(d, 'closed', T, hours, simAt) : { mode: 'live', why: '', at: T, until: T + 6 * HOUR_MS };
}

// ---------- barbers' shifts
// barber: {from, to, brk: [start, length], off: [weekday...], active}
export function shiftOn(b, iso, hours) {
  const h = hoursOn(iso, hours);
  if (!h || !b || b.active === false || (Array.isArray(b.off) && b.off.includes(weekday(iso)))) return null;
  const from = Math.max(h[0], b.from);
  const to = Math.min(h[1], b.to);
  if (to - from < SLOT) return null;
  let brk = null;
  if (Array.isArray(b.brk) && b.brk[1] > 0) {
    const s = b.brk[0]; const e = s + b.brk[1];
    if (s >= from && e <= to) brk = [s, e];
  }
  return { from, to, brk };
}

// ---------- services
export function svcInfo(keys, services) {
  let price = 0; let dur = 0;
  const lines = [];
  for (const k of keys) {
    const s = services.find((x) => x.k === k);
    if (!s) continue;
    price += s.price; dur += s.dur;
    lines.push(s);
  }
  return { price, dur, block: blockLen(dur), lines };
}

// ---------- time a visit holds on its barber's day, in minutes [start, end)
export function visitSpan(v, nowMs) {
  if (!v || !BLOCKING.includes(v.status) || !Number.isFinite(v.start)) return null;
  let e = v.start + v.dur;
  if ((v.status === 'done' || v.status === 'paid') && Number.isFinite(v.end)) e = Math.max(v.start + 1, v.end);
  // Someone still in the chair past the planned end keeps the chair busy until now.
  if (v.status === 'chair' && Number.isFinite(nowMs)) e = Math.max(e, Math.ceil(minOf(v.date, nowMs)));
  return [v.start, e];
}

// Can this barber take a booking of `dur` minutes starting at `start` on `date`?
export function canPlace({ barber, date, start, dur, visits, hours, nowMs, ignoreId, grid = true }) {
  if (!Number.isFinite(start) || !Number.isFinite(dur) || dur <= 0) return { ok: false, why: 'bad' };
  if (grid && (start % SLOT !== 0 || dur % SLOT !== 0)) return { ok: false, why: 'grid' };
  const sh = shiftOn(barber, date, hours);
  if (!sh) return { ok: false, why: 'off' };
  if (start < sh.from || start + dur > sh.to) return { ok: false, why: 'shift', sh };
  if (sh.brk && start < sh.brk[1] && start + dur > sh.brk[0]) return { ok: false, why: 'break', sh };
  if (Number.isFinite(nowMs) && tsOf(date, start) < nowMs - (grid ? 0 : MIN)) return { ok: false, why: 'past' };
  for (const v of visits) {
    if (v.id === ignoreId || v.barber !== barber.id || v.date !== date) continue;
    const sp = visitSpan(v, nowMs);
    if (sp && start < sp[1] && start + dur > sp[0]) return { ok: false, why: 'clash', with: v };
  }
  return { ok: true, sh };
}

// Free starting times for one barber on one day, in order.
export function freeSlots(ctx, barber, date, dur, { from = 0, limit = Infinity } = {}) {
  const sh = shiftOn(barber, date, ctx.hours);
  if (!sh) return [];
  const out = [];
  for (let s = ceilTo(Math.max(sh.from, from), SLOT); s + dur <= sh.to && out.length < limit; s += SLOT) {
    if (canPlace({ ...ctx, barber, date, start: s, dur }).ok) out.push(s);
  }
  return out;
}
// Minutes already booked for a barber on a day (used to spread "any barber" bookings fairly).
export function bookedMinutes(visits, barberId, date) {
  let t = 0;
  for (const v of visits) if (v.barber === barberId && v.date === date && BLOCKING.includes(v.status)) t += v.dur;
  return t;
}
// "Any barber": every start time where at least one barber is free, with the barber who has the
// lightest day at that time.
export function anySlots(ctx, barbers, date, dur, { from = 0, limit = Infinity } = {}) {
  const per = barbers.map((b) => ({ b, set: new Set(freeSlots(ctx, b, date, dur, { from })), load: bookedMinutes(ctx.visits, b.id, date) }));
  const times = [...new Set(per.flatMap((p) => [...p.set]))].sort((a, b) => a - b);
  const out = [];
  for (const t of times) {
    if (out.length >= limit) break;
    const who = per.filter((p) => p.set.has(t)).sort((a, b) => a.load - b.load)[0];
    out.push({ start: t, barber: who.b.id });
  }
  return out;
}
// Next free times starting on `date`, looking ahead up to `days` days when the day is full.
export function nextFree(ctx, barbers, who, date, dur, { from = 0, limit = 4, days = 7 } = {}) {
  const out = [];
  for (let i = 0; i < days && out.length < limit; i++) {
    const d = addDaysIso(date, i);
    const f = i === 0 ? from : 0;
    if (who === 'any') anySlots(ctx, barbers, d, dur, { from: f, limit: limit - out.length }).forEach((x) => out.push({ date: d, ...x }));
    else {
      const b = barbers.find((x) => x.id === who);
      if (b) freeSlots(ctx, b, d, dur, { from: f, limit: limit - out.length }).forEach((s) => out.push({ date: d, start: s, barber: b.id }));
    }
  }
  return out;
}

// ---------- walk-in queue
// Works out when each waiting walk-in will sit down. Each barber on shift starts free when the
// current chair is done. Booked appointments, the break and the end of the shift are fixed; a
// walk-in only fits in a gap if the whole service ends before the next appointment. People are
// served in arrival order on each barber (a later walk-in never starts before an earlier one on
// the same chair). `extra` is an unsaved walk-in to preview, placed last.
export function queuePlan({ barbers, visits, hours, nowMs, extra = null }) {
  const { date } = bizAt(nowMs, hours);
  const nowMin = minOf(date, nowMs);
  const lanes = [];
  for (const b of barbers) {
    const sh = shiftOn(b, date, hours);
    if (!sh || nowMin >= sh.to) continue;
    const blocks = [];
    if (sh.brk && sh.brk[1] > nowMin) blocks.push(sh.brk);
    let free = Math.max(nowMin, sh.from);
    for (const v of visits) {
      if (v.barber !== b.id || v.date !== date) continue;
      const sp = visitSpan(v, nowMs);
      if (!sp) continue;
      if (v.status === 'chair') free = Math.max(free, sp[1]);
      else if ((v.status === 'booked' || v.status === 'pending') && sp[1] > nowMin) blocks.push(sp);
    }
    blocks.sort((x, y) => x[0] - y[0]);
    lanes.push({ id: b.id, sh, free, blocks });
  }
  const fit = (lane, dur) => {
    let t = lane.free;
    for (let guard = 0; guard < 200; guard++) {
      const hit = lane.blocks.find((k) => t < k[1] && t + dur > k[0]);
      if (!hit) break;
      t = hit[1];
    }
    return t + dur <= lane.sh.to ? t : null;
  };
  const queue = visits.filter((v) => v.status === 'waiting' && v.date === date).sort((a, b) => (a.arrived - b.arrived) || String(a.id).localeCompare(String(b.id)));
  if (extra) queue.push(extra);
  const plan = {};
  for (const q of queue) {
    let best = null;
    for (const lane of lanes) {
      if (q.pref && lane.id !== q.pref) continue;
      const t = fit(lane, q.dur);
      if (t !== null && (!best || t < best.t)) best = { lane, t };
    }
    if (!best) { plan[q.id] = { barber: null, start: null, wait: null }; continue; }
    best.lane.blocks.push([best.t, best.t + q.dur]);
    best.lane.blocks.sort((x, y) => x[0] - y[0]);
    best.lane.free = best.t + q.dur;
    plan[q.id] = { barber: best.lane.id, start: best.t, wait: Math.max(0, best.t - nowMin) };
  }
  return { date, nowMin, plan, lanes };
}
// Wait shown to people: rounded up to 5 minutes.
export const roundWait = (m) => (m <= 0 ? 0 : ceilTo(m, 5));

// Who to call when a barber's chair is free: the first walk-in in line who can sit with this barber
// (no other barber asked for) and whose service ends before this barber's next appointment or break.
export function nextForBarber({ barber, visits, hours, nowMs }) {
  const { date } = bizAt(nowMs, hours);
  const nowMin = minOf(date, nowMs);
  const sh = shiftOn(barber, date, hours);
  if (!sh || nowMin >= sh.to || nowMin < sh.from - SLOT) return { v: null, why: 'off' };
  if (visits.some((v) => v.barber === barber.id && v.date === date && v.status === 'chair')) return { v: null, why: 'busy' };
  const queue = visits.filter((v) => v.status === 'waiting' && v.date === date && (!v.pref || v.pref === barber.id)).sort((a, b) => a.arrived - b.arrived);
  if (!queue.length) return { v: null, why: 'empty' };
  for (const v of queue) {
    if (canStartNow({ barber, v, visits, hours, nowMs }).ok) return { v, why: '' };
  }
  return { v: null, why: 'nofit' };
}
// Can a waiting or booked visit sit in this barber's chair right now?
export function canStartNow({ barber, v, visits, hours, nowMs }) {
  const { date } = bizAt(nowMs, hours);
  const nowMin = Math.floor(minOf(date, nowMs));
  const sh = shiftOn(barber, date, hours);
  if (!sh) return { ok: false, why: 'off' };
  if (nowMin >= sh.to) return { ok: false, why: 'gone' };
  if (visits.some((x) => x.id !== v.id && x.barber === barber.id && x.date === date && x.status === 'chair')) return { ok: false, why: 'busy' };
  if (nowMin + v.dur > sh.to) return { ok: false, why: 'shift' };
  if (sh.brk && nowMin < sh.brk[1] && nowMin + v.dur > sh.brk[0]) return { ok: false, why: 'break' };
  for (const x of visits) {
    if (x.id === v.id || x.barber !== barber.id || x.date !== date) continue;
    if (x.status !== 'booked' && x.status !== 'pending') continue;
    if (nowMin < x.start + x.dur && nowMin + v.dur > x.start) return { ok: false, why: 'clash', with: x };
  }
  return { ok: true };
}

// ---------- money
export function saleTotals(s) {
  const svcGross = (s.lines || []).reduce((t, l) => t + Math.max(0, l.price), 0);
  const loyalty = Math.min(svcGross, Math.max(0, s.loyalty || 0));
  const disc = Math.min(svcGross - loyalty, Math.max(0, s.disc || 0));
  const svcNet = svcGross - loyalty - disc;
  const prodSub = (s.prods || []).reduce((t, p) => t + Math.max(0, p.price) * Math.max(0, p.q), 0);
  const tip = Math.max(0, s.tip || 0);
  return { svcGross, loyalty, disc, svcNet, prodSub, tip, total: svcNet + prodSub + tip };
}
// Barber's share of one sale, in piasters. Commission is on what the customer actually paid for the
// services (after the loyalty and any discount); tips go to the barber in full.
export function saleShare(s) {
  const t = saleTotals(s);
  return { svc: t.svcNet * (s.svcPct || 0), prod: t.prodSub * (s.prodPct || 0), tip: t.tip * 100 };
}
// One barber's numbers between two working days (inclusive).
export function barberReport(sales, expenses, barberId, from, to) {
  const r = { visits: 0, services: 0, svcNet: 0, prodSub: 0, tips: 0, svcCom: 0, prodCom: 0, paidOut: 0, due: 0 };
  for (const s of sales) {
    if (s.barber !== barberId || s.date < from || s.date > to) continue;
    const t = saleTotals(s); const sh = saleShare(s);
    if (s.lines.length) { r.visits++; r.services += s.lines.length; }
    r.svcNet += t.svcNet; r.prodSub += t.prodSub; r.tips += t.tip;
    r.svcCom += sh.svc; r.prodCom += sh.prod;
  }
  for (const e of expenses) if (e.barber === barberId && e.date >= from && e.date <= to) r.paidOut += e.a * 100;
  r.due = r.svcCom + r.prodCom + r.tips * 100 - r.paidOut; // piasters
  return r;
}

// ---------- loyalty: every 6th haircut is half price
// Counts haircuts since the last time the reward was used. A visit where the reward was removed
// at the till still counts, so the customer keeps the reward for the next visit.
export function loyaltyState(sales, custId, every = 6) {
  let n = 0;
  const mine = sales.filter((s) => s.cust === custId).sort((a, b) => a.at - b.at);
  for (const s of mine) {
    if (s.reward) n = 0;
    else if (s.lines.some((l) => l.cut)) n++;
  }
  const need = Math.max(1, every - 1);
  return { count: n, need, eligible: n >= need };
}
// The reward: pct% off the price of a plain haircut, taken from the first haircut on the bill.
export function loyaltyAmount(lines, cutPrice, pct = 50) {
  const l = lines.find((x) => x.cut);
  if (!l) return 0;
  return Math.round(Math.min(l.price, cutPrice) * pct / 100);
}

// ---------- closing the day
export function dayClose(sales, expenses, date, float) {
  const day = sales.filter((s) => s.date === date);
  const by = Object.fromEntries(METHODS.map((m) => [m, 0]));
  let tips = 0;
  for (const s of day) { const t = saleTotals(s); if (Object.prototype.hasOwnProperty.call(by, s.pay)) by[s.pay] += t.total; tips += t.tip; }
  const out = expenses.filter((e) => e.date === date).reduce((t, e) => t + e.a, 0);
  const total = METHODS.reduce((t, m) => t + by[m], 0);
  return { by, total, tips, count: day.length, cashIn: by.cash, out, expected: float + by.cash - out };
}
export const drawerDiff = (counted, expected) => counted - expected;

// ---------- phone
const AR = '٠١٢٣٤٥٦٧٨٩'; const FA = '۰۱۲۳۴۵۶۷۸۹';
export function normPhone(s) {
  let p = String(s ?? '').replace(/[٠-٩]/g, (d) => AR.indexOf(d)).replace(/[۰-۹]/g, (d) => FA.indexOf(d)).replace(/[\s\-()]/g, '');
  if (p.startsWith('+20')) p = '0' + p.slice(3);
  else if (p.startsWith('0020')) p = '0' + p.slice(4);
  return /^01[0125][0-9]{8}$/.test(p) ? p : null;
}

// Piasters as pounds text: 2975 -> '29.75', 3000 -> '30'.
export function pts(p) {
  const neg = p < 0; const a = Math.abs(Math.round(p));
  const whole = Math.floor(a / 100); const frac = a % 100;
  const w = whole.toLocaleString('en-US');
  return `${neg ? '-' : ''}${w}${frac ? '.' + String(frac).padStart(2, '0') : ''}`;
}
