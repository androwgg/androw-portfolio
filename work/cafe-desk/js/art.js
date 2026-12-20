// Fixed SVG drawn for this demo (never user data). Icons are path data on a 24x24 grid, stroke style.
export const I = Object.freeze({
  today: ['M4 4h7v7H4z', 'M13 4h7v4h-7z', 'M13 10h7v10h-7z', 'M4 13h7v7H4z'],
  floor: ['M3 4h18v16H3z', 'M7 8h4v3H7z', 'M14 8h3v3h-3z', 'M7 14h3v3H7z', 'M13 14h4v3h-4z'],
  kds: ['M6 13h12v6a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1z', 'M6 13a3.5 3.5 0 0 1 1.2-6.8A4.5 4.5 0 0 1 16 6a3.5 3.5 0 0 1 2 7', 'M10 16.5h4'],
  res: ['M4 5h16v15H4z', 'M4 10h16', 'M9 3v4', 'M15 3v4', 'M9 15l2 2 4-4'],
  menu: ['M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z', 'M5 17a3 3 0 0 1 3-3h11', 'M9 8h6'],
  reports: ['M4 20V10', 'M10 20V4', 'M16 20v-7', 'M22 20H2'],
  gear: ['M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7 7 0 0 1-1.8 1l-.3 2h-4l-.3-2a7 7 0 0 1-1.8-1l-1.9.7-2-3.4 1.6-1.2a7 7 0 0 1 0-3L3 9.3l2-3.4 1.9.7a7 7 0 0 1 1.8-1l.3-2h4l.3 2a7 7 0 0 1 1.8 1l1.9-.7 2 3.4-1.6 1.2a7 7 0 0 1 0 3z'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  print: ['M7 9V4h10v5', 'M6 17H4v-7h16v7h-2', 'M7 14h10v6H7z'],
  move: ['M5 12h14', 'M15 8l4 4-4 4', 'M9 8L5 12l4 4'],
  merge: ['M6 4v5a4 4 0 0 0 4 4h8', 'M18 4v5', 'M15 16l3-3-3-3', 'M6 20v-4'],
  users: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M3 20c.7-3.4 3-5.5 6-5.5s5.3 2.1 6 5.5', 'M16 5a3 3 0 0 1 0 6', 'M18 14.6c1.6.7 2.6 2.4 3 5.4'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  money: ['M3 6h18v12H3z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 9v.01', 'M18 15v.01'],
  card: ['M3 6h18v12H3z', 'M3 10h18', 'M7 15h4'],
  phone: ['M7 3h10v18H7z', 'M11 18h2'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  alert: ['M12 4l9 16H3z', 'M12 10v4', 'M12 17v.01'],
  cup: ['M5 9h11v6a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z', 'M16 11h1.5a2.5 2.5 0 0 1 0 5H16', 'M8 3c-.6 1 .6 2 0 3', 'M12 3c-.6 1 .6 2 0 3'],
  bag: ['M5 8h14l-1 12H6z', 'M9 8V6a3 3 0 0 1 6 0v2'],
  scooter: ['M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M18 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M8 17h7l3-7h-4', 'M4 11h7v4', 'M15 6h2l1 4'],
  back: ['M9 6l6 6-6 6'],
  edit: ['M4 20h4L19 9l-4-4L4 16z', 'M13.5 6.5l4 4'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13', 'M10 11v6', 'M14 11v6'],
  split: ['M12 3v18', 'M5 8h4', 'M15 8h4', 'M5 16h4', 'M15 16h4'],
  pct: ['M19 5L5 19', 'M7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
  fire: ['M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.3 2.6-5.3 3.8-8.3.4 1.9 1.6 3 2.7 3.4.2-2.5 1.4-4.6 3.4-6.4-.2 3 3.1 5.6 3.1 10.5 0 4.2-2.6 7-6.5 7z'],
  bell: ['M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z', 'M10 20.5a2 2 0 0 0 4 0'],
  undo: ['M9 7L4 12l5 5', 'M4 12h10a6 6 0 0 1 0 12h-1'],
  lock: ['M6 11h12v9H6z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3'],
  wheat: ['M12 21V9', 'M12 9c-2.2-.3-3.6-1.9-3.6-4.3 2.2.3 3.6 1.9 3.6 4.3z', 'M12 9c2.2-.3 3.6-1.9 3.6-4.3-2.2.3-3.6 1.9-3.6 4.3z', 'M12 14c-2.2-.3-3.6-1.9-3.6-4.3 2.2.3 3.6 1.9 3.6 4.3z', 'M12 14c2.2-.3 3.6-1.9 3.6-4.3-2.2.3-3.6 1.9-3.6 4.3z'],
  shield: ['M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z', 'M9 12l2 2 4-4'],
});

// Brand mark: an ear of wheat (sonbola) standing in a cup.
export const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15.5V4.2"/><path d="M12 7.6c-1.9-.2-3-1.5-3-3.5 1.9.2 3 1.5 3 3.5zM12 7.6c1.9-.2 3-1.5 3-3.5-1.9.2-3 1.5-3 3.5zM12 11.6c-1.9-.2-3-1.5-3-3.5 1.9.2 3 1.5 3 3.5zM12 11.6c1.9-.2 3-1.5 3-3.5-1.9.2-3 1.5-3 3.5z"/><path d="M5 14.5h14l-1.2 4.4a2 2 0 0 1-1.9 1.6H8.1a2 2 0 0 1-1.9-1.6z"/></svg>';

// Empty state: a cup and a saucer with two lines of steam.
export const CUP = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M66 14c-4 6 4 10 0 17M84 12c-4 6 4 10 0 17" stroke="rgba(238,240,236,.35)" stroke-width="2"/><path d="M48 40h56v22a22 22 0 0 1-22 22h-12a22 22 0 0 1-22-22z" fill="rgba(255,132,102,.14)" stroke="#ff8466" stroke-width="2"/><path d="M104 47h7a9 9 0 0 1 0 18h-8" stroke="#ff8466" stroke-width="2"/><path d="M30 90h100" stroke="rgba(238,240,236,.35)" stroke-width="2"/><ellipse cx="80" cy="90" rx="44" ry="6" fill="rgba(255,255,255,.05)" stroke="rgba(238,240,236,.3)" stroke-width="1.5"/></svg>';

// Empty state for the kitchen: an empty pass with a bell.
export const PASS = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M16 80h128" stroke="rgba(238,240,236,.35)" stroke-width="3"/><path d="M58 72a22 22 0 0 1 44 0z" fill="rgba(255,132,102,.14)" stroke="#ff8466" stroke-width="2"/><path d="M52 72h56M80 50v-5" stroke="#ff8466" stroke-width="2"/><circle cx="80" cy="43" r="3" stroke="#ff8466" stroke-width="2"/><path d="M28 30h26v22H28zM106 30h26v22h-26z" stroke="rgba(238,240,236,.3)" stroke-width="1.5" stroke-dasharray="3 4"/></svg>';
