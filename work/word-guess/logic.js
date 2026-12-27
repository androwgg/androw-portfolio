// Five letters, six tries. Hamza, taa marbuta and alef maqsura are folded so spelling never costs a try. No DOM here.
export const WORDS = 'مدرسة مكتبة سيارة طيارة تفاحة فانوس مفتاح كنافة قطايف طعمية فلافل صابون تمساح عصفور غزالة زرافة جاموس بطيخة مانجو جوافة ليمون نعناع قرنفل ميدان كوبري تاكسي دكتور مهندس محامي جواهر سلسلة ساعات دولاب ستارة سجادة مراية ثلاجة غسالة فرشاة معجون منشار مسمار شاكوش خزانة حديقة بحيرة جزيرة سفينة مدينة حكاية رواية قصيدة برنامج صاروخ كاميرا'.split(' ').filter((w) => w.length === 5);
export const KEYS = ['ضصثقفغعهخحج', 'شسيبلاتنمك', 'دذرزوطظءئؤ'];
export const N = 5, TRIES = 6;
export const fold = (t) => t.replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
/** hit = right place, near = elsewhere in the word; repeated letters are counted once each. */
export function mark(guess, word) { const g = [...fold(guess)], w = [...fold(word)], r = g.map((c, i) => c === w[i] ? 'hit' : 'no'), left = w.filter((_, i) => r[i] !== 'hit'); g.forEach((c, i) => { if (r[i] === 'hit') return; const j = left.indexOf(c); if (j >= 0) { r[i] = 'near'; left.splice(j, 1); } }); return r; }
export const daily = (d = new Date()) => (Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5) * 17) % WORDS.length;
export const word = (d) => WORDS[d.w];
export function keys(d) { const o = {}; for (const g of d.g) mark(g, word(d)).forEach((m, i) => { const c = fold(g)[i]; if (m === 'hit' || (m === 'near' && o[c] !== 'hit') || !o[c]) o[c] = m; }); return o; }
export const state = (d) => d.g.length && fold(d.g[d.g.length - 1]) === fold(word(d)) ? 'won' : d.g.length >= TRIES ? 'lost' : 'on';
export function type(d, c) { if (state(d) !== 'on') return; if (c === 'del') d.cur = d.cur.slice(0, -1); else if (d.cur.length < N) d.cur += fold(c); }
export function enter(d) { if (state(d) !== 'on') return null; if (d.cur.length < N) return `ناقص ${N - d.cur.length} حروف`; if (d.g.some((g) => fold(g) === d.cur)) return 'جربتها قبل كده'; d.g.push(d.cur); d.cur = ''; const s = state(d); if (s !== 'on') { d.st.n++; if (s === 'won') { d.st.w++; d.st.r++; d.st.b = Math.max(d.st.b, d.st.r); } else d.st.r = 0; } return null; }
export const next = (d) => Object.assign(d, { w: (d.w + 7) % WORDS.length, g: [], cur: '' });
export const seed = () => ({ v: 1, w: daily(), g: ['مفتاح', 'حديقة'].filter((x) => x !== WORDS[daily()]), cur: '', st: { n: 0, w: 0, r: 0, b: 0 } });
