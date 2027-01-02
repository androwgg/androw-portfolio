// A water meter that moves while nobody uses water means a leak. Closing one valve at a time shows where.
export const DROPS = 4000; // a quarter of a millilitre each, the USGS estimate
export const SPOTS = [{ id: 'wc', t: 'سيفون الحمام', fix: 'غالبًا جلدة السيفون. حط نقط لون أكل في الخزان واستنى 10 دقايق من غير ما تشد: لو اللون نزل في القاعدة يبقى هي.' }, { id: 'sink', t: 'حوض المطبخ', fix: 'بص تحت الحوض على الوصلات، وغيّر جلدة الحنفية لو بتنقّط.' }, { id: 'heat', t: 'السخان', fix: 'شوف بلف الأمان والوصلة اللي تحته.' }, { id: 'wash', t: 'الغسالة', fix: 'المحبس أو الخرطوم اللي ورا الغسالة.' }];
/** litres an hour that still pass, with these valves closed */
export const flow = (leaks, shut) => SPOTS.reduce((n, x) => n + (shut.includes(x.id) ? 0 : leaks[x.id] || 0), 0);
/** each valve you close tells you something only if the flow changed */
export const told = (leaks, shut) => SPOTS.filter((x) => shut.includes(x.id)).map((x) => ({ ...x, leak: (leaks[x.id] || 0) > 0 }));
export function home(a, b, hours) { if (!(b >= a) || !(hours > 0)) return null; const hour = (b - a) * 1000 / hours; return { hour, month: hour * 720 / 1000, leak: b - a >= 0.0005 }; }
export const drip = (perMin) => perMin * 1440 / DROPS;
const PUZZLES = [{ wc: 14 }, { heat: 6 }, { sink: 3, wc: 11 }, { wash: 9 }];
export const puzzle = (n) => PUZZLES[n % PUZZLES.length];
export const seed = () => ({ v: 1, n: 0, shut: [], a: 482.316, b: 482.344, h: 2, d: 40 });
