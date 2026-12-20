// Fixed SVG drawn for this demo (never user data). Icons are path data on a 24x24 grid, stroke style.
export const I = Object.freeze({
  today: ['M4 5h16v15H4z', 'M4 10h16', 'M9 3v4', 'M15 3v4', 'M8 14h3v3H8z'],
  orders: ['M6 3h12l1 4H5z', 'M5 7h14v13H5z', 'M9 11h6', 'M9 15h4'],
  book: ['M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z', 'M12 7v3.5l2 1.5'],
  staff: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M3 20c.7-3.4 3-5.5 6-5.5s5.3 2.1 6 5.5', 'M16 5a3 3 0 0 1 0 6', 'M18 14.6c1.6.7 2.6 2.4 3 5.4'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  money: ['M3 6h18v12H3z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 9v.01', 'M18 15v.01'],
  people: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21c.9-4 4-6.5 8-6.5s7.1 2.5 8 6.5'],
  plus: ['M12 5v14', 'M5 12h14'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  truck: ['M3 6h11v10H3z', 'M14 10h4l3 3v3h-7z', 'M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
  bag: ['M5 8h14l-1 12H6z', 'M9 8V6a3 3 0 0 1 6 0v2'],
  store: ['M4 10h16v10H4z', 'M3 10l2-6h14l2 6', 'M10 20v-5h4v5'],
  drop: ['M12 3s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z'],
  iron: ['M3 17h18l-2-6c-.6-1.8-2.2-3-4-3H8', 'M3 17c0-3.3 2.7-6 6-6h10', 'M8 8V5h7'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  arrow: ['M15 6l-6 6 6 6'],
  print: ['M7 9V4h10v5', 'M6 17H4v-7h16v7h-2', 'M7 14h10v6H7z'],
  phone: ['M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z'],
  login: ['M10 17l5-5-5-5', 'M15 12H3', 'M14 4h5v16h-5'],
  logout: ['M14 17l5-5-5-5', 'M19 12H8', 'M10 4H5v16h5'],
  alert: ['M12 4l9 16H3z', 'M12 10v4', 'M12 17v.01'],
  wallet: ['M4 7h15a1 1 0 0 1 1 1v11H4z', 'M4 7l12-3v3', 'M16 13h2'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  ext: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v6H4V6h6'],
  cal: ['M4 5h16v15H4z', 'M4 10h16', 'M9 3v4', 'M15 3v4'],
  wash: ['M5 3h14v18H5z', 'M12 18a5 5 0 1 0 0-10 5 5 0 0 0 0 10z', 'M8 6h.01', 'M11 6h.01'],
});

// Brand mark: a washing machine door with a ripple.
export const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="2.5" width="15" height="19" rx="2.5"/><circle cx="12" cy="13.5" r="4.6"/><path d="M8.6 14.3c1.1-.9 2.3-.9 3.4 0s2.3.9 3.4 0"/><path d="M8 5.6h.01M10.6 5.6h.01"/></svg>';

// Empty state: a folded stack of shirts on a hanger rail.
export const STACK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18h132" stroke="rgba(238,240,236,.35)" stroke-width="3"/><path d="M50 18v10M110 18v10" stroke="rgba(238,240,236,.35)" stroke-width="2"/><path d="M38 40l12-12 12 12-6 4v36H44V44z" fill="rgba(99,197,255,.14)" stroke="#63c5ff" stroke-width="2"/><path d="M98 40l12-12 12 12-6 4v36h-12V44z" fill="rgba(240,179,90,.14)" stroke="#f0b35a" stroke-width="2"/><rect x="26" y="88" width="108" height="10" rx="3" fill="rgba(255,255,255,.06)" stroke="rgba(238,240,236,.3)" stroke-width="1.5"/></svg>';
