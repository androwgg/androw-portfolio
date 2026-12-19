// Drawn illustrations and icons for the clinic (hand-made SVG, no stock images).
export const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c3.5 4.2 6 7.6 6 10.6A6 6 0 0 1 6 13.6C6 10.6 8.5 7.2 12 3z"/><path d="M12 11v5M9.5 13.5h5"/></svg>';

// Reception desk: calendar card, stethoscope and a plant.
export const WELCOME = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 230 160">
<rect class="art-soft" x="6" y="128" width="218" height="10" rx="5"/>
<rect class="art-paper" x="40" y="22" width="112" height="100" rx="12" stroke="#c9e2dd" stroke-width="2"/>
<rect class="art-acc" x="40" y="22" width="112" height="24" rx="12"/><rect class="art-acc" x="40" y="34" width="112" height="12"/>
<rect class="art-paper" x="60" y="14" width="6" height="18" rx="3"/><rect class="art-paper" x="126" y="14" width="6" height="18" rx="3"/>
<g class="art-soft2"><rect x="52" y="56" width="18" height="14" rx="3"/><rect x="76" y="56" width="18" height="14" rx="3"/><rect x="124" y="56" width="18" height="14" rx="3"/><rect x="52" y="76" width="18" height="14" rx="3"/><rect x="100" y="76" width="18" height="14" rx="3"/><rect x="124" y="76" width="18" height="14" rx="3"/><rect x="76" y="96" width="18" height="14" rx="3"/><rect x="100" y="96" width="18" height="14" rx="3"/></g>
<rect class="art-acc" x="100" y="56" width="18" height="14" rx="3"/><rect class="art-acc" x="52" y="96" width="18" height="14" rx="3" opacity=".55"/>
<path class="art-line" d="M168 40v28a22 22 0 0 1-44 0V58"/><path class="art-line" d="M168 68a22 22 0 0 0 22 22v12"/>
<circle cx="190" cy="110" r="9" class="art-paper" stroke="#0f766e" stroke-width="2.2"/><circle cx="190" cy="110" r="3.5" class="art-acc"/>
<path class="art-line" d="M160 40h16"/>
<rect x="18" y="98" width="20" height="30" rx="4" class="art-warm"/>
<path d="M28 98c-10-8-12-22-4-30 6 8 6 18 4 30z" class="art-acc"/><path d="M28 98c6-10 16-14 24-10-6 8-14 11-24 10z" fill="#5fb3a7"/>
</svg>`;

// Empty clipboard with a heartbeat line.
export const EMPTY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
<ellipse class="art-soft" cx="80" cy="108" rx="62" ry="8"/>
<rect class="art-paper" x="44" y="16" width="72" height="88" rx="10" stroke="#c9e2dd" stroke-width="2"/>
<rect class="art-soft2" x="62" y="10" width="36" height="14" rx="5"/>
<path class="art-line" d="M54 60h14l6-14 10 28 6-14h16"/>
<path class="art-line2" d="M56 86h48M56 94h30"/>
</svg>`;

// Prescription pad for the tips panel.
export const TIPS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 96">
<rect class="art-soft" x="10" y="12" width="70" height="78" rx="9"/>
<rect class="art-paper" x="18" y="6" width="70" height="78" rx="9" stroke="#c9e2dd" stroke-width="2"/>
<text x="28" y="36" font-family="Georgia,serif" font-size="20" font-weight="700" fill="#0f766e">Rx</text>
<path class="art-line2" d="M28 50h48M28 60h40M28 70h30"/>
<rect class="art-acc" x="84" y="40" width="26" height="12" rx="6" transform="rotate(-35 97 46)"/>
<rect fill="#5fd3c4" x="84" y="40" width="13" height="12" rx="6" transform="rotate(-35 97 46)"/>
</svg>`;

export const I = {
  today: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 7v5l3 2'],
  cal: ['M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M4 10h16', 'M8 3v4', 'M16 3v4'],
  users: ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M2 21a7 7 0 0 1 14 0', 'M16 3.5a4 4 0 0 1 0 7.5', 'M18 14.5a6 6 0 0 1 4 6.5'],
  wallet: ['M3 7a2 2 0 0 1 2-2h13v4', 'M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z', 'M16 14.5h.01'],
  gear: ['M4 6h9', 'M17 6h3', 'M4 12h3', 'M11 12h9', 'M4 18h11', 'M19 18h1', 'M15 4v4', 'M9 10v4', 'M17 16v4'],
  plus: 'M12 5v14M5 12h14',
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  alert: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
  print: ['M6 9V3h12v6', 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 14h12v7H6z'],
  back: 'M9 6l6 6-6 6',
  next: 'M15 6l-6 6 6 6',
  check: 'M5 12l5 5L20 7',
  x: 'M6 6l12 12M18 6L6 18',
  edit: 'M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z',
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  pill: ['M10.5 20.5a5 5 0 0 1-7-7l7-7a5 5 0 0 1 7 7z', 'M8.5 8.5l7 7'],
  door: ['M14 4h5v16h-5', 'M10 8l-4 4 4 4', 'M6 12h10'],
  steth: ['M6 3v6a5 5 0 0 0 10 0V3', 'M11 14v2a5 5 0 0 0 10 0v-3', 'M21 11a2 2 0 1 1 0-.01'],
  clock: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 7v5l3 2'],
  file: ['M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z', 'M14 3v5h5', 'M9 13h6', 'M9 17h4'],
};
