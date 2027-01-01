// A tree of devices that check in. When a parent dies its children go quiet too, so there is one alert with the real cause.
export const T = { gw: ['راوتر الإنترنت', null], sw1: ['سويتش الدور الأرضي', 'gw'], ap: ['واي فاي الصالة', 'gw'], pos: ['الكاشير', 'sw1'], prn: ['طابعة المطبخ', 'sw1'], cam1: ['كاميرا الباب', 'sw1'], cam2: ['كاميرا المخزن', 'sw1'], tab: ['تابلت الطلبات', 'ap'], tv: ['شاشة المنيو', 'ap'], frz: ['حساس الفريزر', 'ap'] };
export const IDS = Object.keys(T), kids = (k) => IDS.filter((x) => T[x][1] === k);
export const seed = () => ({ v: 1, dead: ['sw1'], skip: 45, silent: [] });
export const up = (d, k) => !d.dead.includes(k) && (!T[k][1] || up(d, T[k][1]));
/** The topmost broken thing above a silent device. */
export const cause = (d, k) => { let c = null; for (let x = k; x; x = T[x][1]) if (d.dead.includes(x)) c = x; return c; };
export function alerts(d) { const G = new Map(); for (const k of IDS) { if (up(d, k)) continue; const c = cause(d, k); (G.get(c) || G.set(c, []).get(c)).push(k); } return [...G].map(([c, L]) => ({ c, hit: L.filter((x) => x !== c), also: L.filter((x) => x !== c && d.dead.includes(x)) })); }
export const naive = (d) => IDS.filter((k) => !up(d, k)).length;
export const depth = (k) => T[k][1] ? depth(T[k][1]) + 1 : 0;
export const order = (k = 'gw') => [k, ...kids(k).flatMap(order)];
