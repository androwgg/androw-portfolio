// People moving in a room, pass it on by contact. A picture of the idea (SIR), not a forecast of any real disease.
export const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const W = 720, H = 440, N = 240, R = 4.6;
export const seed = () => ({ v: 1, home: 0, vax: 0, pass: 55, days: 14 });
export function fresh(d, s = 5) {
  const r = rng(s * 131), P = Array.from({ length: N }, (_, i) => { const a = r() * 6.28319, v = .9 + r() * .6; return { x: R + r() * (W - 2 * R), y: R + r() * (H - 2 * R), vx: Math.cos(a) * v, vy: Math.sin(a) * v, s: 0, t: 0, still: r() * 100 < d.home, imm: false }; });
  P.forEach((p) => { if (r() * 100 < d.vax) { p.s = 3; p.imm = true; } }); let k = 0; for (const p of P) if (!p.imm && !p.still && k < 3) { p.s = 1; k++; } return { P, r, day: 0, hist: [], f: 0 };
}
/** One frame; 20 frames are a day. States: 0 well, 1 sick, 2 recovered, 3 vaccinated. */
export function step(S, d) {
  const { P, r } = S, G = new Map(), K = 2 * R + 3; for (const p of P) { if (!p.still) { p.x += p.vx; p.y += p.vy; if (p.x < R || p.x > W - R) { p.vx *= -1; p.x = Math.max(R, Math.min(W - R, p.x)); } if (p.y < R || p.y > H - R) { p.vy *= -1; p.y = Math.max(R, Math.min(H - R, p.y)); } } const g = Math.floor(p.x / K) + ',' + Math.floor(p.y / K); (G.get(g) || G.set(g, []).get(g)).push(p); }
  for (const p of P) { if (p.s !== 1) continue; const gx = Math.floor(p.x / K), gy = Math.floor(p.y / K); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of G.get((gx + a) + ',' + (gy + b)) || []) if (q.s === 0 && Math.hypot(p.x - q.x, p.y - q.y) < K && r() * 100 < d.pass * .22) { q.s = 1; q.t = 0; p.gave = (p.gave || 0) + 1; } if (++p.t >= d.days * 20) p.s = 2; }
  if (++S.f % 20 === 0) { S.day++; S.hist.push(count(S)); } return S;
}
export const count = (S) => { const c = [0, 0, 0, 0]; for (const p of S.P) c[p.s]++; return c; };
export const over = (S) => count(S)[1] === 0;
export function whole(d, s = 5) { const S = fresh(d, s); let i = 0; while (!over(S) && i++ < 6000) step(S, d); const c = count(S); return { S, peak: Math.max(0, ...S.hist.map((x) => x[1])), total: c[2], day: S.day }; }
