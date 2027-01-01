// RFC 6238 time-based codes (HMAC-SHA1, 30 seconds). Checked against the test values printed in the RFC.
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
export const b32 = (b) => { let o = '', v = 0, n = 0; for (const x of b) { v = (v << 8) | x; n += 8; while (n >= 5) { o += A[(v >>> (n - 5)) & 31]; n -= 5; } v &= (1 << n) - 1; } return n ? o + A[(v << (5 - n)) & 31] : o; };
export const un32 = (s) => { const o = []; let v = 0, n = 0; for (const c of s.toUpperCase().replace(/[^A-Z2-7]/g, '')) { v = (v << 5) | A.indexOf(c); n += 5; if (n >= 8) { o.push((v >>> (n - 8)) & 255); n -= 8; } v &= (1 << n) - 1; } return new Uint8Array(o); };
export const secret = () => globalThis.crypto.getRandomValues(new Uint8Array(20));
export async function steps(key, sec, digits = 6) {
  const c = Math.floor(sec / 30), m = new Uint8Array(8); new DataView(m.buffer).setUint32(0, Math.floor(c / 2 ** 32)); new DataView(m.buffer).setUint32(4, c >>> 0); const k = await globalThis.crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']), h = new Uint8Array(await globalThis.crypto.subtle.sign('HMAC', k, m)), o = h[19] & 15, bin = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3]; return { c, h, o, bin, code: String(bin % 10 ** digits).padStart(digits, '0') };
}
/** Accepts the current window and one on each side, and never the same window twice. */
export async function verify(key, code, sec, used = new Set()) { for (const d of [0, -1, 1]) { const r = await steps(key, sec + d * 30); if (r.code === code.replace(/\s/g, '')) { if (used.has(r.c)) return 'used'; used.add(r.c); return 'ok'; } } return 'no'; }
export const uri = (s, who = 'ahmed', org = 'Androw Demo') => `otpauth://totp/${encodeURIComponent(org)}:${who}?secret=${s}&issuer=${encodeURIComponent(org)}`;
