// FAO-56 single crop coefficient method: water need = reference evaporation x crop factor, minus what the system wastes.
/** Kc start, middle, end; days of each of the four stages; root depth in metres; how dry the root zone may get (p). Rounded FAO-56 table values. */
export const CROP = { wheat: ['قمح', [.4, 1.15, .4], [20, 30, 65, 40], 1.2, .55], maize: ['درة', [.4, 1.2, .6], [20, 35, 40, 30], 1, .55], tomato: ['طماطم', [.6, 1.15, .8], [30, 40, 45, 30], .8, .4], potato: ['بطاطس', [.5, 1.15, .75], [25, 30, 45, 30], .5, .35], cotton: ['قطن', [.35, 1.18, .6], [30, 50, 60, 55], 1.2, .65], beet: ['بنجر', [.35, 1.2, .7], [25, 35, 60, 40], .9, .55], beans: ['فول', [.5, 1.15, .4], [20, 30, 45, 25], .7, .45] };
/** Rough monthly reference evaporation, mm a day. A weather station's own numbers are always better. */
export const ZONE = { delta: ['الدلتا', [1.9, 2.6, 3.6, 4.8, 5.8, 6.5, 6.3, 5.8, 4.8, 3.6, 2.4, 1.8]], mid: ['مصر الوسطى', [2.3, 3.2, 4.5, 6, 7.2, 7.9, 7.4, 6.9, 6, 4.7, 3, 2.2]], up: ['الصعيد', [3.2, 4.3, 5.9, 7.5, 8.7, 9.4, 9, 8.6, 7.6, 6, 4.1, 3.1]] };
/** Water the soil can hold for the roots, mm per metre of depth. */
export const SOIL = { clay: ['طينية', 170], loam: ['صفرا', 140], sand: ['رملية', 70] };
export const WAY = { flood: ['غمر', .55], spray: ['رش', .75], drip: ['تنقيط', .9] };
export const seed = () => ({ v: 1, crop: 'tomato', zone: 'mid', soil: 'loam', way: 'flood', age: 60, month: 3, fed: 2 });
export const life = (c) => CROP[c][2].reduce((a, b) => a + b);
export function kc(crop, age) { const [, [a, b, c], [d1, d2, d3, d4]] = CROP[crop]; if (age <= d1) return a; if (age <= d1 + d2) return a + (b - a) * (age - d1) / d2; if (age <= d1 + d2 + d3) return b; return b + (c - b) * Math.min(1, (age - d1 - d2 - d3) / d4); }
export const stage = (crop, age) => { let t = 0; const D = CROP[crop][2]; for (let i = 0; i < 4; i++) { t += D[i]; if (age <= t) return i; } return 3; };
export const root = (crop, age) => { const m = CROP[crop][3], D = CROP[crop][2]; return Math.min(m, .2 + (m - .2) * Math.min(1, age / (D[0] + D[1]))); };
export function plan(d) { const k = kc(d.crop, d.age), et = ZONE[d.zone][1][d.month] * k, hold = SOIL[d.soil][1] * root(d.crop, d.age) * CROP[d.crop][4], gap = Math.max(1, Math.floor(hold / et)), net = et * gap, eff = WAY[d.way][1], m3 = net / eff * 4.2; return { k, et, gap, net, perFed: m3, total: m3 * d.fed, week: et * 7 / eff * 4.2 * d.fed, useful: eff }; }
export const save = (d, way) => plan(d).week - plan({ ...d, way }).week;
