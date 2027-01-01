// Search that forgives: spelling, hamza, plurals, other names for the same thing, and the wrong keyboard.
import { norm } from '../_kit/kit.js';
export const P = [['شاحن سريع 25 وات', 'شواحن', 320], ['شاحن عربية مدخلين', 'شواحن', 180], ['سماعة بلوتوث', 'سماعات', 650], ['سماعة سلك', 'سماعات', 120], ['جراب سيليكون شفاف', 'جرابات', 90], ['جراب محفظة جلد', 'جرابات', 220], ['إسكرينة زجاج', 'حماية', 60], ['باور بانك 10000', 'شواحن', 540], ['وصلة تايب سي متر', 'وصلات', 75], ['وصلة آيفون مترين', 'وصلات', 140], ['حامل موبايل للعربية', 'حوامل', 160], ['حامل مكتب معدن', 'حوامل', 210], ['كارت ميموري 64 جيجا', 'تخزين', 260], ['فلاشة 32 جيجا', 'تخزين', 150], ['ساعة رياضية', 'ساعات', 980], ['أستيك ساعة', 'ساعات', 110], ['ماوس لاسلكي', 'كمبيوتر', 240], ['كيبورد عربي', 'كمبيوتر', 380], ['إضاءة تصوير دائرية', 'تصوير', 430], ['ترايبود موبايل', 'تصوير', 300]].map(([t, c, p], i) => ({ i, t, c, p }));
export const SYN = { شارجر: 'شاحن', تشارجر: 'شاحن', كفر: 'جراب', غطا: 'جراب', هيدفون: 'سماعه', ايربودز: 'سماعه', كابل: 'وصله', سلك: 'وصله', سكرينه: 'اسكرينه', استاند: 'حامل', رام: 'كارت', واتش: 'ساعه', رينج: 'اضاءه', هولدر: 'حامل' };
const EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,./`", AR = 'ضصثقفغعهخحجدشسيبلاتنمكطئءؤرلاىةوزظذ';
const KEY = Object.fromEntries([...'qwertyuiop[]'].map((k, i) => [k, 'ضصثقفغعهخحجد'[i]]).concat([...'asdfghjkl;\''].map((k, i) => [k, 'شسيبلاتنمكط'[i]]), [['z', 'ئ'], ['x', 'ء'], ['c', 'ؤ'], ['v', 'ر'], ['b', 'لا'], ['n', 'ى'], ['m', 'ة'], [',', 'و'], ['.', 'ز'], ['/', 'ظ'], ['`', 'ذ']]));
/** Latin letters typed with the keyboard on the wrong language: ahpk is شاحن. */
export const flip = (q) => /[a-z]/i.test(q) && !/[\u0600-\u06ff]/.test(q) ? [...q.toLowerCase()].map((c) => KEY[c] ?? c).join('') : null;
/** Edits between two words; swapping two neighbours counts once. */
export function dist(a, b) { const m = a.length, n = b.length, D = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]); for (let j = 1; j <= n; j++) D[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) { D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + (a[i - 1] !== b[j - 1])); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) D[i][j] = Math.min(D[i][j], D[i - 2][j - 2] + 1); } return D[m][n]; }
const root = (w) => w.replace(/^(وال|بال|لل|ال)(?=...)/, ''), W = (t) => norm(t).split(' ').filter(Boolean).map(root);
function one(q, w) { if (q === w) return [0, 'same']; if (w.startsWith(q) && q.length > 1) return [.4, 'same']; const y = SYN[q]; if (y && y === w) return [.5, 'syn']; const e = dist(q, w), lim = q.length <= 3 ? 1 : q.length <= 6 ? 2 : 3; return e <= lim && e < q.length - 1 ? [e, 'typo'] : null; }
export function find(text) {
  const q0 = text.trim(); if (!q0) return { L: [], how: null }; const f = flip(q0), T = W(f ?? q0).filter((w) => w.length > 1 || /\d/.test(w)); if (!T.length) return { L: [], how: null };
  const L = []; for (const p of P) { const ws = [...W(p.t), ...W(p.c)]; let sc = 0, how = 'same', ok = true; const hit = new Set(); for (const q of T) { let b = null; ws.forEach((w, i) => { const r = one(q, w); if (r && (!b || r[0] < b[0])) b = [...r, i]; }); if (!b) { ok = false; break; } sc += b[0] + b[2] * .01; if (b[1] !== 'same' && how !== 'typo') how = b[1]; hit.add(b[2]); } if (ok) L.push({ ...p, sc, how, hit }); }
  L.sort((a, b) => a.sc - b.sc); const top = L[0]?.sc ?? 0, K = L.filter((x) => x.sc <= top + 1.2); return { L: K, how: f ? 'keys' : K[0]?.how ?? null, read: f };
}
export const TRY = ['شحن', 'ahpk', 'سماعه بلتوث', 'كفر', 'جارب', 'هولدر العربيه', 'ميمري', 'لابتوب'];
export const seed = () => ({ v: 1, q: 'سماعه بلتوث' });
