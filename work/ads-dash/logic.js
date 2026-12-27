// Real cost per delivered order, not per message. No DOM here.
export const C0 = [['ريلز القميص الكتان', 9200, 118, 24, 640, 38], ['استوري خصم الجمعة', 6400, 96, 41, 520, 30], ['إعلان الجروبات', 3100, 22, 3, 700, 40], ['كاروسيل البناطيل', 7800, 61, 15, 580, 34], ['إعادة استهداف', 2400, 57, 6, 690, 38]].map(([n, spend, orders, back, avg, margin], i) => ({ id: i + 1, n, spend, orders, back, avg, margin, on: true }));
/** A returned order still costs its ad and the courier both ways. */
export function real(c, d) { const good = c.orders - c.back, gross = good * c.avg * c.margin / 100, ship = c.back * d.ship, net = gross - ship - c.spend; return { ...c, good, cpo: c.orders ? c.spend / c.orders : 0, cpd: good > 0 ? (c.spend + ship) / good : Infinity, net, room: c.avg * c.margin / 100, rate: c.orders ? c.back / c.orders * 100 : 0 }; }
export const list = (d) => d.c.map((c) => real(c, d)).sort((a, b) => b.net - a.net);
export const total = (d) => { const l = list(d).filter((x) => x.on), s = (k) => l.reduce((a, x) => a + x[k], 0); return { spend: s('spend'), net: s('net'), good: s('good'), back: s('back') }; };
/** What the same money would bring if the losing campaigns were stopped and it went to the best one, at a discount for wear. */
export function move(d) { const l = list(d).filter((x) => x.on), bad = l.filter((x) => x.net < 0), top = l[0]; if (!bad.length || !top || top.net <= 0) return null; const cash = bad.reduce((a, x) => a + x.spend, 0), stop = -bad.reduce((a, x) => a + x.net, 0), extra = cash * (top.net / top.spend) * 0.6; return { bad, top, cash, stop, extra, gain: stop + extra }; }
export function verdict(x) { return !x.on ? 'واقف' : x.net < 0 ? x.rate > 30 ? 'المرتجع بياكله' : 'بيخسر' : x.cpd > x.room * 0.8 ? 'على الحافة' : 'كسبان'; }
export const seed = () => ({ v: 1, ship: 65, c: structuredClone(C0), sel: 1 });
