// Crops for the "small decisions" notes: assets/notes/<slug>.webp, plus the spot each pen circle goes around (tools/notes.json).
// Run: node tools/notes.mjs   with a server on the repo root at :8080. Needs Playwright and sharp, like capture.mjs.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright'), sharp = (await import(process.env.SHARP || 'sharp')).default;
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), base = process.env.BASE || 'http://127.0.0.1:8080/work/', out = path.join(root, 'assets/notes');
// clip = [x, y, width, height] on a 1280x1000 page; spot = [x, y, width, height] of what the circle marks, on the same page
const N = {
  'compound-app': { clip: [52, 197, 747, 500], spot: [474, 246, 92, 90] },
  'parts-store': { clip: [170, 405, 905, 352], spot: [340, 632, 102, 80] },
  'school-desk': { clip: [354, 553, 634, 322], click: 'غايب', nth: 2 },
  'repair-desk': { clip: [26, 395, 372, 262], find: 'العميل وافق' }
};
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch(), res = {};
for (const [slug, n] of Object.entries(N)) {
  const p = await b.newPage({ viewport: { width: 1280, height: 1000 }, deviceScaleFactor: slug === 'repair-desk' ? 3 : 2, reducedMotion: 'reduce' });
  await p.goto(base + slug + '/'); await p.waitForTimeout(1200);
  let s = n.spot; const [x, y, w, h] = n.clip;
  if (n.click) { const l = p.getByRole('button', { name: n.click }).or(p.locator('label', { hasText: n.click })); const c = await l.count(); let hit = 0; for (let i = 0; i < c; i++) { const r = await l.nth(i).boundingBox(); if (r && r.x > x + 20 && r.x + r.width < x + w - 20 && r.y > y && r.y + r.height < y + h && ++hit === n.nth) { await l.nth(i).click(); await p.mouse.move(5, 5); await p.waitForTimeout(400); s = [r.x - 9, r.y - 8, r.width + 18, r.height + 16]; break; } } }
  if (n.find) { const r = await p.getByRole('button', { name: n.find }).first().boundingBox(); s = [r.x - 12, r.y - 9, r.width + 24, r.height + 18]; }
  if (!s) throw new Error('nothing to circle in ' + slug);
  await sharp(await p.screenshot({ clip: { x, y, width: w, height: h } })).resize({ width: 1100, withoutEnlargement: true }).webp({ quality: 84 }).toFile(path.join(out, slug + '.webp'));
  res[slug] = [(s[0] - x) / w, (s[1] - y) / h, s[2] / w, s[3] / h].map((v) => +(v * 100).toFixed(2)); await p.close();
}
fs.writeFileSync(path.join(root, 'tools/notes.json'), JSON.stringify(res, null, 1) + '\n'); console.log(res); await b.close();
