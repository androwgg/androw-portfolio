// Red cell matching and who may give now. No DOM here.
export const TYPES = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];
const ag = (t) => new Set([...t.replace(/[+-]/, '').replace('O', ''), ...(t.endsWith('+') ? ['D'] : [])]);
/** A donor fits when they carry no antigen the patient lacks. */
export const fits = (donor, patient) => { const p = ag(patient); return [...ag(donor)].every((x) => p.has(x)); };
export const givers = (patient) => TYPES.filter((t) => fits(t, patient));
export const gap = (sex) => (sex === 'f' ? 120 : 90);
/** Days left until this person may give again. 0 means now. */
export const wait = (p) => (p.last === null ? 0 : Math.max(0, gap(p.sex) - p.last));
export const reach = (d, r) => d.people.filter((p) => p.on && !wait(p) && fits(p.type, r.type) && p.km <= r.km).sort((a, b) => (b.type === r.type) - (a.type === r.type) || a.km - b.km);
export const why = (d, r, p) => (!fits(p.type, r.type) ? 'فصيلة مش مناسبة' : wait(p) ? `اتبرع قريب، فاضله ${wait(p)} يوم` : !p.on ? 'قافل التنبيهات' : p.km > r.km ? 'بعيد عن المستشفى' : null);
export function answer(d, r, id, yes) {
  if (r.yes.length >= r.need) return { er: 'العدد كمل، شكرًا ليك' }; if (r.yes.includes(id) || r.no.includes(id)) return { er: 'رديت قبل كده' };
  if (!reach(d, r).some((p) => p.id === id)) return { er: 'الطلب ده مش مناسب ليك' };
  (yes ? r.yes : r.no).push(id); return { full: r.yes.length >= r.need };
}
export const seed = () => ({ v: 1, me: 'p1', req: { type: 'A+', need: 3, km: 8, place: 'مستشفى المثال', yes: [], no: [] }, people: [
  { id: 'p1', n: 'كريم', type: 'O+', km: 2.1, sex: 'm', last: 140, on: true }, { id: 'p2', n: 'مينا', type: 'A+', km: 3.4, sex: 'm', last: null, on: true }, { id: 'p3', n: 'سارة', type: 'A-', km: 5.2, sex: 'f', last: 200, on: true }, { id: 'p4', n: 'هاني', type: 'A+', km: 1.2, sex: 'm', last: 40, on: true },
  { id: 'p5', n: 'نورا', type: 'B+', km: 1.8, sex: 'f', last: 300, on: true }, { id: 'p6', n: 'عمرو', type: 'O-', km: 6.7, sex: 'm', last: 95, on: true }, { id: 'p7', n: 'ريم', type: 'AB+', km: 2.9, sex: 'f', last: null, on: true }, { id: 'p8', n: 'طارق', type: 'O+', km: 14, sex: 'm', last: 180, on: true },
  { id: 'p9', n: 'ليلى', type: 'A+', km: 7.5, sex: 'f', last: 100, on: true }, { id: 'p10', n: 'بيتر', type: 'B-', km: 4.4, sex: 'm', last: null, on: true }, { id: 'p11', n: 'أحمد', type: 'O+', km: 4.9, sex: 'm', last: 220, on: false }, { id: 'p12', n: 'منة', type: 'O-', km: 3.8, sex: 'f', last: null, on: true }] });
