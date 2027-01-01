// Fills the Odoo pages (work/odoo-*) from the real modules in odoo/: the code they show, the download, the icon and the screens.
// Run: node tools/case.mjs [folder with the PNG captures]      (needs the zip command, and sharp when a folder is given)
import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), shots = process.argv[2], sharp = shots && (await import(process.env.SHARP || 'sharp')).default;
const files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((x) => x.name === '__pycache__' ? [] : x.isDirectory() ? files(path.join(d, x.name)) : [path.join(d, x.name)]);
for (const slug of fs.readdirSync(path.join(root, 'work')).filter((x) => x.startsWith('odoo-'))) {
  const dir = path.join(root, 'work', slug), { MODULE, STEPS, FILES } = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(dir, 'page.js'), 'utf8'))), src = path.join(root, 'odoo', MODULE), all = files(src);
  const lines = all.filter((f) => /\.(py|js|xml|scss|css)$/.test(f)).reduce((a, f) => a + fs.readFileSync(f, 'utf8').trimEnd().split('\n').length, 0);
  fs.writeFileSync(path.join(dir, 'code.js'), `// written by tools/case.mjs from odoo/${MODULE}\nexport const LINES = ${lines};\nexport default [\n${FILES.map(([f, why]) => '  ' + JSON.stringify({ f, why, t: fs.readFileSync(path.join(src, f), 'utf8') })).join(',\n')}];\n`);
  fs.copyFileSync(path.join(src, 'static/description/icon.png'), path.join(dir, 'icon.png'));
  const zip = path.join(dir, MODULE + '.zip'); fs.rmSync(zip, { force: true });
  execFileSync('zip', ['-qrX', zip, 'androw_desk', MODULE, '-x', '*/__pycache__/*'], { cwd: path.join(root, 'odoo') });
  if (shots) for (const s of STEPS) for (const k of s.wide ? ['d'] : ['d', 'm']) { const a = path.join(shots, `${s.img}-${k}.png`), b = path.join(dir, 'shots', `${s.img}-${k}.webp`); fs.mkdirSync(path.dirname(b), { recursive: true }); await sharp(a).webp({ quality: 82, effort: 5 }).toFile(b); }
  console.log(slug, lines);
}
