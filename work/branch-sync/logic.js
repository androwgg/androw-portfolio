// Two SQLite copies. Each branch appends operations with its own id and counter, so merging is "insert what I do not have".
export const SCHEMA = `
create table items(id integer primary key, name text not null, price integer not null);
create table ops(branch text not null check(branch in ('A','B')), seq integer not null, item_id integer not null references items(id), kind text not null check(kind in ('open','sale','fix')), qty integer not null, at text not null, primary key(branch,seq));`;
export const ITEMS = [['بلوفر صوف', 620], ['جاكت جينز', 890], ['كوفية', 180]], NAME = { A: 'فرع المنيا', B: 'فرع ملوي' };
export function build(q) { q.exec(SCHEMA); ITEMS.forEach((x) => q.run('insert into items(name,price) values(?,?)', x)); [6, 4, 15].forEach((n, i) => q.run("insert into ops values('A',?,?,'open',?,'')", [i + 1, i + 1, n])); }
export const stock = (q) => q.all('select i.*, coalesce(sum(o.qty),0) n from items i left join ops o on o.item_id=i.id group by i.id');
export const add = (q, b, item, kind, qty, at) => q.run('insert into ops(branch,seq,item_id,kind,qty,at) values(?,(select coalesce(max(seq),0)+1 from ops where branch=?),?,?,?,?)', [b, b, item, kind, qty, at]);
/** A sale is allowed against what this branch can see. Offline, that view may be old: that is the whole problem. */
export function sell(q, b, item, n, at) { const s = stock(q).find((x) => x.id === item); if (s.n < n) return `باقي ${s.n} بس`; add(q, b, item, 'sale', -n, at); return null; }
export const missing = (from, to) => { const has = Object.fromEntries(to.all('select branch, max(seq) m from ops group by branch').map((x) => [x.branch, x.m])); return from.all('select * from ops order by branch, seq').filter((o) => o.seq > (has[o.branch] || 0)); };
const put = (q, L) => q.tx(() => L.forEach((o) => q.run('insert into ops values(?,?,?,?,?,?) on conflict do nothing', [o.branch, o.seq, o.item_id, o.kind, o.qty, o.at])));
/** Both ways, and running it twice changes nothing. Returns what moved and anything sold more than was there. */
export function sync(a, b) { const toB = missing(a, b), toA = missing(b, a); put(b, toB); put(a, toA); return { toA: toA.length, toB: toB.length, over: stock(a).filter((x) => x.n < 0) }; }
/** The usual shortcut: copy the newer file over the older one. Counts the sales that vanish. */
export const overwrite = (win, lose) => missing(lose, win).filter((o) => o.kind === 'sale');
export const last = (q, item) => q.one("select branch, at from ops where item_id=? and kind='sale' order by at desc, branch desc limit 1", [item]);
