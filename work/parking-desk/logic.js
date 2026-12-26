// Car park desk: places, plates and the bill. No DOM here.
import { norm } from '../_kit/kit.js';
export const ROWS = ['A', 'B', 'C'], PER = 12, MIN = 6e4;
export const SPOTS = ROWS.flatMap((r) => Array.from({ length: PER }, (_, i) => r + (i + 1)));
/** The first hour is one price, every started hour after it another, and a full day never costs more than the cap. */
export function bill(R, ms) {
  const m = Math.floor(ms / MIN); if (m <= R.free) return { sum: 0, l: [`أول ${R.free} دقايق مجاني`] }; const h = Math.ceil(m / 60), days = Math.floor(h / 24), rest = h % 24, part = (n) => n <= 0 ? 0 : Math.min(R.cap, R.first + (n - 1) * R.next), l = [];
  if (days) l.push(`${days === 1 ? 'يوم كامل' : days === 2 ? 'يومين كاملين' : days + ' أيام كاملة'} بـ ${days * R.cap}`); if (rest) l.push(part(rest) === R.cap && R.first + (rest - 1) * R.next > R.cap ? `باقي المدة بحد أقصى ${R.cap}` : rest > 1 ? `أول ساعة بـ ${R.first}، و${rest === 2 ? 'ساعة' : rest === 3 ? 'ساعتين' : rest < 12 ? rest - 1 + ' ساعات' : rest - 1 + ' ساعة'} بعدها، الساعة بـ ${R.next}` : `ساعة بـ ${R.first}`); return { sum: days * R.cap + part(rest), l };
}
export const plate = (t) => { const x = norm(t).toUpperCase().replace(/[^\u0621-\u064aA-Z0-9]/g, ''), l = (x.match(/[^\d]/g) || []).join(' '), n = (x.match(/\d/g) || []).join(''); return { ok: /^\d{1,4}$/.test(n) && l.replace(/ /g, '').length >= 1 && l.replace(/ /g, '').length <= 3, l, n, k: l.replace(/ /g, '') + n }; };
export const inside = (D, k) => Object.entries(D.on).find(([, c]) => c.k === k);
/** Closest free place to the gate: low numbers first, across the rows. The two disabled places are only given when asked. */
export const near = (D, dis = false) => { const l = SPOTS.filter((s) => !D.on[s]).sort((a, b) => +a.slice(1) - +b.slice(1) || a.localeCompare(b)); return dis ? l.find((s) => D.dis.includes(s)) || null : l.find((s) => !D.dis.includes(s)) || null; };
export function enter(D, t, now, dis = false, sub = false) {
  const p = plate(t); if (!p.ok) return { er: 'اكتب الحروف والأرقام، زي: س ط ر 4821' }; const at = inside(D, p.k); if (at) return { er: `العربية دي جوه في ${at[0]}` }; const s = near(D, dis); if (!s) return { er: dis ? 'أماكن ذوي الإعاقة مشغولة' : 'الجراج كامل' };
  D.on[s] = { ...p, at: now, sub: sub || D.subs.some((x) => x.k === p.k && x.to > now) }; delete D.on[s].ok; return { s };
}
export function due(D, s, now) { const c = D.on[s]; if (!c) return null; const ms = now - c.at; return c.sub ? { sum: 0, l: ['مشترك شهري'], ms } : { ...bill(D.rate, ms), ms }; }
export function leave(D, s, now) { const b = due(D, s, now); if (!b) return null; const c = D.on[s]; delete D.on[s]; D.log.unshift({ l: c.l, n: c.n, s, sum: b.sum, ms: b.ms, out: now }); D.log.length = Math.min(D.log.length, 60); return b; }
export const span = (ms) => { const m = Math.max(0, Math.floor(ms / MIN)), h = Math.floor(m / 60); return h ? `${h} س ${m % 60} د` : `${m} د`; };
export const find = (D, q) => { const p = norm(q).toUpperCase().replace(/[^\u0621-\u064aA-Z0-9]/g, ''); return p ? Object.keys(D.on).filter((s) => D.on[s].k.includes(p)) : []; };
export function day(D, now) { const d0 = new Date(now); d0.setHours(0, 0, 0, 0); const l = D.log.filter((x) => x.out >= +d0); return { n: l.length, sum: l.reduce((a, x) => a + x.sum, 0) }; }
export function seed(now = Date.now()) {
  const c = (t, m, sub = false) => { const { ok, ...p } = plate(t); return { ...p, at: now - m * MIN, sub }; }, on = { A1: c('س ط ر 4821', 52), B1: c('ن ج 357', 185), C1: c('ط ع 9104', 8), A2: c('ق ل م 6622', 640), B2: c('ر 118', 96), C2: c('ب س د 7345', 1530), A4: c('ه و 2093', 240, true), B4: c('م ص ر 5510', 33), C5: c('د ق 846', 410), A6: c('ع ل 7721', 71), B7: c('ص ن 3308', 125, true), C8: c('ل ف ت 1960', 290), A9: c('ج ر 4417', 15) };
  const L = (t, s, m, sum, ago) => { const p = plate(t); return { l: p.l, n: p.n, s, ms: m * MIN, sum, out: now - ago * MIN }; };
  return { v: 1, rate: { free: 10, first: 20, next: 10, cap: 120 }, dis: ['A12', 'B12'], subs: [{ k: 'هو2093', to: now + 9 * 864e5 }, { k: 'صن3308', to: now + 21 * 864e5 }], on, sel: 'B1', log: [L('ف م 612', 'B3', 130, 40, 6), L('ك س 9078', 'A3', 45, 20, 19), L('ي ر 154', 'C3', 9, 0, 31)] };
}
