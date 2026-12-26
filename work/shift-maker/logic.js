// Weekly roster. The people with the fewest shifts and nights go first, then swaps even it out. No DOM here.
export const DAYS = ['السبت', 'الأحد', 'الاثنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة'];
export const SH = [{ id: 0, n: 'صبح', t: '8 ص إلى 4 م' }, { id: 1, n: 'مسا', t: '4 م إلى 12' }, { id: 2, n: 'سهر', t: '12 إلى 8 ص' }];
export const key = (d, s) => d + '-' + s;
/** Why this person cannot take this shift, or null. */
export function why(D, g, p, d, s) {
  if (p.off.includes(d)) return 'واخد اليوم ده إجازة'; if (s === 2 && p.noNight) return 'مبيسهرش';
  for (let x = 0; x < 3; x++) if ((g[key(d, x)] || []).includes(p.id)) return 'شغال في نفس اليوم';
  if (d > 0 && s === 0 && (g[key(d - 1, 2)] || []).includes(p.id)) return 'كان سهران الليلة اللي قبلها'; if (d < 6 && s === 2 && (g[key(d + 1, 0)] || []).includes(p.id)) return 'عنده صبح تاني يوم';
  if (load(g, p.id).all >= p.max) return `وصل لـ ${p.max} ورديات`; return null;
}
export function load(g, id) { let all = 0, night = 0, end = 0; for (const [k, l] of Object.entries(g)) if (l.includes(id)) { const [d, s] = k.split('-').map(Number); all++; if (s === 2) night++; if (d >= 5) end++; } return { all, night, end }; }
export function make(D) {
  const g = {}, slots = []; for (let d = 0; d < 7; d++) for (let s = 0; s < 3; s++) { g[key(d, s)] = (D.lock[key(d, s)] || []).filter((id) => D.people.some((p) => p.id === id)); for (let i = g[key(d, s)].length; i < D.need[s]; i++) slots.push([d, s]); }
  // hardest places first: the ones the fewest people can fill
  while (slots.length) {
    let bi = -1, bl = null; slots.forEach(([d, s], i) => { const l = D.people.filter((p) => !why(D, g, p, d, s)); if (!bl || l.length < bl.length || (l.length === bl.length && s === 2 && slots[bi][1] !== 2)) { bl = l; bi = i; } });
    const [[d, s]] = slots.splice(bi, 1); if (!bl.length) continue; const cost = (p) => { const x = load(g, p.id); return x.all * 10 / p.max * 5 + (s === 2 ? x.night * 14 : 0) + (d >= 5 ? x.end * 9 : 0) + p.id * 0.01; };
    g[key(d, s)].push(bl.sort((a, b) => cost(a) - cost(b))[0].id);
  }
  // move single shifts from the busiest to the freest while that is allowed
  for (let n = 0; n < 60; n++) { const o = D.people.map((p) => ({ p, r: load(g, p.id).all / p.max })).sort((a, b) => b.r - a.r); let ok = false; out: for (const hi of o.slice(0, 3)) for (const lo of o.slice(-3).reverse()) { if ((load(g, hi.p.id).all - 1) / hi.p.max < (load(g, lo.p.id).all + 1) / lo.p.max - 1e-9) continue; for (const [k, l] of Object.entries(g)) { const [d, s] = k.split('-').map(Number); if (!l.includes(hi.p.id) || (D.lock[k] || []).includes(hi.p.id) || why(D, g, lo.p, d, s)) continue; l[l.indexOf(hi.p.id)] = lo.p.id; ok = true; break out; } } if (!ok) break; }
  return g;
}
export function check(D, g) {
  const gaps = []; for (let d = 0; d < 7; d++) for (let s = 0; s < 3; s++) { const m = D.need[s] - (g[key(d, s)] || []).length; if (m > 0) gaps.push({ d, s, m }); }
  const bad = []; for (const p of D.people) for (let d = 0; d < 7; d++) { const on = [0, 1, 2].filter((s) => (g[key(d, s)] || []).includes(p.id)); if (on.length && p.off.includes(d)) bad.push(`${p.n} شغال ${DAYS[d]} وهو إجازته`); if (on.length > 1) bad.push(`${p.n} ورديتين ${DAYS[d]}`); if (on.includes(2) && p.noNight) bad.push(`${p.n} سهران ${DAYS[d]} وهو مبيسهرش`); if (d && on.includes(0) && (g[key(d - 1, 2)] || []).includes(p.id)) bad.push(`${p.n} صبح ${DAYS[d]} بعد سهرة`); }
  const l = D.people.map((p) => ({ p, ...load(g, p.id) })); return { gaps, bad, l, need: D.need.reduce((a, x) => a + x, 0) * 7, have: D.people.reduce((a, p) => a + p.max, 0) };
}
/** Put a person by hand. The place stays theirs when the roster is made again. */
export function place(D, d, s, id) { const k = key(d, s), p = D.people.find((x) => x.id === id), g = D.g; if (g[k].includes(id)) { g[k] = g[k].filter((x) => x !== id); D.lock[k] = (D.lock[k] || []).filter((x) => x !== id); return { ok: true }; } if (g[k].length >= D.need[s]) return { er: 'الوردية كاملة، شيل حد الأول' }; const w = why(D, g, p, d, s); if (w) return { er: `${p.n} ${w}` }; g[k].push(id); (D.lock[k] ||= []).push(id); return { ok: true }; }
export const text = (D, id) => { const p = D.people.find((x) => x.id === id), l = []; for (let d = 0; d < 7; d++) for (let s = 0; s < 3; s++) if (D.g[key(d, s)].includes(id)) l.push(`${DAYS[d]}: ${SH[s].n}، ${SH[s].t}`); return `جدول ${p.n} الأسبوع ده\n${l.join('\n') || 'مفيش ورديات'}`; };
export const seed = () => { const p = (id, n, max, off, noNight = false) => ({ id, n, max, off, noNight }), D = { v: 1, need: [2, 2, 1], lock: {}, open: null, who: null, people: [p(1, 'هبة', 5, [6], true), p(2, 'كريم', 6, [2]), p(3, 'سامح', 6, [6]), p(4, 'مارينا', 5, [1], true), p(5, 'إسلام', 6, [0]), p(6, 'نورا', 5, [3], true), p(7, 'بيتر', 6, [4])] }; D.g = make(D); return D; };
