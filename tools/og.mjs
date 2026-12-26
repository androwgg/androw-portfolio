// Share image (assets/og.jpg, 1200x630). Run with a server on the repo root at :8080, same env as capture.mjs.
import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/og.jpg'), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce', colorScheme: 'light' });
await p.goto(process.env.HOME_URL || 'http://127.0.0.1:8080/', { waitUntil: 'networkidle' });
// keep the headline and the street, drop the rest
await p.addStyleTag({ content: `header,footer,.lead,.row,.hey,main .sec{display:none!important}html,body{overflow:clip!important}h1{font-size:50px!important;line-height:1.3!important}h1::before{content:"أندرو قاعود، مطوّر ويب";display:block;font:500 22px/1.4 var(--fb);color:var(--muted);margin-bottom:2px}.intro{display:block!important}.street{position:fixed!important;left:0;width:1440px;bottom:0;zoom:.8333}.road{display:none}.hero{padding-top:22px!important}` });
await p.evaluate(() => { scrollTo(0, 0); }); await p.waitForTimeout(500);
await p.screenshot({ path: out, type: 'jpeg', quality: 86 }); await b.close();
