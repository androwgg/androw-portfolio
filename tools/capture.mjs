// Card previews (assets/shots) and full-length captures (assets/full) for the portfolio.
// Run: node tools/capture.mjs <slug>...   with a server on the repo root at :8080. Needs Playwright and sharp:
//   SHARP=/path/to/sharp/lib/index.js PLAYWRIGHT=/path/to/playwright/index.mjs node tools/capture.mjs wa-bot
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright'), sharp = (await import(process.env.SHARP || 'sharp')).default;
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), base = process.env.BASE || 'http://127.0.0.1:8080/work/';
const FULL = path.join(root, 'assets/full'), SHOTS = path.join(root, 'assets/shots'), TILE = 15000, CAP = 30000;
// A few demos open on an empty state; these clicks bring them to a state worth showing.
const STEPS = JSON.parse(fs.readFileSync(path.join(root, 'tools/capture-steps.json'), 'utf8'));
const b = await chromium.launch();
async function one(slug, [w, h, dpr, tag, ow, sizes]) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, reducedMotion: 'reduce', isMobile: tag === 'm', hasTouch: tag === 'm' }), p = await c.newPage();
  await p.goto(base + slug + '/', { waitUntil: 'load', timeout: 30000 }); if (await p.locator('#app').count()) await p.locator('#app > :not(noscript), #root > :not(noscript), app-root > :not(noscript), flutter-view').first().waitFor(); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  for (const s of STEPS[slug]?.[tag] ?? STEPS[slug]?.all ?? []) { if (s.click) await p.locator(s.in || 'button,a,label').filter({ hasText: s.click, visible: true }).first().click(); if (s.press) await p.locator(s.press).filter({ visible: true }).first().click(); if (s.fill) await p.locator(s.fill).filter({ visible: true }).first().fill(s.text); await p.waitForTimeout(s.wait || 200); }
  await p.evaluate(async (h) => { for (let y = 0; y < document.body.scrollHeight; y += h) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el); if (cs.position === 'fixed' && el.getBoundingClientRect().top > innerHeight * .5) el.style.setProperty('display', 'none', 'important'); } }, h);
  await p.waitForTimeout(300); const H = Math.min(CAP, await p.evaluate(() => document.documentElement.scrollHeight));
  const buf = await p.screenshot({ fullPage: true, clip: { x: 0, y: 0, width: w, height: H } }); await c.close();
  const img = (o = {}) => sharp(buf, { limitInputPixels: false, ...o }), W = Math.round(w * dpr), crop = Math.min(Math.round(H * dpr), Math.round(W * (tag === 'd' ? 2.5 : 8.6)));
  await Promise.all(sizes.map((x) => img().extract({ left: 0, top: 0, width: W, height: crop }).resize({ width: x }).webp({ quality: 74, effort: 5 }).toFile(`${SHOTS}/${slug}-${tag}${x}.webp`)));
  for (const f of fs.readdirSync(FULL)) if (new RegExp(`^${slug}-${tag}(-\\d+)?\\.webp$`).test(f)) fs.unlinkSync(`${FULL}/${f}`);
  const big = await img().resize({ width: ow }).png().toBuffer(), BH = (await sharp(big, { limitInputPixels: false }).metadata()).height;
  for (let i = 0; i * TILE < BH; i++) await sharp(big, { limitInputPixels: false }).extract({ left: 0, top: i * TILE, width: ow, height: Math.min(TILE, BH - i * TILE) }).webp({ quality: 72, effort: 5 }).toFile(`${FULL}/${slug}-${tag}${i ? '-' + (i + 1) : ''}.webp`);
  return `${tag}:${H}`;
}
for (const s of process.argv.slice(2)) try { console.log(s, ...(await Promise.all([one(s, [1440, 900, 1.25, 'd', 1800, [480, 800, 1200]]), one(s, [390, 844, 2, 'm', 520, [300, 520]])]))); } catch (e) { console.error('FAIL', s, e.message.slice(0, 200)); process.exitCode = 1; }
await b.close();
