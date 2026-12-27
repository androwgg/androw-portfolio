// Sixteen steps of a tabla bar: D is dum, T is tek, k is ka. No DOM here.
export const BEAT = { maqsum: ['مقسوم', 'D.T...T.D...T...', 108], baladi: ['بلدي', 'D.D...T.D...T...', 100], saidi: ['صعيدي', 'D.T...D.D...T...', 112], malfuf: ['ملفوف', 'D..T..T.D..T..T.', 120], ayoub: ['أيوب', 'D..kD.T.D..kD.T.', 116], fallahi: ['فلاحي', 'DkT.TkD.DkT.TkD.', 126] };
export const L = { D: 'دم', T: 'تك', k: 'كا' }, KEY = ['D', 'T', 'k'];
export const grid = (p) => [...p].map((c) => c === '.' ? null : c);
export const cycle = (v) => v === null ? 'D' : KEY[KEY.indexOf(v) + 1] || null;
export const name = (g) => { const p = g.map((c) => c || '.').join(''); return Object.values(BEAT).find((b) => b[1] === p)?.[0] || 'إيقاعك'; };
export const say = (g) => g.filter(Boolean).map((c) => L[c]).join(' ') || 'فاضي';
export const step = (bpm) => 60 / bpm / 4; // seconds per sixteenth
/** Light swing: every second step lands a touch late, up to a third of a step. */
export const at = (i, bpm, sw) => i * step(bpm) + (i % 2 ? step(bpm) * sw / 300 : 0);
export const seed = () => ({ v: 1, g: grid(BEAT.maqsum[1]), bpm: 108, sw: 15, sag: true, mine: null });
