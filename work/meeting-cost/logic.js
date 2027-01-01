// What a meeting costs, and whether it should be one.
export const COST = 1.3; // a salary is not the whole cost of a person: insurance, place, equipment
export const perMin = (people, salary) => people * salary * COST / (22 * 8 * 60);
export const ASK = [['talk', 'محتاجين نتناقش وناخد قرار مع بعض'], ['hard', 'موضوع حساس أو فيه خلاف'], ['news', 'هنقول أخبار بس، ومفيش نقاش'], ['one', 'واحد بس هو اللي هيقرر'], ['plan', 'فيه نقط مكتوبة واتبعتت قبلها']];
export function verdict(q, people) {
  if (q.hard) return people > 5 ? ['less', 'اجتماع، بس لعدد أقل', 'الموضوع الحساس محتاج وشوش، مش جمهور. خليه 5 بالكتير.'] : ['meet', 'اجتمعوا', 'الموضوع محتاج وشوش وصوت. الرسالة هنا بتزوّد الزعل.'];
  if (q.news && !q.talk) return ['write', 'دي رسالة', 'الأخبار بتتقرا في دقيقتين، وكل واحد يقراها في وقته.'];
  if (q.one && !q.talk) return ['write', 'دي رسالة وسؤال', 'اكتب الاختيارات واطلب القرار من صاحبه بميعاد.'];
  if (q.talk && !q.plan) return ['plan', 'اكتب النقط الأول', 'من غير نقط مكتوبة الكلام بيلف. ابعتها قبلها بيوم، وبعدين اجتمعوا.'];
  if (q.talk) return people > 7 ? ['less', 'اجتماع، بس لعدد أقل', 'أكتر من 7 في نقاش معناه إن فيه ناس ساكتة. الباقي يوصله الملخص.'] : ['meet', 'اجتمعوا', 'فيه قرار، وفيه نقط، والعدد مناسب.'];
  return ['none', 'الاجتماع ده ليه؟', 'علّم على السبب. لو مفيش سبب، يبقى مفيش اجتماع.'];
}
export const week = (d) => Math.round(perMin(d.n, d.pay) * d.min * (d.every === 'week' ? 48 : d.every === 'day' ? 228 : 1));
export const note = (d, points) => `موضوع: ${d.topic || '...'}\n\nاللي محتاج تعرفوه:\n${points.length ? points.map((p) => '- ' + p).join('\n') : '- '}\n\nالمطلوب منكم: رد بـ "تمام" أو اعتراضك قبل بكرة الساعة 2.\nمن غير رد = موافق.`;
export const seed = () => ({ v: 1, n: 8, pay: 12000, min: 60, every: 'week', topic: 'تحديث الأسبوع', pts: 'خلصنا صفحة الدفع\nالتطبيق نازل يوم الأحد\nأحمد إجازة التلات', q: { news: true, talk: false, hard: false, one: false, plan: false } });
