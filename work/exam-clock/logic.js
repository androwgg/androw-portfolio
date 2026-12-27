// The hall clock: who finishes when, and which notice is due. All times are minutes from midnight. No DOM here.
export const hm = (m) => { m = ((Math.floor(m) % 1440) + 1440) % 1440; const a = Math.floor(m / 60), b = m % 60; return `${a % 12 || 12}:${String(b).padStart(2, '0')} ${a >= 12 ? 'م' : 'ص'}`; };
export const parse = (t) => { const [a, b] = String(t).split(':').map(Number); return a * 60 + b; };
export const clock = (s) => { s = Math.max(0, Math.ceil(s)); const a = Math.floor(s / 3600), b = Math.floor(s % 3600 / 60), c = s % 60; return `${a}:${String(b).padStart(2, '0')}:${String(c).padStart(2, '0')}`; };
export const ends = (d) => ({ all: d.at + d.len, extra: d.at + d.len * (1 + d.ex / 100) });
export const NOTES = (d) => [[0, 'ابدأوا الإجابة'], [d.half, 'مسموح بالخروج'], [d.len - 15, 'باقي ربع ساعة'], [d.len - 5, 'باقي 5 دقايق'], [d.len, 'وقف كتابة']].filter(([m], i, l) => m >= 0 && m <= d.len && l.findIndex((x) => x[0] === m) === i).sort((a, b) => a[0] - b[0]);
/** now is in minutes, with fractions for seconds. */
export function look(d, now) { const t = now - d.at, e = ends(d), k = t < 0 ? 'soon' : t < d.len ? 'on' : d.ex && now < e.extra ? 'extra' : 'over', left = k === 'soon' ? -t : k === 'on' ? d.len - t : k === 'extra' ? e.extra - now : 0; const done = NOTES(d).filter(([m]) => m <= t); return { k, left: left * 60, pct: Math.max(0, Math.min(1, t / d.len)), note: done.length && t - done.at(-1)[0] < 5 ? done.at(-1)[1] : null, next: NOTES(d).find(([m]) => m > t) || null, last: k === 'on' && left <= 15 }; }
export const seed = () => ({ v: 1, sub: 'رياضيات 2', hall: 'لجنة 4', n: 86, at: 600, len: 120, half: 60, ex: 25, off: null });
