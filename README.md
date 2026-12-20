# Androw portfolio

Static bilingual (Arabic/English) portfolio. Sample pages use made-up names and details.

## Samples

- `work/registry/`: certificate system demo for a consulting registry. Arabic site, English PDF certificates with a unique code and QR, a verify page and an admin panel (trainers, courses, single or Excel/CSV import, edit and revoke). Runs fully in the browser for the demo; data stays in the visitor's localStorage. Third-party libraries and their MIT licenses are listed in `work/registry/js/vendor/LICENSES.txt`.

- `work/dist-desk/`: internal system demo for a food distribution company (Arabic). Two warehouses tracked by batch and expiry with oldest-expiry-first picking, shop orders from new to delivered with a printable invoice and loading sheet, customer accounts with aging and credit limits, rep cash hand-over and reports. Runs fully in the browser; data stays in the visitor's localStorage.

## Portfolio page

`index.html` is generated. Edit `tools/page.tpl` (page), `tools/projects.json` (one entry per card: slug, type `system` or `site`, Arabic/English tag, title, description, optional short name `s`, and card colours `bg`, `glow`, `bar`) and `tools/hero.json` (samples in the hero switcher), then run `node tools/build.mjs`. It needs `sharp` to read image sizes (otherwise it uses `tools/sizes.json`), checks every field, and writes the CSP hash of the inline script.

Card previews are `assets/shots/<slug>-d480|800|1200.webp` (desktop page at 1440px, about 4 screens tall) and `<slug>-m300|520.webp` (phone page at 390px). On hover or keyboard focus the screenshot scrolls inside its device frame. The play button on every card (and in the hero) opens a full-page viewer, with a desktop/phone switch, gentle auto-scroll that stops when the visitor touches or scrolls, and a link to the live sample.

The viewer uses full-length captures in `assets/full/<slug>-d.webp` (1440px page, 1200px wide) and `<slug>-m.webp` (390px page, 520px wide). Pages taller than 15000px are split into `-2`, `-3`... tiles that stack. `tools/capture-full.mjs <slug>...` makes them (needs a local server on :8080, Playwright and sharp). If a card has no full captures yet, the build still works and the viewer shows the card's own preview images, so add them when you add a card. Off-screen card previews use `content-visibility:auto` to keep phones smooth, so a full-page screenshot of the portfolio shows them blank: capture it screen by screen, or inject `.card .stage{content-visibility:visible!important}` first. Fonts are self-hosted in `assets/fonts` (Alexandria and IBM Plex Sans Arabic, SIL Open Font License). `_headers` is ignored by GitHub Pages.
