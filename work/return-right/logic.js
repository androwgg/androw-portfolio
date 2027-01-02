// Periods from the Egyptian consumer protection law 181 of 2018, as the agency explains them: 14 days without a reason, 30 for a fault.
export const MIND = 14, FAULT = 30;
export const KINDS = [['normal', 'جهاز أو هدوم أو حاجة عادية'], ['food', 'حاجة بتتلف بسرعة'], ['custom', 'اتعملت بمقاسي أو بطلبي'], ['book', 'كتاب أو برنامج'], ['seal', 'لبس داخلي أو فستان فرح اتفتح غلافه'], ['gold', 'دهب أو مجوهرات']];
const NO = { food: 'الحاجات اللي بتتلف بسرعة مش بترجع لمجرد إنك غيّرت رأيك.', custom: 'اللي اتعمل مخصوص ليك مش بيرجع لو طلع زي ما طلبت.', book: 'الكتب والبرامج مستثناة من الرجوع من غير سبب.', seal: 'بعد ما الغلاف يتشال مش بترجع من غير عيب.', gold: 'الدهب والمجوهرات مستثنيين من الرجوع من غير سبب.' };
/** q = { age: days since it reached you, why: 'mind' | 'bad', kind, used } */
export function check(q) {
  const limit = q.why === 'bad' ? FAULT : MIND, left = limit - q.age;
  if (q.why === 'mind' && NO[q.kind]) return { ok: false, limit, left, why: NO[q.kind] };
  if (q.why === 'mind' && q.used) return { ok: false, limit, left, why: 'لازم ترجع بحالتها زي ما استلمتها، وإنت استعملتها.' };
  if (left < 0) return { ok: false, limit, left, why: `المدة ${limit} يوم من يوم الاستلام، وعدّت.` };
  return { ok: true, limit, left, why: q.why === 'bad' ? 'فيها عيب أو مش زي المتفق عليه: تستبدلها أو تاخد فلوسك.' : 'من غير ما تقول سبب، وتاخد فلوسك كاملة.' };
}
export function letter(q, r) {
  const what = q.item.trim() || 'المنتج';
  return q.why === 'bad' ? `مساء الخير، استلمت ${what} من ${q.age} يوم وطلع فيه مشكلة: ${q.fault.trim() || 'مش شغال زي المتفق عليه'}.\nعايز ${q.want === 'swap' ? 'أستبدله بواحد سليم' : 'أرجّعه وأسترد المبلغ بنفس طريقة الدفع'}. القانون 181 لسنة 2018 بيدي ${r.limit} يوم للعيب. معايا الفاتورة وصور، ومستني ردكم.`
    : `مساء الخير، استلمت ${what} من ${q.age} يوم وعايز ${q.want === 'swap' ? 'أستبدله' : 'أرجّعه وأسترد المبلغ'}. هو بحالته زي ما وصل، ولسه في الـ${r.limit} يوم بتوع القانون 181 لسنة 2018. أرجّعه إزاي؟`;
}
export const PAPERS = ['صورة الفاتورة أو رسالة الأوردر', 'صورة المنتج والعيب', 'المحادثة مع البايع', 'إثبات الدفع'];
export const seed = () => ({ v: 1, item: 'الخلاط', age: 9, why: 'bad', kind: 'normal', used: true, want: 'money', fault: 'بيسخن ويفصل بعد دقيقة', got: [0] });
