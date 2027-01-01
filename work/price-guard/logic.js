// Price history kept by SQLite triggers, so no screen can forget to write it.
import { iso, day } from '../_kit/kit.js';
export const SCHEMA = `
create table users(id integer primary key, name text not null unique, role text not null check(role in ('owner','cashier')));
create table session(id integer primary key check(id=1), user_id integer not null references users(id), reason text, at text not null);
create table items(id integer primary key, name text not null unique, cost real not null, price real not null check(price>0), sold integer not null);
create table price_log(id integer primary key, item_id integer not null references items(id), at text not null, user_id integer not null references users(id), old real, new real not null, reason text);
create trigger price_first after insert on items begin insert into price_log(item_id,at,user_id,old,new,reason) select new.id, s.at, s.user_id, null, new.price, 'أول سعر' from session s; end;
create trigger price_rule before update of price on items when new.price<new.cost and (select u.role from session s join users u on u.id=s.user_id)<>'owner' begin select raise(abort,'BELOW_COST'); end;
create trigger price_change after update of price on items when new.price<>old.price begin insert into price_log(item_id,at,user_id,old,new,reason) select new.id, s.at, s.user_id, old.price, new.price, s.reason from session s; end;`;
const at = (d, h) => iso(day(d)) + ' ' + h;
export const as = (q, user, reason, t) => q.run('insert into session(id,user_id,reason,at) values(1,?,?,?) on conflict(id) do update set user_id=excluded.user_id, reason=excluded.reason, at=excluded.at', [user, reason, t]);
export function setPrice(q, item, price, user, reason, t) {
  if (!(price > 0) || price > 99999) return 'اكتب سعر صحيح'; if (!reason.trim()) return 'اكتب سبب التغيير';
  const old = q.val('select price from items where id=?', [item]); if (old === price) return 'ده نفس السعر الحالي';
  try { q.tx(() => { as(q, user, reason.trim(), t); q.run('update items set price=? where id=?', [price, item]); }); return null; } catch (e) { return /BELOW/.test(e.message) ? 'السعر ده أقل من التكلفة، ومحتاج صاحب المحل' : 'اترفض'; }
}
export function build(q) {
  q.exec(SCHEMA); [['أ. نبيل', 'owner'], ['مينا', 'cashier'], ['سارة', 'cashier']].forEach((u) => q.run('insert into users(name,role) values(?,?)', u)); as(q, 1, null, at(-90, '10:00'));
  [['خلاط 3 سرعات', 690, 950, 14], ['مكواة بخار', 820, 1150, 9], ['غلاية مية', 310, 450, 31], ['مروحة ستاند', 980, 1390, 22], ['فرن توست', 1240, 1690, 6]].forEach((x) => q.run('insert into items(name,cost,price,sold) values(?,?,?,?)', x));
  for (const [i, p, u, r, d, hm] of [[1, 990, 1, 'المورد زوّد', -71, '11:20'], [3, 480, 1, 'المورد زوّد', -66, '11:31'], [4, 1550, 1, 'أول الصيف', -58, '12:05'], [1, 920, 2, 'زبون قديم', -33, '19:47'], [1, 990, 1, 'رجّعته', -32, '10:12'], [2, 1250, 1, 'المورد زوّد', -29, '11:00'], [4, 1290, 2, 'عرض', -18, '21:38'], [5, 1790, 1, 'المورد زوّد', -14, '10:40'], [3, 420, 3, 'طلب من الزبون', -6, '20:55'], [4, 1090, 2, 'عرض', -3, '22:14']]) setPrice(q, i, p, u, r, at(d, hm));
}
export const list = (q) => q.all(`select i.*, (select count(*) from price_log l where l.item_id=i.id and l.old is not null) n from items i order by i.id`);
/** What the price was at the end of a given day. */
export const on = (q, item, d) => q.val("select new from price_log where item_id=? and at<=? order by at desc, id desc limit 1", [item, d + ' 23:59']);
export const history = (q, item) => q.all('select l.*, u.name who, u.role from price_log l join users u on u.id=l.user_id where l.item_id=? order by l.at desc, l.id desc', [item]);
/** Cuts of 10% or more made by someone other than the owner, still in force or not. */
export const odd = (q) => q.all(`select l.id, l.item_id, l.at, l.old, l.new, l.reason, i.name item, u.name who, round((1-l.new/l.old)*100) cut, l.new<i.cost below, l.id=(select max(id) from price_log where item_id=l.item_id) live from price_log l join items i on i.id=l.item_id join users u on u.id=l.user_id where l.old is not null and u.role<>'owner' and l.new<l.old*0.93 order by l.at desc`);
