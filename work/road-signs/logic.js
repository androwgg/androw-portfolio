// Road sign trainer. A sign you miss comes back sooner. No DOM here.
export const KIND = { warn: 'تحذير', ban: 'منع', must: 'إلزام', info: 'إرشاد' };
export const SIGNS = [
  { id: 'curve', k: 'warn', n: 'منحنى لليمين', d: 'هدّي قبل المنحنى مش جواه، ومتتخطاش.' }, { id: 'bump', k: 'warn', n: 'مطب صناعي', d: 'هدّي بدري وسيب مسافة للي وراك.' }, { id: 'walk', k: 'warn', n: 'عبور مشاة', d: 'استعد تقف، الأولوية للي بيعدي.' }, { id: 'kids', k: 'warn', n: 'أطفال أو مدرسة', d: 'هدّي أوي، الطفل ممكن يجري فجأة.' }, { id: 'light', k: 'warn', n: 'إشارة ضوئية قدامك', d: 'جهّز رجلك على الفرامل.' }, { id: 'narrow', k: 'warn', n: 'الطريق بيضيق', d: 'ادخل واحد واحد، ومتزاحمش.' }, { id: 'slip', k: 'warn', n: 'طريق زلق', d: 'هدّي ومتضغطش فرامل مرة واحدة.' }, { id: 'train', k: 'warn', n: 'مزلقان سكة حديد', d: 'وقّف وبص يمين وشمال حتى لو مفتوح.' },
  { id: 'noentry', k: 'ban', n: 'ممنوع الدخول', d: 'الاتجاه ده جاي عليك، متدخلش.' }, { id: 'stop', k: 'ban', n: 'قف', d: 'وقوف كامل، وبعدين كمّل لما الطريق يفضى.' }, { id: 'sp60', k: 'ban', n: 'أقصى سرعة 60', d: '60 هي الحد الأعلى، مش السرعة المطلوبة.' }, { id: 'nopark', k: 'ban', n: 'ممنوع الانتظار', d: 'تنزّل راكب وتمشي، بس متركنش.' }, { id: 'nostop', k: 'ban', n: 'ممنوع الوقوف والانتظار', d: 'خطين متقاطعين يعني ولا حتى ثانية.' }, { id: 'nouturn', k: 'ban', n: 'ممنوع الدوران للخلف', d: 'كمّل لأقرب دوران مسموح.' }, { id: 'nopass', k: 'ban', n: 'ممنوع التخطي', d: 'خليك ورا اللي قدامك لحد نهاية المنع.' }, { id: 'nohorn', k: 'ban', n: 'ممنوع استخدام الكلاكس', d: 'غالبًا جنب مستشفى أو مدرسة.' },
  { id: 'right', k: 'must', n: 'اتجاه إجباري لليمين', d: 'مفيش اختيار تاني من التقاطع ده.' }, { id: 'ahead', k: 'must', n: 'اتجاه إجباري للأمام', d: 'ممنوع تلف يمين أو شمال.' }, { id: 'round', k: 'must', n: 'دوران إجباري في الميدان', d: 'لف مع اتجاه الأسهم.' }, { id: 'bike', k: 'must', n: 'مسار دراجات', d: 'المسار ده للعجل بس.' },
  { id: 'park', k: 'info', n: 'مكان انتظار', d: 'الركن هنا مسموح.' }, { id: 'hosp', k: 'info', n: 'مستشفى', d: 'هدّي ومتستخدمش الكلاكس.' }, { id: 'dead', k: 'info', n: 'طريق مسدود', d: 'مفيش خروج من الناحية التانية.' }, { id: 'fuel', k: 'info', n: 'محطة وقود', d: 'البنزينة قدامك.' }];
export const EXAM = { n: 12, pass: 10, sec: 20 };
const rnd = (d) => { d.r = (d.r * 48271) % 2147483647; return d.r / 2147483647; };
export function mix(d, l) { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(rnd(d) * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }
/** Wrong answers come from the same kind first, because those are the ones people mix up. */
export function options(d, id) { const s = SIGNS.find((x) => x.id === id), same = mix(d, SIGNS.filter((x) => x.k === s.k && x !== s)), rest = mix(d, SIGNS.filter((x) => x.k !== s.k)); return mix(d, [s, ...same.slice(0, 2), rest[0]]).map((x) => x.id); }
/** box 0 = new or missed, 3 = known. The lowest box goes first, never the same sign twice in a row. */
export function pick(d) { const l = SIGNS.filter((x) => x.id !== d.q?.id), low = Math.min(...l.map((x) => d.box[x.id] || 0)), id = mix(d, l.filter((x) => (d.box[x.id] || 0) === low))[0].id; d.q = { id, o: options(d, id), a: null }; }
export function answer(d, id) { if (d.q.a) return false; d.q.a = id; const ok = id === d.q.id; d.box[d.q.id] = ok ? Math.min(3, (d.box[d.q.id] || 0) + 1) : 0; return ok; }
export const known = (d) => SIGNS.filter((x) => (d.box[x.id] || 0) >= 2).length;
export function begin(d) { d.ex = { i: 0, l: mix(d, SIGNS).slice(0, EXAM.n).map((x) => ({ id: x.id, o: options(d, x.id), a: null })), left: EXAM.sec, over: false }; }
/** Answer the current exam question. null means the time ran out. */
export function take(d, id) { const e = d.ex; if (!e || e.over) return; e.l[e.i].a = id ?? '-'; if (e.l[e.i].a !== e.l[e.i].id) d.box[e.l[e.i].id] = 0; e.i++; e.left = EXAM.sec; if (e.i >= EXAM.n) e.over = true; }
export const result = (e) => { const ok = e.l.filter((x) => x.a === x.id).length; return { ok, pass: ok >= EXAM.pass, bad: e.l.filter((x) => x.a !== x.id) }; };
export const seed = () => { const d = { v: 1, r: 9173, view: 'learn', box: {}, q: null, ex: null, k: 'warn' }; pick(d); return d; };
