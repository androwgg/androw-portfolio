// Reads raw HTTP response headers and grades them. Defensive only: text in, advice out, nothing is requested.
export const parse = (t) => { const H = {}, C = []; for (const l of t.split(/\r?\n/)) { const m = l.match(/^\s*([A-Za-z][\w-]*)\s*:\s*(.*?)\s*$/); if (!m || /^https?$/i.test(m[1])) continue; const k = m[1].toLowerCase(); if (k === 'set-cookie') C.push(m[2]); else H[k] = H[k] ? H[k] + ', ' + m[2] : m[2]; } return { H, C }; };
const csp = (s) => Object.fromEntries((s || '').split(';').map((x) => x.trim().split(/\s+/)).filter((x) => x[0]).map(([k, ...v]) => [k.toLowerCase(), v]));
/** s: 2 good, 1 weak, 0 missing. pts is the weight of the rule in the grade. */
export function audit(t) {
  const { H, C } = parse(t), p = csp(H['content-security-policy']), src = p['script-src'] || p['default-src'], R = [], add = (id, n, pts, s, say, fix) => R.push({ id, n, pts, s, say, fix });
  const age = +(H['strict-transport-security']?.match(/max-age=(\d+)/i)?.[1] || 0);
  add('strict-transport-security', 'HTTPS دايمًا', 20, age >= 15552000 ? 2 : age ? 1 : 0, age >= 15552000 ? 'المتصفح هيفتح الموقع مشفّر حتى لو حد كتب http.' : age ? 'المدة قصيرة، خليها سنة.' : 'أول زيارة على واي فاي عام ممكن تتحوّل لنسخة مزيفة.', 'max-age=31536000; includeSubDomains');
  const open = !src || src.some((x) => ['*', "'unsafe-inline'", "'unsafe-eval'", 'http:', 'https:', 'data:'].includes(x)) && !src.some((x) => /^'(nonce|sha)/.test(x)); add('content-security-policy', 'مين يشغّل كود', 30, !H['content-security-policy'] ? 0 : open ? 1 : 2, !H['content-security-policy'] ? 'لو حد حقن سطر جافاسكريبت في تعليق أو فورم، هيشتغل عند كل زوارك.' : open ? 'موجودة بس سايبة الباب: unsafe-inline أو نجمة بتلغي فايدتها.' : 'الكود اللي مش بتاعك مش هيشتغل.', "default-src 'self'; script-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  const fr = p['frame-ancestors'] || /^(deny|sameorigin)$/i.test(H['x-frame-options'] || ''); add('x-frame-options', 'الموقع جوه موقع', 15, fr ? 2 : 0, fr ? 'محدش يقدر يحط موقعك شفاف فوق زرار تاني.' : 'حد ممكن يحط صفحتك مخفية فوق لعبة، والزبون يدوس على حاجة مش شايفها.', 'DENY');
  add('x-content-type-options', 'نوع الملف', 10, /^nosniff$/i.test(H['x-content-type-options'] || '') ? 2 : 0, H['x-content-type-options'] ? 'المتصفح مش هيخمّن نوع الملف.' : 'صورة مرفوعة من زبون ممكن تتعامل على إنها كود.', 'nosniff');
  const rp = (H['referrer-policy'] || '').toLowerCase(); add('referrer-policy', 'اللينك رايح بإيه', 10, !rp ? 0 : /unsafe-url|^no-referrer-when-downgrade$/.test(rp) ? 1 : 2, !rp ? 'عناوين صفحاتك الداخلية ممكن تتبعت للمواقع اللي بتلينك عليها.' : /unsafe-url|^no-referrer-when-downgrade$/.test(rp) ? 'بتبعت العنوان كامل لمواقع تانية.' : 'المواقع التانية مش هتشوف عنوان الصفحة كامل.', 'strict-origin-when-cross-origin');
  add('permissions-policy', 'كاميرا ومكان', 5, H['permissions-policy'] ? 2 : 0, H['permissions-policy'] ? 'الأجزاء الخارجية مش هتطلب كاميرا أو مكان.' : 'أي إعلان جوه الصفحة يقدر يطلب الكاميرا باسم موقعك.', 'camera=(), microphone=(), geolocation=()');
  if (C.length) { const bad = C.filter((c) => !/;\s*secure/i.test(c) || !/;\s*httponly/i.test(c) || !/;\s*samesite=(lax|strict)/i.test(c)); add('set-cookie', 'كوكيز الدخول', 10, bad.length ? 0 : 2, bad.length ? `«${bad[0].split('=')[0]}» ينفع يتسرق بسكريبت أو يتبعت من غير تشفير.` : 'الكوكيز مقفولة على السيرفر.', 'session=...; Secure; HttpOnly; SameSite=Lax; Path=/'); }
  const leak = ['server', 'x-powered-by', 'x-aspnet-version', 'x-generator'].filter((k) => /\d/.test(H[k] || '') || (k !== 'server' && H[k])); const max = R.reduce((a, r) => a + r.pts, 0), got = R.reduce((a, r) => a + r.pts * r.s / 2, 0) - leak.length * 3, pc = Math.max(0, Math.round(got / max * 100));
  return { R, leak: leak.map((k) => `${k}: ${H[k]}`), pc, g: pc >= 95 ? 'A' : pc >= 80 ? 'B' : pc >= 60 ? 'C' : pc >= 35 ? 'D' : 'F', n: Object.keys(H).length + C.length };
}
const NAME = (s) => s.split('-').map((x) => x[0].toUpperCase() + x.slice(1)).join('-');
export function config(R, kind) {
  const L = R.filter((r) => r.s < 2 && r.id !== 'set-cookie'); if (!L.length) return ''; if (kind === 'nginx') return L.map((r) => `add_header ${NAME(r.id)} "${r.fix}" always;`).join('\n'); if (kind === 'netlify') return '/*\n' + L.map((r) => `  ${NAME(r.id)}: ${r.fix}`).join('\n');
  if (kind === 'apache') return '<IfModule mod_headers.c>\n' + L.map((r) => `  Header always set ${NAME(r.id)} "${r.fix}"`).join('\n') + '\n</IfModule>'; return JSON.stringify({ headers: [{ source: '/(.*)', headers: L.map((r) => ({ key: NAME(r.id), value: r.fix })) }] }, null, 2);
}
export const SAMPLE = `HTTP/2 200
server: nginx/1.18.0
x-powered-by: PHP/7.4.3
content-type: text/html; charset=UTF-8
set-cookie: session=8f2a; path=/
referrer-policy: no-referrer-when-downgrade
cache-control: no-store`;
