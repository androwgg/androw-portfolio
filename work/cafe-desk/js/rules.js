// Business rules for the cafe desk, written as small pure functions (no DOM, no storage)
// so they can be tested in node. Money inside the bill math is kept in piastres (1 ج.م = 100)
// as whole numbers, so no fraction of a pound is ever lost to floating point.

const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const frozen = (o) => Object.freeze(Object.assign(Object.create(null), o));

// ---------------------------------------------------------------- item options
// one: pick exactly one (first entry of def is used when nothing valid is chosen)
// many: any number of add-ons, each with its own price
export const OPT_GROUPS = frozen({
  size: { l: 'الحجم', type: 'one', def: 'm', opts: [['s', 'صغير', 0], ['m', 'وسط', 15], ['l', 'كبير', 30]] },
  cup: { l: 'الفنجان', type: 'one', def: 'sg', opts: [['sg', 'سينجل', 0], ['db', 'دوبل', 20]] },
  sugar: { l: 'السكر', type: 'one', def: '2', opts: [['0', 'سادة', 0], ['1', 'ع الريحة', 0], ['2', 'مظبوط', 0], ['3', 'زيادة', 0]] },
  milk: { l: 'اللبن', type: 'one', def: 'full', opts: [['full', 'لبن كامل', 0], ['skim', 'لبن خالي الدسم', 0], ['oat', 'لبن شوفان', 30], ['alm', 'لبن لوز', 30]] },
  done: { l: 'الاستوا', type: 'one', def: 'md', opts: [['mr', 'ميديم رير', 0], ['md', 'ميديم', 0], ['wd', 'ويل دن', 0]] },
  xdrink: { l: 'إضافات', type: 'many', opts: [['shot', 'شوت إسبريسو زيادة', 25], ['car', 'صوص كراميل', 15], ['van', 'فانيليا', 15], ['crm', 'كريمة', 15]] },
  xfood: { l: 'إضافات', type: 'many', opts: [['chz', 'جبنة زيادة', 25], ['egg', 'بيضة زيادة', 15], ['fry', 'بطاطس جنب', 35], ['sau', 'صوص زيادة', 10]] },
  xsweet: { l: 'إضافات', type: 'many', opts: [['ice', 'بولة آيس كريم', 30], ['nut', 'مكسرات', 25], ['choc', 'صوص شوكولاتة زيادة', 15]] },
});
export const GROUP_KEYS = Object.freeze(Object.keys(OPT_GROUPS));

// Keeps only known groups and known choices; fills one-choice groups with their default.
export function normalizeOpts(keys, sel) {
  const out = {};
  const s = sel && typeof sel === 'object' ? sel : {};
  for (const k of Array.isArray(keys) ? keys : []) {
    if (!own(OPT_GROUPS, k)) continue;
    const g = OPT_GROUPS[k];
    const valid = g.opts.map((o) => o[0]);
    if (g.type === 'one') out[k] = own(s, k) && valid.includes(s[k]) ? s[k] : g.def;
    else out[k] = own(s, k) && Array.isArray(s[k]) ? valid.filter((v) => s[k].includes(v)) : [];
  }
  return out;
}
export function optsExtra(keys, sel) {
  const n = normalizeOpts(keys, sel);
  let t = 0;
  for (const [k, v] of Object.entries(n)) {
    const g = OPT_GROUPS[k];
    for (const [id, , p] of g.opts) if (g.type === 'one' ? v === id : v.includes(id)) t += p;
  }
  return t;
}
export const unitPrice = (base, keys, sel) => Math.max(0, Math.round(Number(base) || 0)) + optsExtra(keys, sel);
export function optsText(keys, sel) {
  const n = normalizeOpts(keys, sel);
  const parts = [];
  for (const [k, v] of Object.entries(n)) {
    const g = OPT_GROUPS[k];
    for (const [id, l] of g.opts) if (g.type === 'one' ? v === id : v.includes(id)) parts.push(l);
  }
  return parts.join('، ');
}

// ---------------------------------------------------------------- bill math
// Integer division rounded half up, for non-negative whole numbers.
export function roundDiv(a, b) {
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || b <= 0 || a < 0) throw new RangeError('roundDiv needs whole numbers');
  return Math.floor((2 * a + b) / (2 * b));
}
export const lineTotal = (l) => (l && !l.void ? Math.round(l.unit) * Math.round(l.qty) : 0);

// lines: [{unit (pounds), qty, void}], ctx: {type: 'dine'|'take'|'deliv', disc: {kind:'pct'|'amt', v}|null,
//   serviceOn, serviceRate (percent), vatRate (percent), deliveryFee (pounds)}
// Returns piastres. total is always whole pounds (a multiple of 100); rounding = total - exact.
export function billCalc(lines, ctx = {}) {
  const sub = (lines || []).reduce((t, l) => t + lineTotal(l) * 100, 0);
  let disc = 0;
  const d = ctx.disc;
  if (d && d.kind === 'pct') disc = roundDiv(sub * clampInt(d.v, 0, 100), 100);
  else if (d && d.kind === 'amt') disc = Math.min(sub, clampInt(d.v, 0, 1e7) * 100);
  const net = sub - disc;
  const service = ctx.type === 'dine' && ctx.serviceOn ? roundDiv(net * clampInt(ctx.serviceRate, 0, 100), 100) : 0;
  const fee = ctx.type === 'deliv' ? clampInt(ctx.deliveryFee, 0, 10000) * 100 : 0;
  const vat = roundDiv((net + service + fee) * clampInt(ctx.vatRate, 0, 100), 100);
  const exact = net + service + fee + vat;
  const total = roundDiv(exact, 100) * 100;
  return { sub, disc, net, service, fee, vat, exact, total, rounding: total - exact };
}
function clampInt(v, lo, hi) { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; }

