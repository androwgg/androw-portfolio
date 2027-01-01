// Measures a leaf photo: which pixels are leaf, which are healthy, yellow or dead, and where the damage sits.
export function hsv(r, g, b) { const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, M ? d / M : 0, M / 255]; }
/** 0 background, 1 green, 2 yellow, 3 brown */
export function kind(r, g, b) { const [h, s, v] = hsv(r, g, b); if ((s < .17 && v > .35) || v > .96 && s < .25) return 0; if (h > 170 && h < 330) return 0; if (v < .1) return 3; if (h >= 64) return 1; if (h >= 38 && v > .5 && s > .3) return 2; return s > .2 ? 3 : 0; }
/** data: RGBA pixels. Keeps the largest connected piece as the leaf, so a hand or a table edge is left out when it's apart. */
export function scan(data, w, h) {
  const k = new Uint8Array(w * h); for (let i = 0; i < k.length; i++) k[i] = kind(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  const lab = new Int32Array(w * h); let best = 0, bn = 0, n = 0; for (let i = 0; i < k.length; i++) { if (!k[i] || lab[i]) continue; n++; const st = [i]; lab[i] = n; let c = 0; while (st.length) { const q = st.pop(), x = q % w; c++; for (const t of [x ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) if (t >= 0 && t < k.length && k[t] && !lab[t]) { lab[t] = n; st.push(t); } } if (c > bn) { bn = c; best = n; } }
  const C = [0, 0, 0, 0]; let edge = 0, core = 0, eb = 0, cb = 0; const dist = new Uint16Array(w * h); let fr = [];
  for (let i = 0; i < k.length; i++) { if (lab[i] !== best) { k[i] = 0; continue; } C[k[i]]++; const x = i % w; if (!x || x === w - 1 || i < w || i >= k.length - w || [i - 1, i + 1, i - w, i + w].some((t) => lab[t] !== best)) { dist[i] = 1; fr.push(i); } }
  let max = 1; while (fr.length) { const nx = []; for (const q of fr) for (const t of [q - 1, q + 1, q - w, q + w]) if (t >= 0 && t < k.length && lab[t] === best && !dist[t]) { dist[t] = dist[q] + 1; max = Math.max(max, dist[t]); nx.push(t); } fr = nx; }
  for (let i = 0; i < k.length; i++) if (k[i]) { const e = dist[i] <= max * .28; e ? edge++ : core++; if (k[i] > 1) e ? eb++ : cb++; }
  let spots = 0; const s2 = new Uint8Array(w * h); for (let i = 0; i < k.length; i++) { if (k[i] !== 3 || s2[i]) continue; const st = [i]; s2[i] = 1; let c = 0; while (st.length) { const q = st.pop(); c++; for (const t of [q - 1, q + 1, q - w, q + w]) if (t >= 0 && t < k.length && k[t] === 3 && !s2[t]) { s2[t] = 1; st.push(t); } } if (c > bn * .0006) spots++; }
  const T = C[1] + C[2] + C[3]; return { k, leaf: T, cover: T / (w * h), green: C[1] / T || 0, yellow: C[2] / T || 0, brown: C[3] / T || 0, spots, edge: edge ? eb / edge : 0, core: core ? cb / core : 0 };
}
export function advise(r) {
  if (r.cover < .04) return { t: 'مش شايف ورقة', l: ['صوّرها لوحدها على حاجة فاتحة أو بيضا، وفي الضل.'] }; const bad = r.yellow + r.brown; if (bad < .05) return { t: 'الورقة سليمة', l: ['كمّل زي ما إنت، وبص على ضهر الورقة عشان الحشرات بتستخبى هناك.'] };
  const L = []; if (r.edge > r.core * 2.2 && r.edge > .15) L.push('الحواف بس اللي بتنشف: راجع العطش وملوحة المية، وبعدها البوتاسيوم.'); if (r.spots >= 4 && r.brown > .02) L.push(`${r.spots} بقعة بني متفرقة: شكل فطر أو بكتيريا. اعزل النبات المصاب وقلّل الرش على الورق.`); if (r.yellow > .25 && r.yellow > r.brown * 2) L.push('اصفرار عام: لو بدأ من الورق القديم يبقى غالبًا نقص أزوت أو مية زيادة. لو من الجديد راجع الحديد.'); if (r.brown > .3) L.push('نص الورقة تقريبًا مات. ابعت عينة لأقرب إرشاد زراعي بدل ما تجرب رش.'); if (!L.length) L.push('فيه بداية إصابة. صوّر نفس الورقة بعد 3 أيام وقارن الرقم.'); return { t: null, l: L };
}
