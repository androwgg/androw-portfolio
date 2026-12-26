import { h, s, ic, store, mount, demoBar, num, toast, field, btn, badge } from '../_kit/kit.js';
import { GROUPS, seed, clock, missing, publish, addStop, wall, seek, report, nudge } from './logic.js';
const st = store('studio', seed); let go, pos = 0, play = false, last = 0, open = null; const vids = {}, up = () => { st.save(); go(); }, L = () => st.d.lessons.find((l) => l.id === st.d.cur);
const ans = () => (st.d.me[st.d.cur] ||= {}), kid = () => st.d.mode === 'kid';
// the clock: a real uploaded video drives it, the built-in lessons run on a timer
const vid = () => vids[L().id];
function paint() { const l = L(); document.querySelectorAll('[data-now]').forEach((x) => { x.textContent = clock(pos); }); const p = document.querySelector('.hd-n'); if (p) p.style.setProperty('--p', l.len ? pos / l.len * 100 + '%' : '0%'); const r = document.querySelector('.tl input'); if (r && document.activeElement !== r) r.value = pos; }
function stop() { play = false; vid()?.pause(); }
function to(t) { pos = kid() ? seek(L(), ans(), t) : Math.max(0, Math.min(t, L().len)); if (vid()) vid().currentTime = pos; go(); }
setInterval(() => {
  if (!play) { last = 0; return; } const n = performance.now(), l = L(), old = pos; pos = vid() ? vid().currentTime : Math.min(l.len, pos + (last ? (n - last) / 1000 * 12 : 0)); last = n;
  if (kid()) { const w = wall(l, ans()); if (w.stop && pos >= w.t) { pos = w.t; stop(); go(); return; } }
  if (pos >= l.len) { pos = l.len; stop(); go(); return; } if (chap(l, old) !== chap(l, pos) || Math.floor(old / 30) !== Math.floor(pos / 30)) go(); else paint();
}, 200);
const chap = (l, t) => l.ch.filter((c) => c[0] <= t).at(-1)?.[1] || '';
// what the built-in lessons show: a board that fills up as the lesson goes on
function board(l) {
  const c = l.ch.findIndex((x) => x[1] === chap(l, pos)), k = Math.floor((pos - (l.ch[c]?.[0] || 0)) / 30), ln = (d, i) => k >= i ? s('path', { d, class: 'chk' }) : null, tx = (x, y, t, i, z = 26) => k >= i ? s('text', { x, y, 'font-size': z, class: 'cht' }, t) : null;
  return s('svg', { viewBox: '0 0 640 360', 'aria-hidden': 'true' }, s('rect', { width: 640, height: 360, fill: '#23423a' }), s('text', { x: 600, y: 56, 'font-size': 34, class: 'cht hd' }, chap(l, pos)),
    l.u === 'الضوء' ? [ln('M60 200H580', 0), ln('M320 100q22 100 0 200q-22-100 0-200z', 0), ln('M150 200V140M142 150l8-10 8 10', 1), ln('M150 140H320L500 250', 2), ln('M150 140L500 257', 3)] : [ln('M120 130H250M290 130H470V290H330M300 290H120V130', 0), ln('M250 130l5-12 9 24 9-24 9 24 8-12', 0), ln('M300 270v40M330 278v24', 0), ln('M180 118l14 12-14 12', 1), tx(500, 215, 'V', 1, 30), tx(280, 105, 'R', 1, 30), tx(200, 105, 'I', 1, 30), tx(560, 325, 'V = I × R', 3, 38)],
    s('path', { d: 'M20 340h600', stroke: '#8a5a34', 'stroke-width': 14 }));
}
async function load(f) {
  if (!f) return; const l = L(); if (!f.type.startsWith('video/')) return toast('ده مش ملف فيديو', true); const v = document.createElement('video'); v.playsInline = true; v.src = URL.createObjectURL(f);
  v.onloadedmetadata = () => { if (!isFinite(v.duration) || v.duration < 10) return toast('الحصة لازم تكون 10 ثواني على الأقل', true); if (vids[l.id]) URL.revokeObjectURL(vids[l.id].src); vids[l.id] = v; l.len = Math.floor(v.duration); l.demo = false; l.stops = l.stops.filter((x) => x.t < l.len); l.ch = [[0, 'بداية الحصة']]; pos = 0; toast('الحصة اترفعت، حط أسئلتك عليها'); up(); };
  v.onerror = () => toast('المتصفح مش قادر يفتح الفيديو ده، جرّب MP4', true);
}
const upl = (t, c) => [h('input.vh', { type: 'file', id: 'vf', accept: 'video/*', onchange: (e) => load(e.target.files[0]) }), h('label.btn', { for: 'vf', class: c }, ic('up'), t)];
function player(l) {
  const lost = !l.demo && l.len && !vid(), w = kid() ? wall(l, ans()) : null, q = w?.stop && pos >= w.t ? w.stop : null;
  if (!l.len || lost) return h('div.scr.up0', h('p', lost ? 'الفيديو كان على جهازك بس. ارفعه تاني عشان تكمل.' : 'لسه مفيش فيديو للحصة دي'), upl('ارفع الحصة', 'p'));
  return h('div', h('div.scr', vid() || board(l), q ? h('div.ask', { role: 'group', 'aria-label': 'سؤال جوه الحصة' }, h('p', q.q), h('div', q.o.map((o, i) => h('button', { type: 'button', 'data-k': 'o' + i, onclick: () => { ans()[q.id] = i; toast(i === q.a ? 'صح، كمّل' : 'لأ، الصح: ' + q.o[q.a], i !== q.a); pos += 0.2; play = true; vid()?.play(); up(); } }, o)))) : null),
    h('div.tl', h('button.pp', { type: 'button', 'aria-label': play ? 'وقّف' : 'شغّل', disabled: !!q, 'data-k': 'pp', onclick: () => { if (play) stop(); else { if (pos >= l.len) pos = 0; play = true; vid()?.play(); } go(); } }, s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, s('path', { d: play ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z' }))), h('div.rl', { dir: 'ltr' }, h('i.hd-n', { css: { '--p': pos / l.len * 100 + '%' } }), l.stops.map((x) => h('i.pin', { class: kid() && ans()[x.id] !== undefined ? 'ok' : '', css: { '--x': x.t / l.len * 100 + '%' } })), h('input', { type: 'range', min: 0, max: l.len, value: pos, 'aria-label': 'مكانك في الحصة', 'data-k': 'rg', onchange: (e) => to(+e.target.value) })), h('p.n', { dir: 'ltr' }, h('span', { 'data-now': 1 }, clock(pos)), ' / ', clock(l.len))));
}
function edit(l) {
  const m = missing(l);
  return [h('div.g2', field('اسم الحصة', h('input', { type: 'text', value: l.t, maxlength: 70, 'data-k': 'nm', onchange: (e) => { l.t = e.target.value; up(); } })), h('fieldset.op', h('legend', 'مين يشوفها'), h('div', Object.entries(GROUPS).map(([k, t]) => h('label.chk', h('input', { type: 'checkbox', checked: l.groups.includes(k), 'data-k': 'g' + k, onchange: (e) => { l.groups = e.target.checked ? [...l.groups, k] : l.groups.filter((x) => x !== k); up(); } }), t))))),
    h('div.row.between', h('h2', 'الأسئلة جوه الحصة'), l.len ? btn(h('span', 'سؤال عند ', h('bdi', { 'data-now': 1 }, clock(pos))), () => { const r = addStop(l, pos); if (r.er) return toast(r.er, true); stop(); open = r.stop.id; up(); }, { i: 'plus', k: 'add' }) : null),
    l.stops.length ? h('ol.qs', l.stops.map((x) => h('li', h('button.qh', { type: 'button', 'aria-expanded': String(open === x.id), 'data-k': 'q' + x.id, onclick: () => { open = open === x.id ? null : x.id; to(x.t); } }, h('b', { dir: 'ltr' }, clock(x.t)), h('span', x.q || 'سؤال جديد، اكتبه')), open === x.id ? h('div.qe', field('السؤال', h('input', { type: 'text', value: x.q, maxlength: 120, 'data-k': 'qq' + x.id, onchange: (e) => { x.q = e.target.value; up(); } })), h('div.os', { role: 'group', 'aria-label': 'الاختيارات، وعلّم على الصح' }, x.o.map((o, i) => h('div.row.nw', h('input', { type: 'radio', name: 'r' + x.id, checked: x.a === i, 'aria-label': `الاختيار ${i + 1} هو الصح`, 'data-k': `r${x.id}-${i}`, onchange: () => { x.a = i; up(); } }), h('input', { type: 'text', value: o, maxlength: 60, 'aria-label': `الاختيار ${i + 1}`, placeholder: `اختيار ${i + 1}`, 'data-k': `t${x.id}-${i}`, onchange: (e) => { x.o[i] = e.target.value; up(); } })))), btn('امسح السؤال', () => { l.stops = l.stops.filter((y) => y !== x); open = null; up(); }, { c: 'g d', i: 'trash', k: 'dl' })) : null))) : h('p.mut', 'شغّل الحصة، ولما توصل لنقطة مهمة وقّف وحط سؤال. الطالب مش هيعدّيه غير لما يجاوب.'),
    h('div.pb', l.st === 'live' ? [h('p', ic('check'), 'الحصة منشورة'), btn('اسحبها', () => { l.st = 'draft'; up(); }, { k: 'un' })] : [h('p', m.length ? 'ناقص: ' + m.join('، ') : 'كله تمام، انشرها'), h('button.btn.p', { type: 'button', disabled: !!m.length, 'data-k': 'pub', onclick: () => { const r = publish(l); if (r.er) return toast(r.er, true); toast('الحصة وصلت للمجموعات'); up(); } }, 'انشر الحصة')])];
}
function rep(l) {
  if (!l.len || !l.groups.length) return h('p.empty', 'الحصة لسه متنشرتش، فمفيش حد اتفرج.'); const r = report(st.d, l), N = { done: ['خلّصها', 'ok'], part: ['وقف في النص', 'warn'], no: ['مفتحهاش', 'bad'] };
  return [h('div.st3', [['done', r.done], ['part', r.part], ['no', r.no]].map(([k, n]) => h('p', { class: k }, h('b', num(n)), N[k][0]))), r.hard ? h('div.hard', ic('alert'), h('p', h('b', `راجع السؤال ده في الحصة الجاية: ${r.hard.x.q}`), h('span', `${num(r.hard.bad)} من ${num(r.hard.n)} غلطوا فيه.`))) : null,
    h('ul.rp', r.list.map((x) => h('li', h('b', x.s.n), badge(...N[x.st]), h('div.bar', { css: { '--w': x.p + '%' } }, h('i')), h('span.n', x.st === 'no' ? '' : `${num(x.ok)} صح من ${num(l.stops.length)}`), x.st === 'done' ? h('span') : btn('رسالة', () => { const m = nudge(l, x); navigator.clipboard?.writeText(m).then(() => toast('اتنسخت: ' + m), () => toast(m)); }, { i: 'copy', k: 'm' + x.s.n, aria: 'انسخ رسالة لـ ' + x.s.n }))))];
}
go = mount(document.getElementById('app'), () => {
  const d = st.d, l = L(), tag = { live: ['منشورة', 'ok'], later: ['مجدولة', 'warn'], draft: ['مسودة', ''] };
  return [demoBar(() => { stop(); pos = 0; st.reset(); up(); toast('رجعنا للبيانات الأصلية'); }, 'أسماء وهمية، والفيديو اللي ترفعه بيفضل على جهازك.'), h('main', { id: 'main' }, h('div.wrap.lay', h('nav.sd', { 'aria-label': 'الحصص' }, h('p.lg', 'استوديو الحصص'), [...new Set(d.lessons.map((x) => x.u))].map((u) => h('div', h('h2', u), h('ul', d.lessons.filter((x) => x.u === u).map((x) => h('li', h('button', { type: 'button', 'aria-current': x.id === l.id ? 'true' : null, 'data-k': 'l' + x.id, onclick: () => { stop(); d.cur = x.id; pos = 0; open = null; up(); } }, h('span', x.t), badge(...tag[x.st]))))))), btn('حصة جديدة', () => { const id = Math.max(...d.lessons.map((x) => x.id)) + 1; stop(); pos = 0; d.lessons.push({ id, u: l.u, t: '', len: 0, st: 'draft', groups: [], at: null, ch: [], stops: [] }); d.cur = id; d.mode = 'edit'; up(); }, { i: 'plus', c: 'w', k: 'new' })),
    h('div.mn', h('div.row.between', h('h1', l.t || 'حصة جديدة'), h('div.seg', { role: 'group', 'aria-label': 'العرض' }, [['edit', 'تجهيز'], ['kid', 'زي ما الطالب بيشوفها'], ['rep', 'مين اتفرج']].map(([k, t]) => h('button', { type: 'button', 'aria-pressed': String(d.mode === k), 'data-k': 'v' + k, onclick: () => { stop(); d.mode = k; if (k === 'kid') { d.me[l.id] = {}; pos = 0; } up(); } }, t)))),
      d.mode === 'rep' ? rep(l) : [player(l), d.mode === 'edit' ? [l.len && !l.demo && vid() ? h('div', upl('بدّل الفيديو', '')) : null, edit(l)] : h('p.mut', l.stops.length ? `جاوبت ${num(Object.keys(ans()).length)} من ${num(l.stops.length)}. الحصة بتقف عند كل سؤال، ومينفعش تتعدى.` : 'مفيش أسئلة في الحصة دي.')]))),
    h('p.wrap.foot', 'الحصص الجاهزة هنا رسم متحرك أسرع 12 مرة من الحقيقة عشان تجربها بسرعة. ارفع فيديو من عندك ويشتغل بسرعته. النسخة الكاملة بترفع الفيديو على سيرفر وتمنع التحميل.')];
});
