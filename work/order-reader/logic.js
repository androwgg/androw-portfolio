import { norm, digits, mobile } from '../_kit/kit.js';
// Reads a free text grocery order with plain rules. No model and no network. No DOM here.
export const ITEMS = [
  { id: 'rice', n: 'رز', w: ['رز', 'ارز'], u: 'كيلو', p: 34, d: 1 }, { id: 'sugar', n: 'سكر', w: ['سكر'], u: 'كيلو', p: 36, d: 1 }, { id: 'oil', n: 'زيت', w: ['زيت'], u: 'إزازة', p: 78 }, { id: 'milk', n: 'لبن', w: ['لبن', 'حليب'], u: 'كيلو', p: 42, d: 1 },
  { id: 'eggs', n: 'بيض', w: ['بيض'], u: 'طبق', p: 155 }, { id: 'pasta', n: 'مكرونة', w: ['مكرونه', 'مكرونة'], u: 'كيس', p: 18 }, { id: 'tea', n: 'شاي', w: ['شاي'], u: 'باكو', p: 25 }, { id: 'white', n: 'جبنة بيضا', w: ['جبنه بيضا', 'جبنه بيضه', 'جبنه بيضاء'], u: 'كيلو', p: 130, d: 1 },
  { id: 'rumi', n: 'جبنة رومي', w: ['جبنه رومي', 'رومي'], u: 'كيلو', p: 310, d: 1 }, { id: 'tomato', n: 'طماطم', w: ['طماطم', 'قوطه'], u: 'كيلو', p: 20, d: 1 }, { id: 'potato', n: 'بطاطس', w: ['بطاطس'], u: 'كيلو', p: 17, d: 1 }, { id: 'bread', n: 'عيش فينو', w: ['عيش فينو', 'فينو'], u: 'رغيف', p: 3 }];
