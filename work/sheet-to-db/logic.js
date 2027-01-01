// Reads a pasted order sheet, finds what is wrong in every cell, merges the same client, and loads clean tables.
import { mobile, norm, digits } from '../_kit/kit.js';
export const SAMPLE = `التاريخ	العميل	الموبايل	الصنف	الكمية	السعر	المدفوع
3/12/2026	محمد عبد الله	01012345670	كرسي مكتب	4	1850	7400
03-12-2026	محمد عبدالله	٠١٠١٢٣٤٥٦٧٠	مكتب 120	1	4200	2000
4/12/2026	أ/ محمد عبداللة	+20 101 234 5670	كرسى مكتب	2	1850ج	3700
4 ديسمبر	شركة النور	0111 222 3340	دولاب ملفات	3	3600	
5/12/2026	شركه النور	01112223340	دولاب ملفات	٢	3600	7200
5/12/2026	سارة عادل	0122345	ترابيزة اجتماعات	1	9800	5000
35/12/2026	سارة عادل	01223456780	كرسي مكتب	6	1850	0
6/12/2026	مدرسة السلام	01555666770	مكتب 120	عشرة	4200	20000
6/12/2026	مدرسة السلام	01555666770	كرسي مكتب	10	1850	18500
6/12/2026	مدرسة السلام	01555666770	كرسي مكتب	10	1850	18500`;
export const SCHEMA = `
create table clients(id integer primary key, name text not null, phone text unique check(phone is null or length(phone)=11));
create table products(id integer primary key, name text not null unique, price real not null check(price>0));
create table orders(id integer primary key, day text, client_id integer not null references clients(id), product_id integer not null references products(id), qty integer not null check(qty>0), price real not null, paid real not null default 0);`;
const MON = ['يناير', 'فبراير', 'مارس', 'ابريل', 'مايو', 'يونيو', 'يوليو', 'اغسطس', 'سبتمبر', 'اكتوبر', 'نوفمبر', 'ديسمبر'], WORDS = { 'واحد': 1, 'اتنين': 2, 'تلاته': 3, 'اربعه': 4, 'خمسه': 5, 'سته': 6, 'سبعه': 7, 'تمانيه': 8, 'تسعه': 9, 'عشره': 10 };
export function date(s, year = 2026) { const t = digits(s).trim(), m = t.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/), w = norm(t).match(/^(\d{1,2}) (\S+)$/); let d, o, y = year; if (m) [d, o, y] = [+m[1], +m[2], +m[3]]; else if (w && MON.includes(w[2])) [d, o] = [+w[1], MON.indexOf(w[2]) + 1]; else return null; const x = new Date(Date.UTC(y, o - 1, d)); return x.getUTCDate() === d && x.getUTCMonth() === o - 1 ? x.toISOString().slice(0, 10) : null; }
export function amount(s) { const t = digits(s).replace(/[,٬\s]/g, ''); if (!t) return null; const m = t.match(/^(\d+(?:\.\d+)?)(ج|جم|جنيه|ج\.م)?$/); return m ? +m[1] : WORDS[norm(s)] ?? null; }
const nm = (s) => norm(s).replace(/^(ا ?\/|م ?\/|د ?\/)/, '').replace(/عبد /g, 'عبد').trim();
export const cells = (txt) => txt.replace(/\r/g, '').split('\n').filter((l) => l.trim()).map((l) => l.split('\t'));
/** Every row read, every cell marked: '' fine, 'fix' repaired by itself, 'ask' needs a person. */
export function read(txt) {
  const [head, ...body] = cells(txt), rows = [], seen = new Map(), cl = [], pr = new Map(), issues = [];
  body.forEach((r, i) => {
    const c = Array.from({ length: 7 }, (_, k) => (r[k] || '').trim()), f = Array(7).fill(''), d = date(c[0]), ph = mobile(c[2]), q = amount(c[4]), p = amount(c[5]), pd = c[6] === '' ? 0 : amount(c[6]), say = (k, t, what) => { f[k] = t; issues.push({ row: i, col: k, t, what }); };
    if (!d) say(0, 'ask', `التاريخ «${c[0]}» مش موجود في النتيجة`); else if (!/^\d+\/\d+\/\d{4}$/.test(c[0])) say(0, 'fix', `«${c[0]}» بقى ${d}`);
    if (!ph) say(2, 'ask', `الرقم «${c[2]}» ناقص`); else if (ph !== c[2]) say(2, 'fix', `«${c[2]}» بقى ${ph}`);
    let who = (ph && cl.find((x) => x.phone === ph)) || cl.find((x) => nm(x.name) === nm(c[1])); if (!who) cl.push(who = { name: c[1], phone: ph, names: new Set() }); if (!who.phone && ph) who.phone = ph; if (who.name !== c[1]) say(1, 'fix', `«${c[1]}» هو «${who.name}»`); who.names.add(c[1]);
    const key = norm(c[3]); if (!pr.has(key)) pr.set(key, { name: c[3], price: p }); else if (pr.get(key).name !== c[3]) say(3, 'fix', `«${c[3]}» هو «${pr.get(key).name}»`);
    if (!(q > 0)) say(4, 'ask', `الكمية «${c[4]}» مش رقم`); else if (String(q) !== c[4]) say(4, 'fix', `«${c[4]}» بقت ${q}`); if (!(p > 0)) say(5, 'ask', `السعر «${c[5]}» مش رقم`); else if (String(p) !== c[5]) say(5, 'fix', `«${c[5]}» بقى ${p}`);
    if (c[6] === '') say(6, 'fix', 'المدفوع فاضي، اتحسب صفر'); else if (pd === null) say(6, 'ask', `المدفوع «${c[6]}» مش رقم`);
    const id = [d, who.name, key, q, p, pd].join('|'), dup = seen.has(id); if (dup) issues.push({ row: i, col: -1, t: 'dup', what: `السطر ده هو نفسه سطر ${seen.get(id) + 2}` }); else seen.set(id, i);
    rows.push({ c, f, d, who, prod: pr.get(key), q, p, pd, dup, ok: q > 0 && p > 0 && pd !== null });
  }); return { head, rows, clients: cl, products: [...pr.values()], issues };
}
/** Loads everything in one transaction. keepDup holds the row numbers a person said are real repeats. */
export function load(q, r, keepDup = new Set()) {
  return q.tx(() => { q.exec('drop table if exists orders; drop table if exists products; drop table if exists clients;' + SCHEMA); r.clients.forEach((c) => { q.run('insert into clients(name,phone) values(?,?)', [c.name, c.phone]); c.id = q.id(); }); r.products.forEach((p) => { if (!(p.price > 0)) return; q.run('insert into products(name,price) values(?,?)', [p.name, p.price]); p.id = q.id(); });
    let n = 0, held = 0; r.rows.forEach((x, i) => { if (!x.ok || !x.prod.id) return held++; if (x.dup && !keepDup.has(i)) return; q.run('insert into orders(day,client_id,product_id,qty,price,paid) values(?,?,?,?,?,?)', [x.d, x.who.id, x.prod.id, x.q, x.p, x.pd]); n++; }); return { n, held }; });
}
export const owed = (q) => q.all('select c.name, c.phone, count(*) n, sum(o.qty*o.price) total, sum(o.qty*o.price-o.paid) owed from orders o join clients c on c.id=o.client_id group by c.id order by owed desc');
/** The answer the raw sheet gives when you group by the name as typed. */
export const rawNames = (r) => new Set(r.rows.map((x) => x.c[1])).size;
