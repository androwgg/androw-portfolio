// Two clerks, one hall. In "sheet" mode whoever saves last wins; in "db" mode a UNIQUE key decides.
import { iso, day } from '../_kit/kit.js';
export const SCHEMA = `
create table halls(id integer primary key, name text not null unique, price integer not null);
create table bookings(id integer primary key, hall_id integer not null references halls(id), day text not null, slot text not null check(slot in ('ظهر','مسا')), client text not null, clerk text not null, at text not null, unique(hall_id,day,slot));
create table refused(id integer primary key, hall_id integer not null, day text not null, slot text not null, client text not null, clerk text not null, at text not null);`;
export const DAYS = 14, SLOTS = ['ظهر', 'مسا'];
export function build(q) {
  q.exec(SCHEMA); [['اللوتس', 18000], ['الورد', 12500]].forEach((h) => q.run('insert into halls(name,price) values(?,?)', h));
  for (const [h, d, s, c] of [[1, 2, 1, 'فرح سامي'], [1, 3, 1, 'فرح كارم'], [1, 9, 1, 'خطوبة ندى'], [1, 4, 0, 'عيد ميلاد'], [1, 10, 1, 'فرح عبد الله'], [1, 12, 0, 'مؤتمر'], [2, 2, 1, 'كتب كتاب'], [2, 9, 0, 'سبوع'], [2, 11, 1, 'فرح مينا']]) q.run('insert into bookings(hall_id,day,slot,client,clerk,at) values(?,?,?,?,?,?)', [h, iso(day(d)), SLOTS[s], c, 'منى', 'قبل كده']);
}
export const board = (q, hall) => Object.fromEntries(q.all('select day||slot k, client, clerk from bookings where hall_id=?', [hall]).map((x) => [x.k, x]));
/** One insert. SQLite's own unique index is the judge, so the answer is the same however close together the two clicks were. */
export function book(q, hall, d, slot, client, clerk, at) {
  try { q.run('insert into bookings(hall_id,day,slot,client,clerk,at) values(?,?,?,?,?,?)', [hall, d, slot, client, clerk, at]); return { ok: true }; }
  catch (e) { if (!/UNIQUE/.test(e.message)) throw e; q.run('insert into refused(hall_id,day,slot,client,clerk,at) values(?,?,?,?,?,?)', [hall, d, slot, client, clerk, at]); return { ok: false, by: q.one('select client, clerk from bookings where hall_id=? and day=? and slot=?', [hall, d, slot]), near: near(q, hall, d, slot) }; }
}
/** Nearest free places: same evening in the other hall first, then the closest days. */
export function near(q, hall, d, slot) {
  const o = [], free = (h, x) => !q.one('select 1 from bookings where hall_id=? and day=? and slot=?', [h, x, slot]); for (const h of q.all('select id, name from halls where id<>?', [hall])) if (free(h.id, d)) o.push({ hall: h.id, name: h.name, day: d, slot });
  const t = new Date(d + 'T12:00'), me = q.val('select name from halls where id=?', [hall]); for (let k = 1; k < DAYS && o.length < 3; k++) for (const s of [1, -1]) { const x = new Date(t); x.setDate(x.getDate() + k * s); const i = iso(x); if (i > iso(day(0)) && i <= iso(day(DAYS)) && free(hall, i) && o.length < 3) o.push({ hall, name: me, day: i, slot }); } return o;
}
/** What a shared sheet does: each clerk writes back their own copy, so the later save silently replaces the earlier one. */
export const sheetSave = (cells, k, v) => { const old = cells[k]; cells[k] = v; return old && old.client !== v.client ? old : null; };
