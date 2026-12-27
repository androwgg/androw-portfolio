// Three identical bulbs, ideal wires. Volts, ohms, amps. No DOM here.
export const R = 15, CELL = 1.5, FUSE = 2;
export const TOPO = { ser: 'توالي', par: 'توازي', mix: 'مختلط' };
/** on: which bulbs are screwed in. Returns total current, each bulb's current and power, and whether the fuse blew. */
export function solve({ topo, on, sw, cells, short }) {
  const V = cells * CELL, zero = { I: 0, b: [0, 0, 0].map(() => ({ i: 0, v: 0, p: 0 })), blown: false, req: Infinity };
  if (!sw) return zero; if (short) return { ...zero, blown: true, req: 0 };
  let i = [0, 0, 0], req = Infinity; const [a, b, c] = on;
  if (topo === 'ser') { if (a && b && c) { req = 3 * R; i = i.map(() => V / req); } }
  else if (topo === 'par') { const n = on.filter(Boolean).length; if (n) { req = R / n; i = on.map((x) => x ? V / R : 0); } }
  else if (a && (b || c)) { const k = (b ? 1 : 0) + (c ? 1 : 0); req = R + R / k; const t = V / req; i = [t, b ? t / k : 0, c ? t / k : 0]; }
  const I = req === Infinity ? 0 : V / req; return { I, req, blown: I > FUSE, b: i.map((x) => ({ i: x, v: x * R, p: x * x * R })) };
}
export const lit = (d) => solve(d).b.map((x) => x.p > 0);
export function why(d) {
  const s = solve(d), n = d.on.filter(Boolean).length, gone = d.on.map((x, i) => x ? 0 : i + 1).filter(Boolean);
  if (!d.sw) return 'المفتاح مفتوح، فالطريق مقطوع والتيار واقف.';
  if (d.short) return 'السلك اللي بين طرفين البطارية طريق من غير مقاومة، فالتيار كله جري فيه والفيوز فصل.';
  if (d.topo === 'ser') return n < 3 ? `في التوالي مفيش غير طريق واحد. لما شلت لمبة ${gone.join(' و ')} الطريق اتقطع على الكل.` : 'نفس التيار بيعدي في التلات لمض، وفرق الجهد متقسم عليهم، فنورهم ضعيف.';
  if (d.topo === 'par') return !n ? 'مفيش ولا لمبة، يبقى مفيش طريق للتيار.' : n < 3 ? 'كل لمبة ليها طريق لوحدها، فالباقي منوّر بنفس القوة. عشان كده كهربة البيت توازي.' : 'كل لمبة واخدة جهد البطارية كامل، فنورهم قوي والبطارية بتخلص أسرع.';
  if (!d.on[0]) return 'لمبة 1 على الطريق الرئيسي، فلما اتشالت كله طفى.';
  if (!d.on[1] && !d.on[2]) return 'لمبة 1 موجودة، بس بعدها الطريقين مقطوعين.';
  if (n < 3) return 'فضل طريق واحد من الاتنين، فلمبة 1 واللي باقية بقوا توالي وبنفس النور.';
  return 'لمبة 1 بيعدي فيها التيار كله، و 2 و 3 بيقسموه، فنورهم أقل بكتير.';
}
export const ROUNDS = [
  { topo: 'ser', on: [1, 0, 1], t: 'توالي، ولمبة 2 متشالة' }, { topo: 'par', on: [1, 0, 1], t: 'توازي، ولمبة 2 متشالة' }, { topo: 'mix', on: [0, 1, 1], t: 'مختلط، ولمبة 1 متشالة' },
  { topo: 'mix', on: [1, 1, 0], t: 'مختلط، ولمبة 3 متشالة' }, { topo: 'par', on: [1, 1, 1], short: true, t: 'توازي، وسلك واصل بين طرفين البطارية' }, { topo: 'par', on: [0, 0, 1], t: 'توازي، ولمبة 3 لوحدها' }];
export const board = (d) => { if (d.mode === 'free') return d; const r = ROUNDS[d.r]; return { topo: r.topo, on: r.on.map(Boolean), sw: d.run, cells: 3, short: !!r.short }; };
export function judge(d) { const a = lit({ ...board(d), sw: true }), ok = a.every((x, i) => x === !!d.guess[i]); d.run = true; d.marks[d.r] = ok; return ok; }
export const seed = () => ({ v: 1, mode: 'free', topo: 'par', on: [true, true, true], sw: true, cells: 3, short: false, r: 0, guess: [false, false, false], run: false, marks: [] });
