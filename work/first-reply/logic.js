// New customers wait in a line. Times are minutes since midnight; the shop answers from OPEN to CLOSE.
export const OPEN = 600, CLOSE = 1320, GOAL = 5, LATE = 30;
export const open = (t) => { const m = ((t % 1440) + 1440) % 1440; return m >= OPEN && m < CLOSE; };
/** minutes somebody really waited while the shop was open */
export function waited(from, to) { let w = 0; for (let t = from; t < to; t++) if (open(t)) w++; return w; }
export const mood = (w) => (w < GOAL ? 'hot' : w < LATE ? 'warm' : 'cold');
/** the free person with the least work, and among equals the one who got a customer longest ago */
export const turn = (team) => team.filter((p) => p.on).sort((a, b) => a.n - b.n || a.last - b.last)[0] || null;
export function give(d, id) { const c = d.l.find((x) => x.id === id), p = turn(d.team); if (!c || c.by || !p) return null; c.by = p.id; c.at = d.now; p.n++; p.last = d.now; return p; }
export const auto = (c, t) => open(t) ? null : `أهلاً ${c.who}، وصلتنا رسالتك. إحنا قافلين دلوقتي وبنفتح الساعة 10 الصبح، وإنت أول واحد هنرد عليه.\nلو مستعجل، اكتب "مستعجل" ونكلمك الليلة.`;
export function stats(d) { const a = d.l.filter((x) => x.by).map((x) => waited(x.from, x.at)).sort((p, q) => p - q), w = d.l.filter((x) => !x.by).map((x) => waited(x.from, d.now)); return { mid: a.length ? (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2 : null, quick: a.filter((x) => x < GOAL).length, done: a.length, wait: w.length, late: w.filter((x) => x >= LATE).length }; }
export const ASKS = ['عايز سعر مطبخ 3 متر', 'بتركّبوا في أكتوبر؟', 'الدولاب ده متاح أبيض؟', 'محتاج معاينة الأسبوع ده', 'بكام المتر من الخشب ده؟', 'عندكم تقسيط؟'], WHO = ['منى', 'حسام', 'دينا', 'طارق', 'رنا', 'شريف', 'نادية', 'عمرو'];
export function arrive(d) { const k = d.id++; d.l.push({ id: k, who: WHO[k % WHO.length], q: ASKS[k % ASKS.length], via: ['واتساب', 'الموقع', 'إعلان'][k % 3], from: d.now }); }
export const seed = () => ({ v: 1, now: 1005, id: 5, team: [{ id: 'a', n: 2, last: 940, on: true, t: 'سارة' }, { id: 'b', n: 1, last: 980, on: true, t: 'يوسف' }, { id: 'c', n: 1, last: 960, on: false, t: 'مي' }], l: [{ id: 1, who: 'أستاذ سمير', q: 'عايز سعر مطبخ 3 متر', via: 'واتساب', from: 963 }, { id: 2, who: 'هبة', q: 'بتركّبوا في أكتوبر؟', via: 'الموقع', from: 991 }, { id: 3, who: 'خالد', q: 'الدولاب ده متاح أبيض؟', via: 'إعلان', from: 1003 }, { id: 4, who: 'ريم', q: 'محتاجة معاينة', via: 'واتساب', from: 975, by: 'b', at: 980 }] });
