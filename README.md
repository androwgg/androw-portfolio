# Androw portfolio

Static bilingual (Arabic/English) portfolio. Sample pages use made-up names and details.

## Samples

- `work/registry/`: certificate system demo for a consulting registry. Arabic site, English PDF certificates with a unique code and QR, a verify page and an admin panel (trainers, courses, single or Excel/CSV import, edit and revoke). Runs fully in the browser for the demo; data stays in the visitor's localStorage. Third-party libraries and their MIT licenses are listed in `work/registry/js/vendor/LICENSES.txt`.

## Portfolio page

`index.html` is generated. Edit `tools/template.html` (page) and `tools/projects.json` (one entry per card: slug, type `system` or `site`, Arabic/English tag, title and description, card colours), then run `node tools/build.mjs` (needs `sharp` to read image sizes, otherwise it uses `tools/sizes.json`).

Card previews live in `assets/shots/<slug>-d.webp` (desktop, 1440px page captured to about 4 screens, saved 760px wide) and `<slug>-m.webp` (phone, 390px page, saved 300px wide). On hover, focus or the play button the screenshot scrolls inside its device frame. `tools/hero.json` lists the samples in the hero switcher.
