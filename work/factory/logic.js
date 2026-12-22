/** carton data per article: pieces, size in cm, gross kg */
export const ITEMS = [
  { id: 'NT-600', ar: 'فوطة حمام', en: 'Bath towel', gsm: 600, size: '70 × 140', yarn: '20/2', per: 24, box: [60, 40, 42], kg: 15.2, moq: 1200, w: 'terry' },
  { id: 'NT-450', ar: 'فوطة يد', en: 'Hand towel', gsm: 450, size: '50 × 90', yarn: '20/1', per: 60, box: [60, 40, 40], kg: 13.1, moq: 3000, w: 'terry' },
  { id: 'NS-300', ar: 'ملاية سرير ساتان', en: 'Sateen bed sheet', gsm: 125, size: '240 × 260', yarn: '60/1', per: 20, box: [55, 40, 38], kg: 16.4, moq: 800, w: 'sateen' },
  { id: 'NB-220', ar: 'بشكير فندقي', en: 'Hotel bath mat', gsm: 800, size: '50 × 80', yarn: '16/1', per: 40, box: [60, 40, 45], kg: 14, moq: 1600, w: 'rib' },
  { id: 'NK-180', ar: 'فوطة مطبخ', en: 'Kitchen towel', gsm: 240, size: '50 × 70', yarn: '16/1', per: 120, box: [60, 40, 38], kg: 11.4, moq: 6000, w: 'check' },
  { id: 'NR-400', ar: 'برنس حمام', en: 'Bathrobe', gsm: 400, size: 'S, M, L, XL', yarn: '20/2', per: 10, box: [60, 40, 48], kg: 13.8, moq: 500, w: 'waffle' }];
export const item = (id) => ITEMS.find((x) => x.id === id);
/** usable volume and payload per container, after stowage loss */
export const BOX = [['LCL', 12, 5000], ['20 ft', 28, 21500], ['40 ft', 57, 26500], ['40 HC', 66, 26500]];
/** quantity → whole cartons */
export const cartons = (it, q) => Math.ceil(q / it.per);
export function load(cart) { const r = Object.entries(cart).filter(([, q]) => q > 0).map(([id, q]) => { const it = item(id), n = cartons(it, q); return { it, q, n, pcs: n * it.per, m3: n * it.box.reduce((a, x) => a * x, 1) / 1e6, kg: n * it.kg, low: q < it.moq }; }); const m3 = r.reduce((a, x) => a + x.m3, 0), kg = r.reduce((a, x) => a + x.kg, 0); const box = BOX.find(([, v, w]) => m3 <= v && kg <= w) || null, big = BOX[3], full = box ? 0 : Math.max(Math.ceil(m3 / big[1]), Math.ceil(kg / big[2])); return { r, m3, kg, n: r.reduce((a, x) => a + x.n, 0), box: box || big, count: box ? 1 : full, fill: box ? Math.max(m3 / box[1], kg / box[2]) : Math.max(m3 / big[1], kg / big[2]) / full }; }
