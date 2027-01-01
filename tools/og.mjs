// Share image (assets/og.jpg, 1200x630). Run with a server on the repo root at :8080, same env as capture.mjs.
import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/og.jpg'), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce', colorScheme: 'light' });
await p.goto(process.env.HOME_URL || 'http://127.0.0.1:8080/', { waitUntil: 'networkidle' });
// keep the headline and the city, drop the rest
await p.addStyleTag({ content: `header,.lead,.row,.hey,.hint,main .sec,footer{display:none!important}html,body{overflow:clip!important}.city{height:630px!important;min-height:0!important;margin:0!important}.intro{max-width:400px!important;padding:0!important}h1{font-size:50px!important}h1::before{content:"أندرو قاعود، مطوّر ويب";display:block;font:500 22px/1.6 var(--fb);color:var(--muted);margin-bottom:10px}` });
await p.evaluate(() => { scrollTo(0, 0); }); await p.waitForTimeout(1500);
await p.screenshot({ path: out, type: 'jpeg', quality: 86 }); await b.close();
