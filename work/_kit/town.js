// A made-up town as a street graph, shared by the map samples. Same seed, same town.
export function town({ w = 12, h = 8, s = 80, seed = 5, cut = 0.14, nile = true } = {}) {
  let r = seed; const R = () => (r = (r * 48271) % 2147483647) / 2147483647, P = [], E = [], river = (y) => nile ? (w - 1) * s * 0.62 + Math.sin(y / 130) * 46 : -1e9;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) P.push([x * s + 40 + (R() - 0.5) * s * 0.44, y * s + 40 + (R() - 0.5) * s * 0.44]);
  const id = (x, y) => y * w + x, main = (x, y, v) => v ? x === 2 || x === w - 3 : y === 2 || y === h - 2, wet = (a, b) => (P[a][0] - river(P[a][1])) * (P[b][0] - river(P[b][1])) < 0, bridge = [2, h - 2];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const X = x + dx, Y = y + dy; if (X >= w || Y >= h) continue; const a = id(x, y), b = id(X, Y), big = main(x, y, dy === 1), q = R(); if (wet(a, b)) { if (!dy && bridge.includes(y)) E.push({ a, b, big: true, bridge: true }); continue; } if (!big && q < cut) continue; E.push({ a, b, big }); }
  for (const e of E) { const [x1, y1] = P[e.a], [x2, y2] = P[e.b]; e.len = Math.hypot(x1 - x2, y1 - y2) / s * 0.45; }
  const N = P.map(() => []); E.forEach((e, i) => { N[e.a].push([e.b, e.len, i]); N[e.b].push([e.a, e.len, i]); });
  const seen = new Set([id(2, 2)]), st = [id(2, 2)]; while (st.length) for (const [b] of N[st.pop()]) if (!seen.has(b)) { seen.add(b); st.push(b); }
  return { P, E, N, W: (w - 1) * s + 80, H: (h - 1) * s + 80, ok: (i) => seen.has(i), nodes: P.map((_, i) => i).filter((i) => seen.has(i)), river: nile ? Array.from({ length: 21 }, (_, i) => { const y = -40 + i * (((h - 1) * s + 160) / 20); return [river(y), y]; }) : null };
}
/** Shortest times from one point. cost(edge) lets each sample decide what a street costs; Infinity closes it. */
export function dijkstra(T, from, cost = (e) => e.len) {
  const D = T.P.map(() => Infinity), prev = T.P.map(() => -1), Q = [[0, from]]; D[from] = 0;
  const push = (v) => { let i = Q.push(v) - 1; while (i && Q[(i - 1) >> 1][0] > Q[i][0]) { const p = (i - 1) >> 1; [Q[p], Q[i]] = [Q[i], Q[p]]; i = p; } }, pop = () => { const t = Q[0], l = Q.pop(); if (Q.length) { Q[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < Q.length && Q[c][0] < Q[m][0]) m = c; if (m === i) break; [Q[m], Q[i]] = [Q[i], Q[m]]; i = m; } } return t; };
  while (Q.length) { const [d, u] = pop(); if (d > D[u]) continue; for (const [v, , i] of T.N[u]) { const n = d + cost(T.E[i], i, u); if (n < D[v]) { D[v] = n; prev[v] = u; push([n, v]); } } }
  return { D, prev, path: (to) => { if (D[to] === Infinity) return []; const p = [to]; while (p[0] !== from) p.unshift(prev[p[0]]); return p; } };
}
export const near = (T, x, y, ids = T.nodes) => ids.reduce((b, i) => Math.hypot(T.P[i][0] - x, T.P[i][1] - y) < Math.hypot(T.P[b][0] - x, T.P[b][1] - y) ? i : b, ids[0]);
export const line = (T, path) => path.length ? 'M' + path.map((i) => T.P[i].map((v) => v.toFixed(1)).join(' ')).join('L') : '';
/** Draws river, blocks and streets with the kit's svg helper. */
export function base(s, T, extra) { return [T.river ? s('path', { class: 'rv', d: 'M' + T.river.map((p) => p.map((v) => v.toFixed(0)).join(' ')).join('L') }) : null, s('g', { class: 'sr' }, T.E.filter((e) => !e.big && T.ok(e.a)).map((e) => s('path', { d: line(T, [e.a, e.b]) }))), s('g', { class: 'sb' }, T.E.filter((e) => e.big && T.ok(e.a)).map((e) => s('path', { d: line(T, [e.a, e.b]) }))), extra || null]; }
/** Turns a click into map units. */
export const at = (svg, e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse()); return [p.x, p.y]; };
