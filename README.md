# Androw portfolio

Static bilingual (Arabic/English) portfolio. Sample pages use made-up names and details.

## Samples

- `work/registry/`: certificate system demo for a consulting registry. Arabic site, English PDF certificates with a unique code and QR, a verify page and an admin panel (trainers, courses, single or Excel/CSV import, edit and revoke). Runs fully in the browser for the demo; data stays in the visitor's localStorage. Third-party libraries and their MIT licenses are listed in `work/registry/js/vendor/LICENSES.txt`.

- `work/dist-desk/`: internal system demo for a food distribution company (Arabic). Two warehouses tracked by batch and expiry with oldest-expiry-first picking, shop orders from new to delivered with a printable invoice and loading sheet, customer accounts with aging and credit limits, rep cash hand-over and reports. Runs fully in the browser; data stays in the visitor's localStorage.
- `work/pharmacy-desk/`: internal system demo for a pharmacy (Arabic). Stock by batch with expiry alerts (expired, under 30 days, 31 to 90 days) and their value, a till that sells the earliest-expiring batch first and blocks expired stock, shortages with suggested orders per supplier, substitutes with the same active ingredient, receiving by month/year expiry, and daily reports. Runs fully in the browser; data stays in the visitor's localStorage.
- `work/distribution-desk/`: internal system demo for a wholesale distributor's field sales (Arabic). Reps and their routes stop by stop, deliveries with partial returns and the receiver's name, the truck loading sheet, shop ledgers with debt aging, credit limits and cheques (counted only when cleared), and the rep's end-of-day cash close. Runs fully in the browser; data stays in the visitor's localStorage.
- `work/dental-desk/`: internal system demo for a dental clinic (Arabic). An interactive FDI tooth chart (adult, child and mixed by age), treatment plans across several sessions with what is due per session, bookings by chair and dentist with clash checks, medical alerts and payments, and a printable estimate. Runs fully in the browser; data stays in the visitor's localStorage.

### Added with the seven branches (Arabic, run in the browser, made-up data)

They share `work/_kit/` (fonts, `kit.css`, `kit.js`: small DOM helpers, storage, dialogs). Each keeps its rules in `logic.js` (no DOM) and its screens in `app.js`. `node tools/test.mjs` checks the rules.

- Automation: `wa-bot` (WhatsApp replies and booking for a salon), `cod-confirm` (risk score and confirmation for cash-on-delivery orders), `remind` (clinic reminders and waiting list), `collect` (instalments and follow-up), `data-clean` (cleans a customer CSV on the device), `order-reader` (turns a free-text grocery message into a bill with plain rules).
- Apps and platforms: `delivery-platform` (customer, restaurant, driver and admin on the same data), `course-platform` (student portal and teacher desk), `compound-app` (residents' union), `driver-app` (courier), `nursery-app`, `loyalty-app`, `pitch-app` (five-a-side booking and split payment), `blood-match` (sends a blood request only to donors who fit, are near and are due), `ride-share` (seats sold per leg of one road).
- Shops: `fashion-store` (size helper), `parts-store` (car parts by model), `wholesale-store` (quantity prices), `spice-store` (spices by the gram and a mix-your-own jar).
- Screens and kiosks: `queue-screen` (ticket kiosk, call screen and counters), `koshary-kiosk` (self-order kiosk and kitchen screen), `line-board` (factory production board), `quiz-live` (class quiz on a shared screen), `bus-stop` (minibus station board and seat booking).
- Design tools: `alum-designer` (window designer with a cutting list), `seating-plan` (wedding seating with keep-apart rules), `gold-name` (name necklace with an estimated weight and price), `sales-lens` (reads a sales CSV on the device and says what is in it), `tile-planner` (floor tiles to scale with a box count), `tee-designer` (shirt designer that picks the cheaper print method).
- Systems: `contractor-erp` (seven screens, from quantities to cash), `repair-desk` (phone repair), `payroll-desk` (attendance and pay), `poultry-desk` (broiler cycle and cost per kilo), `charity-desk` (cases, donations and zakat rules), `lift-desk` (lift maintenance), `cold-store` (crop cold store by room, slot and month).
- Websites: `solar` (bill calculator), `factory` (textile mill, Arabic and English, container quote).

They are front-end samples: messages, payments and logins are simulated, and nothing leaves the browser. A live version needs a backend and, for WhatsApp, the business API.

## Portfolio page

`node tools/export.mjs <out-dir> <slug>...` writes a sample from the shared kit as a standalone project (kit, fonts, tests, README).

`index.html` is generated. Edit `tools/page.tpl` (page), `tools/projects.json` (one entry per card: slug, type `auto`, `app`, `store`, `screen`, `tool`, `system` or `site`, field `cat`, Arabic/English tag, title, description, optional short name `s`, and card colours `bg`, `glow`, `bar`) and `tools/hero.json` (`hero` tiles, one sample per branch, first one large; `big` projects; `gaps` list), then run `node tools/build.mjs`. Types and fields are defined at the top of `tools/build.mjs`; tabs, counts and sections come from the data, so a new type only needs an entry there. The build needs `sharp` to read image sizes (otherwise it uses `tools/sizes.json`), checks every field, and writes the CSP hash of the inline script.

Card previews are `assets/shots/<slug>-d480|800|1200.webp` (desktop page at 1440px, about 4 screens tall) and `<slug>-m300|520.webp` (phone page at 390px). On hover or keyboard focus the screenshot scrolls inside its device frame. The play button on every card (and in the hero) opens a full-page viewer, with a desktop/phone switch, gentle auto-scroll that stops when the visitor touches or scrolls, and a link to the live sample.

The viewer uses full-length captures in `assets/full/<slug>-d.webp` (1440px page, 1200 to 1800px wide) and `<slug>-m.webp` (390px page, 520px wide). Pages taller than 15000px are split into `-2`, `-3`... tiles that stack. `node tools/capture.mjs <slug>...` makes these and the card previews (needs a local server on :8080, Playwright and sharp; `tools/capture-steps.json` holds clicks to run before the shot). `node tools/og.mjs` makes the share image, and `tools/new-demo.sh` starts a new sample from the shared kit. If a card has no full captures yet, the build still works and the viewer shows the card's own preview images, so add them when you add a card. Off-screen card previews use `content-visibility:auto` to keep phones smooth, so a full-page screenshot of the portfolio shows them blank: capture it screen by screen, or inject `.grid .stage{content-visibility:visible!important}` first. Fonts are self-hosted in `assets/fonts` (Alexandria and IBM Plex Sans Arabic, SIL Open Font License). `_headers` is ignored by GitHub Pages.
