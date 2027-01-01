// A paper archive: documents by drawer, full-text search with SQLite FTS, and renewals as a linked history.
import { iso, day, norm } from '../_kit/kit.js';
export const SCHEMA = `
create table drawers(id integer primary key, name text not null unique);
create table docs(id integer primary key, drawer_id integer not null references drawers(id), name text not null, no text not null, body text not null, ends text, lead integer not null default 30, place text not null, unique(drawer_id,no));
create table renewals(id integer primary key, doc_id integer not null references docs(id), old_end text not null, new_end text not null, at text not null, check(new_end>old_end));
create table loans(id integer primary key, doc_id integer not null references docs(id), who text not null, at text not null, back text);
create unique index one_out on loans(doc_id) where back is null;
create virtual table find_fts using fts3(words);`;
const bare = (w) => w.replace(/^(?:وال|بال|لل|ال)(?=.{3})/, ''), both = (x) => x + ' ' + x.split(' ').map(bare).join(' ');
export function addDoc(q, [dr, name, no, body, ends, lead, place]) { q.run('insert into docs(drawer_id,name,no,body,ends,lead,place) values(?,?,?,?,?,?,?)', [dr, name, no, body, ends === null ? null : typeof ends === 'number' ? iso(day(ends)) : ends, lead, place]); const id = q.id(); q.run('insert into find_fts(docid,words) values(?,?)', [id, both(norm(`${name} ${no} ${body}`))]); return id; }
export function build(q) {
  q.exec(SCHEMA); ['تراخيص', 'عقود', 'عربيات', 'عمالة', 'تأمين وضرائب'].forEach((n) => q.run('insert into drawers(name) values(?)', [n]));
  [[1, 'رخصة المحل', 'م-2214', 'رخصة تشغيل محل تجاري باسم سامي فهيم، نشاط بيع أجهزة منزلية، الدور الأرضي', 12, 60, 'ملف 1'], [1, 'شهادة حماية مدنية', 'ح-88', 'شهادة استيفاء اشتراطات الحريق وعدد 4 طفايات بودرة', -6, 45, 'ملف 1'], [1, 'رخصة يافطة', 'ي-310', 'إعلان مضيء 4 متر على الواجهة البحرية', 190, 30, 'ملف 2'], [2, 'عقد إيجار المخزن', 'ع-17', 'إيجار مخزن 220 متر، المالك ورثة عزيز، الزيادة السنوية 10%، إخطار الإخلاء قبلها بشهرين', 52, 75, 'ملف 3'], [2, 'عقد توريد تكييفات', 'ع-21', 'توريد تكييف 1.5 و2.25 حصان، الضمان على المورد خمس سنين', 240, 30, 'ملف 3'], [2, 'عقد صيانة الأسانسير', 'ع-24', 'زيارة شهرية، قطع الغيار على العميل', 27, 30, 'ملف 4'], [3, 'رخصة نقل 4821', 'ر-4821', 'نص نقل جامبو، السواق ربيع، فحص فني سنوي', 19, 21, 'ملف 5'], [3, 'رخصة ملاكي 7190', 'ر-7190', 'عربية المندوب', 300, 21, 'ملف 5'], [4, 'شهادة صحية ربيع', 'ص-5', 'شهادة صحية للسواق', 44, 14, 'ملف 6'], [4, 'عقد عمل هناء', 'ش-12', 'محاسبة، سنة قابلة للتجديد', 88, 30, 'ملف 6'], [5, 'وثيقة تأمين الحريق', 'ت-901', 'تأمين ضد الحريق والسرقة على المخزن والبضاعة', 73, 30, 'ملف 7'], [5, 'البطاقة الضريبية', 'ض-1', 'رقم التسجيل وصورة السجل التجاري', 410, 60, 'ملف 7']].forEach((d) => addDoc(q, d));
  q.run('insert into loans(doc_id,who,at) values(5,?,?)', ['المحامي', iso(day(-23))]);
}
const COLS = `d.*, r.name drawer, cast(julianday(d.ends)-julianday(?1) as integer) "left", (select who from loans l where l.doc_id=d.id and l.back is null) out_to, (select at from loans l where l.doc_id=d.id and l.back is null) out_at from docs d join drawers r on r.id=d.drawer_id`;
export const docs = (q, today) => q.all(`select ${COLS} order by d.ends is null, d.ends`, [today]);
/** Every word must start a word in the paper's text. */
export function find(q, text, today) { const w = norm(text).split(' ').map((x) => bare(x.replace(/["*()]/g, ''))).filter(Boolean); if (!w.length) return []; return q.all(`select ${COLS} where d.id in (select docid from find_fts where find_fts match ?2) order by d.ends`, [today, w.map((x) => x + '*').join(' ')]); }
export const stateOf = (d) => d.left === null ? 'ok' : d.left < 0 ? 'dead' : d.left <= d.lead ? 'now' : 'ok';
export function renew(q, id, to, at) { const d = q.one('select ends from docs where id=?', [id]); if (!/^\d{4}-\d{2}-\d{2}$/.test(to) || to <= d.ends) return 'التاريخ الجديد لازم يبقى بعد القديم'; q.tx(() => { q.run('insert into renewals(doc_id,old_end,new_end,at) values(?,?,?,?)', [id, d.ends, to, at]); q.run('update docs set ends=? where id=?', [to, id]); }); return null; }
export function lend(q, id, who, at) { if (!who.trim()) return 'اكتب مين خد الورقة'; try { q.run('insert into loans(doc_id,who,at) values(?,?,?)', [id, who.trim(), at]); return null; } catch { return 'الورقة برّه بالفعل'; } }
export const giveBack = (q, id, at) => q.run('update loans set back=? where doc_id=? and back is null', [at, id]);
