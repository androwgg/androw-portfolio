import { h, s, store, mount, demoBar, num, toast, btn } from '../_kit/kit.js';
import { T, K, load, cross, won, undo, hint, fresh, seed } from './logic.js';
const st = store('river', seed); let go; const up = () => { st.save(); go(); };
const PIC = { wolf: [860, 560, 0.42], goat: [800, 560, 0.45], clover: [640, 520, 0.4], man: [440, 440, 0.5] }, img = (n, w, hh, x, y, o) => s('image', { href: n + '.webp', width: w.toFixed(1), height: hh.toFixed(1), x: x.toFixed(1), y: y.toFixed(1), ...o });
// each figure stands on the point it is given: k is the picture height, the feet are at 93% of it
const fig = (n, x, y, k, flip) => { const [w, q, c] = PIC[n], W = k * w / q; return s('g', { transform: `translate(${x} ${y}) scale(${flip ? -1 : 1} 1)` }, img(n, W, k, -W * c, -k * 0.93)); };
const palm = (x, y, k) => img('palm', k, k, x - k * 0.47, y - k * 0.93);
function scene(d) {
  const x = d.me ? 290 : 508, boat = (o) => img('boat', 236, 236, -118, -214, o);
  return s('svg', { viewBox: '0 0 800 360', class: 'sc', preserveAspectRatio: 'xMidYMid slice', role: 'img', 'aria-label': `الراجل على البر ${d.me ? 'التاني' : 'الأول'}` }, s('defs', s('clipPath', { id: 'hull' }, s('path', { d: 'M-118-34Q-92-18-60-12Q0 0 60-13Q92-20 118-40V30H-118z' }))), img('scene', 800, 360, 0, 0, { preserveAspectRatio: 'none' }), palm(236, 139, 34), palm(262, 138, 26), palm(566, 139, 32), palm(58, 196, 172), palm(748, 190, 158), palm(12, 160, 96),
    K.map((k, i) => d.boat === k ? null : fig(k, d.at[k] ? 104 - i * 18 : 696 + i * 18, 214 + i * 52, (k === 'clover' ? 62 : 88) + i * 12, d.at[k])),
    s('g', { class: 'bo', transform: `translate(${x} 300)` }, s('g', { transform: d.me ? 'scale(-1 1)' : 'scale(1 1)' }, s('g', { transform: 'translate(0 8) scale(1 -.5)', opacity: 0.26 }, boat()), s('ellipse', { cx: 6, cy: 7, rx: 88, ry: 8, fill: '#06303c', opacity: 0.4 }), boat(), won(d) || d.boat === null ? null : fig(d.boat, -52, -8, d.boat === 'clover' ? 56 : 70), fig('man', 46, -4, 78), s('g', { 'clip-path': 'url(#hull)' }, boat()))));
}
go = mount(document.getElementById('app'), () => {
  const d = st.d, w = won(d), end = w || d.lost;
  return [demoBar(() => { st.reset(); up(); }, 'اللغز القديم، وأقل حل ممكن 7 مرات.'), h('main', { id: 'main' }, h('div.wrap.hd', h('h1', { 'aria-live': 'polite' }, w ? `عدّوا كلهم في ${num(d.n)}` : d.lost || 'عدّيهم البر التاني'), h('p', w ? d.n === 7 ? 'أقل عدد ممكن، برافو.' : 'فيه حل بـ7 مرات بس، جرّب تاني.' : d.lost ? 'ارجع خطوة وفكّر مين يتساب مع مين.' : 'المركب بتشيل واحد معاك بس. متسيبش الديب مع المعزة، ولا المعزة مع البرسيم.')), scene(d),
    h('div.wrap.ct', h('div.ps', { role: 'group', 'aria-label': 'مين يركب' }, K.map((k) => h('button', { type: 'button', 'aria-pressed': String(d.boat === k), disabled: !!end || d.at[k] !== d.me, 'data-k': k, onclick: () => { const e = load(d, k); if (e) toast(e, true); up(); } }, h('img', { src: k + '.webp', alt: '', width: PIC[k][0], height: PIC[k][1] }), h('span', T[k])))),
      h('div.row', end ? btn(w ? 'العب تاني' : 'ارجع خطوة', () => { w ? fresh(d) : undo(d); up(); }, { c: 'p', k: 'go' }) : btn(d.boat ? `عدّي بـ${T[d.boat]}` : 'عدّي لوحدك', () => { cross(d); up(); }, { c: 'p', k: 'go' }), btn('رجوع', () => { undo(d); up(); }, { k: 'un', off: !d.past.length || !!end, i: 'reset' }), btn('تلميح', () => { const q = hint(d)[0]; toast(q ? `خد ${T[q]} دلوقتي` : 'ارجع لوحدك'); }, { k: 'hi', off: !!end }), h('span.n', `${num(d.n)} مرات${d.best ? `، وأحسن نتيجة ${num(d.best)}` : ''}`))))];
});
