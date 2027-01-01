/** rent.contract._rent_on: the increase is compound, and each year is rounded from the first rent */
export const years = (rent, increase, n) => Array.from({ length: n }, (_, i) => Math.round(rent * (1 + increase / 100) ** i * 100) / 100);
export const total = (l) => Math.round(l.reduce((a, x) => a + x * 12, 0) * 100) / 100;
