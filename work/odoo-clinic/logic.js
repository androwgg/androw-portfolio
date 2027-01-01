/** clinic.visit: a number on arrival, and calling the next one finishes the one inside */
export const seed = () => [['سلمى', '5:00'], ['كريم', '5:30'], ['هدى', '6:00'], ['عمر', '6:30']].map(([n, at]) => ({ n, at, no: 0, st: 'booked' }));
export function arrive(list, i) { if (list[i].st !== 'booked') return false; list[i].no = Math.max(0, ...list.map((x) => x.no)) + 1; list[i].st = 'waiting'; return true; }
export const next = (list) => list.filter((x) => x.st === 'waiting').sort((a, b) => a.no - b.no)[0];
export function call(list) { const x = next(list); if (!x) return false; for (const y of list) if (y.st === 'in') y.st = 'done'; x.st = 'in'; return true; }
