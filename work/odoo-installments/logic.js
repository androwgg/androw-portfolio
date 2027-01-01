/** sale.installment.plan._split: equal whole-pound instalments, and the last one takes what is left */
export function split(total, down, months) {
  const rest = Math.round((total - down) * 100) / 100; if (months < 1 || rest <= 0) return [];
  const base = Math.floor(rest / months) || Math.round(rest / months * 100) / 100;
  return [...Array(months - 1).fill(base), Math.round((rest - base * (months - 1)) * 100) / 100];
}
