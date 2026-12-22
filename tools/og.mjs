// Share image (assets/og.jpg, 1200x630). Run with a server on the repo root at :8080, same env as capture.mjs.
import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');
const out = path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/og.jpg'), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
await p.goto(process.env.HOME_URL || 'http://127.0.0.1:8080/', { waitUntil: 'networkidle' });
await p.addStyleTag({ content: `header,main>section,footer,.row,.lead,.ask,.show-foot,.play{display:none!important}
  body{overflow:hidden}main.wrap{overflow:clip;max-width:none;width:1200px;height:630px;padding:0;margin:0}.hero{padding:0;height:630px;position:relative}
  .intro{position:absolute;right:56px;top:158px;width:470px;display:block;z-index:2}h1{font-size:68px;line-height:1.36}
  .intro::after{content:"أتمتة، تطبيقات، متاجر، سيستمات، مواقع";display:block;font-size:24px;color:#b3bfca;margin-top:22px}.intro::before{content:"أندرو قاعود";display:block;font:500 24px/1 var(--fh);color:#b3bfca;margin-bottom:22px}
  html,body{overflow:clip!important}.find{position:absolute;left:36px;right:auto;top:104px;width:640px;display:block;margin:0;padding:14px}` });
await p.waitForTimeout(400); await p.screenshot({ path: out, type: 'jpeg', quality: 86 }); await b.close();
