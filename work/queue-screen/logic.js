// Queue rules. No DOM here.
export const SVC = { A: { n: 'استعلام وخدمة عملاء', avg: 4, i: 'chat' }, B: { n: 'سداد وتحصيل', avg: 3, i: 'cash' }, C: { n: 'أوراق ومستندات', avg: 8, i: 'file' } };
export const wait = (d, svc) => d.tk.filter((t) => t.st === 'wait' && (!svc || t.svc === svc));
export const cur = (d, k) => d.tk.find((t) => t.st === 'called' && t.desk === k.n) || null;
/** Priority tickets go first, but never more than two in a row while others wait. */
export function pick(d, k) { const l = wait(d).filter((t) => k.svc.includes(t.svc)), p = l.filter((t) => t.pri), r = l.filter((t) => !t.pri); return p.length && (d.run < 2 || !r.length) ? p[0] : r[0] || null; }
/** Minutes until a new ticket for this service is called, or null when no open desk serves it. */
export function eta(d, svc) { const ks = d.desks.filter((k) => k.open && k.svc.includes(svc)); return ks.length ? Math.ceil(wait(d, svc).length * SVC[svc].avg / ks.length) : null; }
export function issue(d, svc, pri = false) { d.seq[svc]++; const t = { no: svc + String(d.seq[svc]).padStart(3, '0'), svc, pri, at: d.now, st: 'wait', desk: null, tries: 0 }; t.ahead = wait(d, svc).length; t.eta = eta(d, svc); d.tk.push(t); return t; }
export function call(d, n) {
  const k = d.desks.find((x) => x.n === n); if (!k.open) return { er: 'الشباك مقفول' };
  const c = cur(d, k); if (c) c.st = 'done'; d.now += 2;
  const t = pick(d, k); if (!t) return { er: 'مفيش حد مستني على الشباك ده' };
  d.run = t.pri ? d.run + 1 : 0; Object.assign(t, { st: 'called', desk: n, tries: 1, called: d.now }); d.last = [t.no, ...d.last.filter((x) => x !== t.no)].slice(0, 5); return { t };
}
/** Calls the same person again. After the third call the ticket is released. */
export function again(d, n) { const t = cur(d, { n }); if (!t) return { er: 'مفيش رقم على الشباك' }; if (t.tries >= 3) { t.st = 'gone'; return { t, gone: true }; } t.tries++; d.last = [t.no, ...d.last.filter((x) => x !== t.no)]; return { t }; }
export function toggle(d, n) { const k = d.desks.find((x) => x.n === n); if (k.open && cur(d, k)) return 'خلّص اللي قدامك الأول'; k.open = !k.open; return null; }
export function stats(d) { const s = d.tk.filter((t) => t.called), w = s.map((t) => t.called - t.at); return { served: d.tk.filter((t) => t.st === 'done').length, avg: w.length ? Math.round(w.reduce((a, b) => a + b, 0) / w.length) : 0, max: Math.max(0, ...wait(d).map((t) => d.now - t.at)), gone: d.tk.filter((t) => t.st === 'gone').length }; }
export function seed() {
  const m = (no, at, st, o = {}) => ({ no, svc: no[0], pri: false, at, st, desk: null, tries: st === 'wait' ? 0 : 1, ...o });
  return { v: 1, now: 642, run: 0, seq: { A: 16, B: 24, C: 9 }, last: ['B021', 'A013', 'C007', 'B020', 'A012'],
    desks: [{ n: 1, svc: ['A', 'B'], open: true }, { n: 2, svc: ['B'], open: true }, { n: 3, svc: ['C'], open: true }, { n: 4, svc: ['A', 'C'], open: false }],
    tk: [m('B020', 624, 'done', { called: 633, desk: 2 }), m('A012', 620, 'done', { called: 631, desk: 1 }), m('C007', 615, 'called', { called: 634, desk: 3 }), m('A013', 625, 'called', { called: 637, desk: 1 }), m('B021', 629, 'called', { called: 641, desk: 2 }),
      m('C008', 626, 'wait'), m('A014', 628, 'wait'), m('B022', 632, 'wait'), m('A015', 633, 'wait', { pri: true }), m('B023', 636, 'wait'), m('C009', 637, 'wait'), m('B024', 639, 'wait'), m('A016', 641, 'wait')] };
}
