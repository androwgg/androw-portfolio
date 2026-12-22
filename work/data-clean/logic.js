import { mobile, digits, norm } from '../_kit/kit.js';
/** small CSV reader: quotes, commas, semicolons or tabs */
export function parse(text) {
  text = text.replace(/^\ufeff/, '').replace(/\r\n?/g, '\n'); const head = text.split('\n')[0] || ''; const sep = ['\t', ';', '،', ','].map((c) => [c, head.split(c).length]).sort((a, b) => b[1] - a[1])[0]; const S = sep[1] > 1 ? sep[0] : ',';
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) { const c = text[i]; if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"' && !cell) q = true; else if (c === S) { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; } else cell += c; }
  if (cell || row.length) { row.push(cell); rows.push(row); } return rows.map((r) => r.map((x) => x.trim())).filter((r) => r.some(Boolean));
}
const KEYS = { name: ['الاسم', 'اسم', 'العميل', 'name', 'client', 'customer'], phone: ['موبايل', 'تليفون', 'رقم', 'الهاتف', 'phone', 'mobile', 'tel'], city: ['محافظ', 'مدين', 'المنطق', 'city', 'gov'], total: ['مبلغ', 'اجمالي', 'مشتريات', 'total', 'amount'] };
/** guess what each column holds from its title, then from its values */
export function detect(rows) {
  const H = rows[0].map(norm), used = new Set(), map = {}; for (const [k, L] of Object.entries(KEYS)) { const i = H.findIndex((x, j) => !used.has(j) && L.some((w) => x.includes(norm(w)))); map[k] = i; if (i > -1) used.add(i); }
  if (map.phone < 0) { let best = [-1, 0]; rows[0].forEach((_, j) => { const n = rows.slice(1).filter((r) => mobile(r[j])).length; if (n > best[1] && !used.has(j)) best = [j, n]; }); map.phone = best[0]; } return map;
}
const CITY = { القاهره: 'القاهرة', cairo: 'القاهرة', مصر: 'القاهرة', الجيزه: 'الجيزة', جيزه: 'الجيزة', giza: 'الجيزة', اسكندريه: 'الإسكندرية', الاسكندريه: 'الإسكندرية', اسكندريا: 'الإسكندرية', alex: 'الإسكندرية', alexandria: 'الإسكندرية', المنيا: 'المنيا', منيا: 'المنيا', minya: 'المنيا', menia: 'المنيا', اسيوط: 'أسيوط', assiut: 'أسيوط', طنطا: 'الغربية', الغربيه: 'الغربية', المنصوره: 'الدقهلية', الدقهليه: 'الدقهلية', سوهاج: 'سوهاج', بنيسويف: 'بني سويف', 'بني سويف': 'بني سويف', اسوان: 'أسوان', الاقصر: 'الأقصر' };
export const city = (t) => CITY[norm(t)] || t.trim();
export const name = (t) => t.replace(/\s+/g, ' ').replace(/^(أستاذة|استاذة|أستاذ|استاذ|الحاجة|الحاج|مدام|أ\/|ا\/|م\/|د\/|mr\.?|mrs\.?)\s*/i, '').replace(/[._*]+$/g, '').trim();
export const amount = (t) => { const x = digits(t).replace(/[٬,\s]|ج\.?م\.?|جنيه|egp|le/gi, '').replace('٫', '.'); return x === '' ? '' : /^-?\d+(\.\d+)?$/.test(x) ? Number(x) : null; };
export function clean(rows, map, opt) {
  const out = [], at = (r, k) => map[k] > -1 ? r[map[k]] || '' : '';
  rows.slice(1).forEach((r, i) => { const raw = { name: at(r, 'name'), phone: at(r, 'phone'), city: at(r, 'city'), total: at(r, 'total') }, v = { ...raw }, ch = new Set(), bad = new Set();
    if (opt.name) v.name = name(raw.name); if (opt.city) v.city = city(raw.city); if (opt.phone) v.phone = mobile(raw.phone) || raw.phone; if (opt.total && map.total > -1) { const a = amount(raw.total); if (a === null) bad.add('total'); else v.total = a; }
    if (!mobile(raw.phone)) bad.add('phone'); if (!v.name) bad.add('name'); for (const k of ['name', 'phone', 'city', 'total']) if (String(v[k]) !== raw[k]) ch.add(k); out.push({ line: i + 2, raw, v, ch, bad, n: 1, lines: [i + 2] }); });
  if (!opt.dup) return { rows: out, merged: 0 };
  const by = new Map(), res = []; for (const o of out) { const p = mobile(o.v.phone); if (!p || !by.has(p)) { if (p) by.set(p, o); res.push(o); continue; } const a = by.get(p); a.n++; a.lines.push(o.line); if (o.v.name.length > a.v.name.length) a.v.name = o.v.name; if (!a.v.city) a.v.city = o.v.city; if (typeof o.v.total === 'number') a.v.total = (typeof a.v.total === 'number' ? a.v.total : 0) + o.v.total; a.ch.add('dup'); if (a.v.name) a.bad.delete('name'); }
  return { rows: res, merged: out.length - res.length };
}
/** a leading = + - @ would run as a formula in Excel, so it is quoted */
const safe = (x) => { x = String(x ?? ''); if (/^[=+\-@\t]/.test(x) && !/^-?\d+(\.\d+)?$/.test(x)) x = "'" + x; return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
export const toCSV = (rows, map) => { const K = ['name', 'phone', 'city', 'total'].filter((k) => map[k] > -1), T = { name: 'الاسم', phone: 'الموبايل', city: 'المحافظة', total: 'إجمالي المشتريات' }; return '\ufeff' + [K.map((k) => T[k]), ...rows.map((r) => K.map((k) => k === 'phone' && mobile(r.v.phone) ? '+2' + mobile(r.v.phone) : safe(r.v[k])))].map((r) => r.join(',')).join('\r\n'); };
export const SAMPLE = `اسم العميل,رقم التليفون,المحافظه,مشتريات
الحاج محمود  سيد,٠١٠٠٠٠٠٠٠٣١,المنيا,"1,250"
م/ دينا رأفت,+20 100 000 0032,cairo,480
محمود سيد عبد الله,0100 000 0031,منيا,300 جنيه
كريم فؤاد..,1000000033,اسكندريه,٩٧٥
سارة نبيل,010000034,الجيزه,210
مدام هدى  كامل,00201000000035,القاهره,1430
,01000000036,أسيوط,90
دينا رأفت,01000000032,القاهرة,"1,020"
يوسف جرجس,0100-000-0037,Minya,غير معروف
أحمد طارق,01000000038 ,طنطا,660
hany adel,201000000039,Alex,720
سارة نبيل شاكر,٠١٠٠٠٠٠٠٠٤٠,جيزه,155
أحمد  طارق,(010) 0000-0038,الغربيه,240
منة الله حسن,01000000041,بني سويف,385`;
