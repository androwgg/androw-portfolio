// Arabic (101) keyboard by physical key, so it works whatever layout the computer is on. No DOM here.
const row = (codes, chars, fing) => codes.split(' ').map((c, i) => ({ c, ch: chars.split(' ')[i], f: +fing[i] }));
export const ROWS = [
  row('KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight', 'ض ص ث ق ف غ ع ه خ ح ج د', '012334456777'),
  row('KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote', 'ش س ي ب ل ا ت ن م ك ط', '01233445677'),
  row('KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash', 'ئ ء ؤ ر لا ى ة و ز ظ', '0123344567')];
export const FING = ['الخنصر الشمال', 'البنصر الشمال', 'الوسطى الشمال', 'السبابة الشمال', 'السبابة اليمين', 'الوسطى اليمين', 'البنصر اليمين', 'الخنصر اليمين'];
export const EXTRA = { Backquote: 'ذ', Space: ' ' };
export const char = (code) => EXTRA[code] || ROWS.flat().find((k) => k.c === code)?.ch || null;
export const keyOf = (ch) => ch === ' ' ? { c: 'Space', ch, f: 8 } : ch === 'ذ' ? { c: 'Backquote', ch, f: 0 } : ROWS.flat().find((k) => k.ch === ch) || null;
export const LESSONS = [
  { id: 'home', t: 'الصف الأوسط', x: 'شسي بلا تنم كطم سيب بات نام لبس سلك شمس تمام مكتب كلب شباك' },
  { id: 'top', t: 'الصف اللي فوق', x: 'ضصث قفغ عهخ حجد قصص صدق فضة ضيف خشب حديد جديد عقد فهد صحيح' },
  { id: 'low', t: 'الصف اللي تحت', x: 'رور زوز ظهر وردة زيارة روى موزة وزير ظرف مرور كورة زرزور مئة' },
  { id: 'line', t: 'جمل كاملة', x: 'القهوة سخنة والشارع لسه فاضي ومفيش صوت غير العصافير' },
  { id: 'long', t: 'فقرة', x: 'صاحب المحل بيفتح بدري كل يوم ويرص البضاعة قدام الباب وبعدها يشغل الراديو ويستنى رزق اليوم' }];
const BANK = 'كتاب مدرسة بيت شارع سوق قطار مفتاح شمس قمر بحر نهر صديق طريق حديقة مطبخ سمك خبز ملح سكر ورد ظرف ضيف ذهب ثلج غزال فيل حصان جمل زيت عنب موز تمر ليمون ثوم بصل جزر خيار عصير قهوة شاي لبن محفظة نظارة حظ لحظة عضلات ضوء ثعلب مثلث ذراع ذكي جذع تلميذ غيمة صغير خاتم خوخ طبق مطر قطة فول عدس هدية هواء شاطئ دافئ لؤلؤ رؤية مستشفى مبنى قرى'.split(' ');
export const text = (d) => d.ls === 'weak' ? d.drill : (LESSONS.find((l) => l.id === d.ls) || LESSONS[0]).x;
export const start = (d, ls) => { d.ls = ls; d.i = 0; d.ms = 0; d.last = 0; d.bad = 0; d.wrong = false; d.done = null; };
/** One key press. Long pauses count as 3 seconds at most. A wrong key does not move on. */
export function press(d, ch, now) {
  const x = text(d); if (d.done || d.i >= x.length) return null; const want = x[d.i];
  if (d.i === 0 && !d.last) d.last = now; d.ms += Math.min(3000, now - d.last); d.last = now;
  const two = ch === 'لا' && x.slice(d.i, d.i + 2) === 'لا', ok = two || ch === want, s = d.st[want] ||= [0, 0]; if (want !== ' ') s[0]++;
  if (!ok) { d.bad++; if (want !== ' ') s[1]++; d.wrong = true; return false; }
  d.wrong = false; d.i += two ? 2 : 1; if (d.i >= x.length) { d.done = result(d); if (d.done.acc >= 90) d.best = Math.max(d.best, d.done.wpm); } return true;
}
export function result(d) { const n = d.i, m = d.ms / 60000; return { wpm: m > 0 ? Math.round(n / 5 / m) : 0, acc: n + d.bad ? Math.round(n / (n + d.bad) * 100) : 100 }; }
/** Letters missed most often, only ones with an actual miss. */
export const weak = (d, k = 4) => Object.entries(d.st).filter(([c, [n, b]]) => c !== ' ' && b > 0 && n > 0).map(([c, [n, b]]) => ({ c, r: b / n, b })).sort((a, b) => b.r - a.r || b.b - a.b).slice(0, k);
/** Real words with the most of those letters. */
export function drill(letters, n = 10) { const w = BANK.map((x, i) => ({ x, i, s: [...x].filter((c) => letters.includes(c)).length / x.length })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || a.i - b.i).slice(0, n).map((x) => x.x); while (w.length && w.length < 6) w.push(...w.slice(0, 6 - w.length)); return w.join(' '); }
export const seed = () => { const d = { v: 1, st: { ظ: [6, 3], ث: [8, 2], ؤ: [3, 1] }, best: 0, drill: '' }; start(d, 'home'); return d; };
