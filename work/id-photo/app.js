import { h, ic, s, store, mount, demoBar, num, pl, toast, btn, seg } from '../_kit/kit.js';
import { KIND, SHEET, px, layout, crop, sharpness, seed } from './logic.js';
const st = store('idphoto', seed); let go, frame = 0, mine = false; const up = () => { st.save(); go(); draw(); };
// a drawn stand-in, so nobody's real face ships with the page
function dummy() {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1200; c.height = 1600; const f = (p, a) => { x.fillStyle = a; x.fill(new Path2D(p)); };
  const g = x.createLinearGradient(0, 0, 1200, 0); g.addColorStop(0, '#f4f6f6'); g.addColorStop(1, '#dde3e4'); x.fillStyle = g; x.fillRect(0, 0, 1200, 1600);
  f('M130 1600C130 1290 330 1180 480 1140H720C870 1180 1070 1290 1070 1600z', '#24405c'); f('M470 1145L600 1330 730 1145 700 1080H500z', '#f7f5ef'); f('M572 1290H628L650 1600H550z', '#8f2f2a'); f('M470 1145L600 1330 520 1420 420 1160zM730 1145L600 1330 680 1420 780 1160z', '#1b3148');
  f('M500 930H700V1120Q600 1230 500 1120z', '#b98055'); f('M390 640C390 440 480 380 600 380S810 440 810 640C810 860 720 1010 600 1010S390 860 390 640z', '#cd9468'); f('M352 690q0-60 44-50l12 130q-50-4-56-80zM848 690q0-60-44-50l-12 130q50-4 56-80z', '#c0875c');
  f('M376 660C350 400 450 290 610 290S860 410 824 660C806 560 770 520 740 500 640 540 520 530 460 500 420 530 394 580 376 660z', '#2a1c14'); x.lineCap = 'round'; x.strokeStyle = '#2a1c14'; x.lineWidth = 15; x.stroke(new Path2D('M468 628q42-24 84-4M648 624q42-20 84 4')); f('M510 690a16 18 0 1 0 .1 0M690 690a16 18 0 1 0 .1 0', '#23170f'); x.strokeStyle = '#a56d45'; x.lineWidth = 9; x.stroke(new Path2D('M600 700Q582 780 600 800H622')); x.strokeStyle = '#8c4a3a'; x.lineWidth = 11; x.stroke(new Path2D('M540 876q60 26 120 0'));
  return { el: c, w: 1200, h: 1600 };
}
let im = dummy();
// blending with grey drops the colour and keeps the light; Safari has no canvas filter
const mono = (x, cv) => { x.globalCompositeOperation = 'saturation'; x.fillStyle = '#808080'; x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'source-over'; };
function sheet(cv, z) {
  const d = st.d, L = layout(d), x = cv.getContext('2d'), k = px(1) * z; cv.width = Math.round(L.W * k); cv.height = Math.round(L.H * k); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.imageSmoothingQuality = 'high';
  const c = crop(im.w, im.h, L.w, L.h, d.z, d.fx, d.fy);
  for (const p of L.at) x.drawImage(im.el, c.sx, c.sy, c.sw, c.sh, p.x * k, p.y * k, L.w * k, L.h * k);
  if (d.bw) mono(x, cv); x.strokeStyle = '#8b8b8b'; x.lineWidth = Math.max(1, 0.015 * k); x.setLineDash([0.12 * k, 0.09 * k]);
  for (const p of L.at) x.strokeRect(p.x * k, p.y * k, L.w * k, L.h * k); x.setLineDash([]);
}
function one(cv) { const d = st.d, [, w, h2] = KIND[d.k], c = crop(im.w, im.h, w, h2, d.z, d.fx, d.fy), x = cv.getContext('2d'); cv.width = w * 110; cv.height = h2 * 110; x.drawImage(im.el, c.sx, c.sy, c.sw, c.sh, 0, 0, cv.width, cv.height); if (d.bw) mono(x, cv); }
function draw() { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => { const a = document.getElementById('one'), b = document.getElementById('sheet'); if (a) one(a); if (b) sheet(b, 0.4); }); }
async function load(f) { if (!f) return; if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return toast('اختار صورة JPG أو PNG', true); if (f.size > 25e6) return toast('الصورة أكبر من 25 ميجا', true); try { const b = await createImageBitmap(f, { imageOrientation: 'from-image' }); im = { el: b, w: b.width, h: b.height }; mine = true; Object.assign(st.d, { z: 1, fx: 0.5, fy: 0.3 }); up(); } catch { toast('الصورة دي مش بتفتح', true); } }
function save() { const c = document.createElement('canvas'); sheet(c, 1); c.toBlob((b) => { const u = URL.createObjectURL(b); h('a', { href: u, download: `sheet-${st.d.k}-${st.d.s}.jpg` }).click(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast('الورقة نزلت، اطبعها على مقاسها 100%'); }, 'image/jpeg', 0.95); }
const rose = () => s('svg', { viewBox: '-100 -100 200 200', class: 'rose', 'aria-hidden': 'true' }, Array.from({ length: 24 }, (_, i) => s('ellipse', { rx: 94, ry: 34, transform: `rotate(${i * 7.5})` })));
go = mount(document.getElementById('app'), () => {
  const d = st.d, L = layout(d), q = sharpness(crop(im.w, im.h, L.w, L.h, d.z, d.fx, d.fy), L.w), rg = (k, t, a, b, c) => h('label', h('span', t), h('input', { type: 'range', min: a, max: b, step: c, value: d[k], 'data-k': k, oninput: (e) => { d[k] = +e.target.value; up(); } }));
  return [demoBar(() => { st.reset(); im = dummy(); mine = false; up(); }, 'الصورة بتتعدّل على جهازك ومبتترفعش لأي سيرفر.'), h('main.wrap', { id: 'main' }, rose(),
    h('section.ed', h('h1', `${pl(L.n, ['صورة', 'صورتين', 'صور'])} على ورقة ${SHEET[d.s][0]}`), h('p.ld', 'اطبعها في أي استوديو كصورة عادية، وقص على الخط المنقط.'),
      h('div.pc', h('div.fr', h('canvas', { id: 'one', role: 'img', 'aria-label': `الصورة بمقاس ${KIND[d.k][0]}` }), s('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' }, s('ellipse', { cx: 50, cy: 44, rx: 27, ry: 31 }))), h('div.sl', rg('z', 'قرّب', 1, 3, 0.01), rg('fx', 'يمين وشمال', 0, 1, 0.01), rg('fy', 'فوق وتحت', 0, 1, 0.01), h('p', { class: q.ok ? 'gd' : 'bd' }, ic(q.ok ? 'check' : 'alert'), q.ok ? 'الدقة تكفي للطباعة' : `الدقة ${num(q.dpi)} نقطة، هتطلع مغبّشة. صوّر من أقرب.`))),
      h('label.btn.p', ic('camera'), mine ? 'غيّر الصورة' : 'اختار صورتك', h('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp', 'data-k': 'fl', onchange: (e) => load(e.target.files[0]) })),
      seg('مقاس الصورة', Object.entries(KIND).map(([k, v]) => [k, v[0]]), d.k, (v) => { d.k = v; up(); }, 'k'), seg('الورق', Object.entries(SHEET).map(([k, v]) => [k, v[0]]), d.s, (v) => { d.s = v; up(); }, 's'), h('label.chk', h('input', { type: 'checkbox', checked: d.bw, 'data-k': 'bw', onchange: (e) => { d.bw = e.target.checked; up(); } }), 'أبيض وأسود')),
    h('section.sh', h('canvas', { id: 'sheet', role: 'img', 'aria-label': `الورقة وعليها ${L.n} صور` }), btn('نزّل الورقة', save, { c: 'dl', i: 'down', k: 'dl' })))];
});
draw();
