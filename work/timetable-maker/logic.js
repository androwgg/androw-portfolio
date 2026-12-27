// Weekly timetable: 4 classes, 5 days, 6 periods. No teacher in two rooms, days off respected. No DOM here.
export const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'], CLS = ['1/أ', '1/ب', '2/أ', '2/ب'], PER = 6;
export const T0 = () => [['عربي', 'أ. سناء', 6, -1], ['رياضة', 'أ. مجدي', 6, -1], ['علوم', 'أ. هالة', 5, 1], ['إنجليزي', 'أ. رامي', 5, 4], ['دراسات', 'أ. عادل', 4, 0], ['حاسب', 'أ. مها', 2, 2], ['رسم', 'أ. سامي', 2, 3]].map(([s, n, w, off], i) => ({ i, s, n, w, off }));
const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Why it cannot work, before trying: too many lessons for the days a teacher has left. */
export function blocked(t) { const sum = t.reduce((a, x) => a + x.w, 0); if (sum !== DAYS.length * PER) return `مجموع الحصص ${sum}، والأسبوع ${DAYS.length * PER} لكل فصل`; for (const x of t) { const room = (DAYS.length - (x.off >= 0 ? 1 : 0)) * PER; if (x.w * CLS.length > room) return `${x.n} عليه ${x.w * CLS.length} حصة وأيامه تكفي ${room}`; } return null; }
/** Fill hour by hour. Each hour, give the four classes four different teachers, most squeezed teacher first. */
export function build(t, seedN = 1) {
  const S = DAYS.length * PER;
  for (let go = 0; go < 160; go++) {
    const r = rng(seedN * 1009 + go), left = CLS.map(() => t.map((x) => x.w)), g = CLS.map(() => Array(S).fill(-1)); let ok = true;
    // busiest days first: the ones where more teachers are away leave less room to choose
    const order = [...Array(S).keys()].sort((a, b) => t.filter((x) => x.off === Math.floor(b / PER)).length - t.filter((x) => x.off === Math.floor(a / PER)).length || a - b), avail = t.map((x) => (x.off >= 0 ? S - PER : S));
    for (const s of order) {
      const day = Math.floor(s / PER), here = t.map((x) => x.off !== day), w = t.map((x, i) => { const todo = left.reduce((a, l) => a + l[i], 0); return todo / Math.max(1, avail[i]) * 9; }), today = CLS.map((_, c) => t.map((_, i) => { let n = 0; for (let p = 0; p < PER; p++) if (g[c][day * PER + p] === i) n++; return n; })); let best = null;
      const rec = (c, used, sc, a) => { if (c === CLS.length) { if (!best || sc > best.sc) best = { sc, a: [...a] }; return; } for (let i = 0; i < t.length; i++) if (here[i] && !(used >> i & 1) && left[c][i]) { a[c] = i; rec(c + 1, used | 1 << i, sc + w[i] ** 2 + left[c][i] * 1.6 - (today[c][i] ? today[c][i] * 9 : 0) + r() * 3, a); } }; rec(0, 0, 0, []);
      if (!best) { ok = false; break; } best.a.forEach((i, c) => { g[c][s] = i; left[c][i]--; }); here.forEach((h, i) => { if (h) avail[i]--; });
    }
    if (ok) return g;
  }
  return null;
}
/** Every rule checked from scratch, so a manual swap is judged the same way. */
export function clashes(t, g) { const out = []; for (let s = 0; s < DAYS.length * PER; s++) { const by = {}; g.forEach((row, c) => { const i = row[s]; if (i < 0) return; if (t[i].off === Math.floor(s / PER)) out.push({ s, c, k: 'off', i }); if (by[i] !== undefined) out.push({ s, c, k: 'two', i }, { s, c: by[i], k: 'two', i }); by[i] = c; }); } return out; }
export const swap = (g, c, a, b) => { [g[c][a], g[c][b]] = [g[c][b], g[c][a]]; };
export const seed = () => { const t = T0(); return { v: 1, t, n: 1, g: build(t, 1), see: 'c0' }; };
