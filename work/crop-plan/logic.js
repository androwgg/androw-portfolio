// Six seasons on each strip of land. Rules: same family too soon, tired soil, and fields left with nothing growing.
/** name, season (w winter, s summer), family, nitrogen effect (+ adds, - takes), colour */
export const C = { wheat: ['قمح', 'w', 'نجيليات', -2, '#d9a520'], clover: ['برسيم', 'w', 'بقوليات', 3, '#3d7f2b'], beans: ['فول', 'w', 'بقوليات', 2, '#7fb069'], beet: ['بنجر', 'w', 'سرمقيات', -2, '#a63d57'], onion: ['بصل', 'w', 'ثوميات', -1, '#c98bb0'], maize: ['درة', 's', 'نجيليات', -3, '#f2b632'], rice: ['رز', 's', 'نجيليات', -2, '#9cc5a1'], cotton: ['قطن', 's', 'خبازيات', -2, '#e9e4d6'], tomato: ['طماطم', 's', 'باذنجانيات', -3, '#d1432b'], sesame: ['سمسم', 's', 'سمسميات', -1, '#b99a6b'], cowpea: ['لوبيا', 's', 'بقوليات', 2, '#5d8a66'] };
export const SEASON = ['شتوي أول سنة', 'صيفي أول سنة', 'شتوي تاني سنة', 'صيفي تاني سنة'];
export const seed = () => ({ v: 1, land: [{ n: 'القبلي', f: 3, p: ['wheat', 'maize', 'wheat', 'maize'] }, { n: 'البحري', f: 2, p: ['clover', 'cotton', 'beans', 'maize'] }, { n: 'جنب الترعة', f: 1.5, p: ['onion', 'tomato', '', 'tomato'] }] });
export const fits = (k, i) => C[k][1] === (i % 2 ? 's' : 'w');
const GAP = { باذنجانيات: 3, ثوميات: 3, سرمقيات: 3, نجيليات: 1, خبازيات: 2 };
/** Walks the plan in order, and then wraps once, because the plan repeats. */
export function check(p) {
  const w = []; let soil = 0; p.forEach((k, i) => { if (!k) { w.push({ i, l: 1, t: 'الأرض فاضية الموسم ده. برسيم أو لوبيا يغطوها ويغذّوها.' }); return; } const f = C[k][2]; for (let b = 1; b <= (GAP[f] || 0); b++) { const q = p[(i - b + p.length) % p.length]; if (q && C[q][2] === f && b < p.length) { w.push({ i, l: f === 'نجيليات' ? 1 : 2, t: f === 'نجيليات' ? `${C[k][0]} ورا ${C[q][0]} ماشي، بس الاتنين نجيليات وبيسحبوا نفس الغذا.` : `${C[k][0]} ورا ${C[q][0]}: الاتنين ${f}، فنفس الأمراض بتستناه في الأرض.` }); break; } } soil += C[k][3]; if (soil <= -5) { w.push({ i, l: 1, t: `بعد ${C[k][0]} الأرض هتبقى تعبانة. دخّل بقوليات قبله أو زوّد سماد.` }); soil = -2; } soil = Math.min(4, soil); }); return w;
}
/** Nitrogen balance after each season, for the little gauge. */
export const balance = (p) => { let s = 0; return p.map((k) => (s = Math.max(-8, Math.min(6, s + (k ? C[k][3] : 1))))); };
export const score = (p) => 100 - check(p).reduce((a, x) => a + (x.l === 2 ? 22 : 9), 0);
/** Tries every allowed plan that keeps the first season, and returns the best one. */
export function suggest(p) { const O = [0, 1, 2, 3].map((i) => i === 0 && p[0] ? [p[0]] : Object.keys(C).filter((k) => fits(k, i))); let b = null; for (const a of O[0]) for (const c of O[1]) for (const d of O[2]) for (const e of O[3]) { const q = [a, c, d, e], kept = q.filter((x, i) => x === p[i]).length, v = score(q) + kept * 6 + new Set(q).size; if (!b || v > b.v) b = { q, v }; } return b.q; }
