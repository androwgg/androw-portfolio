// Finds guessing attacks in a login log. IPs are from the ranges reserved for documentation.
export function seed() {
  let r = 5; const R = () => (r = (r * 48271) % 2147483647) / 2147483647, L = [], U = ['mina', 'sara', 'hany', 'nada', 'admin'], H = { mina: '192.0.2.14', sara: '192.0.2.31', hany: '192.0.2.77', nada: '192.0.2.90', admin: '192.0.2.5' };
  for (let i = 0; i < 330; i++) { const u = U[Math.floor(R() * 5)], h = 8 + R() * 11; L.push({ t: h * 3600 + R() * 60, ip: H[u], u, ok: R() > 0.07 }); }
  for (let i = 0; i < 620; i++) L.push({ t: 2.2 * 3600 + i * 4.1 + R() * 3, ip: '203.0.113.66', u: ['admin', 'root', 'test', 'administrator'][Math.floor(R() * 4)], ok: false });
  for (let i = 0; i < 240; i++) L.push({ t: 3.4 * 3600 + i * 46 + R() * 20, ip: '198.51.100.' + (10 + i % 40), u: ['hany', 'sara', 'nada', 'mina'][i % 4], ok: false });
  L.push({ t: 6.31 * 3600, ip: '198.51.100.23', u: 'hany', ok: true }, { t: 6.33 * 3600, ip: '198.51.100.23', u: 'hany', ok: true }); L.push(...Array.from({ length: 7 }, (_, i) => ({ t: 9.1 * 3600 + i * 14, ip: H.nada, u: 'nada', ok: i === 6 })));
  return L.sort((a, b) => a.t - b.t);
}
export const clock = (t) => `${String(Math.floor(t / 3600)).padStart(2, '0')}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`;
export const line = (x) => `${clock(x.t)}:${String(Math.floor(x.t % 60)).padStart(2, '0')}  ${x.ip.padEnd(15)}  ${x.u.padEnd(14)} ${x.ok ? 'OK' : 'FAIL'}`;
const group = (L, k) => L.reduce((m, x) => { const g = typeof k === 'function' ? k(x) : x[k]; (m[g] ||= []).push(x); return m; }, {});
/** Three patterns: one address hammering, many addresses sharing one network, and a first success from a stranger after failures. */
export function hunt(L, { limit = 15, mins = 10 } = {}) {
  const F = [], by = group(L, 'ip'), known = (u, ip, t) => L.some((x) => x.u === u && x.ip === ip && x.ok && Math.abs(x.t - t) > 3600);
  for (const [ip, l] of Object.entries(by)) { const f = l.filter((x) => !x.ok); let peak = 0; for (let i = 0, j = 0; j < f.length; j++) { while (f[j].t - f[i].t > mins * 60) i++; peak = Math.max(peak, j - i + 1); } if (peak >= limit) F.push({ k: 'brute', ip, n: f.length, peak, from: f[0].t, to: f.at(-1).t, users: [...new Set(f.map((x) => x.u))] }); }
  for (const [net, l] of Object.entries(group(L, (x) => x.ip.split('.').slice(0, 3).join('.')))) { const f = l.filter((x) => !x.ok), ips = new Set(f.map((x) => x.ip)), us = new Set(f.map((x) => x.u)); if (ips.size >= 10 && f.length / ips.size < limit && f.length / l.length > 0.8) F.push({ k: 'spray', ip: net + '.0/24', ips: ips.size, n: f.length, from: f[0].t, to: f.at(-1).t, users: [...us] }); }
  const badIp = (ip) => F.some((f) => f.ip === ip || (f.k === 'spray' && ip.startsWith(f.ip.replace('.0/24', '.')))); const seen = new Set(); for (const x of L) if (x.ok && badIp(x.ip) && !known(x.u, x.ip, x.t) && !seen.has(x.u)) { seen.add(x.u); F.push({ k: 'in', ip: x.ip, u: x.u, from: x.t, to: x.t, n: L.filter((y) => y.u === x.u && !y.ok && badIp(y.ip) && y.t < x.t).length }); } return F.sort((a, b) => ({ in: 0, brute: 1, spray: 2 }[a.k] - { in: 0, brute: 1, spray: 2 }[b.k]));
}
/** What a lock after N failures would have stopped: per address, and per account. */
export function replay(L, { perIp = 0, perUser = 0, window = 900 }) { const f = {}, hit = (k, n, t) => { const a = (f[k] = (f[k] || []).filter((x) => t - x < window)); return n && a.length >= n; }; let blocked = 0, hurt = 0, inn = false; for (const x of L) { const b = hit('i' + x.ip, perIp, x.t) || hit('u' + x.u, perUser, x.t); if (b) { blocked++; if (x.ip.startsWith('192.')) hurt++; continue; } if (!x.ok) { f['i' + x.ip].push(x.t); f['u' + x.u].push(x.t); } else if (!x.ip.startsWith('192.')) inn = true; } return { blocked, hurt, inn }; }
export const hours = (L) => { const a = Array.from({ length: 96 }, () => [0, 0]); L.forEach((x) => { a[Math.floor(x.t / 900)][x.ok ? 0 : 1]++; }); return a; };
