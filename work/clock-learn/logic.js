// Telling the time the Egyptian way, and making questions. Minutes move in fives. No DOM here.
export const H = ['', 'واحدة', 'اتنين', 'تلاتة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'تمانية', 'تسعة', 'عشرة', 'حداشر', 'اتناشر'];
const M = { 0: '', 5: ' وخمسة', 10: ' وعشرة', 15: ' وربع', 20: ' وتلت', 25: ' ونص إلا خمسة', 30: ' ونص', 35: ' ونص وخمسة', 40: ' إلا تلت', 45: ' إلا ربع', 50: ' إلا عشرة', 55: ' إلا خمسة' };
/** From :40 on, people name the hour that is coming. */
export const say = (h, m) => H[m >= 40 ? h % 12 + 1 : h] + M[m];
export const norm = (t) => ((t % 720) + 720) % 720, parts = (t) => { t = norm(t); return { h: Math.floor(t / 60) || 12, m: t % 60 }; }, text = (t) => { const { h, m } = parts(t); return say(h, m); }, dig = (t) => { const { h, m } = parts(t); return `${h}:${String(m).padStart(2, '0')}`; };
export const LV = [['الساعة ونص', [0, 30]], ['ربع وتلت', [0, 15, 20, 30, 40, 45]], ['كل الخمسات', [5, 10, 15, 20, 25, 35, 40, 45, 50, 55]]];
export function ask(lv, not, r = Math.random) { const m = LV[lv][1]; let t; do { t = Math.floor(r() * 12) * 60 + m[Math.floor(r() * m.length)]; } while (t === not); return t; }
/** Dragging the minute hand past 12 has to carry the hour with it. */
export function drag(t, min) { const cur = norm(t) % 60; let by = min - cur; if (by > 30) by -= 60; if (by < -30) by += 60; return norm(t + by); }
export const seed = () => ({ v: 1, lv: 1, t: 610, q: 165, stars: 4, ok: false, tries: 0 });
