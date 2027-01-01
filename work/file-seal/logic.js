// Encrypts bytes with a password: PBKDF2 (SHA-256) to a key, then AES-GCM, which also detects any change to the file.
export const ROUNDS = 600000, MAGIC = [0x41, 0x4b, 0x53, 0x31], MAX = 25 * 1024 * 1024; // "AKS1"
const C = () => globalThis.crypto, enc = new TextEncoder(), dec = new TextDecoder();
const key = async (pw, salt, rounds) => C().subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, await C().subtle.importKey('raw', enc.encode(pw.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
/** Layout: magic, rounds (4 bytes), salt (16), iv (12), then the sealed name length, name and content. */
export async function seal(name, bytes, pw, rounds = ROUNDS) {
  const salt = C().getRandomValues(new Uint8Array(16)), iv = C().getRandomValues(new Uint8Array(12)), n = enc.encode(name), head = new Uint8Array(36); head.set(MAGIC); new DataView(head.buffer).setUint32(4, rounds); head.set(salt, 8); head.set(iv, 24);
  const body = new Uint8Array(2 + n.length + bytes.length); new DataView(body.buffer).setUint16(0, n.length); body.set(n, 2); body.set(bytes, 2 + n.length); const ct = new Uint8Array(await C().subtle.encrypt({ name: 'AES-GCM', iv, additionalData: head }, await key(pw, salt, rounds), body)), out = new Uint8Array(36 + ct.length); out.set(head); out.set(ct, 36); return out;
}
export const isSealed = (b) => b.length > 52 && MAGIC.every((x, i) => b[i] === x);
export async function unseal(b, pw) { if (!isSealed(b)) throw new Error('shape'); const head = b.slice(0, 36), rounds = new DataView(head.buffer).getUint32(4); if (rounds < 1000 || rounds > 5e6) throw new Error('shape'); let p; try { p = new Uint8Array(await C().subtle.decrypt({ name: 'AES-GCM', iv: head.slice(24, 36), additionalData: head }, await key(pw, head.slice(8, 24), rounds), b.slice(36))); } catch { throw new Error('key'); } const n = new DataView(p.buffer).getUint16(0); return { name: dec.decode(p.slice(2, 2 + n)), bytes: p.slice(2 + n) }; }
export const b64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
export const un64 = (s) => { try { return Uint8Array.from(atob(s.replace(/\s/g, '')), (c) => c.charCodeAt(0)); } catch { return new Uint8Array(); } };
export const size = (n) => n < 1024 ? `${n} بايت` : n < 1048576 ? `${(n / 1024).toFixed(1)} كيلوبايت` : `${(n / 1048576).toFixed(1)} ميجا`;
/** A file name that can't climb out of a folder or hide its ending. */
export const safe = (n) => n.replace(/[\\/:*?"<>|\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '_').slice(0, 120) || 'file';
