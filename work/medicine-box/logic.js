// Family medicine: today's doses, and the day each box runs out. It never says what to take or how much. No DOM here.
export const DAY = 864e5;
export const iso = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const mins = (hm) => { const [a, b] = hm.split(':').map(Number); return a * 60 + b; };
/** every: 1 = daily, 2 = one day on, one day off ... counted from the start date. */
export const due = (m, day) => { const n = Math.round((Date.parse(day + 'T12:00') - Date.parse(m.from + 'T12:00')) / DAY); return n >= 0 && n % m.every === 0; };
export function today(D, now, who = 0) {
  const day = iso(now), t = new Date(now), at = t.getHours() * 60 + t.getMinutes(), l = [];
  for (const m of D.meds) if ((!who || m.who === who) && due(m, day)) for (const x of m.at) { const k = `${day}|${m.id}|${x}`, st = D.log[k]; l.push({ k, m, x, st: st || (mins(x) + 60 < at ? 'late' : mins(x) - 15 <= at ? 'now' : 'next') }); }
  return l.sort((a, b) => mins(a.x) - mins(b.x) || a.m.id - b.m.id);
}
export function take(D, k, v) { const m = D.meds.find((x) => x.id === +k.split('|')[1]), old = D.log[k]; if (old === v) v = undefined; if (old === 'done') m.left += m.dose; if (v === 'done') { if (m.left < m.dose) { if (old === 'done') m.left -= m.dose; return { er: `علبة ${m.n} خلصت` }; } m.left -= m.dose; } if (v) D.log[k] = v; else delete D.log[k]; return { ok: true }; }
/** The last day the box covers in full, counting only the doses still ahead. */
export function runsOut(D, m, now) { let left = m.left, last = null; for (let i = 0; i < 400; i++) { const day = iso(now + i * DAY); if (!due(m, day)) { if (last) last = day; continue; } const n = m.at.filter((x) => !(i === 0 && D.log[`${day}|${m.id}|${x}`])).length * m.dose; if (left < n) return { day, days: i }; left -= n; last = day; } return { day: null, days: 400 }; }
export function add(D, o) { const n = o.n.trim(); if (!n) return { er: 'اكتب اسم الدوا' }; const at = [...new Set(o.at.filter(Boolean))].sort(); if (!at.length) return { er: 'حط ميعاد واحد على الأقل' }; if (!(o.left >= 0) || !(o.dose > 0)) return { er: 'اكتب العدد والجرعة زي ما الدكتور كاتب' }; const m = { ...o, n, at, id: Math.max(0, ...D.meds.map((x) => x.id)) + 1 }; D.meds.push(m); return { m }; }
export const need = (D, now, d = 5) => D.meds.map((m) => ({ m, r: runsOut(D, m, now) })).filter((x) => x.r.days <= d).sort((a, b) => a.r.days - b.r.days);
export const shop = (l) => 'محتاج من الصيدلية:\n' + l.map((x) => `- ${x.m.n}`).join('\n');
export function week(D, now, who = 0) { return Array.from({ length: 7 }, (_, i) => { const day = iso(now - (6 - i) * DAY); let all = 0, ok = 0; for (const m of D.meds) if ((!who || m.who === who) && due(m, day)) for (const x of m.at) { all++; if (D.log[`${day}|${m.id}|${x}`] === 'done') ok++; } return { day, all, ok }; }); }
export function seed(now = Date.now()) {
  const f = iso(now - 9 * DAY), m = (id, who, n, at, dose, left, box, every = 1, note = '') => ({ id, who, n, at, dose, left, box, every, note, from: f });
  const D = { v: 1, who: 0, people: [{ id: 1, n: 'بابا', c: '#0b6b57' }, { id: 2, n: 'ماما', c: '#ad4322' }, { id: 3, n: 'يوسف', c: '#2c5f9e' }], meds: [m(1, 1, 'دوا الضغط', ['08:00'], 1, 4, 30, 1, 'بعد الفطار'), m(2, 1, 'دوا السكر', ['08:00', '20:00'], 1, 26, 60, 1, 'مع الأكل'), m(3, 2, 'فيتامين د', ['14:00'], 1, 9, 10, 3), m(4, 2, 'نقط العين', ['09:00', '15:00', '21:00'], 1, 5, 40), m(5, 3, 'شراب الكحة', ['10:00', '18:00'], 1, 12, 20, 1, 'رج الإزازة')], log: {} };
  for (let i = 1; i < 9; i++) { const day = iso(now - i * DAY); for (const x of D.meds) if (due(x, day)) x.at.forEach((t, j) => { if ((i * 5 + x.id * 3 + j) % 11) D.log[`${day}|${x.id}|${t}`] = 'done'; }); } const t = new Date(now), at = t.getHours() * 60 + t.getMinutes(); for (const x of today(D, now)) if (mins(x.x) + 90 < at && x.m.id !== 4) D.log[x.k] = 'done'; return D;
}
