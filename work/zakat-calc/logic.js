// Zakat on money: what counts, the gold threshold (85 g of 24k), and 2.5% for a lunar year. No DOM here.
export const NISAB_G = 85, KARAT = { g24: ['دهب 24', 1], g21: ['دهب 21', 21 / 24], g18: ['دهب 18', 18 / 24] };
export const IN = { cash: ['فلوس في البيت والبنك', 'ج'], goods: ['بضاعة للبيع بسعر النهارده', 'ج'], owed: ['ليك عند ناس وراجع', 'ج'], debt: ['عليك ومستحق دلوقتي', 'ج'] };
export function calc(d) {
  const gold = Object.entries(KARAT).reduce((a, [k, [, f]]) => a + d[k] * f * d.price, 0), plus = d.cash + d.goods + d.owed + gold, net = Math.max(0, plus - d.debt), nisab = NISAB_G * d.price, over = net >= nisab && nisab > 0;
  const rate = d.sun ? 0.02577 : 0.025; // a solar year is 11 days longer, so the share is a little more
  return { gold, plus, net, nisab, over, rate, due: over && d.year ? net * rate : 0, tilt: nisab ? Math.max(-1, Math.min(1, (net - nisab) / nisab)) : 0 };
}
export const seed = () => ({ v: 1, price: 6000, cash: 420000, goods: 0, owed: 35000, debt: 28000, g24: 0, g21: 40, g18: 0, year: true, sun: false });
