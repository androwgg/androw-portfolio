export const NOTES = [200, 100, 50, 20, 10, 5, 1];
/** branch.closing: what was counted against what should be there, and whether it may be submitted */
export function close(count, expected, tolerance, reason) {
  const total = NOTES.reduce((a, n) => a + n * (count[n] || 0), 0), diff = total - expected, need = Math.abs(diff) > tolerance;
  return { total, diff, need, ok: !need || !!(reason || '').trim() };
}
