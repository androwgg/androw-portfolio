// Hand-drawn marks, illustrations and stroke icons for the distribution demo (no stock images).
export const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5l9 4.5 9-4.5"/><path d="M12 12v9"/><path d="M7.5 5.2l9 4.6"/></svg>';

// Empty state: an open carton on a pallet.
export const EMPTY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
<ellipse class="art-soft" cx="80" cy="108" rx="62" ry="7"/>
<rect class="art-line2" x="34" y="92" width="92" height="10" rx="3"/>
<path class="art-paper" d="M46 52h68v40H46z"/>
<path class="art-line" d="M46 52h68v40H46z"/>
<path class="art-line" d="M46 52l-10-14h68l10 14"/>
<path class="art-line" d="M114 52l10-14"/>
<path class="art-acc-line" d="M70 66h20"/>
</svg>`;

// Route illustration for the welcome band: a dashed road with numbered stops.
export const ROUTE_ART = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 150">
<path class="art-road" d="M18 128C60 128 52 84 96 84s48-44 92-44 40-22 40-22"/>
<g class="art-stop"><circle cx="30" cy="128" r="9"/><circle cx="96" cy="84" r="9"/><circle cx="160" cy="44" r="9"/></g>
<circle class="art-stop-on" cx="212" cy="22" r="11"/>
<path class="art-pin" d="M212 16.5v6l3.5 2"/>
<g class="art-truck"><rect x="54" y="98" width="34" height="20" rx="3"/><path d="M88 104h9l5 6v8H88z"/><circle cx="64" cy="120" r="4"/><circle cx="94" cy="120" r="4"/></g>
</svg>`;

export const I = {
  board: ['M4 5h16v14H4z', 'M4 10h16', 'M10 10v9'],
  route: ['M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7'],
  truck: ['M3 6h11v10H3z', 'M14 9h4l3 3.5V16h-7', 'M7 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', 'M17 18.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z'],
  orders: ['M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z', 'M14 3v5h5', 'M9 13h6', 'M9 17h4'],
  wallet: ['M3 7a2 2 0 0 1 2-2h13v4', 'M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z', 'M16 14.5h.01'],
  store: ['M4 9l1.5-5h13L20 9', 'M4 9h16v2a3 3 0 0 1-5.3 1.9A3 3 0 0 1 12 14a3 3 0 0 1-2.7-1.1A3 3 0 0 1 4 11z', 'M5 13.5V20h14v-6.5', 'M10 20v-4h4v4'],
  box: ['M3 7.5L12 3l9 4.5v9L12 21l-9-4.5z', 'M3 7.5l9 4.5 9-4.5', 'M12 12v9'],
  chart: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
  more: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'],
  users: ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M2 21a7 7 0 0 1 14 0', 'M16 3.5a4 4 0 0 1 0 7.5', 'M18 14.5a6 6 0 0 1 4 6.5'],
  tag: ['M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z', 'M8 8h.01'],
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  alert: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
  print: ['M6 9V3h12v6', 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 14h12v7H6z'],
  back: 'M9 6l6 6-6 6',
  next: 'M15 6l-6 6 6 6',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  check: 'M5 12l5 5L20 7',
  x: 'M6 6l12 12M18 6L6 18',
  edit: 'M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z',
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  undo: ['M9 14L4 9l5-5', 'M4 9h10a6 6 0 0 1 0 12h-3'],
  lock: ['M6 11h12v9H6z', 'M8 11V8a4 4 0 0 1 8 0v3'],
  unlock: ['M6 11h12v9H6z', 'M8 11V8a4 4 0 0 1 7.5-2'],
  cash: ['M3 6h18v12H3z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 9v.01', 'M18 15v.01'],
  door: ['M5 21V4a1 1 0 0 1 1-1h9v18', 'M15 21h4', 'M2 21h3', 'M11.5 12h.01'],
  ban: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M5.6 5.6l12.8 12.8'],
  clock: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 7v5l3 2'],
  file: ['M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z', 'M14 3v5h5'],
  cheque: ['M3 7h18v10H3z', 'M6 11h6', 'M6 14h3', 'M15 14h3'],
  exit: ['M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5', 'M15 8l4 4-4 4', 'M19 12H9'],
};
