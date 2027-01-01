const LINES = [['عيش', 7], ['جبنة', 14.5], ['صوص وخضار', 6.2], ['علبة', 4.2]];
/** kitchen.dish: waste makes the usable gram dearer, and the suggested price is rounded up to five */
export function burger(kilo, waste, price, target) {
  const meat = 150 * kilo / 1000 / (1 - waste / 100), parts = [['لحمة', meat], ...LINES], cost = parts.reduce((a, x) => a + x[1], 0), share = cost / price * 100;
  return { parts, cost, share, left: price - cost, suggested: Math.ceil(Math.round(cost / target * 100 * 1e6) / 1e6 / 5) * 5, status: cost > price ? 'loss' : share > target ? 'tight' : 'good' };
}
