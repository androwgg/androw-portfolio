// A small shop chain in SQLite, and a parser that turns an Egyptian Arabic question into one SELECT. No DOM here.
import { norm, iso, day, num } from '../_kit/kit.js';
export const SCHEMA = `
create table branches(id integer primary key, name text not null unique);
create table cats(id integer primary key, name text not null unique);
create table items(id integer primary key, name text not null, cat_id integer not null references cats(id), price real not null check(price>0), cost real not null);
create table sales(id integer primary key, day text not null, hour integer not null, branch_id integer not null references branches(id), pay text not null);
create table lines(sale_id integer not null references sales(id), item_id integer not null references items(id), qty integer not null check(qty>0), price real not null, cost real not null);
create index sales_day on sales(day); create index lines_sale on lines(sale_id);`;
const BR = ['المنيا', 'ملوي', 'بني مزار'], CT = ['ألبان', 'مخبوزات', 'مشروبات', 'حلويات', 'منظفات'];
const IT = [['لبن كامل لتر', 0, 46, 40], ['جبنة قريش كيلو', 0, 95, 78], ['زبادي', 0, 9, 6.8], ['عيش فينو', 1, 25, 16], ['كرواسون', 1, 18, 9], ['بقسماط', 1, 40, 27], ['مية معدنية', 2, 10, 6.5], ['عصير مانجو', 2, 28, 19], ['شاي 250 جم', 2, 75, 66], ['بسكويت', 3, 12, 8.5], ['شوكولاتة', 3, 35, 25], ['حلاوة طحينية', 3, 68, 50], ['صابون سائل', 4, 62, 47], ['مسحوق غسيل', 4, 145, 124]];
export function build(q) {
  q.exec(SCHEMA); BR.forEach((n) => q.run('insert into branches(name) values(?)', [n])); CT.forEach((n) => q.run('insert into cats(name) values(?)', [n])); IT.forEach(([n, c, p, k]) => q.run('insert into items(name,cat_id,price,cost) values(?,?,?,?)', [n, c + 1, p, k]));
  let r = 7; const rnd = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648, W = [9, 5, 10, 11, 6, 3, 12, 6, 3, 8, 5, 3, 3, 2], T = W.reduce((a, b) => a + b); const pick = () => { let x = rnd() * T, i = 0; while ((x -= W[i]) > 0) i++; return i; };
  const ins = q.raw.prepare('insert into sales values(?,?,?,?,?)'), ln = q.raw.prepare('insert into lines values(?,?,?,?,?)'); let id = 0;
  for (let d = -62; d <= 0; d++) { const dt = day(d), we = [4, 5].includes(dt.getDay()) ? 1.45 : 1; for (let b = 0; b < 3; b++) { const n = Math.round((9 - b * 2 + rnd() * 5) * we * (1 + d / 260)); for (let i = 0; i < n; i++) { const hr = [9, 10, 11, 13, 14, 17, 18, 19, 20, 20, 21, 22][Math.floor(rnd() * 12)]; ins.run([++id, iso(dt), hr, b + 1, rnd() < 0.72 ? 'كاش' : rnd() < 0.6 ? 'محفظة' : 'كارت']); const seen = new Set(); for (let k = 1 + Math.floor(rnd() * 4); k--;) { const t = pick(); if (seen.has(t)) continue; seen.add(t); ln.run([id, t + 1, 1 + Math.floor(rnd() * 3), IT[t][2], IT[t][3]]); } } } }
  ins.free(); ln.free();
}
export const MEAS = { money: ['المبيعات', 'round(sum(l.qty*l.price))', 'ج'], profit: ['المكسب', 'round(sum(l.qty*(l.price-l.cost)))', 'ج'], qty: ['الكمية', 'sum(l.qty)', 'قطعة'], bills: ['عدد الفواتير', 'count(distinct s.id)', 'فاتورة'], avg: ['متوسط الفاتورة', 'round(sum(l.qty*l.price)/count(distinct s.id),1)', 'ج'] };
export const DIMS = { item: ['الصنف', 'i.name'], cat: ['القسم', 'c.name'], branch: ['الفرع', 'b.name'], day: ['اليوم', 's.day'], wday: ['يوم الأسبوع', "case strftime('%w',s.day) when '0' then 'الأحد' when '1' then 'الاثنين' when '2' then 'الثلاثاء' when '3' then 'الأربعاء' when '4' then 'الخميس' when '5' then 'الجمعة' else 'السبت' end"], hour: ['الساعة', 's.hour'], month: ['الشهر', "strftime('%Y-%m',s.day)"], pay: ['طريقة الدفع', 's.pay'] };
const has = (t, l) => l.some((w) => t.includes(w));
/** Question -> what was understood. Words it does not know are simply not used, and the page shows what it did understand. */
export function parse(text, today = day()) {
  const t = ' ' + norm(text) + ' ', o = { m: 'money', by: null, asc: false, n: null, from: null, to: null, branch: null, cat: null, item: null, pay: null };
  if (has(t, ['متوسط'])) o.m = 'avg'; else if (has(t, ['مكسب', 'كسب', 'ربح', 'كسبت'])) o.m = 'profit'; else if (has(t, ['فاتوره', 'فواتير', 'اوردر', 'زبون', 'زباين'])) o.m = 'bills'; else if (has(t, ['كميه', 'كام قطعه', 'كام وحده', 'كام علبه', 'بعنا كام'])) o.m = 'qty';
  for (const [k, w] of [['wday', ['انهي يوم', 'يوم في الاسبوع', 'ايام الاسبوع', 'يوم الاسبوع']], ['hour', ['ساعه', 'ساعات', 'الذروه', 'الزحمه']], ['day', ['كل يوم', 'يوم بيوم', 'بالايام', 'يوميا']], ['month', ['كل شهر', 'شهر بشهر', 'بالشهور']], ['cat', ['قسم', 'اقسام']], ['branch', ['انهي فرع', 'كل فرع', 'الفروع', 'فروع', 'فرع']], ['pay', ['طريقه الدفع', 'طرق الدفع', 'بيدفعوا', 'الدفع']], ['item', ['صنف', 'اصناف', 'منتج', 'منتجات', 'ايه اكتر حاجه', 'اكتر حاجه', 'بضاعه', 'انهي حاجه']]]) if (has(t, w)) { o.by = k; break; }
  for (const b of BR) if (t.includes(norm(b))) { o.branch = b; if (o.by === 'branch') o.by = null; }
  for (const c of CT) if (t.includes(norm(c))) { o.cat = c; if (o.by === 'cat') o.by = null; }
  for (const [n] of IT) { const w = norm(n).split(' ').slice(0, 2).join(' '); if (t.includes(' ' + w + ' ') || t.includes(' ال' + w + ' ') || (w.includes(' ') && t.includes(w.split(' ')[0] + ' ' + w.split(' ')[1]))) { o.item = n; if (o.by === 'item') o.by = null; } }
  if (!o.item) for (const [w, n] of [['لبن', IT[0][0]], ['زبادي', IT[2][0]], ['فينو', IT[3][0]], ['كرواسون', IT[4][0]], ['شاي', IT[8][0]], ['بسكويت', IT[9][0]], ['شوكولاته', IT[10][0]]]) if (t.includes(w)) { o.item = n; if (o.by === 'item') o.by = null; break; }
  for (const p of ['كاش', 'محفظه', 'كارت']) if (t.includes(p)) o.pay = p === 'محفظه' ? 'محفظة' : p;
  if (has(t, ['اقل', 'اضعف', 'الراكد', 'اوحش'])) o.asc = true;
  const nm = t.match(/(?:اعلي|اكتر|اقل|اول|اضعف)\s+(\d+)/); if (nm) o.n = Math.min(50, +nm[1]); else if (has(t, [' انهي ', 'ايه اكتر', 'ايه اقل'])) o.n = o.by === 'item' ? 5 : null;
  const dd = t.match(/(?:اخر)\s+(\d+)?\s*(يوم|ايام|اسبوع|اسابيع|شهر)/), F = (d) => iso(d);
  if (dd) { const k = { 'يوم': 1, 'ايام': 1, 'اسبوع': 7, 'اسابيع': 7, 'شهر': 30 }[dd[2]] * (+dd[1] || 1); o.from = F(day(1 - k, today)); o.to = F(today); }
  else if (t.includes('امبارح')) o.from = o.to = F(day(-1, today)); else if (has(t, ['النهارده', 'انهارده', 'اليوم ده'])) o.from = o.to = F(today);
  else if (has(t, ['الشهر اللي فات', 'الشهر الماضي'])) { const a = new Date(today.getFullYear(), today.getMonth() - 1, 1, 12), b = new Date(today.getFullYear(), today.getMonth(), 0, 12); o.from = F(a); o.to = F(b); }
  else if (has(t, ['الشهر ده', 'الشهر دا', 'هذا الشهر'])) { o.from = F(new Date(today.getFullYear(), today.getMonth(), 1, 12)); o.to = F(today); }
  else if (has(t, ['الاسبوع ده', 'الاسبوع دا'])) { o.from = F(day(-6, today)); o.to = F(today); }
  return o;
}
export function toSql(o) {
  const w = [], p = []; const add = (c, v) => { w.push(c); p.push(v); }; if (o.from) add('s.day >= ?', o.from); if (o.to) add('s.day <= ?', o.to); if (o.branch) add('b.name = ?', o.branch); if (o.cat) add('c.name = ?', o.cat); if (o.item) add('i.name = ?', o.item); if (o.pay) add('s.pay = ?', o.pay);
  const d = o.by && DIMS[o.by], time = ['day', 'hour', 'month'].includes(o.by), q = (v) => `'${String(v).replace(/'/g, "''")}'`; let i = 0;
  const sql = `select ${d ? d[1] + ' as label,\n       ' : ''}${MEAS[o.m][1]} as value\nfrom lines l\njoin sales s on s.id = l.sale_id\njoin items i on i.id = l.item_id\njoin cats c on c.id = i.cat_id\njoin branches b on b.id = s.branch_id${w.length ? '\nwhere ' + w.join('\n  and ') : ''}${d ? `\ngroup by label\norder by ${time && !o.n ? 'label' : 'value ' + (o.asc ? 'asc' : 'desc')}${o.n ? '\nlimit ' + o.n : ''}` : ''}`;
  return { sql: sql.replace(/\?/g, () => q(p[i++])), chart: !!d, line: o.by === 'day' };
}
/** The chips under the question: how the sentence was read. */
export const heard = (o) => [MEAS[o.m][0], o.by && 'حسب ' + DIMS[o.by][0], o.branch && 'فرع ' + o.branch, o.cat && 'قسم ' + o.cat, o.item, o.pay && 'دفع ' + o.pay, o.n && `${o.asc ? 'أقل' : 'أعلى'} ${o.n}`, !o.n && o.by && o.asc && 'من الأقل', o.from ? (o.from === o.to ? o.from : `من ${o.from} لـ ${o.to}`) : 'كل الفترة'].filter(Boolean);
export const ASK = ['أعلى 5 أصناف الشهر ده', 'مكسب كل فرع آخر 30 يوم', 'أنهي يوم في الأسبوع بنبيع أكتر', 'المبيعات كل يوم آخر 14 يوم', 'أقل 3 أصناف في ملوي', 'متوسط الفاتورة في كل ساعة', 'طرق الدفع في المنيا', 'كسبنا كام امبارح'];
/** Runs a statement that may only read. SQLite itself refuses writes while query_only is on. */
export function read(q, sql) { q.raw.run('pragma query_only=on'); try { const a = performance.now(), r = q.raw.exec(sql); q.log.unshift({ sql: sql.replace(/\s+/g, ' ').trim(), ms: performance.now() - a, n: r[0]?.values.length || 0 }); return { cols: r[0]?.columns || [], rows: r[0]?.values || [], ms: performance.now() - a }; } finally { q.raw.run('pragma query_only=off'); } }
export const fmt = (v) => typeof v === 'number' ? num(v, 1) : String(v ?? '');
