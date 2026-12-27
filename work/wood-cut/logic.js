// Guillotine cutting: every cut runs edge to edge, the way a panel saw works. Centimetres. No DOM here.
export const SHEETS = { mdf: ['MDF 18 مم', 244, 122, 1450], mel: ['ملامين 16 مم', 280, 207, 2300], ply: ['أبلكاش 18 مم', 244, 122, 2100] };
export const EDGE = 9, CUT = 6; // pounds per metre of edge band, and per metre of sawing
export const PRE = {
  shelf: { t: 'مكتبة كتب', p: [['جنب', 180, 30, 2, [1, 0, 0, 0]], ['رف', 86, 30, 5, [1, 0, 0, 0]], ['سقف وقاعدة', 90, 30, 2, [1, 0, 0, 0]], ['ضهر', 180, 90, 1, [0, 0, 0, 0]]] },
  desk: { t: 'مكتب', p: [['سطح', 140, 65, 1, [1, 1, 1, 1]], ['رجل', 73, 60, 2, [1, 0, 1, 1]], ['ساتر', 132, 35, 1, [1, 0, 0, 0]], ['وش درج', 40, 18, 3, [1, 1, 1, 1]], ['جنب درج', 50, 14, 6, [1, 0, 0, 0]]] },
  tv: { t: 'وحدة شاشة', p: [['سطح', 180, 40, 2, [1, 0, 1, 1]], ['جنب', 45, 40, 4, [1, 0, 0, 0]], ['رف', 57, 38, 3, [1, 0, 0, 0]], ['ضلفة', 58, 43, 2, [1, 1, 1, 1]]] } };
export const fromPre = (k) => PRE[k].p.map(([n, w, h, q, e], i) => ({ id: i + 1, n, w, h, q, e: [...e] }));
function pack(list, W, H, K, turn, split, fit) {
  const sheets = [];
  for (const p of list) {
    let best = null;
    const look = (si) => { sheets[si].free.forEach((f, fi) => { for (const r of turn ? [0, 1] : [0]) { const w = r ? p.h : p.w, h = r ? p.w : p.h; if (w > f.w + 1e-6 || h > f.h + 1e-6) continue; const sc = fit ? Math.min(f.w - w, f.h - h) : f.w * f.h - w * h; if (!best || sc < best.sc) best = { si, fi, r, w, h, sc }; } }); };
    for (let i = 0; i < sheets.length; i++) { look(i); if (best) break; }
    if (!best) { sheets.push({ free: [{ x: 0, y: 0, w: W, h: H }], put: [] }); look(sheets.length - 1); if (!best) return null; }
    const s = sheets[best.si], f = s.free.splice(best.fi, 1)[0], rw = f.w - best.w - K, rh = f.h - best.h - K, across = split ? f.w - best.w < f.h - best.h : f.w - best.w >= f.h - best.h;
    s.put.push({ id: p.id, n: p.n, x: f.x, y: f.y, w: best.w, h: best.h, r: best.r });
    // across: the first cut runs along the height, so the right strip keeps the full height
    if (rw > 0) s.free.push({ x: f.x + best.w + K, y: f.y, w: rw, h: across ? f.h : best.h }); if (rh > 0) s.free.push({ x: f.x, y: f.y + best.h + K, w: across ? best.w : f.w, h: rh });
    s.cut = (s.cut || 0) + (rw > 0 ? (across ? f.h : best.h) : 0) + (rh > 0 ? (across ? best.w : f.w) : 0);
  }
  return sheets;
}
/** Tries several orders and keeps the plan with the fewest sheets, then the biggest single leftover. */
export function plan(d) {
  const [, W, H] = SHEETS[d.sheet], K = d.kerf / 10, all = d.parts.flatMap((p) => Array.from({ length: p.q }, () => p)).filter((p) => p.w > 0 && p.h > 0);
  const big = all.find((p) => !((p.w <= W && p.h <= H) || (d.turn && p.h <= W && p.w <= H))); if (big) return { er: `${big.n} ${big.w} × ${big.h} أكبر من اللوح`, id: big.id }; if (!all.length) return { sheets: [], used: 0, waste: 0 };
  const sorts = [(a, b) => b.w * b.h - a.w * a.h, (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h, (a, b) => b.h - a.h || b.w - a.w, (a, b) => b.w - a.w || b.h - a.h]; let best = null;
  for (const so of sorts) for (const sp of [0, 1]) for (const fi of [0, 1]) { const s = pack([...all].sort(so), W, H, K, d.turn, sp, fi); if (!s) continue; const left = Math.max(...s.flatMap((x) => x.free.map((f) => f.w * f.h)), 0), last = s[s.length - 1].put.reduce((a, p) => a + p.w * p.h, 0); if (!best || s.length < best.s.length || (s.length === best.s.length && left - last > best.v)) best = { s, v: left - last }; }
  const area = all.reduce((a, p) => a + p.w * p.h, 0), sheets = best.s.map((x) => ({ put: x.put, cut: x.cut || 0, free: x.free.filter((f) => f.w >= 20 && f.h >= 20).sort((a, b) => b.w * b.h - a.w * a.h) }));
  return { sheets, n: all.length, used: area / (W * H * sheets.length), waste: 1 - area / (W * H * sheets.length) };
}
/** e = which edges get a band: [long, long, short, short] measured on the part itself. */
export const band = (d) => d.parts.reduce((a, p) => a + p.q * ((p.e[0] + p.e[1]) * Math.max(p.w, p.h) + (p.e[2] + p.e[3]) * Math.min(p.w, p.h)), 0) / 100;
export function cost(d, r) { const saw = r.sheets.reduce((a, s) => a + s.cut, 0) / 100, wood = r.sheets.length * SHEETS[d.sheet][3], eg = band(d); return { wood, saw, sawP: Math.round(saw * CUT), eg, egP: Math.round(eg * EDGE), sum: wood + Math.round(saw * CUT) + Math.round(eg * EDGE) }; }
export const seed = () => ({ v: 1, sheet: 'mdf', kerf: 3, turn: true, parts: fromPre('shelf'), at: 0 });
