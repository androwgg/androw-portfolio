// Share image (assets/og.jpg, 1200x630). Run with a server on the repo root at :8080, same env as capture.mjs.
import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/og.jpg'), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await p.goto(process.env.HOME_URL || 'http://127.0.0.1:8080/', { waitUntil: 'networkidle' });
await p.addStyleTag({ content: `header,main>section,footer,.row,.lead,.tl,.hey{display:none!important}
  html,body{overflow:clip!important}main.wrap{overflow:clip;max-width:none;width:1200px;height:630px;padding:0;margin:0}.hero{padding:0;height:630px;position:relative}
  .intro{position:absolute;right:56px;top:132px;width:440px;display:block;z-index:2}h1{font-size:54px;line-height:1.4}
  .intro::after{content:"أتمتة، تطبيقات، متاجر، سيستمات، مواقع";display:block;font-size:22px;color:#b3bfca;margin-top:22px}.intro::before{content:"أندرو قاعود";display:block;font:500 24px/1 var(--fh);color:#b3bfca;margin-bottom:20px}
  .tiles{position:absolute;left:36px;top:36px;width:640px;margin:0;grid-template-columns:1fr 1fr;gap:12px}.tile:first-child{grid-column:1/-1;grid-row:auto}.tile:nth-child(n+4){display:none}.tile:first-child .stage{aspect-ratio:640/346}` });
await p.waitForTimeout(400); await p.screenshot({ path: out, type: 'jpeg', quality: 86 }); await b.close();
