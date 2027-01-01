// Red flags of a fake job. Arabic spelling is flattened first, one letter to one letter, so every match keeps its place in the message.
const flat = (t) => t.replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').toLowerCase();
export const FLAGS = [
  { id: 'pay', w: 5, t: 'بيطلب فلوس منك', d: 'الشغل بيدّيك فلوس، مش بياخد. رسوم تدريب أو فيزا أو "تأمين" معناها وقّف الكلام.', re: /(رسوم|تحول|حول|تدفع|ادفع|دفع)[^.\n،؟!]{0,26}(جنيه|دولار|فيزا|تدريب|تامين|فودافون كاش|انستا ?باي|اشتراك|ملف)|registration fee|pay .{0,20}(fee|deposit)/g },
  { id: 'id', w: 4, t: 'عايز أوراقك بدري', d: 'صورة البطاقة ورقم الحساب بيتطلبوا وقت التعاقد، مش في أول رسالة.', re: /(صوره|رقم)\s+(البطاقه|بطاقتك|الباسبور|الحساب|حسابك|الكارت|الفيزا)|كود\s+(التحقق|التاكيد)|الرقم السري|id card|bank account|verification code/g },
  { id: 'off', w: 3, t: 'عايز ينقلك لمكان تاني', d: 'LinkedIn بيقول إن 90% من محاولات النصب بتحاول تطلّعك برّه الموقع. كمّل هناك لحد ما تتأكد.', re: /(كلمنا|تواصل|ابعت|راسلنا|ضيفنا|ادخل)[^.\n،؟!]{0,24}(واتساب|تليجرام|الخاص|تيليجرام)|t\.me\/\S+|wa\.me\/\S+|telegram|whatsapp (me|us)/g },
  { id: 'rush', w: 2, t: 'بيستعجلك', d: 'الاستعجال معمول عشان متسألش. أي شركة بجد بتستنى ليوم.', re: /(خلال|قبل)\s+(ساعه|ساعتين|ساعات|النهارده|انهارده)|اماكن محدوده|اخر فرصه|فورا|حالا|العدد محدود|urgent|limited (spots|places)/g },
  { id: 'rich', w: 3, t: 'مرتب كبير على شغل سهل', d: 'قارن الرقم بمرتبات نفس الشغل. لو أعلى بكتير ومن غير خبرة، فيه حاجة.', re: /(بدون|من غير|مش محتاج)\s+(اي\s+)?(خبره|مؤهل|مجهود|شهاده)|ساعه\s+(واحده\s+)?في اليوم|دخل يومي|ارباح يوميه|من البيت ومن غير|no experience/g },
  { id: 'mail', w: 3, t: 'إيميل مش بتاع شركة', d: 'الشركة بتبعت من إيميل باسمها. اكتب اسم الشركة في جوجل وشوف الإيميل اللي على موقعها.', re: /[\w.+-]+@(gmail|yahoo|hotmail|outlook)\.\w+/g },
  { id: 'test', w: 1, t: 'شغل مجاني كبير', d: 'اختبار ساعة أو اتنين عادي. مشروع كامل من غير فلوس لأ.', re: /(تاسك|اختبار|مشروع)[^.\n،؟!]{0,20}(كامل|اسبوع|مجان)|مهمه تجريبيه مجان/g }];
/** grow a match to whole words, so a mark never cuts a joined Arabic word */
const whole = (t, x) => { while (x.a && /[\p{L}\d@.+-]/u.test(t[x.a - 1])) x.a--; while (x.b < t.length && /[\p{L}\d]/u.test(t[x.b])) x.b++; return x; };
/** { hits:[{id,a,b}], score, level 0..2 } with hits in order and never overlapping */
export function check(text) {
  const f = flat(text), all = FLAGS.flatMap((x) => [...f.matchAll(x.re)].map((m) => whole(f, { id: x.id, a: m.index, b: m.index + m[0].length }))).sort((p, q) => p.a - q.a || q.b - p.b), hits = [];
  for (const x of all) if (!hits.length || x.a >= hits.at(-1).b) hits.push(x);
  const score = FLAGS.filter((x) => hits.some((y) => y.id === x.id)).reduce((s, x) => s + x.w, 0);
  return { hits, score, level: score >= 5 ? 2 : score >= 2 ? 1 : 0 };
}
export const pieces = (text, hits) => { const out = []; let at = 0; for (const x of hits) { if (x.a > at) out.push([text.slice(at, x.a)]); out.push([text.slice(x.a, x.b), x.id]); at = x.b; } if (at < text.length) out.push([text.slice(at)]); return out; };
export const ASK = ['اسم الشركة القانوني وموقعها إيه؟', 'الوظيفة دي منشورة على صفحة الشركة؟ ممكن الرابط؟', 'المقابلة هتبقى فيديو، ومع مين؟', 'فيه عقد مكتوب قبل أول يوم؟'];
export const SAMPLES = [
  ['عرض مغري', 'مبروك! تم اختيارك لوظيفة إدخال بيانات من البيت، بدون خبرة وبمرتب 18,000 جنيه لساعة في اليوم.\nالأماكن محدودة ولازم تأكد خلال ساعتين.\nكلمنا على تليجرام، وابعت صورة البطاقة ورقم حسابك، وادفع 350 جنيه رسوم التدريب عشان نفتح ملفك.'],
  ['فيها حاجة', 'أهلاً، شوفنا بروفايلك وعجبنا. محتاجين مصمم جرافيك ريموت.\nابعت شغلك على designjobs.hr@gmail.com وهنبعتلك تاسك كامل تصميم هوية، ولو عجبنا نتفق.'],
  ['شكلها سليم', 'أهلاً منى، أنا سارة من فريق التوظيف في شركة النيل للبرمجيات.\nعندنا وظيفة مطوّر واجهات، والإعلان على صفحة الوظايف في موقعنا.\nلو مهتمة، ممكن مكالمة فيديو 30 دقيقة يوم التلات؟ والمرتب من 20 لـ 26 ألف حسب الخبرة.']];
export const seed = () => ({ v: 1, text: SAMPLES[0][1] });
