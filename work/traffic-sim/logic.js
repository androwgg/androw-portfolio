// Cars on a ring road, each following the one ahead (the intelligent driver model, Treiber 2000). Jams appear with no accident at all.
export const LEN = 460;
export const seed = () => ({ v: 1, n: 28, want: 60, calm: .8 });
export function fresh(d) { const C = []; for (let i = 0; i < d.n; i++) C.push({ x: i * LEN / d.n, v: 4 + (i % 3) * .2, c: i % 5, hit: 0 }); return C; }
/** One step of dt seconds. calm is how many seconds of gap drivers keep. */
export function step(C, d, dt = .1) {
  const v0 = d.want / 3.6, n = C.length, A = C.map((c, i) => { const f = C[(i + 1) % n], gap = Math.max(.4, ((f.x - c.x + LEN) % LEN || LEN) - 4.6), dv = c.v - f.v, want = 2 + Math.max(0, c.v * d.calm + c.v * dv / (2 * Math.sqrt(1.1 * 1.8))); return 1.1 * (1 - (c.v / v0) ** 4 - (want / gap) ** 2); });
  C.forEach((c, i) => { const a = c.hit > 0 ? -5 : A[i]; if (c.hit > 0) c.hit -= dt; c.v = Math.max(0, c.v + Math.max(-7, a) * dt); }); C.forEach((c) => { c.x = (c.x + c.v * dt) % LEN; }); return C;
}
export const speed = (C) => C.reduce((a, c) => a + c.v, 0) / C.length * 3.6;
export const stuck = (C) => C.filter((c) => c.v < 1.5).length;
/** Cars passing one point in an hour. */
export const flow = (C) => speed(C) * C.length / (LEN / 1000);
export const best = (d) => { let b = [0, 0]; for (let n = 6; n <= 60; n += 2) { const C = fresh({ ...d, n }); for (let i = 0; i < 1500; i++) step(C, d); const f = flow(C); if (f > b[1]) b = [n, f]; } return b; };
