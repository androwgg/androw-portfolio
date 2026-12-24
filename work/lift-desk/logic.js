// Lift maintenance rules. No DOM here. `day` is the day of the month; `min` counts minutes today.
export const CHECK = { door: 'الأبواب والكالون', brake: 'الفرامل', rope: 'الحبال', stop: 'ضبط الوقوف على الدور', alarm: 'جرس الطوارئ والإضاءة', pit: 'البير وغرفة المكن' };
export const FAULT = { trap: { n: 'حد محبوس', lv: 3, sla: 30 }, stop: { n: 'واقف خالص', lv: 2, sla: 180 }, door: { n: 'الباب مش بيقفل', lv: 1, sla: 480 }, noise: { n: 'صوت أو رعشة', lv: 1, sla: 1440 } };
export const B = (d, id) => d.b.find((x) => x.id === id);
export const open = (d, id) => d.calls.find((c) => c.b === id && c.st !== 'done');
export const load = (d, t) => d.calls.filter((c) => c.t === t && c.st !== 'done').length;
/** Best technician: in the same area, then the one with least open work. A trapped person takes anyone free now. */
export function suggest(d, call) { const area = B(d, call.b).area; return [...d.tech].filter((t) => t.on).map((t) => ({ t, s: (t.area === area ? 0 : 2) + load(d, t.id) * (FAULT[call.k].lv === 3 ? 5 : 1.5) })).sort((a, b) => a.s - b.s)[0]?.t || null; }
export function report(d, b, k) { if (open(d, b)) return { er: 'فيه بلاغ مفتوح على العمارة دي' }; const c = { id: ++d.no, b, k, at: d.min, st: 'new', t: null, ck: [] }; d.calls.push(c); if (FAULT[k].lv > 1) B(d, b).st = 'down'; return { c }; }
export function send(d, id, t) { const c = d.calls.find((x) => x.id === id); if (c.st === 'done') return 'البلاغ مقفول'; c.t = t; c.st = 'sent'; return null; }
/** A lift goes back into service only after brakes, doors and the alarm are checked. */
export const MUST = ['brake', 'door', 'alarm'];
export function close(d, id) { const c = d.calls.find((x) => x.id === id); if (!c.t) return 'ابعت فني الأول'; const m = MUST.filter((k) => !c.ck.includes(k)); if (m.length) return 'ناقص تفحص: ' + m.map((k) => CHECK[k]).join('، '); c.st = 'done'; c.end = d.min; B(d, c.b).st = 'ok'; return null; }
export function visit(d, id, ck) { const m = Object.keys(CHECK).filter((k) => !ck.includes(k)); if (m.length) return 'لسه ناقص: ' + m.map((k) => CHECK[k]).join('، '); const x = B(d, id); if (x.st === 'down') return 'الأسانسير عطلان، اقفل البلاغ الأول'; x.seen = d.day; return null; }
/** late: the visit day passed. due: within three days. */
export function state(d, x) { if (x.seen) return 'done'; return d.day > x.due ? 'late' : x.due - d.day <= 3 ? 'due' : 'next'; }
export const queue = (d) => d.calls.filter((c) => c.st !== 'done').map((c) => ({ ...c, left: FAULT[c.k].sla - (d.min - c.at) })).sort((a, b) => FAULT[b.k].lv - FAULT[a.k].lv || a.left - b.left);
export const ending = (d) => d.b.filter((x) => x.ends <= 45).sort((a, b) => a.ends - b.ends);
export const seed = () => ({ v: 1, no: 318, day: 14, min: 700, tech: [{ id: 't1', n: 'عماد', area: 'وسط', on: true }, { id: 't2', n: 'سامح', area: 'شرق', on: true }, { id: 't3', n: 'حسين', area: 'غرب', on: true }],
  b: [['b1', 'برج النخيل', 'وسط', 11, 7, 5, 5, 320], ['b2', 'عمارة 14', 'وسط', 7, 3, 9, 0, 21], ['b3', 'برج الصفا', 'شرق', 13, 9, 12, 0, 190], ['b4', 'عمارة المدرسة', 'شرق', 6, 0, 16, 0, 88], ['b5', 'مركز المثال الطبي', 'غرب', 5, 2, 3, 3, 40], ['b6', 'برج الكورنيش', 'غرب', 15, 11, 15, 0, 260], ['b7', 'عمارة 22', 'وسط', 8, 5, 24, 0, 150], ['b8', 'فندق المثال', 'شرق', 9, 4, 7, 7, 9]].map(([id, n, area, fl, at, due, seen, ends]) => ({ id, n, area, fl, at, due, seen, ends, st: id === 'b3' || id === 'b6' ? 'down' : 'ok' })),
  calls: [{ id: 316, b: 'b4', k: 'noise', at: 505, st: 'sent', t: 't2', ck: ['door'] }, { id: 317, b: 'b6', k: 'stop', at: 642, st: 'new', t: null, ck: [] }, { id: 318, b: 'b3', k: 'trap', at: 694, st: 'new', t: null, ck: [] }] });
