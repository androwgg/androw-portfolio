import { h } from '../_kit/kit.js';
export const ICON = () => h('img', { src: 'favicon.svg', alt: '', width: 56, height: 56 });
export const TESTS = [
  ["k8s/careless","التحديث المهمل وقّع 251 طلب من حوالي 3,200"],
  ["k8s/base","التحديث المظبوط وقّع صفر"],
  ["BROKEN=1","نسخة معطوبة مخدتش ولا زبون"],
  ["rollout undo","الرجوع بأمر واحد، ومن غير طلبات واقعة"],
  ["terraform apply","الإعدادات اتعملت، والتشغيل التاني قال مفيش تغيير"],
  ["max_pods=1","Terraform بيرفض رقم يوقّف التحديث"]];
