// Cook what spoils first. A dish scores by how soon its ingredients go bad, not by how nice it sounds.
export const DISHES = [
  { id: 'mos', t: 'مسقعة', need: ['بدنجان', 'طماطم', 'فلفل'], m: 50 }, { id: 'shak', t: 'شكشوكة', need: ['بيض', 'طماطم', 'فلفل'], m: 15 }, { id: 'rice', t: 'رز بلبن', need: ['لبن', 'رز'], m: 40 }, { id: 'chk', t: 'فراخ بالزبادي', need: ['فراخ', 'زبادي'], m: 45 },
  { id: 'soup', t: 'شوربة خضار', need: ['كوسة', 'جزر', 'بطاطس'], m: 30 }, { id: 'sal', t: 'سلطة زبادي', need: ['زبادي', 'خيار'], m: 5 }, { id: 'bsh', t: 'بطاطس بالفراخ', need: ['بطاطس', 'فراخ', 'طماطم'], m: 60 }, { id: 'fat', t: 'فتة', need: ['عيش', 'رز', 'طماطم'], m: 35 }];
export const mood = (left) => left < 0 ? 'off' : left <= 1 ? 'now' : left <= 3 ? 'soon' : 'fine';
const urge = (left) => left < 0 ? 0 : 10 / (left + 1);
export function rank(items) {
  const ok = items.filter((x) => x.left >= 0), by = (n) => ok.filter((x) => x.t === n).sort((a, b) => a.left - b.left)[0];
  return DISHES.map((d) => { const use = d.need.map(by), miss = d.need.filter((_, i) => !use[i]), has = use.filter(Boolean); return { ...d, miss, use: has, score: has.reduce((n, x) => n + urge(x.left), 0) - miss.length * 4, save: has.filter((x) => x.left <= 3).reduce((n, x) => n + x.price, 0) }; }).filter((d) => d.use.length && d.miss.length <= 1).sort((a, b) => b.score - a.score);
}
export const cook = (d, dish) => { const ids = dish.use.map((x) => x.id); d.saved += dish.save; d.items = d.items.filter((x) => !ids.includes(x.id)); };
export const nextDay = (d) => { for (const x of d.items) x.left--; };
export const risk = (items) => items.filter((x) => x.left >= 0 && x.left <= 2).reduce((n, x) => n + x.price, 0);
export const seed = () => ({ v: 1, saved: 0, id: 20, items: [['فراخ', 1, 210, 0], ['زبادي', 2, 45, 0], ['لبن', 2, 48, 0], ['بيض', 12, 150, 1], ['طماطم', 3, 40, 1], ['فلفل', 2, 30, 1], ['خيار', 1, 25, 2], ['بدنجان', 4, 35, 2], ['كوسة', 0, 30, 2], ['بطاطس', 14, 45, 2], ['جزر', 9, 20, 2], ['رز', 200, 38, 1], ['عيش', -1, 20, 1]].map(([t, left, price, sh], i) => ({ id: i + 1, t, left, price, sh })) });
