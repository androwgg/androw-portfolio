# Androw portfolio

Static bilingual (Arabic/English) portfolio. Sample pages use made-up names and details.

## Samples

- `work/registry/`: certificate system demo for a consulting registry. Arabic site, English PDF certificates with a unique code and QR, a verify page and an admin panel (trainers, courses, single or Excel/CSV import, edit and revoke). Runs fully in the browser for the demo; data stays in the visitor's localStorage. Third-party libraries and their MIT licenses are listed in `work/registry/js/vendor/LICENSES.txt`.

## Portfolio page

`index.html` is generated. Edit `tools/page.tpl` (page), `tools/projects.json` (one entry per card: slug, type `system` or `site`, Arabic/English tag, title, description, optional short name `s`, and card colours `bg`, `glow`, `bar`) and `tools/hero.json` (samples in the hero switcher), then run `node tools/build.mjs`. It needs `sharp` to read image sizes (otherwise it uses `tools/sizes.json`), checks every field, and writes the CSP hash of the inline script.

Card previews are `assets/shots/<slug>-d480|800|1200.webp` (desktop page at 1440px, about 4 screens tall) and `<slug>-m300|520.webp` (phone page at 390px). On hover, focus or the play button the screenshot scrolls inside its device frame. Fonts are self-hosted in `assets/fonts` (Alexandria and IBM Plex Sans Arabic, SIL Open Font License). `_headers` is ignored by GitHub Pages.
