// Gravity around one sun, stepped with a leapfrog so orbits stay closed. Units: sun strength G, distance in screen units.
export const G = 9000, SUN = 16, EDGE = 900;
export const seed = () => ({ v: 1, B: [{ x: 130, y: 0, vx: 0, vy: 8.3, r: 7, c: 0 }, { x: -215, y: 0, vx: 0, vy: -6.4, r: 11, c: 1 }, { x: 0, y: 300, vx: -4.1, vy: 0, r: 8, c: 2 }], mass: 1 });
const acc = (b, m) => { const r2 = b.x * b.x + b.y * b.y, k = -G * m / (r2 * Math.sqrt(r2)); return [b.x * k, b.y * k]; };
export function move(b, m = 1, dt = .05) { let [ax, ay] = acc(b, m); b.vx += ax * dt / 2; b.vy += ay * dt / 2; b.x += b.vx * dt; b.y += b.vy * dt; [ax, ay] = acc(b, m); b.vx += ax * dt / 2; b.vy += ay * dt / 2; return b; }
export const energy = (b, m = 1) => (b.vx ** 2 + b.vy ** 2) / 2 - G * m / Math.hypot(b.x, b.y);
/** What will happen: shape of the path from the launch alone. */
export function fate(b, m = 1) { const E = energy(b, m), L = b.x * b.vy - b.y * b.vx, mu = G * m, e = Math.sqrt(Math.max(0, 1 + 2 * E * L * L / (mu * mu))), near = L * L / mu / (1 + e); if (near < SUN) return { k: 'fall', e }; if (E >= 0) return { k: 'free', e }; const a = -mu / (2 * E); return { k: 'orbit', e, near, far: a * (1 + e), year: 2 * Math.PI * Math.sqrt(a ** 3 / mu) }; }
export const circle = (r, m = 1) => Math.sqrt(G * m / r);
export function path(b, m = 1, n = 900) { const q = { ...b }, P = []; for (let i = 0; i < n; i++) { move(q, m, .12); if (i % 3 === 0) P.push([q.x, q.y]); const r = Math.hypot(q.x, q.y); if (r < SUN || r > EDGE) break; } return P; }
