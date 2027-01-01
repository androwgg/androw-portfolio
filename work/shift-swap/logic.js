// Staff swap shifts between themselves; the rules answer before the manager has to.
export const DAY = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'], SH = { m: ['صباحي', 8, 16], e: ['مسائي', 16, 24], n: ['ليلي', 24, 32] }, REST = 11, MAX = 6;
export const P = [['رنا', 'cash'], ['يحيى', 'cash'], ['مارينا', 'bar'], ['زياد', 'bar'], ['فادي', 'cash']], JOB = { cash: 'كاشير', bar: 'باريستا' };
export const seed = () => ({ v: 1, G: ['-eee-en', 'mme-eee', 'n-enn-e', '-en-mmm', 'e-mmmmm'].map((r) => [...r].map((c) => c === '-' ? null : c)), a: null, b: null, log: [] });
const spans = (r) => r.map((s, i) => s && [i * 24 + SH[s][1], i * 24 + SH[s][2], i]).filter(Boolean);
/** Shortest break between two shifts in a week, and the days around it. */
export function rest(r) { const S = spans(r); let b = { h: 99 }; for (let i = 1; i < S.length; i++) { const h = S[i][0] - S[i - 1][1]; if (h < b.h) b = { h, day: S[i][2] }; } return b; }
export function after(d, a, b) { const G = d.G.map((r) => [...r]), x = G[a.p][a.d], y = G[b.p][b.d]; if (a.d === b.d) { G[a.p][a.d] = y; G[b.p][b.d] = x; } else { G[a.p][a.d] = null; G[b.p][a.d] = x; G[b.p][b.d] = null; G[a.p][b.d] = y; } return G; }
export function judge(d, a, b) {
  const no = [], ok = []; if (a.p === b.p) return { no: ['اختار شيفت حد تاني'], ok, G: null }; const x = d.G[a.p][a.d], y = d.G[b.p][b.d]; if (!x && !y) return { no: ['الاتنين إجازة'], ok, G: null }; if (a.d === b.d && x === y) return { no: ['الاتنين نفس الشيفت، مفيش حاجة تتبدّل'], ok, G: null };
  if (P[a.p][1] !== P[b.p][1]) no.push(`${P[a.p][0]} ${JOB[P[a.p][1]]} و${P[b.p][0]} ${JOB[P[b.p][1]]}، مينفعش يسدّوا مكان بعض`);
  if (a.d !== b.d && ((x && d.G[b.p][a.d]) || (y && d.G[a.p][b.d]))) { const q = x && d.G[b.p][a.d] ? [b.p, a.d] : [a.p, b.d]; no.push(`عند ${P[q[0]][0]} شيفت أصلًا يوم ${DAY[q[1]]}`); return { no, ok, G: null }; }
  const G = after(d, a, b); for (const q of [a.p, b.p]) { const r = rest(G[q]), was = rest(d.G[q]); if (r.h < REST && r.h < was.h) no.push(r.h ? `راحة ${P[q][0]} هتبقى ${r.h} ساعات بس قبل يوم ${DAY[r.day]}` : `شيفتين ورا بعض لـ${P[q][0]} من غير راحة قبل يوم ${DAY[r.day]}`); else ok.push(`راحة ${P[q][0]} ${r.h === 99 ? 'تمام' : r.h + ' ساعة على الأقل'}`); const n = G[q].filter(Boolean).length; if (n > MAX) no.push(`مش هيتبقى لـ${P[q][0]} يوم إجازة`); }
  return { no, ok, G };
}
export const swap = (d) => { const r = judge(d, d.a, d.b); if (r.no.length || !r.G) return false; d.log.unshift(`${P[d.a.p][0]} و${P[d.b.p][0]}: ${DAY[d.a.d]}${d.a.d === d.b.d ? '' : ' مع ' + DAY[d.b.d]}`); d.G = r.G; d.a = d.b = null; return true; };
/** Swaps that would work for a shift somebody wants to drop. */
export function offers(d, a) { const o = []; P.forEach((_, p) => d.G[p].forEach((s, q) => { const b = { p, d: q }; if (p !== a.p && (s || d.G[a.p][a.d]) && !(q !== a.d && !s) && !judge(d, a, b).no.length) o.push(b); })); return o; }
