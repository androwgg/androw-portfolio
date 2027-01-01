// Arabic Caesar and Vigenere, and breaking both by letter counts. A lesson in why old ciphers are not protection.
export const AB = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'], N = AB.length; const FIX = { أ: 'ا', إ: 'ا', آ: 'ا', ء: 'ا', ؤ: 'و', ئ: 'ي', ى: 'ي', ة: 'ه' };
export const clean = (s) => [...s.replace(/[\u064b-\u0652\u0640]/g, '')].map((c) => FIX[c] || c).join('');
export const caesar = (s, k) => [...clean(s)].map((c) => { const i = AB.indexOf(c); return i < 0 ? c : AB[(i + k % N + N) % N]; }).join('');
export function vig(s, key, dir = 1) { const K = [...clean(key)].map((c) => AB.indexOf(c)).filter((x) => x >= 0); if (!K.length) return clean(s); let j = 0; return [...clean(s)].map((c) => { const i = AB.indexOf(c); return i < 0 ? c : AB[(i + dir * K[j++ % K.length] + N * 2) % N]; }).join(''); }
/** Rough letter shares of everyday written Arabic, in the order of AB, in percent. */
const FQ = [16.5, 3.6, 5.4, .8, 1.5, 2, 1, 3.2, 1, 4.6, .7, 2.7, 1.1, 1.2, .8, 1.3, .3, 3.9, .5, 2.9, 2.6, 2.3, 10.8, 6.2, 6.3, 6.3, 5.8, 8.2], SUM = FQ.reduce((a, b) => a + b);
export const counts = (s) => { const a = Array(N).fill(0); for (const c of clean(s)) { const i = AB.indexOf(c); if (i >= 0) a[i]++; } return a; };
/** How badly the counts disagree with normal Arabic (chi squared, lower is better). */
export const score = (s) => { const c = counts(s), t = c.reduce((a, b) => a + b); return t ? c.reduce((a, x, i) => { const e = FQ[i] / SUM * t; return a + (x - e) ** 2 / e; }, 0) / t : Infinity; };
export const crack = (s) => Array.from({ length: N }, (_, k) => ({ k, t: caesar(s, -k), v: score(caesar(s, -k)) })).sort((a, b) => a.v - b.v);
/** Tries each key length, and solves every column as its own Caesar. */
export function crackV(s, max = 6) { const L = [...clean(s)].filter((c) => AB.includes(c)); let best = null; for (let n = 1; n <= max; n++) { const k = Array.from({ length: n }, (_, i) => crack(L.filter((_, j) => j % n === i).join(''))[0].k).map((x) => AB[x]).join(''), t = vig(s, k, -1), v = score(t) + n * .06; if (!best || v < best.v) best = { k, t, v, n }; } return best; }
export const SAMPLE = 'المركب هتتحرك من المرسى بعد صلاة العشاء والبضاعة كلها في المخزن القديم اللي جنب السكة الحديد';
