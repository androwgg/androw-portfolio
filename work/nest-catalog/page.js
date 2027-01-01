import { h } from '../_kit/kit.js';
export const ICON = () => h('img', { src: 'favicon.svg', alt: '', width: 56, height: 56 });
export const TESTS = [
  ["reads fifty products with their suppliers in two trips","50 منتج بمورّديهم في سؤالين"],
  ["does not ask for suppliers nobody requested","مبيسألش على مورّدين محدش طلبهم"],
  ["walks all the pages without repeating or missing a product","كل الصفحات من غير تكرار ولا نقص"],
  ["refuses a bad page size and a made up cursor","بيرفض حجم صفحة غلط وعلامة مفبركة"],
  ["never sells more than it has","مبيبيعش أكتر من الموجود"],
  ["stops a query that nests too deep, also through fragments","بيوقف الاستعلام المتداخل زيادة"]];
