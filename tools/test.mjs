// Logic checks for the demos. Run: node tools/test.mjs
import assert from 'node:assert/strict'; import { registerHooks } from 'node:module';
// The browser loads these files as modules; tell Node the same without adding a package.json to the site.
registerHooks({ load(url, ctx, next) { return next(url, url.includes('/work/') ? { ...ctx, format: 'module' } : ctx); } });
const W = new URL('../work/', import.meta.url), load = (p) => import(new URL(p, W)); let n = 0; const t = (name, fn) => { try { fn(); n++; } catch (e) { console.error('FAIL', name, '\n', e.message); process.exitCode = 1; } };
const k = await load('_kit/kit.js');
t('mobile', () => { assert.equal(k.mobile('+20 101 234 5678'), '01012345678'); assert.equal(k.mobile('٠١٠١٢٣٤٥٦٧٨'), '01012345678'); assert.equal(k.mobile('1012345678'), '01012345678'); assert.equal(k.mobile('0131234567'), null); });
t('plural', () => { const f = ['طلب', 'طلبين', 'طلبات']; assert.deepEqual([0, 1, 2, 5, 11, 100, 103].map((x) => k.pl(x, f)), ['مفيش طلبات', 'طلب واحد', 'طلبين', '5 طلبات', '11 طلب', '100 طلب', '103 طلبات']); });
{
  const { findDay, findTime, reply, seed, slots } = await load('wa-bot/logic.js'); const now = new Date('2026-12-22T15:00:00'); // Tuesday
  const mk = () => { const d = seed(); d.bookings = []; return [d, d.chats[0]]; }, talk = (d, c, ...m) => m.map((x) => reply(x, c, d, { now })).at(-1);
  t('bot days', () => { assert.equal(findDay('بكرة', now), '2026-12-23'); assert.equal(findDay('بعد بكره', now), '2026-12-24'); assert.equal(findDay('يوم السبت', now), '2026-12-26'); assert.equal(findDay('بكام', now), null); });
  t('bot times', () => { assert.equal(findTime('الساعة 5'), '17:00'); assert.equal(findTime('٥ ونص'), '17:30'); assert.equal(findTime('الساعة 11'), '11:00'); assert.equal(findTime('الساعة خمسة'), '17:00'); assert.equal(findTime('11:30 ص'), '11:30'); assert.equal(findTime('السعر كام'), null); });
  t('bot books in one line', () => { const [d, c] = mk(); talk(d, c, 'عايزة احجز قص بكرة الساعة 5', 'مريم', 'أكدي'); assert.equal(d.bookings.length, 1); assert.deepEqual([d.bookings[0].date, d.bookings[0].time, d.bookings[0].name], ['2026-12-23', '17:00', 'مريم']); });
  t('bot step by step', () => { const [d, c] = mk(); talk(d, c, 'احجز ميعاد', 'صبغة شعر', 'بكرة', '1:00 م', 'هدى سمير', 'أكدي'); assert.equal(d.bookings[0].time, '13:00'); });
  t('bot never double books', () => { const [d, c] = mk(); d.chairs = 1; d.bookings.push({ date: '2026-12-23', time: '17:00', dur: 60, st: 'ok' }); const r = talk(d, c, 'احجز قص بكرة الساعة 5'); assert.match(r[0].t, /مش متاحة/); assert.ok(!slots('2026-12-23', 60, d, now).includes('16:30')); });
  t('bot day off, cancel, hand over', () => { const [d, c] = mk(); assert.match(talk(d, c, 'احجز قص يوم الجمعة')[0].t, /إجازة/); talk(d, c, 'إلغاء'); talk(d, c, 'احجز قص بكرة الساعة 5', 'مريم', 'أكدي', 'إلغاء'); assert.equal(d.bookings[0].st, 'cancel'); talk(d, c, 'عندي مشكلة'); assert.equal(c.status, 'human'); });
}
{
  const { risk, loss, seed } = await load('cod-confirm/logic.js'); const d = seed(), g = (id) => risk(d.orders.find((o) => o.id === id), d.orders);
  t('order risk', () => { assert.deepEqual(g('1048').why.map((w) => w.id), ['refused', 'addr', 'big', 'new']); assert.equal(g('1047').score, 0); assert.ok(g('1046').why.some((w) => w.id === 'phone')); assert.ok(g('1045').why.some((w) => w.id === 'dup')); d.orders.find((o) => o.id === '1044').st = 'cancel'; assert.ok(!g('1045').why.some((w) => w.id === 'dup')); });
  t('returns cost', () => { const L = loss({ orders: 400, rate: 25, goal: 15, ship: 70, back: 45, pack: 12 }); assert.deepEqual([L.per, L.now, L.after, L.save], [127, 12700, 7620, 5080]); });
}
{
  const { seed, tick, stats, setAnswer } = await load('remind/logic.js');
  t('reminder day', () => { const d = seed(); while (tick(d)); const s = stats(d); assert.equal(s.filled, 2); assert.equal(s.sure, 7); assert.equal(d.appts.find((a) => a.id === 'a7').st, 'call'); assert.equal(d.waitlist.filter((w) => w.got).length, 2); });
  t('no auto fill', () => { const d = seed(); d.auto = false; while (tick(d)); assert.equal(stats(d).empty, 2); });
}
{
  const { plan, pay, left, status, seed } = await load('collect/logic.js');
  t('instalment plan adds up', () => { for (const [price, down, months, rate] of [[14500, 2500, 12, 15], [9999, 1, 7, 13], [500, 0, 3, 0]]) { const p = plan({ price, down, months, rate, start: '2026-01-31' }); assert.equal(p.reduce((a, x) => a + x.amt, 0), Math.round((price - down) * (1 + rate / 100))); assert.ok(p.every((x) => x.amt > 0)); } assert.deepEqual(plan({ price: 300, down: 0, months: 3, start: '2026-01-31' }).map((x) => x.date), ['2026-01-31', '2026-02-28', '2026-03-31']); });
  t('payment covers oldest first', () => { const c = { plan: plan({ price: 300, down: 0, months: 3, start: '2026-01-10' }), recs: [] }; const r = pay(c, 150, '2026-03-01'); assert.deepEqual(r.cov, [[1, 100, true], [2, 50, false]]); assert.equal(left(c), 150); assert.equal(status(c, '2026-03-01').late, 50); assert.equal(pay(c, -5, '2026-03-01'), null); assert.equal(pay(c, 9999, '2026-03-01').amt, 150); assert.ok(status(c, '2026-03-01').done); });
  t('collection seed', () => { const d = seed(); const today = k.iso(k.day(0)); assert.equal(status(d.clients[1], today).days, 0); assert.ok(d.clients.some((c) => status(c, today).days > 30)); assert.ok(d.clients.some((c) => status(c, today).done)); });
}
{
  const { parse, detect, clean, toCSV, SAMPLE } = await load('data-clean/logic.js'), on = { phone: 1, dup: 1, name: 1, city: 1, total: 1 };
  t('sheet cleaning', () => { const r = parse(SAMPLE), m = detect(r); assert.deepEqual(m, { name: 0, phone: 1, city: 2, total: 3 }); const c = clean(r, m, on); assert.equal(c.merged, 3); const a = c.rows[0]; assert.deepEqual([a.v.name, a.v.phone, a.v.city, a.v.total], ['محمود سيد عبد الله', '01000000031', 'المنيا', 1550]); assert.equal(c.rows.filter((x) => x.bad.size).length, 3); });
  t('csv quotes and formulas', () => { assert.deepEqual(parse('a,b\n"x, ""y""",2'), [['a', 'b'], ['x, "y"', '2']]); const r = parse('name,phone\n=HYPERLINK(1),01000000031'); const out = toCSV(clean(r, detect(r), on).rows, detect(r)); assert.ok(out.includes("'=HYPERLINK")); });
}
{
  const m = await load('compound-app/logic.js'), D = k.iso(k.day(0)), Y = k.iso(k.day(1));
  t('compound money and gate', () => { const d = m.seed(), u = d.units.find((x) => !x.paid && x.owe) || d.units.find((x) => !x.paid), b = m.totals(d).bal, a = m.payUnit(d, u.n); assert.ok(a >= m.FEE); assert.equal(m.totals(d).bal, b + a); assert.equal(m.payUnit(d, u.n), 0); assert.equal(typeof m.addExp(d, 'x', 1e9), 'string'); const v = m.pass(d, 'ضيف', D); assert.ok(m.gate(d, v.code, D).ok); v.in = '5:00'; assert.ok(!m.gate(d, v.code, D).ok); assert.ok(!m.gate(d, m.pass(d, 'ضيف', Y).code, D).ok); });
}
{
  const m = await load('driver-app/logic.js');
  t('driver cash', () => { const d = m.seed(), x = m.next(d), h0 = m.sums(d).hand; assert.equal(m.finish(d, x.id, 'done'), false); assert.equal(m.finish(d, x.id, 'ret'), false); m.finish(d, x.id, 'done', { sign: 'M0 0' }); assert.equal(m.sums(d).hand, h0 + (x.pre ? 0 : x.amt)); assert.equal(m.finish(d, x.id, 'done', { sign: 'M0 0' }), false); const h = m.sums(d).hand; assert.ok(m.settle(d, h).ok); assert.equal(m.settle(d, h - 50).diff, -50); });
}
{
  const m = await load('nursery-app/logic.js');
  t('nursery pickup needs a listed person and code', () => { const d = m.seed(), c = d.kids.find((x) => m.inside(x) && x.pick.some((p) => p.on)), p = c.pick.find((x) => x.on); assert.equal(typeof m.pickup(d, c.id, 'غريب', p.code, '14:00'), 'string'); assert.equal(typeof m.pickup(d, c.id, p.name, 'xxxx', '14:00'), 'string'); assert.ok(m.inside(c)); assert.ok(!m.pickup(d, c.id, p.name, p.code, '14:00')); assert.ok(!m.inside(c)); assert.equal(m.log(d, [c.id], 'food', '', '15:00'), 0); });
}
{
  const m = await load('loyalty-app/logic.js'), T = '2030-01-01';
  t('loyalty card', () => { const d = m.seed(), p = d.people[0]; p.s = 7; p.free = 0; m.stamp(d, p.code, 3, T); assert.deepEqual([p.s, p.free], [2, 1]); assert.equal(m.redeem(d, p.code, T), true); assert.equal(m.redeem(d, p.code, T), false); assert.equal(m.stamp(d, p.code, 99, T), null); assert.equal(m.stamp(d, 'nope', 1, T), null); });
}
{
  const m = await load('fashion-store/logic.js');
  t('fashion stock and shipping', () => { const d = m.seed(), p = m.P[0], c = p.cols[0], z = m.SIZES.find((x) => m.left(d, p.id, c, x) > 0), n = m.left(d, p.id, c, z); for (let i = 0; i < n; i++) assert.ok(m.addCart(d, p.id, c, z)); assert.equal(m.addCart(d, p.id, c, z), false); const x = m.total(d, 'الصعيد'); assert.equal(x.ship, x.sub >= m.FREE ? 0 : 85); m.place(d, 'الصعيد'); assert.equal(m.left(d, p.id, c, z), 0); assert.equal(m.advise(100, 70), null); assert.ok(m.advise(175, 70)); });
}
{
  const m = await load('parts-store/logic.js');
  t('parts fit the car', () => { const car = { make: 'هيونداي', model: 'أكسنت RB', year: 2016 }, l = m.list(car, '', '', false); assert.ok(l.length && l.every((p) => m.fits(p, car))); assert.ok(m.list(car, '', '', true).length >= l.length); assert.ok(!l.some((p) => m.fits(p, { ...car, year: 1990 }))); });
}
{
  const m = await load('wholesale-store/logic.js');
  t('wholesale tiers', () => { const it = m.get('101'); assert.deepEqual([1, 4, 5, 20].map((q) => m.price(it, q)), [310, 310, 298, 285]); assert.equal(m.nextTier(it, 19).cheaper, false); assert.equal(m.nextTier(it, 20), null); const q = m.quick('101 5\nabc\n101 0'); assert.ok(q.bad.length === 2 && q.ok['101'] === 5); });
}
{
  const m = await load('contractor-erp/logic.js'), T = k.iso(k.day(0));
  t('contractor bill and collection', () => { const d = m.seed(), p = d.projects[0], x = m.draft(p); assert.equal(x.net, x.gross - x.ret - x.adv); const c = m.cash(d), b = m.bill(p, T); assert.equal(m.bill(p, T), null); assert.ok(m.collect(d, p, b.no, T)); assert.equal(m.collect(d, p, b.no, T), false); assert.equal(m.cash(d), c + b.net); assert.equal(typeof m.progress(p, p.items[0].id, 1e9), 'string'); });
  t('contractor stock and subs', () => { const d = m.seed(), a = d.mats[0], p = d.projects[0], q0 = a.qty, s0 = m.spent(p); assert.equal(typeof m.issue(d, p.id, p.items[2].id, a.id, 1e9, T), 'string'); m.issue(d, p.id, p.items[2].id, a.id, 1, T); assert.equal(a.qty, q0 - 1); assert.ok(m.spent(p) > s0); for (const s of d.subs) assert.equal(typeof m.paySub(d, s.id, m.subDue(d, s).due + 1, T), 'string'); });
}
{
  const m = await load('delivery-platform/logic.js');
  t('order goes one legal step at a time', () => { const d = m.seed(); assert.equal(m.add(d, 'k1', 1), null); assert.equal(typeof m.add(d, 'p1', 1), 'string'); const o = m.place(d, ''); assert.equal(m.step(d, o.no, 'done'), false); for (const s of ['cook', 'ready', 'road']) assert.ok(m.step(d, o.no, s, 'd1')); assert.equal(m.step(d, 316, 'road', 'd1'), false); const b0 = m.books(d); assert.ok(m.step(d, o.no, 'done')); const b = m.books(d); assert.equal(b.hold, b0.hold + o.sub + m.FEE - m.DRV); assert.equal(m.step(d, o.no, 'done'), false); });
  t('delivery money is fully split', () => { for (const s of [1, 33, 260, 999]) { const x = m.split({ sub: s }); assert.equal(x.shop + x.drv + x.plat, x.total); } });
}
{
  const m = await load('course-platform/logic.js');
  t('codes open a unit once', () => { const d = m.seed(); assert.equal(m.state(d, 'l4'), 'pay'); assert.ok(m.charge(d, 'nope').e); assert.equal(m.charge(d, ' ohm7-k2p9 ').u, 'u2'); assert.ok(m.charge(d, 'OHM7-K2P9').e); assert.equal(m.state(d, 'l4'), 'wait'); d.watch.l3 = 95; assert.equal(m.state(d, 'l4'), 'open'); const c = m.codes(d, 'u3', 50); assert.equal(new Set(d.codes.map((x) => x.c)).size, d.codes.length); assert.match(c[0].c, /^.{4}-.{4}$/); });
  t('quiz marks', () => { assert.equal(m.grade(m.QUIZ.map((q) => q.a)).pct, 100); assert.equal(m.grade([]).pct, 0); assert.equal(m.hard(m.seed())[0].i, 1); });
}
{
  const m = await load('repair-desk/logic.js'), T = '2026-12-22';
  t('repair takes parts only after a yes', () => { const d = m.seed(), a = d.list.find((x) => x.no === 1042), p = d.parts[0], q = p.qty; assert.equal(m.answer(d, a, true), true); assert.equal(p.qty, q - 1); assert.equal(m.answer(d, a, true), false); assert.equal(m.deliver(d, a, T), false); a.st = 'ready'; assert.ok(m.deliver(d, a, T)); assert.equal(a.paid, 2550); assert.equal(a.war, '2027-03-22'); const b = d.list.find((x) => x.no === 1044); assert.equal(typeof m.quote(d, b, ['p6'], 100), 'string'); m.quote(d, b, [], 300); m.answer(d, b, false); assert.equal(m.due(d, b), d.fee); });
  t('imei check digit', () => { assert.ok(m.luhn('490154203237518')); assert.ok(!m.luhn('490154203237519')); });
}
{
  const m = await load('payroll-desk/logic.js');
  t('payslip', () => { const d = m.seed(), e = { ...d.emps[0], base: 7200, loan: 500, inst: 300, bonus: 0, days: Object.fromEntries(m.work(d.mo, d.upto).map((n) => [n, ['09:00', '17:00']])) }; assert.equal(m.slip(d, e).net, 6900); const [a, b, c] = m.work(d.mo, d.upto); e.days[a] = 'A'; e.days[b] = ['10:00', '17:00']; e.days[c] = ['09:10', '19:00']; const x = m.slip(d, e); assert.deepEqual([x.absCut, x.lateCut, x.otPay, x.net], [240, 30, 81, 6711]); assert.equal(typeof m.lend(e, 50000, 4), 'string'); const loan = d.emps[1].loan; m.close(d); assert.equal(m.close(d), null); assert.equal(d.emps[1].loan, loan - 750); });
}
{
  const m = await load('solar/logic.js');
  t('solar plan', () => { const r = m.plan(2400, 'home'); assert.deepEqual([r.kwh, r.need, r.kw], [1000, 8, 4.6]); assert.equal(r.save, 1440); assert.ok(m.plan(2400, 'home', 10).tight); assert.equal(m.plan(0), null); assert.equal(m.plan(2400, 'home', 1).panels, 0); assert.equal(m.power(6), 0); assert.equal(m.power(12), 1); });
}
{
  const m = await load('factory/logic.js');
  t('container load', () => { const r = m.load({ 'NT-600': 4801 }); assert.equal(r.n, 201); assert.equal(m.load({}).n, 0); const big = m.load({ 'NT-600': 90000 }); assert.ok(big.count > 1 && big.fill <= 1); });
}
export { t, load, assert, k };
if (process.argv[1].endsWith('test.mjs')) process.on('exit', () => console.log(n + ' checks passed' + (process.exitCode ? ', SOME FAILED' : '')));
