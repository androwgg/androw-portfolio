// Homework in, red pen on top, marks out. Points are stored 0..1 so a mark stays put at any size. No DOM here.
export const QS = [{ t: 'حل المعادلة: 3x + 5 = 20', m: 4 }, { t: 'حل المعادلة: 2(x − 3) = 10', m: 4 }, { t: 'حلل: x² + 7x + 12', m: 6 }, { t: 'أوجد: x² = 49', m: 6 }];
export const FULL = QS.reduce((a, q) => a + q.m, 0);
export const NOTES = ['اكتب خطوات الحل', 'راجع الإشارة', 'ناقص حل تاني', 'خطك أحسن المرة دي', 'اعكس العملية', 'ممتاز'];
export const total = (s) => s.score.reduce((a, x) => a + (x ?? 0), 0);
export const ready = (s) => s.score.every((x) => x !== null);
export const state = (s) => s.sent ? 'sent' : s.score.some((x) => x !== null) || s.marks.length ? 'open' : 'new';
/** Hours after the deadline, 0 when on time. */
export const late = (d, s) => Math.max(0, Math.ceil((s.at - d.due) / 36e5));
export const final = (d, s) => Math.max(0, total(s) - (late(d, s) > 0 ? d.cut : 0));
export function setScore(s, q, v) { if (s.sent) return false; s.score[q] = v === null ? null : Math.max(0, Math.min(QS[q].m, Math.round(v * 2) / 2)); return true; }
/** Drops points that barely bend the line, so a stroke is a few points and not hundreds. */
export function thin(p, e = 0.0014) {
  if (p.length < 3) return p; const [ax, ay] = p[0], [bx, by] = p.at(-1), L = Math.hypot(bx - ax, by - ay); let k = 0, far = 0;
  for (let i = 1; i < p.length - 1; i++) { const [x, y] = p[i], v = L ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L : Math.hypot(x - ax, y - ay); if (v > far) { far = v; k = i; } }
  return far <= e ? [p[0], p.at(-1)] : [...thin(p.slice(0, k + 1), e).slice(0, -1), ...thin(p.slice(k), e)];
}
export function mark(s, m) { if (s.sent || s.marks.length >= 80) return false; s.marks.push(m.p ? { ...m, p: thin(m.p).map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]) } : { ...m, x: +m.x.toFixed(4), y: +m.y.toFixed(4) }); return true; }
export function send(s) { if (!ready(s)) return { er: `حط درجة السؤال ${s.score.findIndex((x) => x === null) + 1} الأول` }; s.sent = true; return { ok: true }; }
export const nextOne = (d, id) => { const i = d.subs.findIndex((s) => s.id === id), l = [...d.subs.slice(i + 1), ...d.subs.slice(0, i)]; return l.find((s) => !s.sent) || null; };
export function stats(d) {
  const done = d.subs.filter(ready); const q = QS.map((x, i) => ({ i, p: done.length ? done.reduce((a, s) => a + s.score[i], 0) / done.length / x.m : 0 }));
  return { n: done.length, avg: done.length ? done.reduce((a, s) => a + final(d, s), 0) / done.length : 0, q, weak: done.length > 1 ? [...q].sort((a, b) => a.p - b.p)[0] : null, missing: d.class.filter((n) => !d.subs.some((s) => s.n === n)) };
}
const H = 36e5, S = (id, n, ago, w, score = [null, null, null, null], marks = [], sent = false) => ({ id, n, ago, w, score, marks, sent });
export function seed(now = Date.now()) {
  const due = now - 20 * H, A = ['3x = 20 - 5', 'x = 15 ÷ 3 = 5'], B = ['2x - 6 = 10', '2x = 16', 'x = 8'], C = ['(x + 3)(x + 4)'], D = ['x = 7  ,  x = -7'];
  const l = [S(1, 'ملك حسام', 30, [A, B, C, D], [4, 4, 6, 6], [{ k: 'ok', x: 0.2, y: 0.16 }, { k: 'ok', x: 0.2, y: 0.4 }, { k: 'ok', x: 0.2, y: 0.62 }, { k: 'ok', x: 0.2, y: 0.84 }, { k: 'tx', t: 'ممتاز', x: 0.5, y: 0.94 }], true), S(2, 'يوسف عادل', 26, [A, ['2x - 3 = 10', '2x = 13', 'x = 6.5'], C, ['x = 7']]), S(3, 'مينا سامي', 24, [['x = 5'], B, ['(x + 3)(x - 4)'], D]), S(4, 'حبيبة طارق', 22, [A, B, ['x(x + 7) + 12'], ['x = 7']]), S(5, 'عمر خالد', 15, [['3x = 20 + 5', 'x = 25 ÷ 3'], ['2x = 16', 'x = 8'], C, D])];
  return { v: 1, due, cut: 2, view: 'desk', cur: 2, tool: 'pen', note: 0, class: ['ملك حسام', 'يوسف عادل', 'مينا سامي', 'حبيبة طارق', 'عمر خالد', 'سلمى وائل', 'كيرلس نادر'], subs: l.map(({ ago, ...s }) => ({ ...s, at: now - ago * H })) };
}
