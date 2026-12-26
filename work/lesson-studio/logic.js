// Lessons, the questions inside them, and who really watched. No DOM here.
export const GROUPS = { s3a: 'تالتة ثانوي، السبت', s3b: 'تالتة ثانوي، الاثنين', s2: 'تانية ثانوي' };
export const clock = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
/** What still stops a lesson from being published. */
export function missing(l) {
  const o = []; if (!l.t.trim()) o.push('اسم الحصة'); if (!l.len) o.push('ملف الفيديو'); if (!l.groups.length) o.push('مجموعة تشوفها'); if (!l.stops.length) o.push('سؤال واحد على الأقل جوه الحصة');
  if (l.stops.some((s) => !s.q.trim() || s.o.some((x) => !x.trim()) || new Set(s.o.map((x) => x.trim())).size < s.o.length)) o.push('تكملة الأسئلة الناقصة'); return o;
}
export function publish(l, now = Date.now()) { const m = missing(l); if (m.length) return { er: 'ناقص: ' + m.join('، ') }; l.st = l.at && l.at > now ? 'later' : 'live'; return { ok: true }; }
export function addStop(l, t, s) {
  t = Math.round(t); if (!l.len) return { er: 'ارفع الفيديو الأول' }; if (t < 5 || t > l.len - 1) return { er: 'السؤال لازم يكون جوه الحصة، بعد أول 5 ثواني' };
  if (l.stops.some((x) => Math.abs(x.t - t) < 10)) return { er: 'فيه سؤال قريب أوي من هنا، ابعد 10 ثواني' };
  const n = { id: Math.max(0, ...l.stops.map((x) => x.id)) + 1, t, q: '', o: ['', '', ''], a: 0, ...s }; l.stops.push(n); l.stops.sort((a, b) => a.t - b.t); return { stop: n };
}
/** Where a student may play up to: the first question they have not answered. */
export const wall = (l, ans) => { const s = l.stops.find((x) => ans[x.id] === undefined); return s ? { t: s.t, stop: s } : { t: l.len, stop: null }; };
export const seek = (l, ans, t) => Math.max(0, Math.min(t, wall(l, ans).t));
export const inLesson = (d, l) => d.students.filter((s) => l.groups.includes(s.g));
export function status(l, s) { const v = s.v[l.id]; if (!v) return 'no'; if (v.at >= l.len * 0.95 && l.stops.every((x) => v.ans[x.id] !== undefined)) return 'done'; return 'part'; }
export function report(d, l) {
  const list = inLesson(d, l).map((s) => { const v = s.v[l.id], ok = v ? l.stops.filter((x) => v.ans[x.id] === x.a).length : 0; return { s, st: status(l, s), p: v ? Math.min(100, Math.round(v.at / l.len * 100)) : 0, ok }; });
  const by = l.stops.map((x) => { const a = list.map((r) => r.s.v[l.id]?.ans[x.id]).filter((y) => y !== undefined); return { x, n: a.length, bad: a.filter((y) => y !== x.a).length, top: x.o.map((_, i) => a.filter((y) => y === i).length) }; });
  const hard = by.filter((b) => b.n >= 3 && b.bad / b.n >= 0.5).sort((a, b) => b.bad / b.n - a.bad / a.n)[0] || null;
  return { list, by, hard, done: list.filter((x) => x.st === 'done').length, part: list.filter((x) => x.st === 'part').length, no: list.filter((x) => x.st === 'no').length };
}
export const nudge = (l, r) => r.st === 'no' ? `أهلاً ${r.s.n.split(' ')[0]}، لسه مفتحتش حصة "${l.t}". مدتها ${clock(l.len)}، وفيها ${l.stops.length} أسئلة.` : `أهلاً ${r.s.n.split(' ')[0]}، وقفت عند ${clock(r.s.v[l.id].at)} في حصة "${l.t}". كمّل من نفس المكان.`;
const S = (n, g, v = {}) => ({ n, g, v });
export const seed = () => ({ v: 1, cur: 1, mode: 'edit', me: {}, lessons: [
  { id: 1, u: 'الكهربية', t: 'قانون أوم من الأول', len: 540, demo: true, st: 'live', groups: ['s3a', 's3b'], at: null, ch: [[0, 'يعني إيه تيار'], [150, 'المقاومة'], [320, 'القانون ومسائل']], stops: [{ id: 1, t: 140, q: 'شدة التيار وحدتها إيه؟', o: ['أمبير', 'فولت', 'أوم'], a: 0 }, { id: 2, t: 310, q: 'لو السلك طوله زاد، المقاومة...', o: ['تقل', 'تزيد', 'تفضل زي ما هي'], a: 1 }, { id: 3, t: 500, q: 'مقاومة 6 أوم على 12 فولت، التيار كام؟', o: ['72 أمبير', '0.5 أمبير', '2 أمبير'], a: 2 }] },
  { id: 2, u: 'الكهربية', t: 'التوصيل على التوالي والتوازي', len: 620, demo: true, st: 'draft', groups: ['s3a'], at: null, ch: [[0, 'التوالي'], [280, 'التوازي']], stops: [{ id: 1, t: 270, q: 'في التوالي، إيه اللي بيفضل ثابت؟', o: ['التيار', 'فرق الجهد', 'المقاومة'], a: 0 }] },
  { id: 3, u: 'الكهربية', t: 'قانون كيرشوف', len: 0, st: 'draft', groups: [], at: null, ch: [], stops: [] },
  { id: 4, u: 'الضوء', t: 'العدسات وتكوين الصور', len: 480, demo: true, st: 'live', groups: ['s2'], at: null, ch: [[0, 'العدسة اللامّة'], [240, 'المفرّقة']], stops: [{ id: 1, t: 230, q: 'الشمعة على البؤرة، الصورة فين؟', o: ['مالانهاية', 'عند البؤرة', 'مفيش عدسة'], a: 0 }] }],
students: [S('ملك حسام', 's3a', { 1: { at: 540, ans: { 1: 0, 2: 1, 3: 2 } } }), S('يوسف عادل', 's3a', { 1: { at: 540, ans: { 1: 0, 2: 0, 3: 2 } } }), S('مينا سامي', 's3a', { 1: { at: 330, ans: { 1: 0, 2: 0 } } }), S('حبيبة طارق', 's3a'), S('عمر خالد', 's3b', { 1: { at: 540, ans: { 1: 1, 2: 0, 3: 2 } } }), S('مريم فتحي', 's3b', { 1: { at: 536, ans: { 1: 0, 2: 2, 3: 0 } } }), S('كيرلس نادر', 's3b', { 1: { at: 95, ans: {} } }), S('سلمى وائل', 's3b'), S('زياد محمود', 's2', { 4: { at: 480, ans: { 1: 0 } } }), S('جنى أشرف', 's2', { 4: { at: 230, ans: {} } })] });
