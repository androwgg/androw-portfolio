// What a QR says for each purpose, and a check that it will still scan once coloured. No DOM here.
export const KIND = { url: 'لينك', wa: 'واتساب', wifi: 'واي فاي', card: 'كارت اتصال', text: 'نص' };
const esc = (t) => t.replace(/([\\;,":])/g, '\\$1'), v = (t) => t.replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
export const phone = (t) => { const n = t.replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/\D/g, ''); return n.startsWith('00') ? n.slice(2) : /^01\d{9}$/.test(n) ? '2' + n : n; };
export function build(d) { const f = d.f; if (d.k === 'url') { const u = f.url.trim(); if (!u) return { e: 'اكتب اللينك' }; const x = /^https?:\/\//i.test(u) ? u : 'https://' + u; try { const p = new URL(x); return p.hostname.includes('.') ? { t: p.href } : { e: 'اللينك ناقص' }; } catch { return { e: 'اللينك مش مظبوط' }; } }
  if (d.k === 'wa') { const n = phone(f.ph); return n.length < 11 ? { e: 'الرقم ناقص' } : { t: `https://wa.me/${n}${f.msg.trim() ? '?text=' + encodeURIComponent(f.msg.trim()) : ''}` }; }
  if (d.k === 'wifi') return !f.ssid.trim() ? { e: 'اكتب اسم الشبكة' } : f.pass && f.pass.length < 8 ? { e: 'الباسورد 8 حروف على الأقل' } : { t: `WIFI:T:${f.pass ? 'WPA' : 'nopass'};S:${esc(f.ssid)};${f.pass ? `P:${esc(f.pass)};` : ''};` };
  if (d.k === 'card') return !f.name.trim() ? { e: 'اكتب الاسم' } : { t: `BEGIN:VCARD\nVERSION:3.0\nN:${v(f.name)}\nFN:${v(f.name)}\n${f.job ? `TITLE:${v(f.job)}\n` : ''}${f.ph ? `TEL:+${phone(f.ph)}\n` : ''}END:VCARD` };
  return f.text.trim() ? { t: f.text.trim() } : { e: 'اكتب النص' }; }
const lum = (c) => { const [r, g, b] = [1, 3, 5].map((i) => { const x = parseInt(c.slice(i, i + 2), 16) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** Scanners expect dark squares on a light ground with real contrast. */
export const scan = (d) => lum(d.fg) >= lum(d.bg) ? 'الكود لازم يكون أغمق من الخلفية' : contrast(d.fg, d.bg) < 4 ? 'اللونين قريبين من بعض، ممكن ميتقراش' : null;
export const min = (n) => Math.ceil((n + 8) * 0.05 * 10) / 10; // cm at half a millimetre per square
export const finder = (r, c, n) => (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
export const seed = () => ({ v: 1, k: 'wa', fg: '#0d3b2e', bg: '#fff6dd', dot: 'soft', cap: 'صوّر واطلب', f: { url: 'androwgg.github.io/androw-portfolio', ph: '01000000000', msg: 'السلام عليكم، عايز أطلب', ssid: 'Cafe Guest', pass: '', name: 'منى صبحي', job: 'مهندسة ديكور', text: '' } });
