// Drawn marks, illustrations and icons for the pharmacy (hand-made SVG, no stock images).
// Brand mark: a rounded cross with a small capsule.
export const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 4h5v5.5H20v5h-5.5V20h-5v-5.5H4v-5h5.5z"/></svg>';

// Empty shelf with two boxes and a capsule.
export const EMPTY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
<ellipse class="art-soft" cx="80" cy="106" rx="62" ry="7"/>
<path class="art-line2" d="M22 92h116M22 56h116"/>
<rect class="art-box" x="34" y="66" width="30" height="26" rx="4"/>
<rect class="art-box2" x="70" y="72" width="22" height="20" rx="4"/>
<rect class="art-box" x="98" y="30" width="26" height="26" rx="4"/>
<path class="art-line" d="M41 76h16M41 82h10"/>
<g transform="rotate(-30 112 80)"><rect class="art-cap-b" x="100" y="74" width="24" height="12" rx="6"/><path class="art-cap-a" d="M106 74h6v12h-6a6 6 0 0 1 0-12z"/></g>
</svg>`;

// Calendar page with a check, for "nothing expiring".
export const ALL_GOOD = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
<ellipse class="art-soft" cx="80" cy="106" rx="56" ry="7"/>
<rect class="art-box2" x="44" y="22" width="72" height="74" rx="10"/>
<path class="art-line2" d="M44 42h72"/>
<path class="art-line2" d="M60 16v12M100 16v12"/>
<path class="art-line" d="M64 68l11 11 21-22"/>
</svg>`;

export const I = {
  home: ['M4 11l8-7 8 7', 'M6 9.5V20h12V9.5', 'M10 20v-5h4v5'],
  cart: ['M3 4h2.5l2.2 11h10.6L20.5 8H7', 'M9 20a1 1 0 1 0 0-.01', 'M17 20a1 1 0 1 0 0-.01'],
  clock: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 7v5l3 2'],
  hourglass: ['M7 3h10', 'M7 21h10', 'M8 3c0 5 8 6 8 9s-8 4-8 9', 'M16 3c0 5-8 6-8 9s8 4 8 9'],
  box: ['M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z', 'M3.5 7.5L12 12l8.5-4.5', 'M12 12v9'],
  pill: ['M10.5 20.5a5 5 0 0 1-7-7l7-7a5 5 0 0 1 7 7z', 'M8.5 8.5l7 7'],
  truck: ['M3 6h11v10H3z', 'M14 10h4l3 3v3h-7', 'M7 19a2 2 0 1 0 0-.01', 'M17 19a2 2 0 1 0 0-.01'],
  users: ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M2 21a7 7 0 0 1 14 0', 'M16 3.5a4 4 0 0 1 0 7.5', 'M18 14.5a6 6 0 0 1 4 6.5'],
  chart: ['M4 20V4', 'M4 20h16', 'M8 16v-4', 'M12 16V8', 'M16 16v-6'],
  grid: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h6v6h-6z'],
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  alert: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
  print: ['M6 9V3h12v6', 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 14h12v7H6z'],
  back: 'M9 6l6 6-6 6',
  next: 'M15 6l-6 6 6 6',
  check: 'M5 12l5 5L20 7',
  x: 'M6 6l12 12M18 6L6 18',
  edit: 'M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z',
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  undo: ['M9 14L4 9l5-5', 'M4 9h10a6 6 0 0 1 0 12h-3'],
  tag: ['M3 12V4h8l9 9-8 8z', 'M7.5 8a.5.5 0 1 0 0-.01'],
  copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
  swap: ['M7 7h13', 'M16 3l4 4-4 4', 'M17 17H4', 'M8 13l-4 4 4 4'],
  barcode: ['M4 5v14', 'M7 5v14', 'M11 5v14', 'M14 5v14', 'M17 5v14', 'M20 5v14'],
  shelf: ['M4 4v16', 'M20 4v16', 'M4 9h16', 'M4 15h16', 'M8 6.5h3', 'M13 12h4'],
  wallet: ['M3 7a2 2 0 0 1 2-2h13v4', 'M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z', 'M16 14.5h.01'],
  more: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
  exit: ['M10 4H5v16h5', 'M14 8l4 4-4 4', 'M18 12H9'],
  list: ['M9 6h11', 'M9 12h11', 'M9 18h11', 'M4.5 6h.01', 'M4.5 12h.01', 'M4.5 18h.01'],
  receipt: ['M6 3h12v18l-3-2-3 2-3-2-3 2z', 'M9 8h6', 'M9 12h6', 'M9 16h3'],
};
