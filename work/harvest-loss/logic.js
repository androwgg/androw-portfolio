// A crop walks through stages; each one loses a share of what reaches it. A fix only pays if what it saves beats its cost.
export const ST = { pick: ['القطف', .08], heap: ['التكويم في الشمس', .07], pack: ['التعبية', .09], road: ['الطريق', .1], shop: ['العرض في السوق', .11] };
/** fix: stage, share of that stage's loss it removes, cost per ton */
export const FIX = { dawn: ['اقطف الفجر وبالعنق', 'pick', .5, 60], shade: ['ضلّة خيش ومية', 'heap', .7, 45], crate: ['برانيك بلاستيك بدل العدايات', 'pack', .65, 180], cover: ['غطا فاتح ونقل بالليل', 'road', .4, 90], sort: ['فرز وبيع المخبّط صلصة', 'shop', .45, 110] };
export const seed = () => ({ v: 1, ton: 20, price: 7000, loss: Object.fromEntries(Object.entries(ST).map(([k, v]) => [k, Math.round(v[1] * 100)])), on: [], cost: Object.fromEntries(Object.entries(FIX).map(([k, v]) => [k, v[3]])) });
export function walk(d, on = d.on) { let t = d.ton; const S = Object.keys(ST).map((k) => { const r = on.reduce((a, f) => FIX[f][1] === k ? a * (1 - FIX[f][2]) : a, d.loss[k] / 100), lost = t * r; const o = { k, inn: t, lost, r, out: t - lost }; t -= lost; return o; }); return { S, out: t, lost: d.ton - t, rate: 1 - t / d.ton, money: (d.ton - t) * d.price }; }
/** What one fix adds on its own, on top of the ones already chosen. */
export function gain(d, f) { const on = d.on.filter((x) => x !== f), a = walk(d, on).out, b = walk(d, [...on, f]).out, cost = d.cost[f] * d.ton; return { kg: (b - a) * 1000, money: (b - a) * d.price, cost, net: (b - a) * d.price - cost }; }
export const net = (d) => { const w = walk(d, []), v = walk(d); return (v.out - w.out) * d.price - d.on.reduce((a, f) => a + d.cost[f] * d.ton, 0); };
