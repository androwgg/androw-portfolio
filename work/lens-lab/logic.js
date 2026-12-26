// Thin lens, distances in centimetres. f > 0 converging, f < 0 diverging. No DOM here.
export const H = 8; // object height
export function image(f, u, h = H) {
  if (Math.abs(u - f) < 0.05) return { none: true, v: Infinity, m: Infinity };
  const v = u * f / (u - f), m = -v / u;
  return { v, m, h: m * h, real: v > 0, up: m > 0, size: Math.abs(m) > 1.02 ? 'big' : Math.abs(m) < 0.98 ? 'small' : 'same' };
}
/** The three rays every textbook draws. Each is [points before the lens, slope after]. Lens at x = 0, light goes to +x. */
export function rays(f, u, h = H) {
  const c = h / u; // slope down through the centre
  const o = [{ k: 'par', y: h, s: -h / f }, { k: 'mid', y: 0, s: -c }];
  if (Math.abs(u - f) > 0.6) { const y = f > 0 ? h - h * u / (u - f) : h - h * u / (u - f); if (Math.abs(y) < 24) o.push({ k: 'foc', y, s: 0 }); }
  return o;
}
export const TASKS = [
  { id: 'same', t: 'صورة حقيقية بنفس حجم الشمعة', hint: 'جرّب ضعف البعد البؤري.', ok: (f, u, i) => f > 0 && !i.none && i.real && i.size === 'same' },
  { id: 'none', t: 'خلّي الأشعة تطلع متوازية ومفيش صورة', hint: 'حط الشمعة على البؤرة بالظبط.', ok: (f, u, i) => !!i.none },
  { id: 'loupe', t: 'صورة معتدلة ومكبرة، زي عدسة القراءة', hint: 'قرّب الشمعة لأقل من البعد البؤري.', ok: (f, u, i) => !i.none && i.up && i.size === 'big' },
  { id: 'far', t: 'صورة حقيقية أصغر من الشمعة، زي الكاميرا', hint: 'ابعد لأكتر من ضعف البعد البؤري.', ok: (f, u, i) => f > 0 && !i.none && i.real && i.size === 'small' },
  { id: 'div', t: 'صورة معتدلة ومصغرة، زي العين السحرية', hint: 'غيّر العدسة لمفرّقة.', ok: (f, u, i) => f < 0 && i.up && i.size === 'small' },
];
export function check(d) { const i = image(d.f, d.u), n = TASKS.filter((t) => !d.done.includes(t.id) && t.ok(d.f, d.u, i)).map((t) => t.id); d.done.push(...n); return n; }
export const seed = () => ({ v: 1, f: 10, u: 26, done: [], rays: true });
