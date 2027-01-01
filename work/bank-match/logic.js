// Bank statement lines against open invoices. Each rule is one SQL pass, strongest evidence first.
import { iso, day, norm } from '../_kit/kit.js';
export const SCHEMA = `
create table invoices(id integer primary key, no text not null unique, client text not null, day text not null, amount real not null check(amount>0));
create table bank(id integer primary key, day text not null, note text not null, amount real not null);
create table links(bank_id integer not null references bank(id), invoice_id integer not null references invoices(id), amount real not null check(amount>0), rule text not null, primary key(bank_id,invoice_id));`;
export const FEE = 20;
export function build(q) {
  q.exec(SCHEMA); [['1041', 'مكتبة الأمل', -16, 12400], ['1042', 'شركة البدر', -15, 38750], ['1043', 'صيدلية د. مارك', -13, 6900], ['1044', 'مدرسة المستقبل', -12, 54000], ['1045', 'كافيه ركن', -10, 8300], ['1046', 'شركة البدر', -9, 21250], ['1047', 'مطعم الضيعة', -7, 15600], ['1048', 'مكتبة الأمل', -6, 4200], ['1049', 'عيادة النيل', -5, 11000], ['1050', 'كافيه ركن', -3, 7450]].forEach(([n, c, d, a]) => q.run('insert into invoices(no,client,day,amount) values(?,?,?,?)', [n, c, iso(day(d)), a]));
  [[-14, 'تحويل وارد فاتورة 1041', 12400], [-10, 'انستاباي د مارك', 6900], [-8, 'تحويل وارد شركة البدر', 60000], [-8, 'تحويل وارد مدرسه المستقبل دفعه', 30000], [-7, 'تحويل وارد 1045', 8280], [-4, 'انستاباي مطعم الضيعه', 15600], [-4, 'انستاباي مطعم الضيعه', 15600], [-3, 'ايداع نقدي', 9000], [-2, 'تحويل وارد عياده النيل', 10900]].forEach(([d, n, a]) => q.run('insert into bank(day,note,amount) values(?,?,?)', [iso(day(d)), n, a])); match(q);
}
const due = "(select i.amount-coalesce(sum(l.amount),0) from links l where l.invoice_id=i.id)", left = "(select b.amount-coalesce(sum(l.amount),0) from links l where l.bank_id=b.id)";
export const invoices = (q) => q.all(`select i.*, ${due} due from invoices i order by i.no`);
export const bank = (q) => q.all(`select b.*, ${left} spare, (select group_concat(rule,'|') from links l where l.bank_id=b.id) rules from bank b order by b.day, b.id`);
export const links = (q) => q.all('select l.*, i.no from links l join invoices i on i.id=l.invoice_id');
const words = (s) => norm(s).split(' ').filter((w) => w.length > 2 && !['شركه', 'صيدليه', 'عياده', 'مدرسه', 'مطعم', 'تحويل', 'وارد', 'انستاباي', 'دفعه', 'فاتوره'].includes(w)), same = (note, client) => { const n = words(note); return words(client).every((w) => n.some((x) => x === w || x === 'ال' + w || 'ال' + x === w)); };
export const link = (q, b, i, a, rule) => q.run('insert into links(bank_id,invoice_id,amount,rule) values(?,?,?,?) on conflict do nothing', [b, i, a, rule]);
/** Rules: number in the note, then client with the same amount, then one transfer covering several invoices, then a part payment. */
export function match(q) {
  q.tx(() => { q.run("delete from links where rule<>'يدوي'");
    for (const b of bank(q).filter((x) => x.spare > 0)) { const I = invoices(q).filter((x) => x.due > 0 && x.day <= b.day), no = I.find((i) => new RegExp(`(^|\\D)${i.no}(\\D|$)`).test(b.note)); if (no && b.spare <= no.due) { link(q, b.id, no.id, b.spare, 'رقم الفاتورة'); continue; }
      const C = I.filter((i) => same(b.note, i.client)), ex = C.find((i) => i.due === b.spare); if (ex) { link(q, b.id, ex.id, b.spare, 'الاسم والمبلغ'); continue; }
      const sum = C.reduce((a, i) => a + i.due, 0); if (C.length > 1 && Math.abs(sum - b.spare) < 0.01) { C.forEach((i) => link(q, b.id, i.id, i.due, 'تحويل لكذا فاتورة')); continue; }
      if (C.length === 1 && b.spare < C[0].due) link(q, b.id, C[0].id, b.spare, 'دفعة من الحساب'); } });
}
/** A short payment of a bank fee size is not a debt worth chasing. */
export const state = (i) => i.due <= 0 ? 'paid' : i.due === i.amount ? 'open' : i.due <= FEE ? 'fee' : 'part';
export const dupes = (q) => q.all('select b.id, b.note, b.amount, b.day from bank b join bank a on a.note=b.note and a.amount=b.amount and a.day=b.day and a.id<b.id');
