// Reads a sales sheet and says what is in it. No DOM here.
export const DAY = ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
const HEAD = { date: /تاريخ|يوم|date/i, item: /صنف|منتج|اسم|item|product/i, qty: /كمي|عدد|qty|quantity/i, price: /سعر|price/i, total: /اجمالي|إجمالي|قيمه|قيمة|مبلغ|total|amount/i };
const lat = (v) => String(v ?? '').replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 1632).replace(/٫/g, '.').replace(/٬/g, '');
export const toNum = (v) => { const t = lat(v).replace(/[^\d.,-]/g, '').replace(/,(?=\d{3}(\D|$))/g, '').replace(',', '.'); return t && !isNaN(+t) ? +t : NaN; };
/** Accepts 2026-03-07 and 7/3/2026 (day first, as written in Egypt). Returns yyyy-mm-dd or null. */
export function toDay(v) { const t = lat(v).trim(); let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/), y, mo, d; if (m) [, y, mo, d] = m; else if ((m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/))) [, d, mo, y] = m; else return null; const x = new Date(Date.UTC(+y, mo - 1, +d)); return x.getUTCMonth() === mo - 1 && x.getUTCDate() === +d ? x.toISOString().slice(0, 10) : null; }
/** Splits CSV text, respecting quotes. The separator is the one the header row uses most. */
export function csv(text) { const t = text.replace(/^\uFEFF/, ''), first = t.split(/\r?\n/, 1)[0], sep = [',', ';', '\t'].sort((a, b) => first.split(b).length - first.split(a).length)[0], rows = [[]]; let cell = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"' && t[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; } else if (c === '"') q = true; else if (c === sep) { rows.at(-1).push(cell); cell = ''; } else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); } else if (c !== '\r') cell += c; } rows.at(-1).push(cell); return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean)); }
export function read(text) {
  const [head, ...body] = csv(text); if (!head || !body.length) return { er: 'الملف فاضي أو فيه سطر العناوين بس' };
  const at = Object.fromEntries(Object.entries(HEAD).map(([k, re]) => [k, head.findIndex((x) => re.test(x))]));
  if (at.date < 0 || at.item < 0) return { er: 'محتاج عمود للتاريخ وعمود للصنف. راجع أسماء الأعمدة في أول سطر' }; if (at.total < 0 && at.price < 0) return { er: 'محتاج عمود للسعر أو الإجمالي' };
  const rows = [], bad = [];
  body.forEach((r, i) => { const date = toDay(r[at.date]), item = r[at.item], qty = at.qty < 0 ? 1 : toNum(r[at.qty]), sum = at.total >= 0 ? toNum(r[at.total]) : toNum(r[at.price]) * qty; if (!date || !item || !(qty > 0) || !(sum >= 0)) bad.push({ line: i + 2, why: !date ? 'التاريخ مش مفهوم' : !item ? 'الصنف فاضي' : 'رقم ناقص أو غلط' }); else rows.push({ date, item, qty, sum }); });
  return rows.length ? { rows: rows.sort((a, b) => a.date < b.date ? -1 : 1), bad } : { er: 'مفيش ولا سطر سليم في الملف' };
}
const add = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10), gap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export function study(rows) {
  const from = rows[0].date, to = rows.at(-1).date, days = gap(from, to) + 1, total = rows.reduce((a, r) => a + r.sum, 0);
  const daily = Array.from({ length: days }, (_, i) => ({ date: add(from, i), sum: 0 })); for (const r of rows) daily[gap(from, r.date)].sum += r.sum;
  const weeks = []; for (let i = days; i > 0; i -= 7) { const l = daily.slice(Math.max(0, i - 7), i); weeks.unshift({ from: l[0].date, to: l.at(-1).date, sum: l.reduce((a, x) => a + x.sum, 0), full: l.length === 7 }); }
  const wd = DAY.map((n, i) => { const l = daily.filter((x) => new Date(x.date + 'T00:00:00Z').getUTCDay() === i); return { n, i, avg: l.length ? l.reduce((a, x) => a + x.sum, 0) / l.length : 0, days: l.length }; });
  const m = {}; for (const r of rows) { const x = (m[r.item] ??= { item: r.item, qty: 0, sum: 0, last: r.date, a: 0, b: 0 }); x.qty += r.qty; x.sum += r.sum; if (r.date > x.last) x.last = r.date; const ago = gap(r.date, to); if (ago < 14) x.b += r.qty; else if (ago < 28) x.a += r.qty; }
  const items = Object.values(m).map((x) => ({ ...x, idle: gap(x.last, to), share: total ? x.sum / total : 0 })).sort((a, b) => b.sum - a.sum);
  return { from, to, days, total, orders: rows.length, daily, weeks, wd, items };
}
/** Plain sentences, only where the numbers are strong enough to say something. */
export function tell(s, money) {
  const o = [], w = s.weeks.filter((x) => x.full), pc = (x) => Math.round(Math.abs(x) * 100) + '%';
  if (w.length >= 3) { const l = w.at(-1).sum, prev = w.slice(-4, -1), b = prev.reduce((a, x) => a + x.sum, 0) / prev.length, c = b ? l / b - 1 : 0; o.push(Math.abs(c) < .05 ? { k: 'flat', t: 'آخر أسبوع ثابت', d: `${money(l)}، قريب من اللي قبله.` } : { k: c > 0 ? 'up' : 'down', t: `آخر أسبوع ${c > 0 ? 'أعلى' : 'أقل'} ${pc(c)}`, d: `${money(l)}، ومتوسط الأسابيع اللي قبله ${money(b)}.` }); }
  if (s.days >= 14) { const l = s.wd.filter((x) => x.days > 1).sort((a, b) => b.avg - a.avg), hi = l[0], lo = l.at(-1); if (hi && lo && hi.avg > lo.avg * 1.25) o.push({ k: 'day', t: `${hi.n} أقوى يوم، و${lo.n} أضعف يوم`, d: `بتبيع في ${hi.n} حوالي ${money(hi.avg)}، وفي ${lo.n} حوالي ${money(lo.avg)}. حط العمالة والعروض على الأساس ده.` }); }
  let sum = 0, n = 0; for (const x of s.items) { if (sum >= .6) break; sum += x.share; n++; } if (s.items.length >= 5 && n <= s.items.length / 2) o.push({ k: 'top', t: `${n === 1 ? 'صنف واحد جايب' : n === 2 ? 'صنفين جايبين' : `${n} أصناف جايبين`} ${pc(sum)} من فلوسك`, d: `${s.items.slice(0, n).map((x) => x.item).join('، ')}. دول ما ينفعش يخلصوا.` });
  const up = s.items.filter((x) => x.a >= 5 && x.b >= x.a * 1.4).sort((a, b) => b.b / b.a - a.b / a.a)[0]; if (up && s.days >= 28) o.push({ k: 'up', t: `${up.item} بيزيد`, d: `باع ${up.b} في آخر أسبوعين، وكان ${up.a} في الأسبوعين اللي قبلهم. زوّد الطلبية.` });
  const idle = s.items.filter((x) => x.idle >= 14); if (idle.length) o.push({ k: 'down', t: idle.length === 1 ? `${idle[0].item} واقف` : `${idle.length === 2 ? 'صنفين واقفين' : idle.length + ' أصناف واقفين'}`, d: idle.slice(0, 3).map((x) => `${x.item} ماتباعش من ${x.idle} يوم`).join('، ') + '.' });
  return o;
}
/** Eight weeks of a made-up gift and stationery shop. */
export function sample() {
  const P = [['كشكول سلك', 35, 9], ['قلم جاف', 8, 16], ['شنطة مدرسة', 420, 1.6], ['مج مطبوع', 120, 3.2], ['علبة ألوان', 95, 2.6], ['دبدوب وسط', 260, 1.1], ['ورق هدايا', 15, 4.5], ['براية معدن', 12, 3], ['آلة حاسبة', 310, .55], ['تقويم مكتب', 60, 1]], W = [1.1, .8, .85, .9, 1.35, .55, 1.4], out = ['التاريخ,الصنف,الكمية,السعر']; let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 56; i++) { const d = add('2026-01-04', i), w = W[new Date(d + 'T00:00:00Z').getUTCDay()]; P.forEach(([n, p, a], j) => { let k = a * w * (.65 + r() * .7); if (j === 3) k *= i > 41 ? 2.1 : 1; if (j === 9 && i > 33) k = 0; if (j === 8 && i > 38) k = 0; if (i > 48) k *= 1.12; const c = Math.floor(k + r()); if (c > 0) out.push(`${d},${n},${c},${p}`); }); }
  out.splice(60, 0, '2026-13-09,قلم جاف,4,8'); return out.join('\n');
}
