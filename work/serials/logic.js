// Serials with a check letter, sale and warranty per unit, and every check logged so a copied sticker shows up.
import { iso, day, digits } from '../_kit/kit.js';
export const SCHEMA = `
create table models(id integer primary key, code text not null unique, name text not null, months integer not null);
create table units(serial text primary key, model_id integer not null references models(id), made text not null, sold text, shop text, gov text);
create table checks(id integer primary key, serial text not null, at text not null, gov text not null);
create table claims(id integer primary key, serial text not null references units(serial), at text not null, fault text not null, done text);
create unique index one_claim on claims(serial) where done is null;`;
const AB = 'ACDEFHJKLMNPRTUVWXY';
/** The last letter is worked out from the rest, so a mistyped digit is caught before any lookup. */
export const letter = (s) => AB[[...s].reduce((a, c, i) => a + c.charCodeAt(0) * (i * 2 + 3), 0) % AB.length];
export const serial = (code, n) => { const s = code + String(n).padStart(5, '0'); return s + letter(s); };
export const clean = (s) => digits(s).toUpperCase().replace(/[^A-Z0-9]/g, '');
export const GOV = ['المنيا', 'القاهرة', 'أسيوط', 'الإسكندرية', 'سوهاج'];
export function build(q) {
  q.exec(SCHEMA); [['KT', 'غلاية 1.7 لتر', 12], ['BL', 'خلاط 600 وات', 24], ['IR', 'مكواة بخار', 18]].forEach((m) => q.run('insert into models(code,name,months) values(?,?,?)', m));
  let n = 1200; const mk = (m, sold, g) => { const s = serial(['KT', 'BL', 'IR'][m], n += 7); q.run('insert into units values(?,?,?,?,?,?)', [s, m + 1, iso(day((sold ?? -20) - 60)), sold === null ? null : iso(day(sold)), sold === null ? null : ['المدينة', 'النور', 'الحرمين'][n % 3], sold === null ? null : GOV[g]]); return s; };
  const a = mk(1, -90, 0), b = mk(0, -410, 2), c = mk(2, -200, 1), d = mk(0, null); for (let i = 0; i < 20; i++) mk(i % 3, -15 * i - 4, i % 5);
  [[-60, 1], [-41, 1], [-40, 3], [-22, 2], [-15, 4], [-9, 3], [-2, 0]].forEach(([t, g]) => q.run('insert into checks(serial,at,gov) values(?,?,?)', [c, iso(day(t)), GOV[g]])); q.run('insert into checks(serial,at,gov) values(?,?,?)', [a, iso(day(-88)), GOV[0]]); return [a, b, c, d];
}
export const samples = (q) => q.all("select serial from units order by rowid limit 4").map((x) => x.serial);
export function look(q, text, gov, today) {
  const s = clean(text); if (!/^[A-Z]{2}\d{5}[A-Z]$/.test(s)) return { s, t: 'shape' }; if (letter(s.slice(0, 7)) !== s[7]) return { s, t: 'typo' };
  const u = q.one("select u.*, m.name, m.months, date(u.sold,'+'||m.months||' months') ends from units u join models m on m.id=u.model_id where serial=?", [s]); if (gov) q.run('insert into checks(serial,at,gov) values(?,?,?)', [s, today, gov]); if (!u) return { s, t: 'none' };
  const c = q.one('select count(*) n, count(distinct gov) g from checks where serial=?', [s]), claim = q.one('select * from claims where serial=? and done is null', [s]), places = q.all('select gov, count(*) n, max(at) at from checks where serial=? group by gov order by n desc', [s]);
  return { s, u, c, claim, places, left: u.ends ? Math.round((new Date(u.ends) - new Date(today)) / 864e5) : null, t: c.g >= 4 ? 'copied' : !u.sold ? 'unsold' : u.ends < today ? 'over' : 'good' };
}
export function claim(q, s, fault, at) { if (!fault.trim()) return 'اكتب العطل'; try { q.run('insert into claims(serial,at,fault) values(?,?,?)', [s, at, fault.trim()]); return null; } catch { return 'الجهاز ده عليه طلب صيانة مفتوح'; } }
