// Mix a perfume: notes fade at different speeds, so the smell changes through the day. No DOM here.
export const N = [['orange', 'برتقال', 0, '#f29b38', 3], ['lemon', 'ليمون', 0, '#ecd23f', 3], ['mint', 'نعناع', 0, '#7fc29b', 3], ['cardamom', 'حبهان', 0, '#a9b86a', 5], ['jasmine', 'ياسمين', 1, '#f3e9c9', 9], ['rose', 'ورد بلدي', 1, '#d95f7b', 9], ['lavender', 'لافندر', 1, '#8fa3cf', 6], ['clove', 'قرنفل', 1, '#8f4a2c', 6], ['oud', 'عود', 2, '#4a2618', 18], ['musk', 'مسك', 2, '#d9c7bb', 9], ['amber', 'عنبر', 2, '#c57a2a', 12], ['sandal', 'صندل', 2, '#b98a63', 11], ['vanilla', 'فانيليا', 2, '#e8cf9a', 8]].map(([k, n, l, c, p]) => ({ k, n, l, c, p }));
export const LAY = ['الافتتاحية', 'القلب', 'القاعدة'], SAY = ['أول نص ساعة', 'من ساعة لأربعة', 'آخر اليوم'];
const HALF = [0.4, 2.2, 7]; // hours for a layer to lose half its strength
export const CON = { edt: ['أو دو تواليت', 0.1, 0.75], edp: ['أو دو برفان', 0.17, 1], ext: ['خلاصة', 0.28, 1.5] };
export const ML = [30, 50, 100], MAX = 6;
export const note = (k) => N.find((x) => x.k === k);
export function toggle(d, k) { if (d.mix[k]) { delete d.mix[k]; return null; } if (Object.keys(d.mix).length >= MAX) return `${MAX} نوتات كفاية، شيل واحدة الأول`; d.mix[k] = 2; return null; }
/** Strength of each note after t hours: a layer rises quickly, then halves on its own clock. */
export function now(d, t) { return Object.entries(d.mix).map(([k, w]) => { const x = note(k), life = HALF[x.l] * CON[d.con][2], rise = 1 - Math.exp(-(t + 0.06) / [0.02, 0.35, 0.9][x.l]); return { ...x, w, v: w * rise * 0.5 ** (t / life) }; }).sort((a, b) => b.v - a.v); }
export const strength = (d, t) => now(d, t).reduce((s, x) => s + x.v, 0);
/** Hours until almost nothing is left on the skin. */
export function lasts(d) { if (!Object.keys(d.mix).length) return 0; for (let t = 1; t <= 24; t += 0.5) if (strength(d, t) < 0.55) return t; return 24; }
export const gaps = (d) => LAY.filter((_, l) => !Object.keys(d.mix).some((k) => note(k).l === l));
export function price(d) { const w = Object.entries(d.mix), t = w.reduce((s, [, v]) => s + v, 0); if (!t) return 0; const oil = w.reduce((s, [k, v]) => s + note(k).p * v / t, 0) * 14; return Math.round((90 + d.ml * 2 + oil * d.ml * CON[d.con][1]) / 5) * 5; }
export const seed = () => ({ v: 1, mix: { orange: 2, cardamom: 1, rose: 3, jasmine: 1, oud: 2, amber: 2 }, con: 'edp', ml: 50, t: 1, nm: 'ليل القاهرة', cart: 0 });
