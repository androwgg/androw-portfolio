// Reads a lesson on the device: picks the sentences that matter, the terms, and makes questions. No DOM, no network.
import { norm } from '../_kit/kit.js';
const STOP = new Set('في من على الى عن مع هذا هذه ذلك تلك التي الذي الذين ما لا لم لن ان انه انها كان كانت يكون تكون قد كل بعض اي او ثم حيث بين عند عندما اذا كما لكن بل هو هي هم نحن انا انت فيها فيه منها منه عليها عليه لها له بها به لذلك ايضا غير بعد قبل حتى خلال اكثر اقل يتم تم وهو وهي وهذا اللي ده دي مش بس يعني عشان كده زي لو اما فقط نفس حول ضد دون سوى منذ مثل تسمى تمر the a an of to in is are and or for on with as by it this that be from at which تزيد تقل يزيد يقل تحدث يحدث داخل وحدتها وحدته تساوي يكون'.split(' ').map(norm));
/** the word without the joined letters in front, so "والضوء" and "ضوء" count as one */
export function stem(w) {
  w = norm(w).replace(/[^\u0621-\u064aa-z0-9]/g, '');
  if (w.length > 4) w = w.replace(/^(وال|بال|فال|كال|ولل|لل|ال)/, ''); if (w.length > 4 && /^[وف]/.test(w) && !/^(وظ|وح|وز|وق|وس|فع|فر|فل|فو|في)/.test(w)) w = w.slice(1);
  return w.length > 4 ? w.replace(/(ات|ها|ين|ون|يه|ه)$/, '') : w;
}
export const words = (t) => t.split(/[\s،,.:؛;!?؟()«»"'\-–/]+/).filter(Boolean).map((raw) => ({ raw, k: stem(raw) })).filter((x) => x.k.length > 1 && !STOP.has(norm(x.raw)) && !STOP.has(x.k));
const DEF = /(^|\s)(هو|هي|هما|تعرف|يعرف|يعني|يسمى|تسمى|عبارة عن|is|are|means)(\s|$)/;
export function parse(text) {
  const out = []; let head = '';
  text.replace(/\r/g, '').split(/\n+/).map((x) => x.trim()).filter(Boolean).forEach((p, pi) => {
    if (p.length < 60 && !/[.،؛:!؟?]$/.test(p)) { head = p; out.push({ t: p, head: true, p: pi }); return; }
    for (const t of p.match(/[^.!؟?؛]+(?:\.(?=\d)[^.!؟?؛]+)*[.!؟?؛]*/g) || []) { const x = t.trim(); if (x.length > 1) out.push({ t: x, h: head, p: pi }); }
  }); return out.map((x, i) => ({ ...x, i }));
}
export function read(text) {
  const all = parse(text), sent = all.filter((x) => !x.head).map((x) => ({ ...x, w: words(x.t) })), tf = {}, form = {};
  for (const s of sent) for (const w of s.w) { tf[w.k] = (tf[w.k] || 0) + 1; (form[w.k] ??= {})[w.raw] = (form[w.k][w.raw] || 0) + 1; }
  const heads = new Set(all.filter((x) => x.head).flatMap((x) => words(x.t).map((w) => w.k))), max = Math.max(1, ...Object.values(tf));
  sent.forEach((s, n) => {
    const u = [...new Set(s.w.map((w) => w.k))]; s.u = u; const first = n === 0 || sent[n - 1].p !== s.p;
    s.why = []; let v = u.reduce((a, k) => a + tf[k] / max + (heads.has(k) ? 0.35 : 0), 0) / Math.sqrt(Math.max(5, u.length));
    if (first) { v += 0.25; s.why.push('أول الفقرة'); } if (DEF.test(norm(s.t))) { v += 0.35; s.why.push('فيها تعريف'); } if (/\d/.test(s.t)) { v += 0.15; s.why.push('فيها رقم'); }
    if (u.some((k) => tf[k] >= Math.max(3, max * 0.6))) s.why.push('فيها كلمة متكررة'); s.v = v;
  });
  // two words that keep coming together are one term: "البناء الضوئي", not "البناء"
  const pair = {}; for (const s of sent) s.w.forEach((w, i) => { const y = s.w[i + 1]; if (y && s.t.includes(w.raw + ' ' + y.raw) && !/\d/.test(w.raw + y.raw)) { const q = (pair[w.k + ' ' + y.k] ??= { n: 0, t: w.raw + ' ' + y.raw }); q.n++; if (w.raw.length + y.raw.length < q.t.length - 1) q.t = w.raw + ' ' + y.raw; } });
  const clean = (t) => t.replace(/^(وال|فال|بال|كال)/, 'ال').replace(/^و(?=.{4})/, ''), terms = [], taken = new Set();
  for (const [k, q] of Object.entries(pair).sort((a, b) => b[1].n - a[1].n)) { const [x, y] = k.split(' '); if (q.n < 2 || taken.has(x) || taken.has(y) || x === y || q.n < Math.min(tf[x], tf[y]) * 0.6) continue; taken.add(x); taken.add(y); terms.push({ k: x, k2: y, n: q.n, score: q.n * 2 + (heads.has(x) ? 2 : 0), t: clean(q.t) }); }
  for (const [k, n] of Object.entries(tf)) if (n > 1 && k.length > 2 && !/^\d/.test(k) && !taken.has(k)) terms.push({ k, n, score: n + (heads.has(k) ? 1 : 0), t: clean(Object.entries(form[k]).sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0][0]) });
  terms.sort((a, b) => b.score - a.score); terms.length = Math.min(12, terms.length);
  return { all, sent, terms, words: text.split(/\s+/).filter(Boolean).length };
}
/** Best sentences in reading order. Each pick lowers the value of sentences that repeat it. */
export function summary(doc, part) {
  const want = Math.max(2, Math.min(doc.sent.length, Math.round(doc.sent.length * part))), got = [], seen = new Set();
  while (got.length < want) { let b = null, bv = -1; for (const s of doc.sent) { if (got.includes(s)) continue; const rep = s.u.length ? s.u.filter((k) => seen.has(k)).length / s.u.length : 1, v = s.v * (1 - 0.6 * rep); if (v > bv) { bv = v; b = s; } } got.push(b); b.u.forEach((k) => seen.add(k)); }
  return got.sort((a, b) => a.i - b.i);
}
const has = (s, t) => s.u.includes(t.k) && (!t.k2 || s.w.some((w, i) => w.k === t.k && s.w[i + 1]?.k === t.k2));
/** A sentence with one key word taken out, and three other terms from the same file as wrong answers. */
export function quiz(doc, n = 6) {
  const used = new Set(), out = [];
  for (const s of [...doc.sent].filter((x) => x.w.length >= 5).sort((a, b) => b.v - a.v)) {
    if (out.length >= n) break; const t = doc.terms.find((x) => has(s, x) && !used.has(x.k)); if (!t) continue;
    const hit = s.w.filter((w) => w.k === t.k); if (hit.length !== 1) continue; const raw = t.k2 ? hit[0].raw + ' ' + s.w[s.w.indexOf(hit[0]) + 1].raw : hit[0].raw; if (!s.t.includes(raw)) continue; const wrong = doc.terms.filter((x) => x.k !== t.k && !s.u.includes(x.k)).slice(out.length % 3, out.length % 3 + 3); if (wrong.length < 3) continue;
    used.add(t.k); const at = (s.i * 7 + out.length) % 4, opts = wrong.map((x) => x.t); opts.splice(at, 0, raw); if (new Set(opts).size < 4) continue; out.push({ q: s.t.replace(raw, '......'), opts, a: at, i: s.i });
  } return out;
}
export const cards = (doc) => doc.terms.map((t) => { const s = doc.sent.filter((x) => has(x, t) && x.w.findIndex((w) => w.k === t.k) < 2 && DEF.test(norm(x.t))).sort((a, b) => b.v - a.v)[0]; return s && { t: t.t, d: s.t, i: s.i }; }).filter(Boolean).filter((c, i, l) => l.findIndex((x) => x.d === c.d) === i).slice(0, 8);
/** Answers only with sentences from the file. Nothing close enough means no answer. */
export function ask(doc, q) {
  const all = [...new Set(words(q).map((x) => x.k))].filter((k) => !/^(ايه|ليه|ازاي|كام|فين|مين|امت|اشرح|قول|عرف|كيف|لماذا|متي|ماذا|اين|فايد|فائد|وظيف|اهمي|معني|تعريف)/.test(k)); if (!all.length) return { empty: true };
  const near = (a, b) => { if (a === b) return true; let i = 0; while (i < a.length && a[i] === b[i]) i++; return i >= 3 && i >= Math.min(a.length, b.length) - 1 && Math.abs(a.length - b.length) < 3; };
  const l = doc.sent.map((s) => { const c = all.filter((k) => s.u.some((x) => near(k, x))).length / all.length; return { s, c, v: c + s.v * 0.05 + (DEF.test(norm(s.t)) && s.w.findIndex((w) => near(all[0], w.k) || near(all.at(-1), w.k)) < 2 ? 0.2 : 0) }; }).filter((x) => x.c > 0.6).sort((a, b) => b.v - a.v).slice(0, 2);
  return l.length ? { l: l.map((x) => x.s).sort((a, b) => a.i - b.i) } : { none: true };
}
/** Text of a .docx: a zip with word/document.xml inside. */
export async function docx(buf) {
  const v = new DataView(buf), b = new Uint8Array(buf); let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('zip');
  let p = v.getUint32(e + 16, true); for (let n = v.getUint16(e + 10, true); n--;) {
    const nl = v.getUint16(p + 28, true), name = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
    if (name === 'word/document.xml') {
      const at = v.getUint32(p + 42, true), from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), raw = b.subarray(from, from + v.getUint32(p + 20, true));
      if (v.getUint32(p + 24, true) > 2e7) throw new Error('big');
      const xml = v.getUint16(p + 10, true) ? await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : new TextDecoder().decode(raw);
      return xml.split(/<\/w:p>/).map((x) => (x.match(/<w:t[ >][^<]*|<w:t>[^<]*/g) || []).map((y) => y.replace(/^<w:t[^>]*>/, '')).join('')).join('\n').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
    } p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  } throw new Error('doc');
}
const BIO = `البناء الضوئي
البناء الضوئي هو العملية التي يصنع بها النبات غذاءه مستخدمًا طاقة الضوء. يحدث البناء الضوئي داخل البلاستيدات الخضراء الموجودة في خلايا الورقة. تحتوي البلاستيدات على صبغة الكلوروفيل، وهي التي تمتص الضوء وتعطي الورقة لونها الأخضر.
ما يحتاجه النبات
يحتاج النبات إلى ثاني أكسيد الكربون والماء والضوء. يدخل ثاني أكسيد الكربون من فتحات صغيرة في الورقة تسمى الثغور. يمتص الجذر الماء من التربة، ثم ينتقل الماء إلى الورقة عبر أوعية الخشب. يقفل النبات الثغور في الجو الحار حتى لا يفقد الماء، فيقل دخول ثاني أكسيد الكربون.
مراحل العملية
تمر العملية بمرحلتين. التفاعلات الضوئية هي المرحلة الأولى، وتحدث في أغشية الثايلاكويد داخل البلاستيدات. في التفاعلات الضوئية ينشطر الماء ويخرج الأكسجين، وتخزن الطاقة في مركبات ATP وNADPH. حلقة كالفن هي المرحلة الثانية، وتحدث في الستروما ولا تحتاج إلى الضوء مباشرة. تستخدم حلقة كالفن الطاقة المخزنة لتحويل ثاني أكسيد الكربون إلى سكر.
العوامل المؤثرة
تزيد سرعة البناء الضوئي كلما زادت شدة الضوء حتى تصل إلى حد ثابت. تؤثر درجة الحرارة أيضًا لأن الإنزيمات تبطؤ في البرد وتتلف في الحرارة الشديدة. إذا قل أحد العوامل صار هو العامل المحدد، حتى لو توفرت بقية العوامل.
أهمية العملية
ينتج البناء الضوئي الأكسجين الذي تتنفسه الكائنات الحية. السكر الناتج هو مصدر الطاقة الأول في معظم السلاسل الغذائية.`;
const OHM = `قانون أوم
قانون أوم هو العلاقة بين فرق الجهد وشدة التيار والمقاومة في الدائرة الكهربية. ينص القانون على أن شدة التيار تتناسب طرديًا مع فرق الجهد عند ثبوت درجة الحرارة. تكتب العلاقة على الصورة V = I × R.
الكميات والوحدات
شدة التيار هي كمية الشحنة التي تمر في الثانية الواحدة، ووحدتها الأمبير. فرق الجهد هو الشغل المبذول لنقل وحدة الشحنة بين نقطتين، ووحدته الفولت. المقاومة هي ممانعة الموصل لمرور التيار، ووحدتها الأوم.
مثال
إذا وصلنا مقاومة 6 أوم ببطارية فرق جهدها 12 فولت، فإن شدة التيار تساوي 2 أمبير. إذا تضاعف فرق الجهد تضاعفت شدة التيار مع بقاء المقاومة ثابتة.
العوامل المؤثرة على المقاومة
تزيد المقاومة كلما زاد طول الموصل. تقل المقاومة كلما زادت مساحة مقطع الموصل. تختلف المقاومة أيضًا باختلاف نوع مادة الموصل. تزيد مقاومة الفلزات عندما ترتفع درجة الحرارة.
التوصيل
في التوصيل على التوالي يمر نفس التيار في كل المقاومات، والمقاومة الكلية هي مجموعها. في التوصيل على التوازي يكون فرق الجهد متساويًا على كل فرع، وتكون المقاومة الكلية أصغر من أصغر مقاومة.`;
export const seed = () => ({ v: 1, cur: 'bio', part: 0.3, tab: 'sum', docs: [{ id: 'bio', n: 'أحياء، البناء الضوئي.docx', t: BIO }, { id: 'ohm', n: 'فيزيا، قانون أوم.txt', t: OHM }], ans: {}, chat: {}, know: {} });
