export const seed = () => [['هند', 640], ['وليد', 1250], ['مروة', 480, true], ['عادل', 890]].map(([n, amt, card]) => ({ n, amt, card: !!card, st: 'out' }));
/** delivery.run: only delivered cash orders count, and a run with an open order cannot be settled */
export const due = (l) => l.filter((x) => x.st === 'ok' && !x.card).reduce((a, x) => a + x.amt, 0);
export function settle(l, cash, reason) {
  const open = l.filter((x) => x.st === 'out').length; if (open) return { ok: false, open };
  const diff = cash - due(l); return { ok: !diff || !!(reason || '').trim(), open: 0, diff };
}
