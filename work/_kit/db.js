// A real SQLite database (sql.js, MIT) running in the page. Tables, keys, triggers and transactions are SQLite's own.
// The database file is kept in IndexedDB in this browser only, and can be downloaded as a .sqlite file.
import { h, ic, btn, modal, num, ltr } from './kit.js';
const IDB = 'androw-demo-db';
const idb = (mode, f) => new Promise((ok) => { let r; try { r = indexedDB.open(IDB, 1); } catch { return ok(null); } r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onerror = () => ok(null); r.onsuccess = () => { const t = r.result.transaction('f', mode), q = f(t.objectStore('f')); t.oncomplete = () => { ok(q.result ?? null); r.result.close(); }; t.onerror = t.onabort = () => { ok(null); r.result.close(); }; }; });
/** Small wrapper over one sql.js database. Used by the page and by the tests. */
export function wrap(raw) {
  let lv = 0; const log = [], note = (sql, ms, n) => { const t = sql.replace(/\s+/g, ' ').trim(); if (/^(pragma|begin|commit|rollback|savepoint|release)/i.test(t)) return; log.unshift({ sql: t, ms, n }); log.length = Math.min(log.length, 14); };
  const q = {
    log,
    all(sql, p) { const a = performance.now(), st = raw.prepare(sql), o = []; try { st.bind(p || []); while (st.step()) o.push(st.getAsObject()); } finally { st.free(); } note(sql, performance.now() - a, o.length); return o; },
    one(sql, p) { return q.all(sql, p)[0] || null; },
    val(sql, p) { const r = q.one(sql, p); return r ? Object.values(r)[0] : null; },
    run(sql, p) { const a = performance.now(); raw.run(sql, p); const n = raw.getRowsModified(); note(sql, performance.now() - a, n); return n; },
    exec(sql) { raw.exec(sql); },
    id() { return raw.exec('select last_insert_rowid()')[0].values[0][0]; },
    /** all or nothing: any error rolls every change back */
    tx(f) { const s = 's' + ++lv; raw.run(lv > 1 ? 'savepoint ' + s : 'begin'); try { const r = f(); raw.run(lv > 1 ? 'release ' + s : 'commit'); return r; } catch (e) { raw.run(lv > 1 ? 'rollback to ' + s : 'rollback'); throw e; } finally { lv--; } },
    bytes() { const b = raw.export(); raw.run('pragma foreign_keys=on'); return b; }, raw,
  };
  raw.run('pragma foreign_keys=on'); return q;
}
/** open(name, build, v): build(q) makes the tables and sample rows the first time; a new v starts again. */
export async function open(name, build, v = 1) {
  const SQL = await globalThis.initSqlJs({ locateFile: () => new URL('./sql/sql-wasm.wasm', import.meta.url).href }), K = `${name}:${v}`, fresh = () => { const q = wrap(new SQL.Database()); q.tx(() => build(q)); q.log.length = 0; return q; };
  let q = null; const old = await idb('readonly', (s) => s.get(K)); if (old) try { q = wrap(new SQL.Database(old)); q.val('select count(*) from sqlite_master'); q.log.length = 0; } catch { q = null; }
  const o = { q: q || fresh(), name, save() { clearTimeout(o.t); o.t = setTimeout(() => { const b = o.q.bytes(); idb('readwrite', (s) => s.put(b, K)); }, 250); }, async reset() { clearTimeout(o.t); await idb('readwrite', (s) => s.delete(K)); o.q = fresh(); }, SQL };
  return o;
}
export const tables = (q) => q.raw.exec("select name, sql from sqlite_master where type='table' and name not like 'sqlite_%' and name not like '%_fts%' order by rowid")[0].values.map(([name, sql]) => ({ name, sql, n: q.raw.exec(`select count(*) from "${name}"`)[0].values[0][0], cols: q.raw.exec(`pragma table_info("${name}")`)[0].values.map((c) => ({ n: c[1], t: c[2], pk: !!c[5] })), fk: (q.raw.exec(`pragma foreign_key_list("${name}")`)[0]?.values || []).map((c) => ({ from: c[3], to: c[2] })) }));
export function download(o) { const a = h('a', { href: URL.createObjectURL(new Blob([o.q.bytes()], { type: 'application/vnd.sqlite3' })), download: o.name + '.sqlite' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
/** What is really inside: the tables, their links, the last statements that ran, and the file itself. */
export const peek = (o) => modal('جوه قاعدة البيانات', () => { const T = tables(o.q), l = [...o.q.log]; return [
  h('p.mut.sm', 'قاعدة SQLite حقيقية شغالة في الصفحة دي. كل زرار بتدوس عليه بيشغّل استعلام.'),
  h('div.dbt', T.map((t) => h('section', h('h3', ltr(t.name), h('small', num(t.n) + ' صف')), h('ul', t.cols.map((c) => { const f = t.fk.find((x) => x.from === c.n); return h('li', ltr(c.n), c.pk ? h('b', 'مفتاح') : f ? h('b.f', ltr('→ ' + f.to)) : null); }))))),
  h('h3', 'آخر استعلامات اشتغلت'), h('ol.dbl', { dir: 'ltr', tabindex: 0, 'aria-label': 'آخر الاستعلامات' }, l.length ? l.map((x) => h('li', h('code', x.sql.length > 320 ? x.sql.slice(0, 320) + '…' : x.sql), h('small', `${x.n} rows, ${x.ms < 0.1 ? '<0.1' : x.ms.toFixed(1)} ms`))) : h('li', 'no queries yet')),
  btn('نزّل ملف الداتا بيز (.sqlite)', () => download(o), { c: 'p w', i: 'down' })]; }, 'wide');
export const dbBtn = (o, c = '') => h('button.btn.dbb', { type: 'button', class: c, onclick: () => peek(o), 'data-k': 'dbpeek' }, ic('db'), h('span', 'جوه قاعدة البيانات'));
