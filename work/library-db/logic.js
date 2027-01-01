// A lending library: copies, loans, a waiting list. The rules that matter are constraints, not screens.
import { iso, day, norm } from '../_kit/kit.js';
export const DAYS = 14, MAX = 3;
export const SCHEMA = `
create table books(id integer primary key, title text not null, kind text not null, pages integer not null, color text not null);
create table members(id integer primary key, name text not null unique);
create table loans(id integer primary key, book_id integer not null references books(id), member_id integer not null references members(id), at text not null, due text not null, back text);
create unique index one_reader on loans(book_id) where back is null;
create table waits(book_id integer not null references books(id), member_id integer not null references members(id), at text not null, primary key(book_id,member_id));
create trigger max_loans before insert on loans when (select count(*) from loans where member_id=new.member_id and back is null)>=${MAX} begin select raise(abort,'MAX'); end;
create trigger late_member before insert on loans when exists(select 1 from loans where member_id=new.member_id and back is null and due<new.at) begin select raise(abort,'LATE'); end;`;
export function build(q) {
  q.exec(SCHEMA); [['حكايات النيل', 'قصص', 210, '#b5482f'], ['مبادئ البرمجة', 'علوم', 380, '#2f6f73'], ['رحلة في الصعيد', 'رحلات', 260, '#d9953b'], ['أساسيات الكهربا', 'علوم', 320, '#3c5a86'], ['مطبخ ستي', 'حياة', 190, '#8c3f55'], ['أطلس النجوم', 'علوم', 420, '#27354f'], ['ألغاز الحارة', 'قصص', 170, '#5d7a3f'], ['تاريخ المنيا', 'تاريخ', 460, '#7d5a36'], ['فن التصوير', 'حياة', 240, '#a9a08b'], ['أول قصيدة', 'شعر', 130, '#c56b4a'], ['حساب المثلثات', 'علوم', 300, '#4b7f9c'], ['القطر الأخير', 'قصص', 280, '#6a3a2c'], ['نباتات البيت', 'حياة', 200, '#3f7a56'], ['ملوك منسيين', 'تاريخ', 390, '#b8862f']].forEach((b) => q.run('insert into books(title,kind,pages,color) values(?,?,?,?)', b));
  ['يوسف', 'مارينا', 'كريم', 'هدى', 'بولا'].forEach((n) => q.run('insert into members(name) values(?)', [n]));
  for (const [b, m, a] of [[2, 1, -4], [6, 2, -19], [8, 3, -11], [12, 1, -2]]) q.run('insert into loans(book_id,member_id,at,due) values(?,?,?,?)', [b, m, iso(day(a)), iso(day(a + DAYS))]); q.run('insert into waits values(8,4,?)', [iso(day(-3))]); q.run('insert into waits values(8,5,?)', [iso(day(-1))]);
}
export const shelf = (q) => q.all(`select b.*, l.id loan, l.due, m.name who, m.id who_id, (select count(*) from waits w where w.book_id=b.id) waiting from books b left join loans l on l.book_id=b.id and l.back is null left join members m on m.id=l.member_id order by b.id`);
export function lend(q, book, member, today, due) {
  const first = q.one('select w.member_id, m.name from waits w join members m on m.id=w.member_id where w.book_id=? order by w.at, w.rowid limit 1', [book]); if (first && first.member_id !== member) return `الكتاب محجوز لـ${first.name}، الأول في الطابور`;
  try { q.tx(() => { q.run('insert into loans(book_id,member_id,at,due) values(?,?,?,?)', [book, member, today, due]); q.run('delete from waits where book_id=? and member_id=?', [book, member]); }); return null; } catch (e) { return /MAX/.test(e.message) ? `معاه ${MAX} كتب، يرجّع واحد الأول` : /LATE/.test(e.message) ? 'معاه كتاب متأخر، يرجّعه الأول' : 'الكتاب برّه بالفعل'; }
}
/** Gives a book back and says who is next in line. */
export function giveBack(q, loan, today) { const b = q.val('select book_id from loans where id=?', [loan]); q.run('update loans set back=? where id=? and back is null', [today, loan]); return q.one('select m.id, m.name from waits w join members m on m.id=w.member_id where w.book_id=? order by w.at, w.rowid limit 1', [b]); }
export function wait(q, book, member, today) { if (q.one('select 1 from loans where book_id=? and member_id=? and back is null', [book, member])) return 'الكتاب معاه أصلًا'; return q.run('insert into waits values(?,?,?) on conflict do nothing', [book, member, today]) ? null : 'هو في الطابور بالفعل'; }
export const late = (q, today) => q.all('select b.title, m.name, cast(julianday(?1)-julianday(l.due) as integer) d from loans l join books b on b.id=l.book_id join members m on m.id=l.member_id where l.back is null and l.due<?1', [today]);
export const match = (b, t) => !t || norm(b.title + ' ' + b.kind).includes(norm(t));
