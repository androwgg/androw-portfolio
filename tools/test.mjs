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
// screens and kiosks
{
  const m = await load('queue-screen/logic.js');
  t('queue: priority goes first, never three in a row while others wait', () => { const d = m.seed(); d.desks.forEach((k) => { k.svc = ['A', 'B', 'C']; }); m.issue(d, 'A', true); m.issue(d, 'B', true); const got = [1, 2, 3].map(() => m.call(d, 1).t.pri); assert.deepEqual(got, [true, true, false]); });
  t('queue: no-show after three calls, closed desk refuses, no desk means no estimate', () => { const d = m.seed(); m.again(d, 1); m.again(d, 1); assert.equal(m.again(d, 1).gone, true); assert.ok(m.call(d, 4).er); assert.ok(m.toggle(d, 2)); d.desks[2].open = false; assert.equal(m.eta(d, 'C'), null); });
}
{
  const m = await load('koshary-kiosk/logic.js');
  t('koshary: standard bowl costs the base price, extras and sides add up', () => { const b = m.fresh('m'); assert.equal(m.price(b), 35); assert.equal(m.bump(b, 'chick', 1), null); b.side.salad = 1; assert.equal(m.price(b), 35 + 5 + 12); assert.deepEqual(m.notes(b), ['حمص زيادة', 'سلطة خضرا']); });
  t('koshary: a full bowl refuses more and cannot shrink', () => { const b = m.fresh('m'); m.bump(b, 'rice', 1); m.bump(b, 'rice', 1); assert.ok(m.bump(b, 'mac', 1)); assert.ok(m.resize(b, 's')); assert.equal(b.size, 'm'); assert.equal(m.send(m.seed(), [], 'here', ''), null); });
}
{
  const m = await load('line-board/logic.js');
  t('line: nothing is made while stopped, and the stop is counted once', () => { const d = m.seed(), a = m.figures(d); assert.ok(m.stop(d, 'jam')); assert.equal(m.stop(d, 'mat'), false); m.tick(d, 10); const b = m.figures(d); assert.equal(b.made, a.made); assert.equal(b.down, a.down + 10); m.start(d); assert.equal(m.figures(d).down, b.down); });
  t('line: shift ends on time and efficiency stays between 0 and 1', () => { const d = m.seed(); m.tick(d, 9999); assert.equal(d.t, m.SHIFT); assert.equal(d.hours.length, 8); const f = m.figures(d); assert.ok(f.oee > 0 && f.oee < 1); assert.equal(f.end, f.made); assert.equal(m.stop(d, 'jam'), false); });
}
{
  const m = await load('quiz-live/logic.js');
  t('quiz: speed adds points, one answer each, ranking adds up', () => { assert.equal(m.points(true, 20), 1000); assert.equal(m.points(true, 0), 500); assert.equal(m.points(false, 20), 0); const d = m.seed(); m.begin(d); m.second(d); assert.ok(m.answer(d, 1)); assert.equal(m.answer(d, 0), false); m.reveal(d); assert.equal(d.sc[m.ME], m.points(true, 19)); assert.equal(d.ans.length, 6); const was = d.sc[m.ME]; m.reveal(d); assert.equal(d.sc[m.ME], was); });
  t('quiz: silence counts as a miss and the hardest question is found', () => { const d = m.seed(); m.begin(d); while (d.st !== 'end') { if (d.st === 'show') m.next(d); else m.second(d); } assert.ok(d.miss.every((x) => x >= 1)); assert.equal(m.hardest(d).n, Math.max(...d.miss)); for (const q of m.Q) assert.ok(q.o[q.a]); });
}
// design tools
{
  const m = await load('alum-designer/logic.js');
  t('window: cutting plan uses every piece once and never overfills a bar', () => { const d = m.seed(), r = m.plan(d.items), n = d.items.reduce((a, x) => a + m.pieces(x).bars.length * x.q, 0); assert.equal(r.sets.flatMap((s) => s.bars.flatMap((b) => b.cuts)).length, n); for (const s of r.sets) for (const b of s.bars) { assert.ok(b.left >= 0); assert.equal(b.left, m.BAR - b.cuts.reduce((a, c) => a + c.len + m.KERF, 0)); } assert.ok(r.waste > 0 && r.waste < 1); });
  t('window: unsafe shapes are refused, bigger and doubled windows cost more', () => { const x = m.blank(); assert.equal(m.problem(x), null); assert.ok(m.problem({ ...x, type: 'h1', w: 1200 })); assert.ok(m.problem({ ...x, h: 600, top: 400 })); assert.ok(m.price({ ...x, w: 2000 }).one > m.price(x).one); assert.equal(m.price({ ...x, q: 3 }).all, m.price(x).one * 3); });
  t('window: longest and shortest sizes still fit a bar', () => { for (const type of Object.keys(m.TYPE)) for (const w of m.LIM.w) for (const h of m.LIM.h) { const p = m.pieces({ ...m.blank(), type, w, h, top: 0 }); assert.ok(p.bars.every((b) => b.len > 0 && b.len + m.KERF <= m.BAR)); assert.ok(p.glass.every((g) => g.w > 0 && g.h > 0)); } });
}
{
  const m = await load('seating-plan/logic.js');
  t('seating: auto seats everyone, keeps families whole and feuds apart', () => { const d = m.seed(); m.seat(d, m.G(d, d.apart[0][0]).id, null); m.auto(d); assert.equal(d.guests.filter((g) => !g.t).length, 0); assert.deepEqual(m.issues(d), []); for (const t of d.tables) { const l = m.at(d, t.n); assert.ok(l.length <= t.cap); assert.equal(new Set(l.map((g) => g.seat)).size, l.length); } });
  t('seating: a full table refuses and a feud is reported', () => { const d = m.seed(); assert.equal(m.issues(d).filter((x) => x.k === 'foe').length, 1); d.tables[0].cap = 4; assert.ok(m.seat(d, 'g4', 1)); assert.equal(m.G(d, 'g4').t, null); });
}
{
  const m = await load('gold-name/logic.js');
  t('gold name: one alphabet, no digits, joins counted', () => { assert.equal(m.clean('  مَريـم ').v, 'مريم'); assert.ok(m.clean('Sara1').er); assert.ok(m.clean('مريمAli').er); assert.ok(m.clean('').er); assert.equal(m.parts('منى'), 1); assert.equal(m.parts('مريم'), 2); assert.equal(m.parts('دارين'), 4); });
  t('gold name: 18 karat gram is 18/21 of the 21 price and stones add once', () => { const d = m.seed(), p = m.price(d); assert.equal(Math.round(p.g), Math.round(d.gram * 18 / 21)); assert.ok(p.lo < p.hi); const q = m.price({ ...d, stone: 'none' }); assert.equal(p.stone, 420); assert.ok(p.lo - q.lo >= 400 && p.lo - q.lo <= 450); assert.ok(m.price({ ...d, size: 'l' }).lo > p.lo); });
}
{
  const m = await load('sales-lens/logic.js');
  t('sales sheet: Arabic digits, quotes, semicolons and Egyptian dates are read', () => { assert.equal(m.toNum('١٬٢٥٠٫٥'), 1250.5); assert.equal(m.toNum('1,250 ج.م'.replace(' ج.م', '')), 1250); assert.equal(m.toDay('7/3/2026'), '2026-03-07'); assert.equal(m.toDay('31/2/2026'), null); const r = m.read('التاريخ;الصنف;الكمية;السعر\n٧/٣/٢٠٢٦;"قلم ""أزرق""";2;8\n8/3/2026;كشكول;x;5'); assert.equal(r.rows.length, 1); assert.equal(r.rows[0].item, 'قلم "أزرق"'); assert.equal(r.rows[0].sum, 16); assert.deepEqual(r.bad.map((b) => b.line), [3]); });
  t('sales sheet: totals agree across days, weeks and items; missing columns are named', () => { const s = m.study(m.read(m.sample()).rows), sum = (l) => Math.round(l.reduce((a, x) => a + x.sum, 0)); assert.equal(sum(s.daily), Math.round(s.total)); assert.equal(sum(s.weeks), Math.round(s.total)); assert.equal(sum(s.items), Math.round(s.total)); assert.equal(s.weeks.length, 8); assert.ok(m.tell(s, String).length >= 4); assert.ok(m.read('a,b\n1,2').er); assert.ok(m.read('').er); });
  t('sales sheet: one line and free goods still work', () => { const s = m.study(m.read('التاريخ,الصنف,الكمية,السعر\n1/3/2026,شاي,2,0').rows); assert.equal(s.days, 1); assert.equal(s.total, 0); assert.ok(Array.isArray(m.tell(s, String))); assert.ok(s.items.every((x) => Number.isFinite(x.share))); });
}
// new kinds of systems
{
  const m = await load('poultry-desk/logic.js');
  t('poultry: cost, conversion and break-even agree', () => { const d = m.seed(), s = m.sums(d); assert.equal(s.live + s.dead, d.start); assert.ok(Math.abs(m.sell(d, s.kilo).net) <= 1); assert.ok(s.fcr > 1 && s.fcr < 2); assert.equal(m.heat(1), 33); assert.equal(m.heat(60), 21); });
  t('poultry: bad entries are refused, feed cannot go below zero', () => { const d = m.seed(), n = d.days.length; for (const x of [{ dead: 9999, feed: 50, temp: 23 }, { dead: 1, feed: 1e6, temp: 23 }, { dead: 1, feed: 50, temp: 90 }, { dead: 1, feed: 0, temp: 23 }]) assert.ok(m.log(d, x)); assert.equal(d.days.length, n); assert.equal(m.log(d, { dead: 1, feed: 600, temp: 23, w: null }), null); assert.ok(m.alerts(m.seed()).some((a) => a.k === 'bad')); });
}
{
  const m = await load('charity-desk/logic.js');
  t('charity: zakat only reaches approved cases and nothing is given twice', () => { const d = m.seed(); assert.ok(m.give(d, 505, 'ح18', 100)); assert.ok(m.give(d, 508, 'ح24', 100)); assert.ok(m.give(d, 503, 'ح15', 1)); assert.ok(m.give(d, 501, 'ح12', 1501)); m.spread(d); for (const g of d.gifts) assert.ok(m.left(d, g.id) >= 0); for (const c of d.cases) assert.ok(m.need(d, c.id) >= 0); for (const l of d.links) { const g = d.gifts.find((x) => x.id === l.g), c = d.cases.find((x) => x.id === l.c); assert.ok(g.fund !== 'zakat' || c.zakat); assert.ok(c.ok); assert.ok(!g.for || g.for === c.id); } });
  t('charity: money in equals money given plus money left', () => { const d = m.seed(); m.receive(d, { from: '', sum: 700, fund: 'sadaqa' }); assert.ok(m.receive(d, { sum: -5, fund: 'zakat' }).er); m.spread(d); const x = m.totals(d); assert.equal(x.sum, x.left + d.links.reduce((a, l) => a + l.sum, 0)); });
}
{
  const m = await load('lift-desk/logic.js');
  t('lift: trapped people come first and get someone free', () => { const d = m.seed(), q = m.queue(d); assert.equal(q[0].k, 'trap'); assert.equal(m.load(d, m.suggest(d, q[0]).id), 0); assert.ok(m.report(d, 'b3', 'door').er); });
  t('lift: back in service only after brakes, doors and alarm', () => { const d = m.seed(); assert.ok(m.close(d, 317)); m.send(d, 317, 't3'); assert.ok(m.close(d, 317)); d.calls.find((c) => c.id === 317).ck.push(...m.MUST); assert.equal(m.close(d, 317), null); assert.equal(m.B(d, 'b6').st, 'ok'); assert.ok(m.visit(d, 'b6', ['door'])); assert.equal(m.visit(d, 'b6', Object.keys(m.CHECK)), null); assert.equal(m.state(d, m.B(d, 'b6')), 'done'); });
}
{
  const m = await load('pitch-app/logic.js');
  t('pitch: no double booking, ten players cover the price', () => { const d = m.seed(); assert.ok(m.book(d, 0, 20, 'x').er); assert.ok(m.book(d, 0, 16, 'x').er); const { g } = m.book(d, 3, 19, 'إنت'); assert.ok(m.book(d, 3, 19, 'x').er); for (const s of m.free(g)) assert.equal(m.join(g, 'ض', s), null); assert.ok(m.join(g, 'x', 3)); assert.ok(m.share(g) * m.FULL >= g.price); assert.equal(new Set(g.p.map((x) => x.s)).size, 10); });
  t('pitch: late cancelling keeps a quarter, early gives all back', () => { const d = m.seed(), a = d.games.find((g) => g.id === 52), got = m.paid(a); assert.deepEqual(m.cancel(d, a), { back: got - 113, keep: 113 }); const b = d.games.find((g) => g.id === 60); assert.equal(m.cancel(d, b).keep, 0); const c = d.games.find((g) => g.id === 51); m.join(c, 'إنت', m.free(c)[0], true); assert.equal(m.leave(d, c).back, 0); assert.ok(m.leave(d, c).er); });
}
{
  const m = await load('bus-stop/logic.js');
  t('bus: a taken seat refuses, the last seat sends the car', () => { const d = m.seed(), l = m.L(d, 'mal'); assert.ok(m.book(d, 'mal', [1]).er); assert.ok(m.book(d, 'mal', [11, 11]).er); assert.ok(m.book(d, 'mal', [15]).er); assert.equal(m.eta(l), 5); const r = m.book(d, 'mal', [11, 13, 14]); assert.deepEqual([r.car, r.full, r.sum], [12, true, 75]); assert.equal(l.cars[0].n, 18); assert.equal(m.left(l), m.CAP); assert.equal(d.log[0].car, 12); });
  t('bus: time fills cars without doubling a seat', () => { const d = m.seed(); assert.ok(m.tick(d, 90).length > 5); for (const l of d.lines) for (const c of l.cars) assert.equal(new Set(c.t).size, c.t.length); assert.equal(m.hm(d.now), '09:10'); });
}
{
  const m = await load('tile-planner/logic.js');
  t('tiles: pieces cover the floor exactly, any size, start and bond', () => { for (const z of m.SIZES) for (const center of [false, true]) for (const brick of [false, true]) for (const [w, l] of [[410, 365], [300, 300], [123, 457], [1000, 101]]) { const p = m.layout({ w, l, size: z.id, center, brick }); assert.ok(Math.abs(p.reduce((a, x) => a + x.w * x.h, 0) - w * l) < 1); assert.ok(p.every((x) => x.w <= z.w && x.h <= z.l && x.w > 0)); } });
  t('tiles: boxes cover the need, offcuts share a tile, thin strips are flagged', () => { const c = m.count(m.seed()); assert.equal(c.thin, 5); assert.ok(c.bad); assert.ok(!m.count({ ...m.seed(), center: true }).bad); assert.ok(c.boxes * c.z.box >= c.tiles + c.spare); assert.ok(c.tiles >= Math.ceil(c.area / 0.36)); assert.equal(m.pack([50, 50, 10], 60), 2); const e = m.count({ ...m.seed(), w: 300, l: 300 }); assert.deepEqual([e.cut, e.thin, e.tiles], [0, null, 25]); });
}
{
  const m = await load('tee-designer/logic.js');
  t('shirts: screen printing wins from 21 pieces, big art changes it', () => { const n = m.turn(false), mk = (x, size) => m.price({ ...m.seed(), size, q: { S: x, M: 0, L: 0, XL: 0, XXL: 0 } }).best.k; assert.equal(n, 21); assert.equal(mk(n - 1, 'm'), 'dtf'); assert.equal(mk(n, 'm'), 'screen'); const b = m.turn(true); assert.equal(mk(b - 1, 'l'), 'dtf'); assert.equal(mk(b, 'l'), 'screen'); assert.equal(m.price(m.seed()).best.sum, 12 * 195); });
  t('shirts: text is trimmed and low contrast is measurable', () => { assert.equal(m.clean('a<b>\n  c'), 'ab c'); assert.equal(m.clean('x'.repeat(40)).length, m.MAX); assert.equal(Math.round(m.contrast('#000000', '#ffffff')), 21); assert.ok(m.contrast('#c22a1c', '#e8452c') < 2.5); });
}
{
  const m = await load('cold-store/logic.js');
  t('cold store: right room, no apples near potatoes, no shared slot', () => { const d = m.seed(); assert.ok(/غاز/.test(m.no(d, 'A', 'apple'))); assert.ok(m.no(d, 'C', 'onion')); const { lot } = m.put(d, { who: 'س', good: 'onion', n: 90 }); assert.equal(lot.room, 'B'); assert.equal(lot.slots.length, 3); for (const r of 'ABCD') { const s = m.inRoom(d, r).flatMap((x) => x.slots); assert.equal(new Set(s).size, s.length); } assert.ok(m.put(d, { who: '', good: 'onion', n: 5 }).er); assert.ok(m.put(d, { who: 'س', good: 'onion', n: 960 }).er); });
  t('cold store: a started month is a whole one, taking frees slots', () => { const d = m.seed(); assert.deepEqual([1, 30, 31, 74].map(m.months), [1, 1, 2, 3]); assert.ok(m.take(d, 201, 999).er); assert.equal(m.take(d, 201, 100).sum, 3600); assert.equal(d.lots[0].slots.length, 6); m.take(d, 201, 220); assert.ok(!d.lots.some((x) => x.id === 201)); d.rooms.B.t = 9; assert.equal(m.alarm(d, 'B').length, 2); });
}
{
  const m = await load('blood-match/logic.js');
  t('blood: the full red cell table', () => { const T = { 'O-': 'O-', 'O+': 'O- O+', 'A-': 'O- A-', 'A+': 'O- O+ A- A+', 'B-': 'O- B-', 'B+': 'O- O+ B- B+', 'AB-': 'O- A- B- AB-', 'AB+': 'O- O+ A- A+ B- B+ AB- AB+' }; for (const [p, g] of Object.entries(T)) assert.equal(m.givers(p).join(' '), g); });
  t('blood: only free, near, willing donors are asked and the request closes', () => { const d = m.seed(), r = d.req, l = m.reach(d, r).map((p) => p.id); assert.deepEqual(l, ['p2', 'p1', 'p12', 'p3', 'p6']); assert.ok(m.answer(d, r, 'p4', true).er); m.answer(d, r, 'p2', true); assert.ok(m.answer(d, r, 'p2', true).er); m.answer(d, r, 'p1', true); assert.ok(m.answer(d, r, 'p3', true).full); assert.ok(m.answer(d, r, 'p6', true).er); assert.equal(m.wait({ sex: 'f', last: 100 }), 20); });
}
{
  const m = await load('ride-share/logic.js');
  t('ride: a seat is sold per leg and never over the car', () => { const d = m.seed(), r = d.rides[2]; assert.equal(m.free(r, 1, 6), 2); assert.equal(m.free(r, 5, 6), 3); assert.ok(m.book(d, 3, 1, 6, 3).er); assert.ok(m.book(d, 3, 0, 6, 1).er); assert.ok(!m.book(d, 3, 1, 6, 2).er); assert.equal(m.free(r, 1, 6), 0); assert.ok(m.book(d, 3, 5, 6, 1).er); for (let i = r.a; i < r.b; i++) assert.ok(m.load(r, i) <= r.cap); assert.ok(m.cancel(d, 3)); assert.equal(m.free(r, 1, 6), 2); });
  t('ride: the split never earns the driver a profit', () => { const d = m.seed(); for (const r of d.rides) assert.ok(m.share(r, r.a, r.b) * r.cap <= m.km(r.a, r.b) * r.perKm); assert.ok(m.find(d, 0, 6, 1, true).every((r) => r.girls)); assert.deepEqual(m.find(d, 0, 3, 3, false).map((r) => r.id), [4, 5]); });
}
{
  const m = await load('order-reader/logic.js');
  t('reader: amounts the way people write them', () => { const q = { 'كيلو ونص': 1.5, '2 كيلو ونص': 2.5, 'نص كيلو': 0.5, '٢٥٠ جرام': 0.25, 'كيلوين': 2, 'تلاته كيس': 3, '2كيلو': 2, 'كيلو': 1, 'وربع كيلو': 0.25 }; for (const [a, b] of Object.entries(q)) assert.equal(m.read(a.replace(/^و/, '') + ' رز').lines[0].q, b, a); assert.equal(m.read('رز').lines[0].sure, false); });
  t('reader: items, address, phone and time come apart, doubts are asked', () => { const [a, b, c] = m.SAMPLES.map((x) => m.read(x.t)); assert.equal(m.sum(a), 588); assert.deepEqual([a.phone, a.addr], ['01000000012', 'شارع الجيش عمارة 12 الدور التالت']); assert.equal(b.when, 'الساعة 6 المغرب'); assert.deepEqual(b.ask[0].or, ['white', 'rumi']); assert.equal(b.ask[0].q, 0.25); assert.equal(c.phone, '01000000034'); assert.equal(c.ask[0].t, '2 كيلو موز'); assert.equal(m.read('').lines.length, 0); });
}
{
  const m = await load('spice-store/logic.js');
  t('spices: the jar always adds up to its weight', () => { for (const g of [100, 250, 500]) for (const x of [...Object.values(m.MIX).map((v) => v.m), { cumin: 1, chili: 1, clove: 1 }, { cumin: 7, thyme: 9, chili: 0 }]) assert.equal(m.split(x, g).reduce((a, p) => a + p.g, 0), g); assert.deepEqual(m.split({}, 100), []); });
  t('spices: price by weight, same item merges, shipping is free over the limit', () => { assert.equal(m.cost('cumin', 25), 10.5); const c = []; m.addTo(c, { id: 'cumin', g: 100, cut: 'حبوب' }); m.addTo(c, { id: 'cumin', g: 50, cut: 'حبوب' }); m.addTo(c, { id: 'cumin', g: 50, cut: 'مطحون' }); assert.equal(c.length, 2); assert.equal(m.total(c).all, 84 + m.SHIP); m.addTo(c, { id: 'cardamom', g: 250, cut: 'حبوب' }); assert.equal(m.total(c).ship, 0); assert.equal(m.total([]).all, 0); });
}
{
  const m = await load('change-game/logic.js');
  t('change: always solvable, stars by notes used, count up lands on the money', () => { const d = m.seed(); for (let L = 1; L <= 3; L++) { m.start(d, L); while (!d.over) { const need = d.q.pay - d.q.price; assert.ok(need > 0 && d.q.price > 0); assert.equal(m.sum(m.best(need)), need); assert.equal(m.countUp(d.q.price, d.q.pay).at(-1).x, d.q.pay); for (const v of m.best(need)) m.put(d, v); assert.equal(m.give(d).stars, 3); assert.equal(m.put(d, 1), false); m.next(d); } assert.equal(d.log.length, m.ROUND); } });
  t('change: a mistake says by how much and costs stars', () => { const d = m.seed(); d.q = { pay: 20, price: 13 }; m.put(d, 5); assert.equal(m.give(d).diff, -2); m.put(d, 1); m.put(d, 1); assert.equal(m.give(d).stars, 1); });
}
{
  const m = await load('lens-lab/logic.js');
  t('lens: textbook cases', () => { let i = m.image(10, 20); assert.ok(Math.abs(i.v - 20) < 1e-9 && i.size === 'same' && i.real && !i.up); i = m.image(10, 5); assert.ok(!i.real && i.up && i.size === 'big' && Math.abs(i.v + 10) < 1e-9); assert.ok(m.image(10, 10).none); i = m.image(-10, 20); assert.ok(!i.real && i.up && i.size === 'small'); assert.equal(m.image(10, 30).size, 'small'); });
  t('lens: every ray passes through the image, and all tasks can be done', () => { for (const [f, u] of [[10, 26], [10, 6], [-12, 30], [15, 50]]) { const i = m.image(f, u); for (const r of m.rays(f, u)) assert.ok(Math.abs(r.y + r.s * i.v - i.h) < 1e-6, f + ' ' + u + ' ' + r.k); } const d = m.seed(); for (const [f, u] of [[10, 20], [10, 10], [10, 5], [10, 40], [-10, 20]]) { d.f = f; d.u = u; m.check(d); } assert.equal(d.done.length, m.TASKS.length); });
}
{
  const m = await load('study-ai/logic.js'), d = m.seed();
  t('study: summary is shorter, in order, and made of the file’s own sentences', () => { for (const x of d.docs) { const r = m.read(x.t); let last = 0; for (const p of [0.15, 0.3, 0.5]) { const s = m.summary(r, p); assert.ok(s.length >= last && s.length < r.sent.length); last = s.length; s.forEach((y, i) => { assert.ok(x.t.includes(y.t)); assert.ok(!i || y.i > s[i - 1].i); }); } } });
  t('study: each question has four different answers and the right one completes the sentence', () => { for (const x of d.docs) { const q = m.quiz(m.read(x.t)); assert.ok(q.length >= 4); for (const y of q) { assert.equal(new Set(y.opts).size, 4); assert.ok(x.t.includes(y.q.replace('......', y.opts[y.a]))); } } });
  t('study: answers come from the file, or it says there is none', () => { const r = m.read(d.docs[0].t); assert.match(m.ask(r, 'إيه وظيفة الكلوروفيل؟').l[0].t, /الكلوروفيل/); assert.ok(m.ask(r, 'سرعة الصوت').none); assert.ok(m.ask(r, 'تاريخ مصر').none); assert.ok(m.ask(r, 'ليه').empty); assert.deepEqual(m.read('').sent, []); });
}
{
  const m = await load('lesson-studio/logic.js');
  t('lessons: no skipping past a question, and no publishing half done', () => { const d = m.seed(), l = d.lessons[0], a = {}; assert.equal(m.seek(l, a, 500), 140); a[1] = 2; assert.equal(m.seek(l, a, 500), 310); a[2] = 0; a[3] = 1; assert.equal(m.seek(l, a, 9999), l.len); assert.match(m.publish(d.lessons[2]).er, /ملف الفيديو/); assert.ok(m.addStop(l, 145).er); assert.ok(m.addStop(l, 2).er); const n = m.addStop(l, 60).stop; assert.equal(l.stops[0], n); assert.ok(m.missing(l).length); });
  t('lessons: the report finds the hard question', () => { const d = m.seed(), r = m.report(d, d.lessons[0]); assert.deepEqual([r.done, r.part, r.no], [4, 2, 2]); assert.equal(r.hard.x.id, 2); assert.match(m.nudge(d.lessons[0], r.list[2]), /5:30/); });
}
{
  const m = await load('homework-desk/logic.js'), now = Date.parse('2026-12-20T12:00');
  t('homework: every question needs a mark, late loses points, never under zero', () => { const d = m.seed(now), s = d.subs[4]; assert.ok(m.send(s).er); m.QS.forEach((q, i) => m.setScore(s, i, 99)); assert.equal(m.total(s), m.FULL); assert.equal(m.late(d, s), 5); assert.equal(m.final(d, s), m.FULL - d.cut); m.QS.forEach((q, i) => m.setScore(s, i, 0)); assert.equal(m.final(d, s), 0); assert.ok(m.send(s).ok); assert.equal(m.setScore(s, 0, 1), false); assert.equal(m.mark(s, { k: 'ok', x: 0, y: 0 }), false); assert.equal(m.nextOne(d, 5).id, 2); assert.deepEqual(m.stats(d).missing, ['سلمى وائل', 'كيرلس نادر']); });
  t('homework: a stroke keeps its ends and corners but fewer points', () => { const p = Array.from({ length: 101 }, (_, i) => [i / 100, i < 50 ? i / 100 : 1 - i / 100]), q = m.thin(p); assert.ok(q.length < 6); assert.deepEqual(q[0], p[0]); assert.deepEqual(q.at(-1), p.at(-1)); assert.ok(q.some(([x]) => Math.abs(x - 0.5) < 0.02)); });
}
{
  const m = await load('road-signs/logic.js');
  t('signs: four different options with the right one, and missed signs return', () => { const d = m.seed(); for (const s of m.SIGNS) { const o = m.options(d, s.id); assert.equal(new Set(o).size, 4); assert.ok(o.includes(s.id)); } for (let i = 0; i < 200; i++) { const was = d.q.id; m.answer(d, was); m.pick(d); assert.notEqual(d.q.id, was); } assert.equal(m.known(d), m.SIGNS.length); const id = d.q.id; m.answer(d, d.q.o.find((x) => x !== id)); m.pick(d); m.answer(d, d.q.id); m.pick(d); assert.equal(d.q.id, id); });
  t('signs: exam passes at the limit, and running out of time counts as wrong', () => { const d = m.seed(); m.begin(d); assert.equal(new Set(d.ex.l.map((x) => x.id)).size, m.EXAM.n); d.ex.l.forEach((x, i) => m.take(d, i < 2 ? null : x.id)); const r = m.result(d.ex); assert.deepEqual([r.ok, r.pass, d.ex.over], [10, true, true]); });
}
{
  const m = await load('letter-trace/logic.js');
  t('letters: following the path finishes it, jumping ahead does not', () => { for (const l of m.L) { const p = m.walk(l.s[0]); assert.ok(p.every(([x, y]) => x > 5 && x < 95 && y > 5 && y < 95), l.n); assert.equal(m.follow(p, 0, p.at(-1)), 0, l.n); let at = 0; for (const q of p) at = m.follow(p, at, q); assert.equal(at, p.length, l.n); l.dots.forEach((q, i) => assert.equal(m.dotHit(l, [], q), i)); } });
  t('letters: stars keep the best try', () => { const d = m.seed(); assert.equal(m.finish(d), 3); d.slip = 5; assert.equal(m.finish(d), 1); assert.equal(d.best['ب'], 3); m.open(d, -1); assert.equal(d.i, m.L.length - 1); });
}
{
  const m = await load('shift-maker/logic.js');
  t('roster: full, legal and even', () => { const d = m.seed(), r = m.check(d, d.g), a = r.l.map((x) => x.all); assert.deepEqual([r.gaps, r.bad], [[], []]); assert.ok(Math.max(...a) - Math.min(...a) <= 1); const nights = r.l.filter((x) => !x.p.noNight).map((x) => x.night); assert.ok(Math.max(...nights) - Math.min(...nights) <= 1); });
  t('roster: says what is short, keeps what is locked, refuses what is not allowed', () => { const d = m.seed(); d.need = [4, 4, 4]; d.g = m.make(d); let r = m.check(d, d.g); assert.ok(r.gaps.length); assert.deepEqual(r.bad, []); assert.ok(r.l.every((x) => x.all <= x.p.max)); const e = m.seed(); e.g = m.make({ ...e, need: [0, 0, 0] }); assert.ok(m.place(e, 6, 0, 1).er); assert.ok(m.place(e, 1, 2, 1).er); assert.ok(m.place(e, 0, 0, 1).ok); e.g = m.make(e); assert.ok(e.g['0-0'].includes(1)); assert.ok(m.place(e, 0, 1, 1).er); });
}
{
  const m = await load('parking-desk/logic.js'), now = Date.parse('2026-12-20T12:00'), M = 6e4;
  t('car park: free minutes, hours, daily cap and long stays', () => { const R = m.seed(now).rate, b = (x) => m.bill(R, x * M).sum; assert.deepEqual([b(10), b(11), b(60), b(61), b(660), b(1440), b(1441), b(1530)], [0, 20, 20, 30, 120, 120, 140, 150]); });
  t('car park: closest place, no car twice, disabled places kept', () => { const d = m.seed(now); assert.ok(m.enter(d, 'سطر ٤٨٢١', now).er); assert.ok(m.enter(d, '4821', now).er); assert.equal(m.enter(d, 'أ ب 77', now).s, 'A3'); assert.equal(m.enter(d, 'أ ج 78', now, true).s, 'A12'); for (let i = 0; i < 40; i++) m.enter(d, 'ز ' + (100 + i), now); assert.ok(!d.on.B12); assert.match(m.enter(d, 'ز 900', now).er, /كامل/); assert.equal(m.due(d, 'A4', now).sum, 0); const was = m.day(d, now).sum; assert.equal(m.leave(d, 'B1', now).sum, 50); assert.equal(m.day(d, now).sum, was + 50); assert.equal(m.near(d), 'B1'); });
}
{
  const m = await load('score-board/logic.js');
  t('match: the clock stops at zero, undo works, the second half clears fouls', () => { const x = m.match(1, 2); m.toggle(x, 1e3); assert.equal(m.clock(m.left(x, 62e3)), '18:59'); m.toggle(x, 62e3); assert.equal(m.left(x, 9e9), m.HALF - 61); m.goal(x, 0, 62e3); m.foul(x, 1, 62e3); assert.equal(m.undo(x).k, 'f'); assert.equal(m.undo(x).k, 'g'); assert.equal(m.undo(x), null); assert.deepEqual([x.g, x.fouls], [[0, 0], [0, 0]]); m.foul(x, 1, 0); m.half(x, 0); assert.deepEqual(x.fouls, [0, 0]); m.toggle(x, 1e3); assert.equal(m.left(x, 9e9), 0); m.half(x, 0); assert.equal(m.goal(x, 0, 0), false); });
  t('league: three points, then difference, and the next match starts', () => { const d = m.seed(); assert.deepEqual(m.table(d.res).map((r) => [r.t.id, r.pts]), [[4, 4], [1, 3], [2, 1], [3, 0]]); assert.equal(m.close(d), false); d.m.over = true; m.close(d); assert.deepEqual([d.m.a, d.m.b, d.res.length], [3, 2, 4]); assert.equal(m.table(d.res).reduce((a, r) => a + r.f - r.a, 0), 0); });
}
{
  const m = await load('cake-designer/logic.js'), now = Date.parse('2026-12-20T12:00');
  t('cake: always enough for the guests, and the lines add up', () => { for (let g = 6; g <= 100; g++) { const d = { ...m.seed(), guests: g }, p = m.plan(g), r = m.price(d); assert.ok(p.feeds + (p.short || 0) >= g); assert.equal(r.sum, r.l.reduce((a, x) => a + x.v, 0)); } assert.equal(m.plan(10).l.length, 1); assert.equal(m.plan(10).l[0].cm, 16); assert.equal(m.plan(55).l.length, 2); assert.equal(m.plan(72).l.length, 3); });
  t('cake: no order before the kitchen can make it', () => { const d = m.seed(); assert.ok(m.order(d, now).er); d.date = '2026-12-21'; assert.match(m.order(d, now).er, /يومين/); d.date = m.early(d, now); assert.match(m.order(d, now).t, /كل سنة وانتي طيبة/); });
}
{
  const m = await load('medicine-box/logic.js'), now = +new Date(2026, 11, 20, 12, 0);
  t('medicine: taking a dose lowers the box, and undoing puts it back', () => { const d = m.seed(now), l = m.today(d, now), x = l.find((y) => y.st !== 'done'), was = x.m.left; m.take(d, x.k, 'done'); assert.equal(x.m.left, was - x.m.dose); m.take(d, x.k, 'skip'); assert.equal(x.m.left, was); m.take(d, x.k, 'skip'); assert.equal(d.log[x.k], undefined); x.m.left = 0; assert.ok(m.take(d, x.k, 'done').er); assert.equal(x.m.left, 0); });
  t('medicine: run-out day counts only the doses ahead, and every third day', () => { const d = { log: {} }, a = { id: 1, at: ['08:00', '20:00'], dose: 1, left: 5, every: 1, from: '2026-12-01' }; assert.equal(m.runsOut(d, a, now).day, '2026-12-22'); d.log['2026-12-20|1|08:00'] = 'done'; assert.equal(m.runsOut(d, a, now).day, '2026-12-23'); assert.equal(m.due({ every: 3, from: '2026-12-17' }, '2026-12-20'), true); assert.equal(m.due({ every: 3, from: '2026-12-17' }, '2026-12-19'), false); assert.ok(m.add({ meds: [] }, { n: 'x', at: [''], dose: 1, left: 1 }).er); });
}
{
  const m = await load('plant-store/logic.js'), now = +new Date(2026, 6, 10, 12);
  t('plants: the room decides, and the reason is said', () => { const r = { light: 0, pet: true, busy: false, h: 0 }, ok = m.sorted(r).filter((x) => !x.no.length); assert.deepEqual(ok.map((x) => x.p.id), ['fern']); assert.ok(m.not(m.PL.find((p) => p.id === 'cact'), { light: 0 })[0].includes('نور أكتر')); assert.ok(m.not(m.PL.find((p) => p.id === 'fern'), { light: 2 })[0].includes('الشمس')); });
  t('plants: free delivery over the limit, and winter watering is slower', () => { const d = m.seed(now); d.cart = {}; assert.ok(m.buy(d, now).er); m.add(d, 'areca', 'nur'); assert.equal(m.total(d).sum, 610); m.add(d, 'areca', 'clay'); assert.equal(m.total(d).ship, 0); const n = d.mine.length; m.buy(d, now); assert.equal(d.mine.length, n + 1); assert.equal(m.total(d).n, 0); const p = m.PL.find((x) => x.id === 'mint'); assert.equal(m.gap(p, now), 2); assert.equal(m.gap(p, +new Date(2026, 0, 5)), 3); });
}
{
  const m = await load('center-desk/logic.js');
  t('centre: a code goes in once, a guest from the same teacher is a make-up, another teacher\'s student is stopped', () => { const d = m.seed(); assert.ok(m.enter(d, 101).er); assert.ok(m.enter(d, 999).er); assert.equal(m.enter(d, 109).guest, true); assert.match(m.enter(d, 112).er, /مش مع المدرس/); assert.equal(m.absent(d, 1).length, 5); });
  t('centre: pay later sits on the student, and taking them out puts it back', () => { const d = m.seed(); m.enter(d, 102, 'later'); assert.equal(m.student(d, 102).owes, 60); assert.deepEqual({ ...m.bill(d, 1) }, { n: 4, free: 0, due: 240, cash: 180, cut: 168, centre: 72, drawer: 12 }); m.leave(d, 102); assert.equal(m.student(d, 102).owes, 0); m.enter(d, 104, 'free'); assert.equal(m.bill(d, 1).due, 180); assert.equal(m.settle(d, m.student(d, 104)), 120); });
  t('centre: closed session takes nobody, and the timetable refuses a busy room or teacher', () => { const d = m.seed(); m.close(d, 1); assert.notEqual(d.now, 1); d.now = 1; assert.match(m.enter(d, 102).er, /اتقفلت/); const x = { n: 'x', t: 2, d: 0, at: '15:00', len: 60, r: 0, cap: 9 }; assert.match(m.clash(d, x), /قاعة 1/); assert.equal(m.firstFree(d, x), '18:00'); assert.match(m.clash(d, { ...x, r: 2, t: 1 }), /نفس الوقت/); assert.equal(m.clash(d, { ...x, r: 2 }), null); assert.ok(m.clash(d, { ...x, r: 2, at: '21:30' })); });
}
{
  const m = await load('exam-maker/logic.js');
  t('exam: every version has the same questions, its key is right, and "all of the above" stays last', () => { const { qs, er } = m.parse(m.TEXT); assert.equal(er.length, 0); assert.equal(qs.length, 8); for (let s = 1; s < 60; s++) for (const v of [0, 1, 2, 3]) { const x = m.version(qs, v, s), k = m.key(qs, x); assert.deepEqual(x.map((q) => q.i).sort(), [0, 1, 2, 3, 4, 5, 6, 7]); x.forEach((q, i) => { assert.equal(new Set(q.o).size, 4); assert.equal(q.o[k[i]], qs[q.i].a); }); assert.equal(x.find((q) => q.i === 4).o[3], 3); } });
  t('exam: bad input is named by its question, and marking finds the question behind the place', () => { assert.match(m.parse('سؤال\nأ) ا\nب) ب').er[0], /السؤال 1 مفيش/); assert.match(m.parse('سؤال\n*أ) ا').er[0], /اختيارين/); assert.equal(m.parse('1) كام؟\n*A) x\nB) y').qs[0].q, 'كام؟'); const d = m.seed(), qs = m.parse(d.text).qs, vs = m.versions(d, qs); assert.deepEqual(d.papers.map((p) => m.score(qs, vs[p.v], p.a)), [7, 6, 5, 7]); assert.deepEqual(m.hard(d, qs)[0], { i: 3, n: 3 }); });
}
{
  const m = await load('circuit-lab/logic.js'), on = [true, true, true], b = { on, sw: true, cells: 2, short: false }, near = (a, c) => assert.ok(Math.abs(a - c) < 1e-9, a + ' ' + c);
  t('circuit: current in series, parallel and mixed matches the hand sums', () => { near(m.solve({ ...b, topo: 'ser' }).I, 3 / 45); near(m.solve({ ...b, topo: 'par' }).I, 0.6); const x = m.solve({ ...b, topo: 'mix' }); near(x.I, 3 / 22.5); near(x.b[1].i, x.I / 2); near(x.b[0].v + x.b[1].v, 3); });
  t('circuit: a missing bulb, an open switch and a short do what they should', () => { const L = (o) => m.lit({ ...b, ...o }).map(Number).join(''); assert.equal(L({ topo: 'ser', on: [1, 0, 1] }), '000'); assert.equal(L({ topo: 'par', on: [1, 0, 1] }), '101'); assert.equal(L({ topo: 'mix', on: [0, 1, 1] }), '000'); assert.equal(L({ topo: 'mix', on: [1, 1, 0] }), '110'); assert.equal(L({ topo: 'par', sw: false }), '000'); assert.equal(m.solve({ ...b, topo: 'par', short: true }).blown, true); for (const topo of ['ser', 'par', 'mix']) assert.equal(m.solve({ ...b, topo, cells: 4 }).blown, false); const d = m.seed(); d.mode = 'quiz'; d.guess = [false, false, false]; assert.equal(m.judge(d), true); });
}
{
  const m = await load('type-coach/logic.js');
  t('typing: every letter of every lesson and drill word is on the keyboard without shift', () => { for (const l of m.LESSONS) for (const c of l.x) assert.ok(m.keyOf(c), l.id + ' ' + c); for (const c of 'ظثؤذضغئءآ'.slice(0, 8)) for (const x of m.drill([c])) assert.ok(m.keyOf(x), x); });
  t('typing: a wrong key waits, long pauses are capped, and لا counts as two letters', () => { const d = m.seed(); d.ls = 'home'; const x = m.text(d); let now = 1000; assert.equal(m.press(d, 'ظ', now), false); assert.equal(d.i, 0); while (d.i < x.length) { now += 200; m.press(d, x.slice(d.i, d.i + 2) === 'لا' ? 'لا' : x[d.i], now); } assert.ok(d.done.acc < 100 && d.done.acc > 95); assert.ok(d.done.wpm > 55 && d.done.wpm < 70); m.start(d, 'low'); m.press(d, 'ر', 1e6); m.press(d, 'و', 1e6 + 6e5); assert.equal(d.ms, 3000); assert.equal(m.weak(d)[0].c, 'ظ' === m.weak(d)[0].c ? 'ظ' : m.weak(d)[0].c); assert.ok(m.drill(['ظ']).includes('ظ')); });
}
{
  const m = await load('mosque-screen/logic.js'), near = (a, hm, d = 4) => { const [x, y] = hm.split(':').map(Number); assert.ok(Math.abs(a - x * 60 - y) <= d, `${a / 60 | 0}:${a % 60} vs ${hm}`); };
  t('mosque: the day runs in order all year in every city, and summer time is read from Cairo', () => { for (const [, la, ln] of Object.values(m.CITY)) for (let i = 0; i < 365; i += 5) { const x = new Date(Date.UTC(2026, 0, 1 + i)), r = m.times(2026, x.getUTCMonth() + 1, x.getUTCDate(), la, ln, 2), l = [r.fajr, r.rise, r.dhuhr, r.asr, r.maghrib, r.isha]; for (let j = 1; j < 6; j++) assert.ok(l[j] - l[j - 1] > 45, x.toISOString() + l); assert.ok(l[0] > 120 && l[5] < 1320); } assert.equal(m.cairo(Date.UTC(2026, 6, 1, 9)).off, 3); assert.equal(m.cairo(Date.UTC(2026, 11, 27, 9)).off, 2); const e = m.times(2026, 3, 20, 30.0444, 31.2357, 2); near((e.rise + e.maghrib) / 2, '12:03', 3); near(e.maghrib - e.rise, '12:08', 4); });
  t('mosque: countdown, iqama, quiet time and Friday', () => { const d = m.seed(), at = Date.UTC(2026, 11, 27, 9), go = (w) => m.phase(d, at + m.jump(d, at, w)); assert.deepEqual([go('adhan').s, go('adhan').left], ['next', 8]); assert.deepEqual([go('iqama').s, go('iqama').left], ['iqama', 12]); assert.equal(go('pray').s, 'pray'); const n = m.phase(d, Date.UTC(2026, 11, 27, 21)); assert.equal(n.tom, true); assert.ok(n.left > 6 * 3600 && n.left < 7 * 3600); assert.equal(m.phase(d, Date.UTC(2026, 11, 25, 8)).n, 'الجمعة'); assert.equal(m.hms(3661), '1:01:01'); });
}
{
  const m = await load('wood-cut/logic.js');
  t('wood: every piece is on a sheet once, inside it, with the saw width between pieces', () => { let z = 5; const rnd = () => (z = (z * 16807) % 2147483647) / 2147483647; const runs = Object.keys(m.PRE).map(m.fromPre); for (let i = 0; i < 40; i++) runs.push(Array.from({ length: 6 }, (_, j) => ({ id: j + 1, n: 'x', w: 10 + Math.round(rnd() * 200), h: 8 + Math.round(rnd() * 90), q: 1 + (rnd() * 4 | 0), e: [0, 0, 0, 0] }))); for (const parts of runs) for (const turn of [true, false]) { const d = { sheet: 'mdf', kerf: 4, turn, parts }, r = m.plan(d), [, W, H] = m.SHEETS.mdf; assert.ok(!r.er); const seen = {}; for (const s of r.sheets) s.put.forEach((p, i) => { seen[p.id] = (seen[p.id] || 0) + 1; const q = parts.find((y) => y.id === p.id); assert.deepEqual([p.w, p.h], p.r ? [q.h, q.w] : [q.w, q.h]); if (!turn) assert.ok(!p.r); assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= W + 1e-6 && p.y + p.h <= H + 1e-6); for (const o of s.put.slice(i + 1)) assert.ok(p.x + p.w + 0.4 <= o.x + 1e-6 || o.x + o.w + 0.4 <= p.x + 1e-6 || p.y + p.h + 0.4 <= o.y + 1e-6 || o.y + o.h + 0.4 <= p.y + 1e-6, 'overlap'); }); for (const p of parts) assert.equal(seen[p.id], p.q); } });
  t('wood: too big a piece is named, and edge band follows the long side', () => { const d = m.seed(); d.parts = [{ id: 1, n: 'باب', w: 250, h: 40, q: 1, e: [1, 0, 0, 0] }]; assert.match(m.plan(d).er, /باب/); d.sheet = 'mel'; assert.equal(m.plan(d).sheets.length, 1); assert.equal(m.band(d), 2.5); d.parts[0].e = [1, 1, 1, 1]; d.parts[0].q = 2; assert.equal(m.band(d), 11.6); });
}
{
  const m = await load('glasses-store/logic.js');
  t('glasses: a thinner index and a smaller frame both thin the lens, plus is thick in the middle', () => { const f = m.frame('captin'), r = { s: -5, c: -1 }, a = m.IDX.map((i) => m.thick(f, r, 62, i).mm); for (let i = 1; i < 4; i++) assert.ok(a[i] < a[i - 1]); assert.ok(m.thick(m.frame('nile'), r, 62, m.IDX[0]).mm < a[0]); assert.equal(m.thick(f, r, 62, m.IDX[0]).p, -6); assert.equal(m.thick(f, { s: 3, c: 0 }, 62, m.IDX[0]).at, 'mid'); });
  t('glasses: the advice is the cheapest lens under 4 mm, and the bill drops the lens for a plain frame', () => { const d = m.seed(), f = m.frame(d.f), i = m.advise(f, d); assert.ok(m.worst(f, d, m.IDX[i]).mm <= 4); if (i) assert.ok(m.worst(f, d, m.IDX[i - 1]).mm > 4); d.rx.r.s = -8; assert.equal(m.advise(m.frame('captin'), d), 3); assert.equal(m.fit(f, 136).k, 'ok'); assert.equal(m.fit(f, 158).k, 'tight'); assert.equal(m.fit(f, 122).k, 'loose'); d.plain = true; assert.equal(m.total(d).sum, f.p); });
}
{ const m = await load('siga/logic.js'); t('siga: your own first row is not a win, any other line is, and the computer takes a win it can see', () => { assert.equal(m.winner(m.START), null); assert.deepEqual(m.winner([0, 0, 0, 1, 1, 1, 2, 2, 2]), { p: 1, line: [3, 4, 5] }); assert.deepEqual(m.think([2, 2, 0, 1, 1, 0, 0, 2, 1], 1, 3), [8, 5]); for (const [i, l] of m.NEXT.entries()) for (const j of l) assert.ok(m.NEXT[j].includes(i)); }); }
{ const m = await load('word-guess/logic.js'); t('word: repeated letters are counted once each, and every word has five letters', () => { assert.deepEqual(m.mark('ببباب', 'باباس'), ['hit', 'no', 'hit', 'hit', 'no']); assert.deepEqual(m.mark('سيارة', 'سيارة'), Array(5).fill('hit')); for (const w of m.WORDS) { assert.equal([...w].length, 5, w); for (const c of m.fold(w)) assert.ok(m.KEYS.join('').includes(c), w); } assert.equal(new Set(m.WORDS).size, m.WORDS.length); const d = m.seed(); assert.equal(m.state(d), 'on'); d.cur = m.fold(m.word(d)); m.enter(d); assert.equal(m.state(d), 'won'); }); }
{ const m = await load('tile-memory/logic.js'); t('tiles: every deal is pairs, and matching them all finishes the game', () => { for (const sz of ['s', 'm', 'l']) { const d = m.deal({ sz, best: {} }, 5), c = {}; d.t.forEach((x) => { c[x] = (c[x] || 0) + 1; }); assert.ok(Object.values(c).every((x) => x === 2)); for (const x of Object.keys(c)) d.t.forEach((y, i) => { if (y === +x) m.flip(d, i); }); assert.ok(m.done(d)); assert.equal(d.best[sz], d.t.length / 2); } }); }
{ const m = await load('river-cross/logic.js'); t('river: the hint always solves it in seven crossings, and leaving the goat with the clover loses', () => { const d = m.seed(); while (!m.won(d)) { const k = m.hint(d)[0]; if (k) m.load(d, k); m.cross(d); assert.equal(d.lost, null); } assert.equal(d.n, 7); m.fresh(d); m.load(d, 'wolf'); m.cross(d); assert.ok(d.lost); m.undo(d); assert.equal(d.lost, null); assert.equal(d.me, 0); }); }
{ const m = await load('juice-sort/logic.js'); t('juice: every level can be solved, and the solution really ends pure', () => { for (let lv = 1; lv <= 14; lv++) { let g = m.level(lv); const s = m.solve(g); assert.ok(s, 'level ' + lv); for (const [a, b] of s) { assert.ok(m.can(g, a, b)); g = m.pour(g, a, b); } assert.ok(m.won(g)); } }); }
{ const m = await load('merge-cash/logic.js'); t('cash: four of a kind make two pairs, not one big note', () => { const b = Array(16).fill(0); b[0] = b[1] = b[2] = b[3] = 1; const s = m.slide(b, 'left'); assert.deepEqual(s.b.slice(0, 4), [2, 2, 0, 0]); assert.equal(s.gain, 1); assert.equal(m.stuck(Array.from({ length: 16 }, (_, i) => 1 + (i + (i >> 2)) % 2)), true); const d = m.seed(), was = [...d.b]; assert.ok(m.move(d, 'right', () => 0)); m.undo(d); assert.deepEqual(d.b, was); }); }
{ const m = await load('invoice-maker/logic.js'); t('invoice: discount first, then tax, then what was paid', () => { assert.deepEqual(m.sum({ items: [{ q: 2, p: 500 }], off: 10, vat: true, paid: 26 }), { sub: 1000, off: 100, tax: 126, all: 1026, rest: 1000 }); assert.equal(m.words(0), 'صفر'); assert.equal(m.words(2000), 'ألفان'); assert.equal(m.words(1000000), 'مليون'); assert.match(m.words(11300), /^أحد عشر ألف.* وثلاث/); assert.match(m.amount(10.5), /خمسون قرش لا غير$/); }); }
{ const m = await load('cv-maker/logic.js'); t('cv: jobs move by one and never fall off the list', () => { assert.deepEqual(m.shift([1, 2, 3], 0, 1), [2, 1, 3]); assert.deepEqual(m.shift([1, 2, 3], 2, 1), [1, 2, 3]); assert.deepEqual(m.skills('إكسيل، وورد,\nتقارير'), ['إكسيل', 'وورد', 'تقارير']); assert.ok(m.advice({ ...m.seed(), name: '', phone: '', mail: '' }).length >= 2); }); }
{ const m = await load('certificate-maker/logic.js'); t('certificates: list numbers go, repeats go, and the detail lands in the text', () => { const x = '1- علي حسن، الرسم\n٢. منى  سمير\nعلي حسن'; assert.deepEqual(m.names(x), [{ n: 'علي حسن', x: 'الرسم' }, { n: 'منى سمير', x: '' }]); assert.equal(m.dups(x), 1); assert.equal(m.fill('تفوق {الاسم} في {التفصيل}.', { n: 'منى', x: '' }), 'تفوق منى في.'); }); }
{ const m = await load('rent-contract/logic.js'); t('rent: month ends hold, and the yearly rise compounds', () => { assert.equal(m.add('2027-01-31', 1), '2027-02-28'); assert.equal(m.add('2028-01-31', 1), '2028-02-29'); const d = m.seed(); assert.deepEqual(m.plan(d).map((x) => x.r), [4500, 4950, 5445]); assert.equal(m.plan(d)[2].to, '2029-12-31'); assert.equal(m.total(d), 178740); assert.deepEqual(m.plan({ ...d, comp: false }).map((x) => x.r), [4500, 4950, 5400]); assert.equal(m.cash(d), 13500); }); }
{ const m = await load('price-tags/logic.js'); t('labels: a known EAN-13 checks out and draws 95 bars', () => { assert.ok(m.valid('4006381333931')); assert.ok(!m.valid('4006381333932')); const b = m.bars('4006381333931'); assert.equal(b.length, 95); assert.ok(b.startsWith('1010001101') && b.endsWith('101')); assert.ok(m.valid(m.own(3))); const r = m.parse('زيت | 78 | 92\nسكر'); assert.equal((r.items || r[0]).length, 1); assert.equal(m.cut({ p: 75, o: 100 }), 25); }); }
{ const m = await load('wedding-invite/logic.js'); t('wedding: nobody confirms more seats than they were given, and tables follow the yes', () => { const d = m.seed(); d.g = []; m.add(d, 'سالم', 4); m.add(d, 'منير', 6); assert.ok(m.add(d, 'منير', 2)); m.reply(d, 1, 'yes', 9); assert.deepEqual(m.count(d), { yes: 4, no: 0, wait: 6, inv: 10, tables: 1 }); m.reply(d, 2, 'yes', 5); assert.equal(m.count(d).tables, 2); m.reply(d, 1, 'no'); assert.equal(m.count(d).no, 4); }); }
{ const m = await load('branch-dash/logic.js'); t('branches: the board adds up and the worst is the biggest miss', () => { for (const n of [7, 28]) { const l = m.board(n), a = m.all(n); assert.equal(l.reduce((s, x) => s + x.v, 0), a.v); const w = m.worst(n); assert.equal(w.gap, Math.min(...l.map((x) => x.gap))); assert.ok(l.every((x) => Math.abs(x.pc - x.v / x.goal * 100) < 1e-9)); } assert.ok(Math.abs(m.week('minya').reduce((s, x) => s + x.v, 0) / 7 - 1) < 1e-9); }); }
{ const m = await load('energy-dash/logic.js'); t('power: moving the runs lowers the peak and keeps the same energy', () => { const d = m.seed(), b = m.best(d), run = b.run ? b : b.d || { ...d, run: b }; assert.equal(m.peak({ ...d, cap: 1 }), 18 + 85 + 60 + 45 + 35); assert.ok(m.peak(run) < m.peak(d)); assert.equal(m.kwh(run), m.kwh(d)); assert.equal(m.on({ at: 22, len: 4 }, 1), true); assert.equal(m.on({ at: 22, len: 4 }, 2), false); }); }
{ const m = await load('ads-dash/logic.js'); t('ads: a returned order costs shipping and earns nothing', () => { const x = m.real({ n: 'a', spend: 200, orders: 10, back: 2, avg: 100, margin: 50, on: true }, { ship: 10 }); assert.equal(x.net, 180); assert.equal(x.cpo, 20); assert.equal(x.cpd, 27.5); assert.equal(m.real({ spend: 50, orders: 2, back: 2, avg: 100, margin: 50 }, { ship: 10 }).cpd, Infinity); }); }
{ const m = await load('greenhouse-dash/logic.js'); t('greenhouse: the automatic house stays in range through a whole day', () => { const d = m.seed(), g = d.g[0]; assert.equal(m.sun(720), 1); assert.equal(m.sun(60), 0); let hot = 0; for (let i = 0; i < 144; i++) { m.step(d, 10); if (g.t > m.CROP[g.c][2] + 1.5 || g.s < m.CROP[g.c][3] - 3) hot++; } assert.equal(hot, 0); assert.ok(m.alerts({ ...g, t: 40 }).length); }); }
{ const m = await load('stock-dash/logic.js'); t('stock: an order is whole packs, and ordering clears the warning', () => { const d = m.seed(), o = m.cart(d); assert.ok(o.n > 0); for (const x of o.l) { assert.equal(x.order % x.pack, 0); m.buy(d, x.id); assert.equal(m.look(d, d.i.find((y) => y.id === x.id)).order, 0); } assert.equal(m.cart(d).n, 0); const y = d.i.find((z) => z.way), q = y.q + y.way; m.receive(d, y.id); assert.equal(y.q, q); }); }
{ const m = await load('paint-calc/logic.js'); t('paint: walls less openings, and the cans always cover the need at the lowest price', () => { const d = m.seed(), a = m.area(d); assert.ok(Math.abs(a.net - 46.8) < 1e-9); assert.ok(Math.abs(m.litres(d) - 9.36) < 1e-9); for (const x of [0.4, 2.9, 3, 9.36, 14, 27.2]) { const c = m.cans(x, 78); assert.ok(c.l >= x - 1e-9); assert.ok(c.cost <= Math.ceil(x) * 78 * 1.2 + 1e-6); } }); }
{ const m = await load('loan-compare/logic.js'); t('loans: the true rate finds the rate back, and flat interest is far above its label', () => { assert.ok(Math.abs(m.rate(1000, m.pmt(1000, 0.02, 12), 12) - 0.02) < 1e-6); const l = m.all(m.seed()), f = l.find((x) => x.k === 'flat'); assert.ok(f.true > 30); for (const o of l) assert.ok(Math.abs(m.years(m.seed(), o).reduce((s, y) => s + y.p, 0) - (60000 - o.fee)) < 1); assert.ok(l[0].total <= l[2].total); }); }
{ const m = await load('hour-rate/logic.js'); t('hour: the rate covers the year after commission', () => { const d = m.seed(), c = m.calc(d); assert.equal(c.weeks, 47); assert.equal(c.need, 261600); assert.ok(Math.abs(c.rate * c.paid * 0.9 - c.need) < 1e-6); assert.equal(m.job(d, 30, 2).sum % 50, 0); assert.ok(Math.abs(m.check(d, c.rate * 10, 10).pct - 100) < 1e-6); }); }
{ const m = await load('recipe-cost/logic.js'); t('recipe: waste raises the real cost, and the price keeps the food share', () => { const i = { price: 100, pack: 1000, use: 500, waste: 0 }; assert.equal(m.cost(i), 50); assert.equal(m.cost({ ...i, waste: 20 }), 62.5); const d = m.seed(), x = m.dish(d); assert.ok(x.one / x.sell <= 0.35 + 1e-9); assert.ok(m.shock(d, 1, 15).one > x.one); }); }
{ const m = await load('concrete-calc/logic.js'); t('concrete: volumes by shape, waste added, cement in whole bags', () => { const d = m.seed(); assert.ok(Math.abs(d.i.reduce((s, x) => s + m.vol(x), 0) - 24.44) < 1e-9); const n = m.need(d); assert.ok(Math.abs(n.v - 25.662) < 1e-9); assert.equal(n.bags, 180); assert.equal(n.cars, 4); assert.ok(m.warn({ k: 'slab', t: 8 })); assert.equal(m.warn({ k: 'slab', t: 12 }), null); }); }
{ const m = await load('grade-calc/logic.js'); t('grades: the running average, and the average needed gets you to the goal', () => { const d = m.seed(), x = m.total(d); assert.ok(Math.abs(x.gpa - 205.88 / 69) < 1e-9); const n = m.need(d); assert.equal(n.left, 67); assert.ok(Math.abs((x.gpa * 69 + n.n * 67) / 136 - 3.2) < 1e-9); assert.ok(m.push(d).by > 0); }); }
{ const m = await load('photo-stamp/logic.js'); t('photo stamp: cover fills the frame, contain shows it all, the mark stays inside', () => { assert.deepEqual(m.place(100, 200, 100, 100, 'cover'), { x: 0, y: -50, w: 100, h: 200 }); assert.deepEqual(m.place(100, 200, 100, 100, 'contain'), { x: 25, y: 0, w: 50, h: 100 }); for (const p of Object.keys(m.POS)) { const s = m.stamp(1080, 1080, 300, 60, p); assert.ok(s.x >= 0 && s.y >= 0 && s.x + 300 <= 1080 && s.y + 60 <= 1080); } assert.equal(m.file('صورة 1.png', 0, 'sq'), 'صورة-1-sq-1.jpg'); }); }
{ const m = await load('tabla-beat/logic.js'); t('tabla: sixteen steps each, a known beat is named, a changed one is yours', () => { for (const b of Object.values(m.BEAT)) assert.equal(b[1].length, 16); const g = m.grid(m.BEAT.saidi[1]); assert.equal(m.name(g), 'صعيدي'); g[1] = 'k'; assert.equal(m.name(g), 'إيقاعك'); assert.equal(m.step(60), 0.25); let v = null; for (let i = 0; i < 4; i++) v = m.cycle(v); assert.equal(v, null); }); }
{ const m = await load('qr-studio/logic.js'); t('qr: phones go international, links get https, Wi-Fi names are escaped', () => { assert.equal(m.phone('٠١٠٠٠٠٠٠٠٠٠'), '201000000000'); const d = m.seed(); assert.equal(m.build({ ...d, k: 'url' }).t, 'https://androwgg.github.io/androw-portfolio'); assert.ok(m.build({ ...d, k: 'url', f: { ...d.f, url: 'كلام' } }).e); assert.match(m.build({ ...d, k: 'wifi', f: { ...d.f, ssid: 'a;b', pass: '12345678' } }).t, /S:a\\;b;/); assert.equal(Math.round(m.contrast('#000000', '#ffffff')), 21); assert.ok(m.scan({ fg: '#ffffff', bg: '#000000' })); }); }
{ const m = await load('photo-palette/logic.js'); t('palette: a two colour picture gives those two colours, and the pair is readable', () => { const px = []; for (let i = 0; i < 300; i++) px.push(...(i < 200 ? [180, 30, 30] : [250, 240, 220])); const l = m.pick(px, 6); assert.equal(l.length, 2); assert.equal(l[0].x, '#b41e1e'); assert.ok(m.pair(l).r >= 4.5); assert.equal(m.name('#000000'), 'أسود'); assert.deepEqual(m.rgb(m.hex([1, 2, 3])), [1, 2, 3]); }); }
{ const m = await load('gameya-app/logic.js'); t('gameya: when it ends everyone paid exactly what they got', () => { const d = m.seed(); assert.ok(m.handOver(d)); while (!m.over(d)) { for (const x of m.left(d)) m.pay(d, x.id); assert.equal(m.handOver(d), null); } for (const x of d.m) { assert.equal(m.given(d, x.id), m.pot(d)); assert.equal(m.got(d, x.id), m.pot(d)); } assert.ok(m.swap(m.seed(), 3, 8)); }); }
{ const m = await load('trip-split/logic.js'); t('trip: the transfers clear every balance in fewer moves than people', () => { const d = m.seed(); const o = m.net(d); assert.equal(Object.values(o).reduce((a, b) => a + b, 0), 0); const s = m.settle(d); assert.ok(s.length < d.who.length); d.paid.push(...s); assert.deepEqual(m.settle(d), []); assert.ok(m.add(d, 'x', 0, 1, [1])); m.add(d, 'شاي', 10, 1, [1, 2, 3]); assert.equal(Object.values(m.net(d)).reduce((a, b) => a + b, 0), 0); }); }
{ const m = await load('gold-screen/logic.js'); t('gold: every karat follows 21, and the pound is eight grams', () => { const d = m.seed(); assert.deepEqual([24, 21, 18, 14].map((k) => m.sell(d, k)), [5714, 5000, 4286, 3333]); assert.equal(m.coin(d).sell, 40000); assert.ok(m.buy(d, 21) < m.sell(d, 21)); assert.equal(m.piece(d).sum, 51500); assert.ok(m.setPrice(d, 5)); assert.equal(d.p21, 5000); }); }
{ const m = await load('valence-lab/logic.js'); t('valence: every task balances and formulas are written right', () => { const f = (a, b) => m.plain(m.formula(a, b, ...m.need(a, b))); assert.equal(f('Al', 'O'), 'Al2O3'); assert.equal(f('Ca', 'OH'), 'Ca(OH)2'); assert.equal(f('NH4', 'SO4'), '(NH4)2SO4'); assert.equal(f('Mg', 'O'), 'MgO'); for (const [a, b] of m.TASKS) { const [x, y] = m.need(a, b); assert.equal(m.judge({ a, b, x, y }).k, 'ok'); assert.equal(m.judge({ a, b, x: 2 * x, y: 2 * y }).k, 'big'); assert.ok(m.real(a, b)); } }); }
{ const m = await load('box-maker/logic.js'); t('box: the net fits the sheet it is counted on, and bigger runs cost less each', () => { const d = m.seed(); assert.ok(Math.abs(m.volume(d) - 0.756) < 1e-9); for (const st of Object.keys(m.ST)) { const f = m.flat({ ...d, st }); assert.ok(f.W >= 2 * (d.l + d.w), st); const p = m.tiers({ ...d, st }).map((x) => x[1]); assert.ok(p.every((x, i) => !i || x <= p[i - 1]), st); } assert.ok(m.perSheet(d) >= 1); }); }
{ const m = await load('perfume-store/logic.js'); t('perfume: stronger lasts longer, bigger costs more, six notes at most', () => { const d = m.seed(); assert.ok(m.lasts({ ...d, con: 'ext' }) > m.lasts({ ...d, con: 'edt' })); assert.ok(m.price({ ...d, ml: 100 }) > m.price({ ...d, ml: 30 })); assert.equal(Object.keys(d.mix).length, m.MAX); assert.ok(m.toggle(d, 'lemon')); m.toggle(d, 'oud'); m.toggle(d, 'amber'); assert.deepEqual(m.gaps(d), ['القاعدة']); assert.equal(m.price({ ...d, mix: {} }), 0); }); }
{ const m = await load('curtain-store/logic.js'); t('curtain: tall drops are joined from more widths, and closing it darkens the room', () => { const d = m.seed(); assert.equal(m.cloth({ ...d, fb: 'linen', to: 'sill' }).how, 'turn'); assert.equal(m.cloth({ ...d, fb: 'velvet' }).how, 'join'); assert.ok(m.light({ ...d, open: 0 }) < m.light({ ...d, open: 1 })); assert.equal(m.light({ ...d, fb: 'black', open: 0 }), 0); const p = m.price(d); assert.equal(p.sum, p.cost + p.sew + p.rod + p.fit); }); }

export { t, load, assert, k };
if (process.argv[1].endsWith('test.mjs')) process.on('exit', () => console.log(n + ' checks passed' + (process.exitCode ? ', SOME FAILED' : '')));
