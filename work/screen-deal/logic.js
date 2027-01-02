// Ends screen time at the end of an episode, not in the middle of one. The family sets the budget.
export const TOKEN = 15, DAYS = ['السبت', 'الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة'];
export const hm = (m) => { m = ((m % 1440) + 1440) % 1440; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
/** whole episodes that fit before the time is used and before the quiet hour ahead of bed */
export function fit(q) { const room = Math.max(0, Math.min(q.tokens * TOKEN, q.bed - 60 - q.start)), n = Math.floor(room / q.ep), mins = n * q.ep; return { n, mins, end: q.start + mins, used: Math.ceil(mins / TOKEN), bed: q.tokens * TOKEN > q.bed - 60 - q.start }; }
/** UK guidance for under fives (March 2026). Above that there is no single number, so it stays the family's decision */
export function advice(age, perDay) { if (age < 2) return 'تحت السنتين: الأحسن من غير شاشات، إلا حاجة بتعملوها سوا زي مكالمة جدو.'; if (age < 5) return perDay > 60 ? 'من سنتين لخمسة، النصيحة البريطانية: حاول متزودش عن ساعة في اليوم.' : null; return null; }
export const left = (d) => d.week - d.used.reduce((a, b) => a + b, 0);
export function spend(d, n) { if (n > left(d) || n < 1) return false; d.used[d.day] += n; return true; }
export const INSTEAD = ['نلعب دور كوتشينة', 'يساعد في العشا', 'ننزل نتمشى ربع ساعة', 'يحكيلي الحلقة كانت عن إيه'];
export const seed = () => ({ v: 1, name: 'ياسين', age: 7, week: 28, day: 2, used: [4, 3, 0, 0, 0, 0, 0], tokens: 4, ep: 22, start: 1080, bed: 1260, alt: 0 });
