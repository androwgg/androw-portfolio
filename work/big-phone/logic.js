// What an older person needs on one screen: who to call, which medicine is due, and one way to ask for help.
export const COL = ['#ffd60a', '#7bd88f', '#8ecbff', '#ffb38a', '#f2a7c3', '#d9d2c5'];
export const seed = () => ({ v: 1, name: 'الحاجة نادية', size: 1, people: [{ n: 'محمود', r: 'ابني', p: '0100 000 0001', c: 2, sos: true }, { n: 'هبة', r: 'بنتي', p: '0100 000 0002', c: 1, sos: true }, { n: 'د. سمير', r: 'الدكتور', p: '0100 000 0003', c: 3 }, { n: 'الصيدلية', r: 'توصيل', p: '0100 000 0004', c: 4 }], meds: [{ n: 'الضغط', t: '09:00', note: 'قبل الفطار' }, { n: 'السكر', t: '14:00', note: 'بعد الغدا' }, { n: 'الضغط', t: '21:00', note: 'بعد العشا' }], took: {}, log: [] });
export const mins = (t) => +t.slice(0, 2) * 60 + +t.slice(3), key = (d, i) => d + '#' + i;
/** now: minutes since midnight. late after 30 minutes, due from 15 minutes before. */
export function meds(s, day, now) { return s.meds.map((m, i) => { const d = now - mins(m.t), done = !!s.took[key(day, i)]; return { ...m, i, done, state: done ? 'done' : d > 30 ? 'late' : d >= -15 ? 'due' : 'later', left: -d }; }).sort((a, b) => mins(a.t) - mins(b.t)); }
export const next = (L) => L.find((m) => m.state === 'late') || L.find((m) => m.state === 'due') || L.find((m) => m.state === 'later') || null;
/** Taking the same medicine twice in a day is refused. */
export const take = (s, day, i, at) => { if (s.took[key(day, i)]) return false; s.took[key(day, i)] = at; return true; };
export const sos = (s) => { const L = s.people.filter((p) => p.sos); return L.length ? L : s.people.slice(0, 1); };
export const part = (now) => now < 300 ? 'بالليل' : now < 720 ? 'الصبح' : now < 900 ? 'الضهر' : now < 1080 ? 'العصر' : now < 1200 ? 'المغرب' : 'بالليل';
