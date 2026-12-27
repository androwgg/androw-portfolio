// Prayer times from the sun's position (Egyptian General Authority angles: Fajr 19.5, Isha 17.5). No DOM here.
export const CITY = { minya: ['المنيا', 28.0871, 30.7618], cairo: ['القاهرة', 30.0444, 31.2357], alex: ['الإسكندرية', 31.2001, 29.9187], assiut: ['أسيوط', 27.1809, 31.1837], aswan: ['أسوان', 24.0889, 32.8998], tanta: ['طنطا', 30.7865, 31.0004] };
export const P = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
const D = Math.PI / 180, sin = (x) => Math.sin(x * D), cos = (x) => Math.cos(x * D), tan = (x) => Math.tan(x * D), fix = (a, n) => ((a % n) + n) % n;
function sun(jd) { const d = jd - 2451545, g = fix(357.529 + 0.98560028 * d, 360), q = fix(280.459 + 0.98564736 * d, 360), L = fix(q + 1.915 * sin(g) + 0.02 * sin(2 * g), 360), e = 23.439 - 0.00000036 * d; const ra = fix(Math.atan2(cos(e) * sin(L), cos(L)) / D / 15, 24); let eq = q / 15 - ra; if (eq > 12) eq -= 24; if (eq < -12) eq += 24; return { dec: Math.asin(sin(e) * sin(L)) / D, eq }; }
/** Minutes after local midnight. off = hours ahead of UTC that day. */
export function times(y, m, d, lat, lng, off) {
  const jd = Date.UTC(y, m - 1, d) / 864e5 + 2440587.5 - lng / 360, at = (h) => sun(jd + h / 24), noon = (h) => 12 - at(h).eq;
  const arc = (ang, h) => { const x = at(h).dec, c = (-sin(ang) - sin(lat) * sin(x)) / (cos(lat) * cos(x)); return Math.acos(Math.max(-1, Math.min(1, c))) / D / 15; };
  const asr = (h) => { const x = at(h).dec, a = Math.atan(1 / (1 + tan(Math.abs(lat - x)))) / D; return arc(-a, h); };
  const shift = off - lng / 15, f = (h) => Math.round((h + shift) * 60);
  return { fajr: f(noon(5) - arc(19.5, 5)), rise: f(noon(6) - arc(0.833, 6)), dhuhr: f(noon(12)) + 1, asr: f(noon(13) + asr(13)), maghrib: f(noon(18) + arc(0.833, 18)), isha: f(noon(18) + arc(17.5, 18)) };
}
const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
/** Cairo wall clock for a timestamp, summer time included. */
export function cairo(ts) { const o = Object.fromEntries(parts.formatToParts(ts).map((x) => [x.type, +x.value])); const u = Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute, o.second); return { y: o.year, m: o.month, d: o.day, sec: o.hour * 3600 + o.minute * 60 + o.second, off: Math.round((u - Math.floor(ts / 1000) * 1000) / 36e5), wd: new Date(u).getUTCDay() }; }
export function today(st, ts) { const c = cairo(ts), [, la, ln] = CITY[st.city]; return { c, t: times(c.y, c.m, c.d, la, ln, c.off) }; }
export const LEN = 12; // minutes the screen stays quiet once the prayer starts
/** What the wall should show now. left is in seconds. */
export function phase(st, ts) {
  const { c, t } = today(st, ts), name = (k, wd) => k === 'dhuhr' && wd === 5 ? 'الجمعة' : P.find((p) => p[0] === k)[1];
  for (const [k] of P) { const a = t[k] * 60, q = a + st.gap[k] * 60; if (c.sec >= a && c.sec < q) return { s: 'iqama', k, n: name(k, c.wd), left: q - c.sec, c, t }; if (c.sec >= q && c.sec < q + LEN * 60) return { s: 'pray', k, n: name(k, c.wd), left: q + LEN * 60 - c.sec, c, t }; if (c.sec < a) return { s: 'next', k, n: name(k, c.wd), left: a - c.sec, c, t }; }
  const u = new Date(Date.UTC(c.y, c.m - 1, c.d + 1)), [, la, ln] = CITY[st.city], f = times(u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate(), la, ln, c.off);
  return { s: 'next', k: 'fajr', n: 'الفجر', left: 86400 - c.sec + f.fajr * 60, c, t, tom: true };
}
/** Clock shift that lands the wall on a given moment, so a visitor can see each state. */
export function jump(st, ts, what) { const { c, t } = today(st, ts), k = 'maghrib', a = t[k] * 60, to = { adhan: a - 8, iqama: a + st.gap[k] * 60 - 12, pray: a + st.gap[k] * 60 + 1 }[what]; return (to - c.sec) * 1000; }
export const hijri = (ts, adj = 0) => new Intl.DateTimeFormat('ar-EG-u-ca-islamic-umalqura-nu-latn', { timeZone: 'Africa/Cairo', day: 'numeric', month: 'long', year: 'numeric' }).format(ts + adj * 864e5);
export const hms = (s) => { s = Math.max(0, Math.ceil(s)); const z = (n) => String(n).padStart(2, '0'), h = s / 3600 | 0; return (h ? h + ':' : '') + z((s % 3600) / 60 | 0) + ':' + z(s % 60); };
export const seed = () => ({ v: 1, city: 'minya', gap: { fajr: 20, dhuhr: 15, asr: 15, maghrib: 7, isha: 15 }, adj: 0, msg: 'درس الفقه الثلاثاء بعد صلاة العشاء، ومكان للسيدات في الدور التاني.', shift: 0 });
