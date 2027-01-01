// A till queue: customers arrive at random, each open till serves one at a time. Same seed, same day, so settings can be compared fairly.
export const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const seed = () => ({ v: 1, perHour: 52, mins: 2.5, tills: 2, wage: 35, line: 'one', day: 7 });
/** Customers of two busy hours: arrival minute and how long each takes. */
export function crowd(d) { const r = rng(d.day * 977), C = []; let t = 0; for (;;) { t += -Math.log(1 - r()) * 60 / d.perHour; if (t > 120) break; C.push({ i: C.length, at: t, take: d.mins * (.45 + 1.1 * r()), pick: r(), face: Math.floor(r() * 5) }); } return C; }
/** one: a single snake line. many: everybody picks the shortest line and stays in it. */
export function run(d, n = d.tills) {
  const C = crowd(d), free = Array(n).fill(0); for (const c of C) { let k; if (d.line === 'one') k = free.indexOf(Math.min(...free)); else { const len = free.map((_, q) => C.filter((x) => x.i < c.i && x.k === q && x.end > c.at).length), m = Math.min(...len); const o = len.map((v, q) => v === m ? q : -1).filter((q) => q >= 0); k = o[Math.floor(c.pick * o.length)]; } c.k = k; c.go = Math.max(c.at, free[k]); c.wait = c.go - c.at; c.end = c.go + c.take; free[k] = c.end; }
  const W = C.map((c) => c.wait).sort((a, b) => a - b), busy = C.reduce((a, c) => a + c.take, 0); let most = 0; for (let t = 0; t <= 120; t++) most = Math.max(most, C.filter((c) => c.at <= t && c.go > t).length);
  return { C, avg: W.reduce((a, b) => a + b, 0) / (W.length || 1), worst: W.at(-1) || 0, long: W.filter((w) => w > 5).length, most, use: Math.min(1, busy / (n * 120)), cost: n * d.wage };
}
export const table = (d) => [1, 2, 3, 4, 5].map((n) => ({ n, ...run(d, n) }));
/** Fewest tills that keep the average wait under three minutes. */
export const pick = (d) => table(d).find((x) => x.avg <= 3)?.n ?? 5;
