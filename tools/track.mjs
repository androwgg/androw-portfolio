// Turn visit counting on for the whole site, or off again.
//   node tools/track.mjs G-XXXXXXX [AW-XXXXXXX] [--verify=<Search Console code>]     on
//   node tools/track.mjs off                                                         off
// It edits the head of every page (script, CSP) and the privacy page. Run it again after adding samples; the IDs are kept in tools/track.json.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = path.join(root, 'tools/track.json'), args = process.argv.slice(2);
let set = fs.existsSync(at) ? JSON.parse(fs.readFileSync(at, 'utf8')) : { ids: [], verify: '' };
if (args[0] === 'off') set = { ids: [], verify: set.verify };
else if (args.length) { const ids = args.filter((a) => !a.startsWith('--')); if (ids.some((i) => !/^(G|AW)-[A-Z0-9]{6,14}$/.test(i))) throw new Error('not a Google tag ID: ' + ids); if (ids.length) set.ids = ids; const v = args.find((a) => a.startsWith('--verify=')); if (v) { set.verify = v.slice(9); if (!/^[\w-]{20,100}$/.test(set.verify)) throw new Error('not a Search Console code'); } }
fs.writeFileSync(at, JSON.stringify(set) + '\n');
const GOOGLE = { 'script-src': 'https://www.googletagmanager.com', 'connect-src': 'https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com', 'img-src': 'https://www.googletagmanager.com https://*.google-analytics.com' }, on = set.ids.length > 0;
const pages = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => x.isDirectory() ? pages(path.join(d, x.name)) : x.name.endsWith('.html') ? [path.join(d, x.name)] : []);
const CSP = /(http-equiv="Content-Security-Policy" content=")([^"]*)"/, MARK = /<!--visits (\S*)-->[\s\S]*?<!--\/visits-->/;
/** one page: back to how it was (its own CSP is kept in the marker), then add what is asked for */
export function wire(html, home, { ids, verify }, top) {
  const was = MARK.exec(html); if (was) { html = html.replace(MARK, ''); if (was[1]) html = html.replace(CSP, (m, a) => `${a}${Buffer.from(was[1], 'base64')}"`); }
  let keep = '', add = top && verify ? `<meta name="google-site-verification" content="${verify}">` : '';
  if (ids.length) {
    add += `<script src="${home}assets/track.js" data-ids="${ids.join(',')}" data-home="${home}" defer></script>`;
    html = html.replace(CSP, (m, a, csp) => {
      keep = Buffer.from(csp).toString('base64');
      // Google's tag adds scripts by itself, so the few pages that forbid that (trusted types) lose that one rule while counting is on
      const P = csp.split(';').map((x) => x.trim().split(/\s+/)).filter((x) => x[0] && !/trusted-types/.test(x[0]));
      for (const [k, v] of Object.entries(GOOGLE)) { let d = P.find((x) => x[0] === k); if (!d) P.push(d = [k]); d.splice(1, d.length, ...new Set([...d.slice(1).filter((x) => x !== "'none'"), ...(k === 'script-src' ? ["'self'"] : []), ...v.split(' ')])); }
      return `${a}${P.map((x) => x.join(' ')).join('; ')}"`;
    });
  }
  return add ? html.replace('</head>', () => `<!--visits ${keep}-->${add}<!--/visits--></head>`) : html;
}
const list = [path.join(root, 'index.html'), ...['privacy', 'terms', 'work'].flatMap((d) => pages(path.join(root, d)))].filter((f) => !f.includes('/_kit/')); let n = 0;
for (const f of list) {
  const home = path.relative(path.dirname(f), root).split(path.sep).join('/'), before = fs.readFileSync(f, 'utf8'); let html = wire(before, home ? home + '/' : './', set, f === path.join(root, 'index.html'));
  if (f.endsWith('privacy/index.html')) html = html.replace(/<div id="visits-note">[\s\S]*?<\/div>/, '').replace("<h2>خدمات خارجية</h2>", (on ? '<div id="visits-note"><h2>عدّ الزيارات</h2><p>لو ضغطت موافق، Google Analytics بيسجّل الصفحات والنماذج اللي فتحتها، وإنك نزلت في الصفحة أو دوست على لينك لموقع تاني (اسم الموقع بس)، ونوع جهازك ومتصفحك، ومكانك التقريبي، وبيحط كوكيز عشان يعرف إنك نفس الزائر. لو ضغطت لأ، مفيش أي حاجة بتتبعت لجوجل. اللي بتكتبه جوه النماذج مش بيتبعت في الحالتين. <button type="button" id="visits-again">غيّر اختياري</button></p><p lang="en" dir="ltr">If you agree, Google Analytics records the pages and samples you open, that you scrolled or pressed a link to another site (its name only), your device and browser type and your approximate location, and sets cookies. If you refuse, nothing is sent to Google. What you type in a sample is never sent.</p></div>' : '') + '<h2>خدمات خارجية</h2>');
  if (f.endsWith('privacy/index.html')) for (const [off, yes] of [['There are no trackers or ads.', 'There are no ads.'], ['مفيش أدوات تتبع أو إعلانات.', 'مفيش إعلانات.']]) html = on ? html.replace(off, yes) : html.includes(off) ? html : html.replace(yes, off);
  if (html !== before) { fs.writeFileSync(f, html); n++; }
}
console.log(on ? 'on: ' + set.ids.join(' ') : 'off', n + ' pages changed');
