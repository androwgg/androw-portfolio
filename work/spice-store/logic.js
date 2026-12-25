// Prices are per kilo, weights are grams. No DOM here.
export const S = [
  { id: 'cumin', n: 'كمون', p: 420, c: '#b0803c', t: 'حبوب أو مطحون', use: 'فول، كشري، سمك' }, { id: 'coriander', n: 'كزبرة ناشفة', p: 160, c: '#c9ae72', t: 'حبوب أو مطحون', use: 'ملوخية، لحمة' }, { id: 'pepper', n: 'فلفل أسود', p: 520, c: '#4b4037', t: 'حبوب أو مطحون', use: 'كل حاجة تقريبًا' },
  { id: 'turmeric', n: 'كركم', p: 190, c: '#e59f16', t: 'مطحون', use: 'رز، فراخ' }, { id: 'paprika', n: 'بابريكا', p: 240, c: '#c23a1c', t: 'مطحون', use: 'بطاطس، شوي' }, { id: 'chili', n: 'شطة', p: 220, c: '#9e1c12', t: 'مطحون', use: 'كشري، صوصات' },
  { id: 'cinnamon', n: 'قرفة', p: 300, c: '#9a5a30', t: 'عيدان أو مطحون', use: 'أم علي، مشروبات' }, { id: 'cardamom', n: 'حبهان', p: 1900, c: '#8d9a4e', t: 'حبوب', use: 'قهوة، شوربة' }, { id: 'clove', n: 'قرنفل', p: 780, c: '#6b3a26', t: 'حبوب', use: 'لحمة، شاي' },
  { id: 'nutmeg', n: 'جوزة الطيب', p: 900, c: '#a8794f', t: 'حبوب أو مطحون', use: 'بشاميل' }, { id: 'hibiscus', n: 'كركديه', p: 260, c: '#7d1230', t: 'ورق', use: 'سخن أو ساقع' }, { id: 'thyme', n: 'زعتر', p: 230, c: '#6f7f45', t: 'ورق', use: 'فراخ، بيتزا' }];
export const by = (id) => S.find((x) => x.id === id);
export const STEP = [25, 50, 100, 250, 500, 1000];
export const cost = (id, g) => Math.round(by(id).p * g / 1000 * 2) / 2;
export const MIX = { chicken: { n: 'خلطة فراخ', m: { paprika: 4, cumin: 2, turmeric: 2, pepper: 1, thyme: 1 } }, koshary: { n: 'خلطة كشري', m: { cumin: 5, coriander: 3, chili: 2 } }, meat: { n: 'خلطة لحمة', m: { pepper: 4, coriander: 3, cinnamon: 1, clove: 1, nutmeg: 1 } } };
/** Grams of each spice in a jar. Rounded to whole grams and always adds up to the jar. */
export function split(m, g) {
  const e = Object.entries(m).filter(([, v]) => v > 0), t = e.reduce((a, [, v]) => a + v, 0); if (!t) return [];
  const r = e.map(([id, v]) => ({ id, x: v / t * g, g: Math.floor(v / t * g) })); let left = g - r.reduce((a, x) => a + x.g, 0);
  for (const x of [...r].sort((a, b) => (b.x - b.g) - (a.x - a.g))) { if (left <= 0) break; x.g++; left--; } return r.map(({ id, g }) => ({ id, g }));
}
export const mixCost = (m, g) => Math.round(split(m, g).reduce((a, x) => a + by(x.id).p * x.g / 1000, 0) * 2) / 2;
export const SHIP = 45, FREE = 500;
export const lineCost = (l) => (l.mix ? mixCost(l.mix, l.g) : cost(l.id, l.g));
export function total(cart) { const sub = cart.reduce((a, l) => a + lineCost(l), 0), g = cart.reduce((a, l) => a + l.g, 0), ship = !cart.length || sub >= FREE ? 0 : SHIP; return { sub, g, ship, all: sub + ship }; }
export function addTo(cart, l) { const k = (x) => (x.mix ? JSON.stringify(Object.entries(x.mix).sort()) : x.id + x.cut), o = cart.find((x) => k(x) === k(l)); if (o) o.g += l.g; else cart.push(l); }
export const seed = () => ({ v: 1, cart: [{ id: 'cumin', g: 100, cut: 'مطحون' }], mix: { ...MIX.chicken.m }, jar: 100 });
