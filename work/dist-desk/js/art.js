// Drawn marks, icons and small illustrations for Rayhan Distribution (hand-made SVG, no stock images).
// Every string here is a constant written in this file; none of it carries visitor data.

// Brand mark: a carton with an arrow leaving it.
export const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
<path d="M3.5 8L12 4l8.5 4v8L12 20l-8.5-4z"/><path d="M3.5 8L12 12l8.5-4M12 12v8"/><path d="M7.5 6l8.5 4"/></svg>`;

// Empty shelves, for empty states.
export const SHELF = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120" fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M30 20v88M170 20v88" class="a-post"/>
<path d="M30 44h140M30 76h140M30 106h140" class="a-shelf"/>
<rect x="44" y="24" width="30" height="20" rx="2" class="a-box"/><path d="M44 31h30M59 24v7" class="a-tape"/>
<rect x="80" y="30" width="22" height="14" rx="2" class="a-box"/>
<rect x="122" y="58" width="34" height="18" rx="2" class="a-box a-acc"/><path d="M122 64h34M139 58v6" class="a-tape"/>
<path d="M60 96h20M100 96h14" class="a-dash"/></svg>`;

// Delivery van on the road, for the side panel and the reps screen.
export const VAN = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 110" fill="none" stroke-linecap="round" stroke-linejoin="round">
<path d="M8 96h224" class="a-road"/><path d="M20 103h26M70 103h26M120 103h26M170 103h26" class="a-dash"/>
<path d="M34 34h104v52H34z" class="a-body"/>
<path d="M138 48h34l20 20v18h-54z" class="a-body"/>
<path d="M146 54h22l12 12h-34z" class="a-glass"/>
<path d="M48 50h40M48 62h62" class="a-tape"/>
<rect x="96" y="44" width="30" height="24" rx="2" class="a-box a-acc"/>
<circle cx="66" cy="88" r="10" class="a-tire"/><circle cx="66" cy="88" r="3.5" class="a-hub"/>
<circle cx="166" cy="88" r="10" class="a-tire"/><circle cx="166" cy="88" r="3.5" class="a-hub"/>
<path d="M188 74h6" class="a-acc-line"/></svg>`;

// Clipboard with a tick, for a finished list.
export const CLIP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120" fill="none" stroke-linecap="round" stroke-linejoin="round">
<rect x="48" y="16" width="64" height="92" rx="6" class="a-body"/><rect x="64" y="10" width="32" height="14" rx="3" class="a-box a-acc"/>
<path d="M60 44h40M60 58h40M60 72h26" class="a-tape"/><path d="M88 86l7 7 14-15" class="a-acc-line"/></svg>`;

// Stroke icons drawn on a 24x24 grid.
export const I = {
  today: ['M4 5h16v15H4z', 'M4 10h16', 'M8 3v4M16 3v4', 'M8 14h3v3H8z'],
  orders: ['M7 4h10l2 3v13H5V7z', 'M5 7h14', 'M9 11h6M9 15h4'],
  stock: ['M3.5 8L12 4l8.5 4v8L12 20l-8.5-4z', 'M3.5 8L12 12l8.5-4M12 12v8'],
  users: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M3 20c.6-3.4 3-5.5 6-5.5s5.4 2.1 6 5.5', 'M16 4.5a3.3 3.3 0 0 1 0 6.3M18.5 14.8c1.3.9 2.2 2.6 2.5 5.2'],
  van: ['M3 6h11v10H3z', 'M14 9h4l3 3v4h-7', 'M7 18.5a1.6 1.6 0 1 0 0-.01M17 18.5a1.6 1.6 0 1 0 0-.01'],
  chart: ['M4 20V4', 'M4 20h16', 'M8 16v-4M12 16V8M16 16v-6'],
  plus: 'M12 5v14M5 12h14',
  search: ['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z', 'M20 20l-4.8-4.8'],
  print: ['M7 9V4h10v5', 'M6 18H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-2', 'M7 14h10v6H7z'],
  cash: ['M3 7h18v10H3z', 'M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M6 10v.01M18 14v.01'],
  in: ['M12 4v11', 'M7.5 10.5L12 15l4.5-4.5', 'M5 19h14'],
  move: ['M5 8h12', 'M14 5l3 3-3 3', 'M19 16H7', 'M10 13l-3 3 3 3'],
  scale: ['M12 4v16', 'M7 20h10', 'M5 8h14', 'M5 8l-2.5 6a3 3 0 0 0 5 0z', 'M19 8l-2.5 6a3 3 0 0 0 5 0z'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  alert: ['M12 4l9 16H3z', 'M12 10v4M12 17v.01'],
  check: 'M5 12.5l4.5 4.5L19 7',
  x: 'M6 6l12 12M18 6L6 18',
  arrow: 'M14 6l-6 6 6 6',
  trash: ['M5 7h14', 'M9 7V4.5h6V7', 'M7 7l1 13h8l1-13'],
  phone: 'M6.6 3.5l2.6.4 1.2 4-2 1.5a12 12 0 0 0 6.2 6.2l1.5-2 4 1.2.4 2.6c.1.9-.6 1.8-1.6 1.9C10.7 20.1 3.9 13.3 4.7 5.1c.1-1 1-1.7 1.9-1.6z',
  copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
  cal: ['M4 6h16v14H4z', 'M4 10h16', 'M8 3v5M16 3v5'],
  tag: ['M3.5 12.5l8-8h8v8l-8 8z', 'M15.5 8.5v.01'],
  wallet: ['M4 7h15v12H4z', 'M4 7l11-3v3', 'M15 13h4'],
};
