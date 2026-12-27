// A one-page printed menu: sections, items, and how to split them over two columns. No DOM here.
export const LOOK = { brass: 'قهوة قديمة', board: 'سبورة', fresh: 'مودرن' };
/** Lines each section takes on paper: its heading, then one per item and one more for a description. */
export const lines = (x) => 2.2 + x.i.reduce((a, q) => a + 1.25 + (q.d ? 0.75 : 0), 0);
/** Split the sections in order where the two columns come out closest. */
export function split(l) { if (l.length < 2) return [l, []]; let best = null; for (let k = 1; k < l.length; k++) { const a = l.slice(0, k).reduce((n, x) => n + lines(x), 0), b = l.slice(k).reduce((n, x) => n + lines(x), 0), gap = Math.abs(a - b); if (!best || gap < best.gap) best = { k, gap }; } return [l.slice(0, best.k), l.slice(best.k)]; }
export const full = (l) => Math.max(...split(l).map((c) => c.reduce((n, x) => n + lines(x), 0))); // about 30 lines fit on A4
/** Raise every price by a percentage and round to the nearest 5, never down past the old price. */
export function raise(l, pct) { for (const x of l) for (const q of x.i) q.p = pct > 0 ? Math.max(q.p, Math.round(q.p * (1 + pct / 100) / 5) * 5) : q.p; }
const mk = (n, ...i) => ({ n, i: i.map(([a, p, d]) => ({ n: a, p, d: d || '' })) });
export const seed = () => ({ v: 1, look: 'brass', name: 'قهوة المثال', sub: 'المنيا، كورنيش النيل', foot: 'الأسعار شاملة الخدمة', l: [mk('سخن', ['شاي كشري', 15], ['قهوة تركي', 30, 'سادة، مظبوط أو زيادة'], ['سحلب', 45, 'مكسرات وجوز هند'], ['ينسون', 20]), mk('ساقع', ['ليمون بنعناع', 35], ['كركديه', 25], ['مانجا', 50, 'فريش من غير سكر']), mk('فطار', ['فول بالزيت الحار', 40, 'مع عيش وسلطة'], ['طعمية محشية', 35], ['جبنة قديمة بطماطم', 45]), mk('حلو', ['رز بلبن', 40], ['أم علي', 65, 'من الفرن على طول'])] });
