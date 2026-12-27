// Sizes and stamp placement for product photos. No DOM here.
export const SIZE = { sq: ['مربع', 1080, 1080], port: ['بوست طولي', 1080, 1350], story: ['استوري', 1080, 1920], wide: ['غلاف', 1640, 924] };
/** Where the photo goes inside the frame: cover crops around the focus point, contain leaves a border. */
export function place(iw, ih, W, H, fit, fx = 0.5, fy = 0.5) { const s = fit === 'cover' ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih), w = iw * s, h = ih * s; return { x: (W - w) * (fit === 'cover' ? fx : 0.5), y: (H - h) * (fit === 'cover' ? fy : 0.5), w, h }; }
export const POS = { tr: [1, 0], tl: [0, 0], br: [1, 1], bl: [0, 1], c: [0.5, 0.5] };
export function stamp(W, H, tw, th, pos, pad = 0.045) { const p = Math.min(W, H) * pad, [a, b] = POS[pos]; return { x: p + (W - 2 * p - tw) * a, y: p + (H - 2 * p - th) * b }; }
/** Dark or light text, from the average brightness under the stamp (0 to 255). */
export const ink = (lum) => lum > 140 ? '#1b1b1b' : '#ffffff';
export const file = (n, i, k) => `${(n || 'photo').replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}-]+/gu, '-').slice(0, 40)}-${k}-${i + 1}.jpg`;
export const seed = () => ({ v: 1, size: 'sq', fit: 'cover', txt: 'متجر المثال', price: '450 ج.م', pos: 'br', op: 90, z: 5, bg: '#f3ece0', fx: 0.5, fy: 0.5 });
