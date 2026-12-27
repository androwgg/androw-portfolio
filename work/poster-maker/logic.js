// Sale poster rules: the discount, the end date line, and text that never runs off the page. No DOM here.
export const SIZE = { sq: ['بوست', 1080, 1080], st: ['ستوري', 1080, 1920], a4: ['ورقة للباب', 1240, 1754] };
export const LOOK = { burst: ['فرقعة', '#ffd83b', '#d8201b', '#1b1200', '#fff'], tag: ['تيكت', '#0f6b5c', '#fff1cf', '#fff8e4', '#0f3d35'], night: ['هادي', '#17181c', '#ff6b3d', '#f4f0e8', '#17181c'] }; // paper, accent, ink, ink on accent
/** Whole-percent discount, rounded down so the poster never promises more than the till gives. */
export const off = (was, now) => was > 0 && now > 0 && now < was ? Math.floor((1 - now / was) * 100 + 1e-9) : 0;
export function check(d) { if (!d.name.trim()) return 'اكتب اسم المنتج'; if (!(d.now > 0)) return 'اكتب السعر الجديد'; if (d.was && d.now >= d.was) return 'السعر بعد الخصم لازم يبقى أقل من القديم'; return null; }
/** Split words into at most n lines, each measured by the caller; the size shrinks until they fit. */
export function fit(text, width, size, n, measure) { const words = text.trim().split(/\s+/); for (let z = size; z > 12; z -= Math.max(1, size * 0.04)) { const l = []; let cur = ''; for (const w of words) { const t = cur ? cur + ' ' + w : w; if (cur && measure(t, z) > width) { l.push(cur); cur = w; } else cur = t; } l.push(cur); if (l.length <= n && l.every((x) => measure(x, z) <= width)) return { z, l }; } return { z: 12, l: [text] }; }
export const seed = () => ({ v: 1, look: 'burst', size: 'sq', name: 'خلاط 3 سرعات', was: 1450, now: 1099, shop: 'أدوات المثال', till: 'لحد الخميس الجاي', x: 0.5 });
