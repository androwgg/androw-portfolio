// Three families of curves, their roots and turning points, and a match-the-curve game. No DOM here.
export const KIND = { line: ['خط', 'أ س + ب', ['a', 'b']], quad: ['تربيعية', 'أ س² + ب س + جـ', ['a', 'b', 'c']], sine: ['جيبية', 'أ جا(ب س) + جـ', ['a', 'b', 'c']] }, NAME = { a: 'أ', b: 'ب', c: 'جـ' };
export const f = (k, p, x) => (k === 'line' ? p.a * x + p.b : k === 'quad' ? p.a * x * x + p.b * x + p.c : p.a * Math.sin(p.b * x) + p.c);
export function facts(k, p) {
  const r2 = (v) => Math.round(v * 100) / 100 + 0;
  if (k === 'line') return { roots: p.a ? [r2(-p.b / p.a)] : [], y: p.b, slope: p.a };
  if (k === 'quad') { if (!p.a) return { ...facts('line', { a: p.b, b: p.c }), flat: true }; const D = p.b * p.b - 4 * p.a * p.c, q = Math.sqrt(Math.max(0, D)); return { D: r2(D), roots: D < -1e-9 ? [] : D < 1e-9 ? [r2(-p.b / (2 * p.a))] : [(-p.b - q) / (2 * p.a), (-p.b + q) / (2 * p.a)].sort((a, b) => a - b).map(r2), top: [r2(-p.b / (2 * p.a)), r2(p.c - p.b * p.b / (4 * p.a))], y: p.c }; }
  return { amp: Math.abs(p.a), per: p.b ? r2(2 * Math.PI / Math.abs(p.b)) : 0, y: p.c, roots: [] };
}
/** 0 to 100: how close the two curves are over the part of the page you can see. */
export function near(k, p, q) { let s = 0; for (let i = -40; i <= 40; i++) s += Math.min(6, Math.abs(f(k, p, i / 8) - f(k, q, i / 8))); return Math.round(100 * Math.max(0, 1 - s / 81 / 3)); }
export const same = (k, p, q) => KIND[k][2].every((n) => Math.abs(p[n] - q[n]) < 1e-9);
const pick = (r, l) => l[Math.floor(r() * l.length)];
export function target(k, r = Math.random) { return { a: pick(r, k === 'sine' ? [-3, -2, 1, 2, 3] : k === 'quad' ? [-1, -0.5, 0.5, 1, 1.5] : [-2, -1.5, -1, 0.5, 1, 2]), b: pick(r, k === 'sine' ? [0.5, 1, 1.5, 2] : [-2, -1, 1, 2]), c: pick(r, [-3, -2, -1, 1, 2]) }; }
const sg = (v, t, first) => (v === 0 && !(first && !t) ? '' : (first ? (v < 0 ? '-' : '') : v < 0 ? ' - ' : ' + ') + (Math.abs(v) === 1 && t ? '' : Math.round(Math.abs(v) * 100) / 100) + t);
export const eq = (k, p) => (k === 'line' ? sg(p.a, 'x', true) + sg(p.b, '', !p.a) : k === 'quad' ? sg(p.a, 'x²', true) + sg(p.b, 'x', !p.a) + sg(p.c, '', !p.a && !p.b) : sg(p.a, '', true) + ' sin(' + sg(p.b, 'x', true) + ')' + sg(p.c, ''));
export const seed = () => ({ v: 1, k: 'quad', p: { a: 0.5, b: -1, c: -4 }, t: { a: 1, b: 2, c: -3 }, won: 0, done: false });
