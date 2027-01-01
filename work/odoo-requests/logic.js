/** branch.request: what is free is what is on the shelf minus what was promised */
export function approve(stock, asked) {
  let held = 0;
  return asked.map((q) => { const free = Math.max(0, stock - held), give = Math.min(q, free); held += give; return { asked: q, free, give, short: q > free }; });
}