// A discount bigger than 20% of the subtotal needs a manager's name on it.
export function discNeedsMgr(disc, subPiastres) {
  if (!disc) return false;
  if (disc.kind === 'pct') return clampInt(disc.v, 0, 100) > 20;
  if (disc.kind === 'amt') return clampInt(disc.v, 0, 1e7) * 100 * 5 > subPiastres;
  return false;
}

// ---------------------------------------------------------------- splitting the bill
// Equal parts in whole pounds. The first (total mod n) people pay one pound more, so the parts add up exactly.
export function splitEqual(totalPounds, n) {
  const T = clampInt(totalPounds, 0, 1e9);
  const k = clampInt(n, 1, 50);
  const base = Math.floor(T / k);
  const extra = T - base * k;
  return Array.from({ length: k }, (_, i) => base + (i < extra ? 1 : 0));
}
// Shares in whole pounds proportional to weights (largest remainder; ties go to the earlier guest).
// Guests with weight 0 get 0. If every weight is 0 the total is split equally.
export function splitByWeights(totalPounds, weights) {
  const T = clampInt(totalPounds, 0, 1e7);
  const w = (weights || []).map((x) => clampInt(x, 0, 1e7));
  const W = w.reduce((a, b) => a + b, 0);
  if (!w.length) return [];
  if (W === 0) return splitEqual(T, w.length);
  const q = w.map((x) => Math.floor((T * x) / W));
  const rem = w.map((x, i) => ({ i, r: (T * x) % W }));
  let left = T - q.reduce((a, b) => a + b, 0);
  rem.sort((a, b) => b.r - a.r || a.i - b.i);
  for (const { i } of rem) { if (left <= 0) break; if (w[i] > 0) { q[i] += 1; left -= 1; } }
  return q;
}
// assign: {unitKey: guestIndex 0..n-1}, units: [{key, price}] -> weights per guest
export function itemWeights(units, assign, n) {
  const w = Array(clampInt(n, 1, 50)).fill(0);
  for (const u of units) {
    const g = assign && own(assign, u.key) ? assign[u.key] : -1;
    if (Number.isInteger(g) && g >= 0 && g < w.length) w[g] += clampInt(u.price, 0, 1e7);
  }
  return w;
}
export const unassigned = (units, assign, n) => units.filter((u) => { const g = assign && own(assign, u.key) ? assign[u.key] : -1; return !(Number.isInteger(g) && g >= 0 && g < n); });

// ---------------------------------------------------------------- days and times
// The cafe's working day starts at 05:00: a sale at 1:30 at night belongs to the day before.
export const DAY_START_H = 5;
const pad = (n) => String(n).padStart(2, '0');
export function isoLocal(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
export function bizDay(ts) { const d = new Date(ts); return isoLocal(new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() - DAY_START_H, d.getMinutes())); }
export const toMin = (t) => { const m = /^(\d{2}):(\d{2})$/.exec(String(t || '')); return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : NaN; };
// A reservation on working day D at 00:30 is really on the calendar day after D.
export function resTs(dateIso, time) {
  const m = toMin(time);
  const [y, mo, d] = String(dateIso).split('-').map(Number);
  if (!Number.isFinite(m) || !y || !mo || !d) return NaN;
  const extra = m < DAY_START_H * 60 ? 1 : 0;
  return new Date(y, mo - 1, d + extra, Math.floor(m / 60), m % 60).getTime();
}
// Hour of the working day, 5..28 (25 means 1 at night).
export function bizHour(ts) { const h = new Date(ts).getHours(); return h < DAY_START_H ? h + 24 : h; }

// Two live reservations on the same table must be at least windowMin minutes apart.
export const RES_LIVE = Object.freeze(['booked', 'arrived']);
export function resConflicts(list, cand, windowMin = 120) {
  const t = resTs(cand.date, cand.time);
  if (!Number.isFinite(t) || !cand.table) return [];
  return (list || []).filter((r) => r && r.id !== cand.id && r.table === cand.table && RES_LIVE.includes(r.status)
    && Math.abs(resTs(r.date, r.time) - t) < windowMin * 60000);
}

// ---------------------------------------------------------------- kitchen
export function kdsState(ageMin) { return ageMin >= 20 ? 'late' : ageMin >= 10 ? 'warn' : 'ok'; }
export function lineState(line, ticket) {
  if (!line) return 'none';
  if (line.void) return 'void';
  if (!line.ticket) return 'draft';
  if (!ticket) return 'ready'; // archived ticket from an older day
  if (ticket.bumped || (ticket.ready && own(ticket.ready, line.id))) return 'ready';
  return 'sent';
}
// What it takes to take an item off: a draft just goes, a sent item needs a reason,
// an item the kitchen already prepared needs a manager too.
export function voidRule(line, ticket) {
  const s = lineState(line, ticket);
  return s === 'draft' ? 'remove' : s === 'sent' ? 'reason' : s === 'ready' ? 'manager' : 'none';
}

// ---------------------------------------------------------------- payments and cash
export function payState(totalPiastres, pays) {
  const paid = (pays || []).reduce((t, p) => t + clampInt(p.a, 0, 1e9) * 100, 0);
  return { paid, left: Math.max(0, totalPiastres - paid), done: paid >= totalPiastres };
}
export function cashClose(floatPounds, cashPounds, countedPounds) {
  const expected = clampInt(floatPounds, 0, 1e9) + clampInt(cashPounds, 0, 1e9);
  const diff = clampInt(countedPounds, 0, 1e9) - expected;
  return { expected, diff, state: diff === 0 ? 'ok' : diff > 0 ? 'over' : 'short' };
}