const FRAC = { نص: 0.5, نصف: 0.5, ربع: 0.25, تلت: 1 / 3 }, WORD = { واحد: 1, واحده: 1, اتنين: 2, اثنين: 2, تلاته: 3, تلات: 3, ثلاثه: 3, اربعه: 4, اربع: 4, خمسه: 5, خمس: 5, سته: 6, ست: 6, سبعه: 7, سبع: 7, تمنيه: 8, تمن: 8, تسعه: 9, عشره: 10, عشر: 10, دسته: 12 };
const DUAL = { كيلوين: 2, ازازتين: 2, كيسين: 2, طبقين: 2, باكوين: 2, رغيفين: 2, كرتونتين: 2 }, UNIT = ['كيلو', 'ك', 'جرام', 'جم', 'ازازه', 'ازايز', 'كيس', 'اكياس', 'طبق', 'اطباق', 'باكو', 'بواكي', 'رغيف', 'ارغفه', 'كرتونه'];
const ONE = ['كيلو', 'ازازه', 'كيس', 'طبق', 'باكو', 'رغيف'];
/** "2 كيلو ونص" -> 2.5, "نص كيلو" -> .5, "250 جرام" -> .25. Returns null when nothing was said. */
export function qty(t) {
  const w = norm(t).replace(/(\d)([^\d\s.,/])/g, '$1 $2').split(/\s+/), g = w.some((x) => x === 'جرام' || x === 'جم'); let v = null;
  for (let x of w) { const and = x.startsWith('و') && FRAC[x.slice(1)] !== undefined; if (and) x = x.slice(1); const n = /^\d+([.,]\d+)?$/.test(x) ? +x.replace(',', '.') : FRAC[x] ?? WORD[x] ?? DUAL[x]; if (n === undefined) continue; if (v === null) v = and && w.some((y) => UNIT.includes(y)) ? 1 + n : n; else if (and) v += n; else if (FRAC[x] === undefined) break; }
  return v === null ? (w.some((x) => ONE.includes(x)) ? 1 : null) : g ? v / 1000 : v;
}
const has = (t, w) => new RegExp(`(^|\\s)(و|ال|وال)?${w}(\\s|$)`).test(t);
export function read(text) {
  const out = { lines: [], ask: [], phone: null, addr: null, when: null }, raw = digits(text), ph = raw.match(/(?:\+?20|0020)?\s*0?1[0125](?:[\s-]*\d){8}(?!\d)/); if (ph) out.phone = mobile(ph[0]);
  let body = ph ? raw.replace(ph[0], ' ') : raw; const ad = body.match(/(?:العنوان|عنواني|عنوان|على|ع)\s*:?\s*((?:شارع|ش\s|عمارة|برج|حي|ميدان|كورنيش)[^\n]*)/) || body.match(/(?:العنوان|عنواني)\s*:?\s*([^\n]+)/); if (ad) { out.addr = ad[1].trim(); body = body.replace(ad[0], '\n'); }
  const wh = body.match(/(?:الساعة|الساعه)\s*(\d{1,2})(?:\s*(?:ص|م|الصبح|العصر|المغرب|بالليل|العشا|الضهر))?/); if (wh) { out.when = wh[0].trim(); body = body.replace(wh[0], ' '); }
  // a new item starts at a line, a comma, or at "و" before a number, a fraction or a known item
  const words = ITEMS.flatMap((x) => x.w), lead = new RegExp(`\\s+و\\s*(?=\\d|(?:${[...Object.keys(WORD), ...Object.keys(DUAL), ...UNIT.filter((u) => u.length > 2), ...words].join('|')})(?:\\s|$)|(?:نص|ربع)\\s+(?:كيلو|طبق|باكو|كيس))`, 'g');
  for (const part of body.split(/[\n،,؛;]+|\.(?!\d)/).flatMap((x) => norm(x).replace(lead, '\n').split('\n'))) {
    const t = part.trim().replace(/^و(?=\d|نص |نصف |ربع |تلت |كيلو|طبق|باكو|كيس|ازاز)/, ''); if (!t) continue; const it = ITEMS.filter((x) => x.w.some((w) => has(t, w))).sort((a, b) => Math.max(...b.w.map((w) => (has(t, w) ? w.length : 0))) - Math.max(...a.w.map((w) => (has(t, w) ? w.length : 0))))[0], q = qty(t);
    if (it) { const old = out.lines.find((l) => l.id === it.id), v = q === null ? 1 : it.d ? q : Math.max(1, Math.round(q)); if (old) old.q += v; else out.lines.push({ id: it.id, q: v, sure: q !== null }); }
    else if (has(t, 'جبنه')) out.ask.push({ t, or: ['white', 'rumi'], q: q ?? 1 }); else if (q !== null) out.ask.push({ t, or: [], q });
  }
  return out;
}
export const item = (id) => ITEMS.find((x) => x.id === id);
export const sum = (o) => o.lines.reduce((s, l) => s + l.q * item(l.id).p, 0);
export const SAMPLES = [
  { n: 'مدام إيمان', t: 'صباح الخير عايزة ٢ كيلو رز و كيلو ونص سكر وازازتين زيت\nونص كيلو جبنة رومي وطبق بيض\nالعنوان شارع الجيش عمارة 12 الدور التالت\n01000000012' },
  { n: 'أستاذ وليد', t: 'مساء الخير، ٣ كيس مكرونة، كيلو طماطم، 2 كيلو بطاطس، ربع كيلو جبنة، 10 رغيف فينو\nياريت الساعة 6 المغرب' },
  { n: 'أم يوسف', t: 'السلام عليكم ممكن لبن و 250 جرام جبنة بيضا وباكو شاي و2 كيلو موز\nعنواني حي السلام جنب المدرسة 0100 000 0034' }];
export const seed = () => ({ v: 1, i: 0, t: SAMPLES.map((x) => x.t), o: SAMPLES.map(() => null) });
