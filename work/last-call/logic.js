// A window gets darker the longer you leave it. Each person has their own rhythm.
export const light = (p) => Math.max(0, 1 - p.ago / (p.every * 2));
export const late = (p) => p.ago - p.every;
export const state = (p) => p.ago > p.every * 2 ? 'dark' : p.ago > p.every ? 'dim' : 'lit';
/** whoever is furthest past their own rhythm, not whoever was called longest ago */
export const next = (l) => [...l].sort((a, b) => b.ago / b.every - a.ago / a.every)[0] || null;
export function call(p, note) { if (note.trim()) p.ask = note.trim(); p.ago = 0; p.n++; }
export const pass = (l, n) => { for (const p of l) p.ago += n; };
export const open = (p) => p.ask ? `كنت قولت إنك هتسأل عن: ${p.ask}` : 'اسأله يومه كان عامل إزاي، واسمع.';
export const seed = () => ({ v: 1, id: 9, l: [['جدو فؤاد', 3, 8, 'كشف العين كان إمتى'], ['تيتة إيفون', 2, 1, 'وصفة الكحك'], ['خالو عادل', 14, 16, 'الشقة الجديدة'], ['عمتو سناء', 10, 4, ''], ['أستاذ رفعت', 30, 71, 'الكتاب اللي بيكتبه'], ['طنط ماري', 7, 12, 'عملية الركبة'], ['سامح صاحبي', 7, 2, 'الشغل الجديد'], ['جارنا عم جرجس', 14, 27, '']].map(([t, every, ago, ask], i) => ({ id: i + 1, t, every, ago, ask, n: 0 })) });
