// Tutoring centre that is paid per session: door, timetable, settlement. Money in whole pounds. No DOM here.
export const DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
export const ROOMS = ['قاعة 1', 'قاعة 2', 'قاعة 3'];
export const mins = (t) => { const [a, b] = t.split(':').map(Number); return a * 60 + b; };
export const group = (d, id) => d.groups.find((g) => g.id === id);
export const teacher = (d, id) => d.teachers.find((t) => t.id === id);
export const student = (d, code) => d.students.find((s) => s.code === code);
/** A student at the door. pay: 'cash' | 'later' | 'free' */
export function enter(d, code, pay = 'cash') {
  const s = student(d, +code), g = group(d, d.now); if (!s) return { er: 'الكود ده مش متسجل' };
  if (d.closed.some((c) => c.g === d.now)) return { er: 'الحصة دي اتقفلت خلاص' };
  if (d.door.some((x) => x.g === d.now && x.s === s.code)) return { er: `${s.n} دخل قبل كده` };
  if (inside(d, g.id).length >= g.cap) return { er: 'القاعة كملت' };
  const guest = s.g !== d.now, price = pay === 'free' ? 0 : teacher(d, g.t).price;
  if (guest && group(d, s.g).t !== g.t) return { er: `${s.n} مش مع المدرس ده، مجموعته ${teacher(d, group(d, s.g).t).n}` };
  d.door.push({ g: d.now, s: s.code, price, paid: pay === 'cash' ? price : 0, guest }); if (pay === 'later') s.owes += price;
  return { s, guest, price };
}
export function leave(d, code) { const i = d.door.findIndex((x) => x.g === d.now && x.s === code); if (i < 0) return; const x = d.door[i]; if (x.paid < x.price) student(d, code).owes -= x.price - x.paid; d.door.splice(i, 1); }
export const inside = (d, g) => d.door.filter((x) => x.g === g);
export const absent = (d, g) => d.students.filter((s) => s.g === g && !d.door.some((x) => x.g === g && x.s === s.code));
export function settle(d, s) { const v = s.owes; if (v) { d.late += v; s.owes = 0; } return v; }
/** The teacher's cut is on what was due, free students excluded. What students still owe stays on the centre. */
export function bill(d, gid) {
  const l = inside(d, gid), t = teacher(d, group(d, gid).t), due = l.reduce((a, x) => a + x.price, 0), cash = l.reduce((a, x) => a + x.paid, 0), cut = Math.round(due * t.share / 100);
  return { n: l.length, free: l.filter((x) => !x.price).length, due, cash, cut, centre: due - cut, drawer: cash - cut };
}
export function close(d, gid) { const b = bill(d, gid); if (!b.n) return { er: 'مفيش حد دخل الحصة دي' }; d.closed.push({ g: gid, ...b }); const nx = d.groups.filter((g) => g.d === group(d, gid).d && !d.closed.some((c) => c.g === g.id)).sort((a, b) => mins(a.at) - mins(b.at))[0]; if (nx) d.now = nx.id; return b; }
/** What stops this slot: same room, or same teacher, at an overlapping time. */
export function clash(d, x) {
  const a = mins(x.at), b = a + x.len; if (a < 600 || b > 1320) return 'السنتر بيفتح من 10 الصبح لـ 10 بالليل';
  for (const g of d.groups) { if (g.id === x.id || g.d !== x.d) continue; const c = mins(g.at), e = c + g.len; if (a < e && c < b) { if (g.r === x.r) return `${ROOMS[g.r]} مشغولة بـ ${g.n}`; if (g.t === x.t) return `${teacher(d, g.t).n} عنده ${g.n} في نفس الوقت`; } }
  return null;
}
/** Rooms with space for this teacher at that time, and the next free start in the chosen room. */
export function firstFree(d, x) { for (let m = mins(x.at); m + x.len <= 1320; m += 30) { const at = `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; if (!clash(d, { ...x, at })) return at; } return null; }
export function addGroup(d, x) { if (!x.n.trim()) return { er: 'اكتب اسم المجموعة' }; const c = clash(d, x); if (c) return { er: c }; d.groups.push({ ...x, n: x.n.trim(), id: Math.max(...d.groups.map((g) => g.id)) + 1 }); return {}; }
const N = ['يوسف عماد', 'مريم سامح', 'كيرلس مجدي', 'سلمى حاتم', 'عمر شريف', 'جنى وائل', 'مينا رأفت', 'نور خالد', 'حبيبة علاء', 'زياد أشرف', 'ملك طارق', 'بولا ناجي', 'هنا مصطفى', 'أحمد رضا', 'فرح هاني', 'مازن وليد', 'ساندي عادل', 'علي جمال'];
export function seed() {
  const d = { v: 1, tab: 'door', now: 1, day: 0, late: 0, closed: [], door: [],
    teachers: [{ id: 1, n: 'أ. حسام فؤاد', sub: 'رياضة', price: 60, share: 70 }, { id: 2, n: 'أ. ماريان نبيل', sub: 'إنجليزي', price: 50, share: 65 }, { id: 3, n: 'أ. طارق سعد', sub: 'فيزيا', price: 75, share: 75 }],
    groups: [{ id: 1, n: 'رياضة تالتة ثانوي', t: 1, d: 0, at: '14:00', len: 120, r: 0, cap: 12 }, { id: 2, n: 'إنجليزي تانية ثانوي', t: 2, d: 0, at: '16:30', len: 90, r: 0, cap: 10 }, { id: 3, n: 'فيزيا تالتة ثانوي', t: 3, d: 0, at: '14:00', len: 120, r: 1, cap: 12 }, { id: 4, n: 'رياضة تانية ثانوي', t: 1, d: 0, at: '17:00', len: 120, r: 1, cap: 12 }, { id: 5, n: 'رياضة تالتة، مجموعة 2', t: 1, d: 2, at: '15:00', len: 120, r: 0, cap: 12 }, { id: 6, n: 'إنجليزي تالتة ثانوي', t: 2, d: 2, at: '13:00', len: 90, r: 1, cap: 10 }, { id: 7, n: 'فيزيا تانية ثانوي', t: 3, d: 3, at: '16:00', len: 120, r: 2, cap: 12 }, { id: 8, n: 'إنجليزي تالتة، مراجعة', t: 2, d: 4, at: '18:00', len: 90, r: 0, cap: 10 }, { id: 9, n: 'فيزيا تالتة، مراجعة', t: 3, d: 5, at: '12:00', len: 120, r: 0, cap: 12 }],
    students: N.map((n, i) => ({ code: 101 + i, n, g: i < 8 ? 1 : i < 11 ? 5 : i < 14 ? 3 : i < 16 ? 2 : 4, owes: { 3: 120, 6: 60, 12: 75 }[i] || 0 })) };
  for (const c of [101, 103, 105]) enter(d, c); return d;
}
