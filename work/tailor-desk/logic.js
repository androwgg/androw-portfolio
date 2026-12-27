// A tailor's book: sizes, stages, cloth needed, and who is late. Days are offsets from today. No DOM here.
export const SIZE = { sh: ['الكتف', 44], ch: ['الصدر', 104], wa: ['الوسط', 92], sl: ['الكم', 62], ln: ['الطول', 76], hp: ['الحوض', 104], lg: ['طول البنطلون', 104] };
export const KIND = { suit: ['بدلة', ['sh', 'ch', 'wa', 'sl', 'ln', 'hp', 'lg']], shirt: ['قميص', ['sh', 'ch', 'wa', 'sl', 'ln']], pants: ['بنطلون', ['wa', 'hp', 'lg']], galab: ['جلابية', ['sh', 'ch', 'sl', 'ln']] };
export const STEP = ['مقاسات', 'قص', 'بروفة', 'تشطيب', 'جاهز', 'اتسلم'];
/** Metres of 150 cm cloth, rounded up to the next quarter. */
export function cloth(o) { const z = (k) => o.z[k] || SIZE[k][1], big = z('ch') > 112 ? 0.3 : 0; const m = { suit: (z('ln') + z('sl') + z('lg')) / 100 + 0.65 + big, shirt: (z('ln') + z('sl')) / 100 + 0.15 + big, pants: z('lg') / 100 + 0.15, galab: (z('ln') * 2) / 100 + 0.4 + big }[o.k]; return Math.ceil(m * 4 - 1e-9) / 4; }
/** A size far from the usual body is more often a slip of the tape than a real size. */
export const odd = (k, v) => v > 0 && Math.abs(v - SIZE[k][1]) > SIZE[k][1] * 0.42;
export const missing = (o) => KIND[o.k][1].filter((k) => !(o.z[k] > 0));
export function next(o) { if (o.s === 0 && missing(o).length) return `ناقص ${missing(o).map((k) => SIZE[k][0]).join(' و')}`; if (o.s === 4 && o.paid < o.sum) return `باقي ${o.sum - o.paid} ج قبل التسليم`; if (o.s < 5) o.s++; return null; }
export const late = (o) => o.s < 4 && o.due < 0, soon = (o) => o.s < 4 && o.due >= 0 && o.due <= 2;
export const list = (d) => d.o.filter((o) => (d.show === 'done' ? o.s === 5 : o.s < 5)).sort((a, b) => (a.s === 4) - (b.s === 4) || a.due - b.due);
export const owed = (d) => d.o.reduce((a, o) => a + (o.s < 5 ? o.sum - o.paid : 0), 0);
const O = (id, n, k, s, due, sum, paid, z, note = '') => ({ id, n, k, s, due, sum, paid, z, note });
export const seed = () => ({ v: 1, show: 'open', sel: 1, id: 7, f: 'ch', o: [O(1, 'كريم لبيب', 'suit', 2, 1, 6500, 3000, { sh: 46, ch: 106, wa: 94, sl: 64, ln: 77, hp: 106, lg: 105 }, 'فرح يوم الجمعة، القماش كحلي'), O(2, 'حسين عبد الله', 'galab', 1, -2, 1200, 600, { sh: 47, ch: 112, sl: 61, ln: 148 }, 'ياقة سادة'), O(3, 'مينا فوزي', 'shirt', 3, 0, 750, 750, { sh: 43, ch: 98, wa: 86, sl: 62, ln: 75 }), O(4, 'سامح رفعت', 'pants', 0, 5, 550, 200, { wa: 96, hp: 108 }), O(5, 'عماد نجيب', 'suit', 4, -1, 7200, 5000, { sh: 45, ch: 110, wa: 102, sl: 61, ln: 75, hp: 110, lg: 101 }), O(6, 'يوسف هاني', 'shirt', 5, -9, 700, 700, { sh: 41, ch: 94, wa: 80, sl: 60, ln: 72 })] });
