import { h, s, store, mount, demoBar, num, toast, ic } from '../_kit/kit.js';
import { H, image, rays, TASKS, check, seed } from './logic.js';
const st = store('lens', seed); let go; const up = () => { st.save(); go(); }, X = 62, Y = 23;
const set = (o) => { Object.assign(st.d, o); st.d.u = Math.min(56, Math.max(4, Math.round(st.d.u * 2) / 2)); const n = check(st.d); if (n.length) toast('عملتها: ' + TASKS.find((t) => t.id === n[0]).t); up(); };
// svg x runs left to right like the physics: object on the left (negative), light goes right
const px = (x) => X + x, py = (y) => Y - y, line = (x1, y1, x2, y2, c) => s('path', { d: `M${px(x1)} ${py(y1)}L${px(x2)} ${py(y2)}`, class: c });
const candle = (x, hh, ghost) => s('g', { transform: `translate(${px(x)} ${Y}) scale(${hh / H} ${hh / H})`, class: ghost ? 'gh' : '' }, s('path', { d: 'M-1.3 0V-5h2.6V0z', fill: '#f4ead2' }), s('path', { d: 'M0-5v-.8', stroke: '#222', 'stroke-width': 0.25 }), s('path', { d: 'M0-8Q1.5-6.3 0-5.4Q-1.5-6.3 0-8z', fill: '#ffb52e' }));
function bench() {
  const d = st.d, i = image(d.f, d.u), out = [];
  if (d.rays) for (const r of rays(d.f, d.u)) { const c = 'r ' + r.k; out.push(line(-d.u, H, 0, r.y, c), line(0, r.y, 62, r.y + r.s * 62, c)); if (!i.none && !i.real) out.push(line(0, r.y, i.v, r.y + r.s * i.v, c + ' bk')); }
  const w = 2.6, lens = d.f > 0 ? `M${X} 6Q${X + w} 23 ${X} 40Q${X - w} 23 ${X} 6z` : `M${X - w} 6H${X + w}Q${X + 0.6} 23 ${X + w} 40H${X - w}Q${X - 0.6} 23 ${X - w} 6z`, F = Math.abs(d.f);
  const el = s('svg', { viewBox: '0 0 124 46', role: 'img', 'aria-label': words(i), class: 'bn' }, s('path', { d: `M0 ${Y}H124`, class: 'ax' }), [-2, -1, 1, 2].map((k) => s('g', s('circle', { cx: px(k * F), cy: Y, r: 0.65, class: 'fo' }), s('text', { x: px(k * F), y: Y + 4, class: 'ft' }, Math.abs(k) === 2 ? '2F' : 'F'))), out, s('path', { d: lens, class: 'ls' }), i.none || Math.abs(i.v) > 62 ? null : candle(i.v, i.h, !i.real), s('g', { class: 'ob' }, s('rect', { x: px(-d.u) - 4, y: Y - 13, width: 8, height: 17, fill: 'transparent' }), candle(-d.u, H)));
  const mv = (e) => { const b = document.querySelector('.bn').getBoundingClientRect(); set({ u: X - (e.clientX - b.left) / b.width * 124 }); };
  el.querySelector('.ob').addEventListener('pointerdown', (e) => { e.preventDefault(); const off = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); }; addEventListener('pointermove', mv); addEventListener('pointerup', off); addEventListener('pointercancel', off); });
  return el;
}
const words = (i) => i.none ? 'مفيش صورة، الأشعة طالعة متوازية' : `الصورة ${i.real ? 'حقيقية ومقلوبة' : 'تقديرية ومعتدلة'}، ${{ big: 'مكبرة', small: 'مصغرة', same: 'بنفس الحجم' }[i.size]}`;
const slide = (t, k, lo, hi, val, f) => h('label.sl', h('span', t, h('b', `${num(Math.abs(val), 1)} سم`)), h('input', { type: 'range', min: lo, max: hi, step: 0.5, value: val, dir: 'ltr', 'data-k': k, oninput: (e) => f(+e.target.value) }));
go = mount(document.getElementById('app'), () => {
  const d = st.d, i = image(d.f, d.u), F = Math.abs(d.f);
  return [demoBar(() => { st.reset(); up(); toast('رجعنا للأول'); }, 'تجربة للشرح، ومفيش أي بيانات بتتبعت.'), h('main', { id: 'main' }, h('div.wrap.hd', h('h1', 'اسحب الشمعة'), h('p.wd', { 'aria-live': 'polite' }, words(i))), h('div.bw', bench()),
    h('div.wrap.gr', h('section.ctl', { 'aria-label': 'التحكم' }, h('div.lt', { role: 'group', 'aria-label': 'نوع العدسة' }, [[1, 'لامّة'], [-1, 'مفرّقة']].map(([g, n]) => h('button', { type: 'button', 'aria-pressed': String(Math.sign(d.f) === g), 'data-k': 'g' + g, onclick: () => set({ f: g * F }) }, n))), slide('بعد الشمعة', 'u', 4, 56, d.u, (u) => set({ u })), slide('البعد البؤري', 'f', 6, 20, F, (f) => set({ f: Math.sign(d.f) * f })), h('label.chk', h('input', { type: 'checkbox', checked: d.rays, 'data-k': 'ry', onchange: (e) => set({ rays: e.target.checked }) }), 'اظهر الأشعة')),
      h('section.eq', { 'aria-label': 'القانون' }, h('h2', 'القانون بأرقامك'), h('p.fm', { dir: 'ltr' }, h('span', h('i', '1'), h('i', num(d.f, 1))), ' = ', h('span', h('i', '1'), h('i', num(d.u, 1))), ' + ', h('span', h('i', '1'), h('i', i.none ? '∞' : num(i.v, 1)))), h('dl', h('div', h('dt', 'بعد الصورة'), h('dd', i.none ? 'مالانهاية' : `${num(Math.abs(i.v), 1)} سم`)), h('div', h('dt', 'التكبير'), h('dd', i.none ? 'مفيش' : num(Math.abs(i.m), 2) + ' مرة')))),
      h('section.tk', { 'aria-label': 'التحديات' }, h('h2', `عملت ${num(d.done.length)} من ${num(TASKS.length)}`), h('ol', TASKS.map((t) => { const ok = d.done.includes(t.id); return h('li', { class: ok ? 'ok' : '' }, ic(ok ? 'check' : 'search'), h('div', h('b', t.t), ok ? h('span.vh', 'اتعملت') : h('small', t.hint))); })))), h('p.wrap.foot', 'عدسة رقيقة، والرسم بمقياس حقيقي. الصورة اللي أبعد من حدود الترابيزة مش بتبان، بس بعدها مكتوب.'))];
});
