// Quiz rules. No DOM here.
export const Q = [
  { q: 'أكبر كوكب في المجموعة الشمسية؟', o: ['زحل', 'المشتري', 'الأرض', 'نبتون'], a: 1, why: 'المشتري كتلته أكبر من كل الكواكب التانية مع بعض.' },
  { q: 'النبات بياخد إيه من الهوا عشان يعمل غذاءه؟', o: ['أكسجين', 'نيتروجين', 'ثاني أكسيد الكربون', 'بخار ميه'], a: 2, why: 'في البناء الضوئي بياخد ثاني أكسيد الكربون ويطلع أكسجين.' },
  { q: 'عاصمة أستراليا؟', o: ['سيدني', 'ملبورن', 'بيرث', 'كانبرا'], a: 3, why: 'سيدني أكبر وأشهر، بس العاصمة كانبرا.' },
  { q: '7 × 8 يساوي كام؟', o: ['56', '54', '63', '48'], a: 0, why: '7 × 8 = 56.' },
  { q: 'كام عضمة في جسم الإنسان البالغ؟', o: ['106', '206', '306', '260'], a: 1, why: '206 عضمة، والطفل بيتولد بأكتر من كده وبعضهم بيلحم في بعض.' }
];
export const TIME = 20, ME = 'إنت';
/** Right answers earn 500, plus up to 500 for speed. */
export const points = (ok, left) => ok ? 500 + Math.round(500 * Math.max(0, Math.min(TIME, left)) / TIME) : 0;
// what each classmate picks, and how many seconds they take
export const MATES = [['مريم', [1, 2, 0, 0, 1], [4, 6, 5, 3, 9]], ['يوسف', [0, 2, 0, 0, 3], [3, 9, 4, 6, 7]], ['جنى', [1, 3, 3, 2, 1], [7, 8, 11, 9, 5]], ['آدم', [1, 0, 0, 0, 1], [9, 5, 7, 4, 12]], ['ملك', [1, 2, 1, 0, 2], [6, 4, 8, 8, 10]]];
export const seed = () => ({ v: 1, i: 0, st: 'lobby', left: TIME, mine: null, ans: [], sc: Object.fromEntries([ME, ...MATES.map((m) => m[0])].map((n) => [n, 0])), miss: Q.map(() => 0) });
export function begin(d) { Object.assign(d, { st: 'ask', left: TIME, mine: null, ans: [] }); }
const mates = (d) => { for (const [n, pick, sec] of MATES) if (TIME - d.left >= sec[d.i] && !d.ans.some((a) => a.n === n)) d.ans.push({ n, pick: pick[d.i], left: TIME - sec[d.i] }); };
export function second(d) { if (d.st !== 'ask') return; d.left--; mates(d); if (d.left <= 0) reveal(d); }
export function answer(d, pick) { if (d.st !== 'ask' || d.mine !== null) return false; d.mine = pick; d.ans.push({ n: ME, pick, left: d.left }); return true; }
export function reveal(d) { if (d.st !== 'ask') return; d.left = 0; mates(d); const q = Q[d.i]; for (const a of d.ans) { a.pts = points(a.pick === q.a, a.left); d.sc[a.n] += a.pts; } d.miss[d.i] = Object.keys(d.sc).length - d.ans.filter((a) => a.pick === q.a).length; d.st = 'show'; }
export function next(d) { if (d.st !== 'show') return; if (d.i + 1 >= Q.length) d.st = 'end'; else { d.i++; begin(d); } }
export const table = (d) => Object.entries(d.sc).sort((a, b) => b[1] - a[1]).map(([n, p]) => ({ n, p }));
/** The question to explain again: the one most of the class got wrong. */
export const hardest = (d) => { const m = Math.max(...d.miss); return m ? { q: Q[d.miss.indexOf(m)], n: m } : null; };
