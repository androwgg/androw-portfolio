import { h, s, store, mount, demoBar, btn, field, seg, toast } from '../_kit/kit.js';
import { seed, S, spell, stack } from './logic.js';
const st = store('hiero-name', seed), d = () => st.d, up = () => { st.save(); go(); }; let go;
const INK = { cut: ['نقش على حجر', '#8a6331'], lapis: ['أزرق لازورد', '#1e4f9c'], gold: ['دهب على أسود', '#e0ae3f'] };
function card(L, ink) {
  const { O, h: H } = stack(L), pad = 260, W = 1000 + pad * 2, T = Math.max(1500, H + pad * 2), y0 = (T - H) / 2, [, c] = INK[ink];
  const body = (k) => [s('rect', { x: 60, y: 60, width: W - 120, height: T - 120, rx: 560, class: 'ct' }), s('path', { d: `M40 ${T + 40}H${W - 40}`, class: 'ct' }), O.map((o) => s('text', { x: pad + o.x, y: y0 + o.y, 'font-size': 1000 * o.k, class: 'hg' }, S[o.c][0]))];
  return s('svg', { viewBox: `-20 -20 ${W + 40} ${T + 120}`, class: 'kt ' + ink, role: 'img', 'aria-label': `خرطوش فيه ${L.length} علامات` }, ink === 'cut' ? [s('g', { class: 'lo', transform: 'translate(9 11)' }, body()), s('g', { class: 'md' }, body())] : s('g', { stroke: c, fill: c }, body()));
}
async function png() {
  const L = spell(d().name, d().who); if (!L.length) return; await document.fonts.load('40px Hiero', S.n[0]); const { O, h: H } = stack(L), T = Math.max(1500, H + 520), k = 1400 / (T + 400), cv = document.createElement('canvas'); cv.width = 1000; cv.height = 1400; const c = cv.getContext('2d'), gold = d().ink === 'gold', fg = INK[d().ink][1]; c.fillStyle = gold ? '#15120c' : '#ead3a2'; c.fillRect(0, 0, 1000, 1400); c.translate(500 - 760 * k, 120 * k); c.scale(k, k); c.strokeStyle = c.fillStyle = fg; c.lineWidth = 56; c.beginPath(); c.roundRect(60, 60, 1400, T - 120, 560); c.stroke(); c.beginPath(); c.moveTo(40, T + 40); c.lineTo(1480, T + 40); c.stroke(); for (const o of O) { c.font = `${1000 * o.k}px Hiero`; c.fillText(S[o.c][0], 260 + o.x, (T - H) / 2 + o.y); }
  cv.toBlob((b) => { const a = h('a', { href: URL.createObjectURL(b), download: 'cartouche.png' }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('الصورة نزلت'); });
}
go = mount(document.getElementById('app'), () => {
  const L = spell(d().name, d().who);
  return [demoBar(() => { st.reset(); up(); }, 'كتابة بالصوت زي ما بتتعمل على الهدايا، مش ترجمة للاسم.'), h('main', { id: 'main', class: d().ink }, h('section.sl', L.length ? card(L, d().ink) : h('p', 'اكتب اسم الأول')),
    h('section.ct2', h('h1', 'اسمك لو كنت عايش من 3000 سنة'), h('div.nm', field('الاسم، عربي أو إنجليزي', h('input', { value: d().name, maxlength: 14, 'data-k': 'nm', autocomplete: 'off', oninput: (e) => { d().name = e.target.value; up(); } }))), seg('الاسم ده لمين', [['man', 'راجل'], ['woman', 'ست'], ['', 'من غير علامة']], d().who, (v) => { d().who = v; up(); }),
      h('ol.ls', L.map((k) => h('li', h('span.g', { 'aria-hidden': 'true' }, S[k][0]), h('span', h('b', S[k][2]), h('small', S[k][1]))))), h('div.row', seg('الشكل', Object.entries(INK).map(([k, [t]]) => [k, t]), d().ink, (v) => { d().ink = v; up(); }), btn('نزّل صورة', png, { c: 'p', i: 'down', k: 'png', off: !L.length })), h('p.mut', 'الخرطوش كان بيتكتب فيه اسم الملك والملكة بس. المصري القديم مكانش بيكتب حروف العلة، وحرف اللام جه متأخر.')))];
});
