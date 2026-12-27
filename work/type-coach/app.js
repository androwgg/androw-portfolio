import { h, store, mount, demoBar, num, toast, btn } from '../_kit/kit.js';
import { ROWS, FING, LESSONS, char, keyOf, text, start, press, result, weak, drill, seed } from './logic.js';
const st = store('type', seed); let go; const up = () => { st.save(); go(); }, focus = () => requestAnimationFrame(() => document.querySelector('.scr')?.focus({ preventScroll: true }));
const hit = (ch) => { const r = press(st.d, ch, Date.now()); if (r === null) return; up(); };
addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; const b = e.target.closest?.('button,a,input'); if (b && (e.code === 'Space' || e.code === 'Enter')) return;
  if (st.d.done && e.code === 'Enter') { start(st.d, st.d.ls); return up(); } const ch = char(e.code); if (!ch || st.d.done) return; e.preventDefault(); hit(ch);
});
const pick = (id) => { start(st.d, id); up(); focus(); };
function screen(d) {
  const x = text(d), r = result(d);
  if (d.done) { const w = weak(d); return h('div.scr', { tabindex: -1, role: 'status' }, h('p.res', h('b', num(d.done.wpm)), ' كلمة في الدقيقة، ', h('b', num(d.done.acc) + '%'), ' من غير غلط'), h('p.sub', d.done.acc < 90 ? 'هدّي شوية. الدقة الأول والسرعة بتيجي لوحدها.' : d.best && d.done.wpm >= d.best ? 'دي أحسن سرعة ليك لحد دلوقتي.' : `أحسن سرعة ليك ${num(d.best)}.`), h('div.row', btn('عيد الدرس', () => pick(d.ls), { k: 'again', c: 'p' }), w.length ? btn('درّبني على الضعيف', () => { d.drill = drill(w.map((q) => q.c)); pick('weak'); }, { k: 'dr' }) : null)); }
  // whole words stay in one piece so the letters keep joining
  return h('div.scr', { tabindex: 0, role: 'application', 'aria-label': 'مكان الكتابة. اكتب: ' + x }, h('p.tx', { class: d.wrong ? 'bad' : '' }, h('span.dn', x.slice(0, d.i)), h('span.cu', x[d.i] === ' ' ? '\u00a0' : x[d.i]), h('span', x.slice(d.i + 1))), h('p.live', h('span', `${num(r.wpm)} كلمة في الدقيقة`), h('span', `${num(r.acc)}% دقة`), h('span', `فاضل ${num(x.length - d.i)} حرف`)));
}
function keys(d) {
  const x = text(d), k = d.done ? null : keyOf(x[d.i]), K = (y, cls) => { const now = k && k.c === y.c, s = d.st[y.ch]; return h('button.k', { type: 'button', class: `f${y.f} ${now ? 'now' : ''} ${now && d.wrong ? 'er' : ''} ${cls || ''}`, tabindex: -1, 'aria-label': y.ch === ' ' ? 'مسافة' : y.ch, onpointerdown: (e) => { e.preventDefault(); hit(y.ch); } }, y.ch === ' ' ? 'مسافة' : y.ch, s && s[1] && s[1] / s[0] > 0.2 ? h('i.wk') : null); };
  return h('div.kb', { dir: 'ltr' }, ROWS.map((r, i) => h('div.kr', { class: 'r' + i }, r.map((y) => K(y)), i === 2 ? K(keyOf('ذ')) : null)), h('div.kr', K(keyOf(' '), 'sp')), h('p.fg', { dir: 'rtl' }, !k ? 'خلصت الدرس' : d.wrong ? `الحرف ${x[d.i] === ' ' ? 'مسافة' : x[d.i]}، مش ده` : k.f === 8 ? 'المسافة بصباع الإبهام' : `${x[d.i]} بصباع ${FING[k.f]}`));
}
go = mount(document.getElementById('app'), () => {
  const d = st.d, w = weak(d);
  return [demoBar(() => { st.reset(); up(); toast('رجعنا للأول'); }, 'اللي بتكتبه مش بيتبعت لحد.'), h('main.wrap', { id: 'main' }, h('div.hd', h('h1', 'اكتب من غير ما تبص'), h('nav.ls', { 'aria-label': 'الدروس' }, LESSONS.map((l) => h('button', { type: 'button', 'aria-pressed': String(l.id === d.ls), 'data-k': 'l' + l.id, onclick: () => pick(l.id) }, l.t)))),
    h('div.pc', h('div.mon', screen(d)), keys(d)),
    h('div.bt', h('section', h('h2', w.length ? 'الحروف اللي بتغلط فيها' : 'مفيش حروف ضعيفة لسه'), w.length ? h('ul.we', w.map((q) => h('li', h('b', q.c), h('span', `${num(q.r * 100)}% غلط`)))) : null), h('section', h('h2', 'إيدك تقعد فين'), h('p', 'السبابتين على ب و ت، فيهم علامة بارزة في الكيبورد الحقيقي. كل لون على الشاشة صباع، والنقطة الحمرا على الحرف معناها محتاج تدريب.')), h('section', h('h2', 'مش لازم تحوّل اللغة'), h('p', 'التدريب بيقرا مكان الزرار نفسه، فهيشتغل حتى لو الكمبيوتر على إنجليزي. ومن الموبايل دوس على الزراير.'))))];
});
focus();
