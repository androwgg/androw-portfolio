// Stock as an append-only ledger: the balance is the sum of moves, and SQLite triggers refuse edits and negative stock.
import { iso, day } from '../_kit/kit.js';
export const SCHEMA = `
create table people(id integer primary key, name text not null unique);
create table items(id integer primary key, name text not null unique, unit text not null, cost real not null, shelf integer not null);
create table moves(id integer primary key, item_id integer not null references items(id), at text not null, kind text not null check(kind in ('in','out','count')), qty integer not null check(qty<>0), doc text not null check(length(doc)>1), person_id integer not null references people(id));
create table counts(id integer primary key, item_id integer not null references items(id), at text not null, book integer not null, found integer not null check(found>=0), person_id integer not null references people(id));
create trigger no_negative before insert on moves when new.kind='out' and (select coalesce(sum(qty),0) from moves where item_id=new.item_id)+new.qty<0 begin select raise(abort,'NEGATIVE'); end;
create trigger no_edit before update on moves begin select raise(abort,'LOCKED'); end;
create trigger no_delete before delete on moves begin select raise(abort,'LOCKED'); end;`;
export const PEOPLE = ['رأفت', 'شادي', 'أم كريم'];
const IT = [['زيت 1 لتر', 'كرتونة', 780, 1], ['سكر 10 كيلو', 'شيكارة', 310, 1], ['رز 5 كيلو', 'شيكارة', 165, 1], ['شاي 250 جم', 'كرتونة', 1650, 2], ['مكرونة', 'كرتونة', 240, 2], ['صلصة', 'كرتونة', 410, 2], ['تونة', 'كرتونة', 1900, 3], ['سمنة 2 كيلو', 'كرتونة', 1420, 3], ['جبنة مثلثات', 'كرتونة', 690, 3]];
const at = (d, h) => iso(day(d)) + ' ' + String(h).padStart(2, '0') + ':00';
export function build(q) {
  q.exec(SCHEMA); PEOPLE.forEach((n) => q.run('insert into people(name) values(?)', [n])); IT.forEach((x) => q.run('insert into items(name,unit,cost,shelf) values(?,?,?,?)', x));
  const L = []; let inv = 4100, pay = 870;
  IT.forEach((_, i) => { L.push([at(-20, 9), i + 1, 'in', 30 + (i * 7) % 18, 'أول المدة', 1]); for (let d = -19; d < 0; d++) { if ((d * 3 + i * 5) % 4 === 0) L.push([at(d, 11 + (i % 6)), i + 1, 'out', -(2 + (i + -d) % 5), 'فاتورة ' + ++inv, 1 + ((-d + i) % 3)]); if ((d + i * 2) % 9 === 0) L.push([at(d, 9), i + 1, 'in', 12 + (i * 3) % 9, 'إذن استلام ' + ++pay, 1 + ((-d) % 2)]); } });
  L.sort((a, b) => a[0] < b[0] ? -1 : 1).forEach(([t, i, k, n, doc, p]) => q.run('insert into moves(at,item_id,kind,qty,doc,person_id) values(?,?,?,?,?,?)', [t, i, k, n, doc, p]));
  const c = (i, d, diff, p) => { const t = at(d, 21), b = q.val('select sum(qty) from moves where item_id=? and at<=?', [i, t]); q.run('insert into counts(item_id,at,book,found,person_id) values(?,?,?,?,?)', [i, t, b, b + diff, p]); };
  c(7, -12, 0, 1); c(7, -5, 0, 2); c(4, -9, 0, 1); c(8, -7, 0, 2);
}
export const shelves = (q) => q.all(`select i.*, coalesce(sum(m.qty),0) bal, (select at from counts c where c.item_id=i.id order by at desc limit 1) counted from items i left join moves m on m.item_id=i.id group by i.id order by i.id`);
/** The ledger of one item, with the balance after each move worked out by SQLite. */
export const ledger = (q, id) => q.all(`select m.id, m.at, m.kind, m.qty, m.doc, p.name who, sum(m.qty) over (order by m.at, m.id) bal from moves m join people p on p.id=m.person_id where m.item_id=? order by m.at desc, m.id desc`, [id]);
export function move(q, item, kind, qty, doc, person, now) {
  if (!(qty > 0) || qty !== Math.floor(qty)) return 'الكمية لازم تبقى رقم صحيح'; if (!doc.trim()) return 'مفيش حركة من غير رقم إذن أو فاتورة';
  try { q.run('insert into moves(at,item_id,kind,qty,doc,person_id) values(?,?,?,?,?,?)', [now, item, kind, kind === 'out' ? -qty : qty, doc.trim(), person]); return null; } catch (e) { return /NEGATIVE/.test(e.message) ? `الرف فيه ${q.val('select sum(qty) from moves where item_id=?', [item])} بس` : 'الحركة اترفضت'; }
}
/** A count: writes what was found, adds one correcting move, and says which window the gap belongs to. */
export function count(q, item, found, person, now) {
  return q.tx(() => { const book = q.val('select coalesce(sum(qty),0) from moves where item_id=?', [item]), last = q.one('select at from counts where item_id=? and found=book and at<? order by at desc limit 1', [item, now]), diff = found - book;
    q.run('insert into counts(item_id,at,book,found,person_id) values(?,?,?,?,?)', [item, now, book, found, person]); if (diff) q.run("insert into moves(at,item_id,kind,qty,doc,person_id) values(?,?,'count',?,?,?)", [now, item, diff, 'محضر جرد ' + q.val('select count(*)+30 from counts'), person]);
    const hands = q.all(`select p.name who, count(*) n, sum(abs(m.qty)) units from moves m join people p on p.id=m.person_id where m.item_id=? and m.kind='out' and m.at>? and m.at<=? group by p.id order by units desc`, [item, last?.at || '', now]);
    return { book, found, diff, since: last?.at || null, hands, cost: diff * q.val('select cost from items where id=?', [item]) }; });
}
