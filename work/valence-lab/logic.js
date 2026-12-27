// Ionic formulas by charge balance, for the prep and secondary stage. No DOM here.
export const CAT = [['Na', 1, 'الصوديوم'], ['K', 1, 'البوتاسيوم'], ['NH4', 1, 'الأمونيوم'], ['Ca', 2, 'الكالسيوم'], ['Mg', 2, 'الماغنسيوم'], ['Zn', 2, 'الخارصين'], ['Cu', 2, 'النحاس (II)'], ['Fe', 2, 'الحديد (II)', 'Fe2'], ['Fe', 3, 'الحديد (III)', 'Fe3'], ['Al', 3, 'الألومنيوم']].map(([f, c, n, k]) => ({ f, c, n, k: k || f }));
export const AN = [['Cl', 1, 'كلوريد'], ['OH', 1, 'هيدروكسيد'], ['NO3', 1, 'نترات'], ['HCO3', 1, 'بيكربونات'], ['O', 2, 'أكسيد'], ['S', 2, 'كبريتيد'], ['CO3', 2, 'كربونات'], ['SO4', 2, 'كبريتات'], ['PO4', 3, 'فوسفات']].map(([f, c, n]) => ({ f, c, n, k: f }));
// pairs that balance on paper but are not made as stable solids
const NO = new Set(['NH4-O', 'Fe3-CO3', 'Al-CO3', 'Al-HCO3', 'Fe3-HCO3', 'Cu-HCO3', 'Zn-HCO3', 'Fe3-S']);
export const cat = (k) => CAT.find((x) => x.k === k), an = (k) => AN.find((x) => x.k === k);
export const real = (a, b) => !NO.has(a + '-' + b);
const gcd = (a, b) => b ? gcd(b, a % b) : a;
export const need = (a, b) => { const g = gcd(cat(a).c, an(b).c); return [an(b).c / g, cat(a).c / g]; };
export const sum = (d) => ({ p: cat(d.a).c * d.x, m: an(d.b).c * d.y });
export function judge(d) { const { p, m } = sum(d), [x, y] = need(d.a, d.b); if (p !== m) return { k: 'no', t: p > m ? `زيادة ${p - m} موجب` : `زيادة ${m - p} سالب` }; if (d.x !== x) return { k: 'big', t: 'متعادلة، بس فيه أرقام أصغر' }; return { k: 'ok', t: 'متعادلة' }; }
/** Formula as [text, isSubscript] parts, brackets only round a repeated group. */
export function formula(a, b, x, y) { const one = (f, n) => { const parts = f.split(/(\d+)/).filter(Boolean).map((t) => [t, /\d/.test(t)]), grp = (f.match(/[A-Z]/g) || []).length > 1; return n === 1 ? parts : grp ? [['(', false], ...parts, [')', false], [String(n), true]] : [...parts, [String(n), true]]; }; return [...one(cat(a).f, x), ...one(an(b).f, y)]; }
export const plain = (p) => p.map((t) => t[0]).join('');
export const name = (a, b) => `${an(b).n} ${cat(a).n}`;
export const TASKS = [['Na', 'Cl'], ['Ca', 'Cl'], ['Al', 'O'], ['Mg', 'OH'], ['NH4', 'SO4'], ['Fe3', 'O'], ['Cu', 'NO3'], ['Al', 'SO4'], ['Ca', 'PO4'], ['Fe3', 'OH']];
export function check(d) { const [a, b] = TASKS[d.q]; if (d.a !== a || d.b !== b) return { k: 'no', t: `ده ${name(d.a, d.b)}، والمطلوب ${name(a, b)}` }; const j = judge(d); if (j.k === 'ok' && !d.done.includes(d.q)) d.done.push(d.q); return j; }
export const seed = () => ({ v: 1, a: 'Al', b: 'O', x: 1, y: 1, q: null, done: [] });
