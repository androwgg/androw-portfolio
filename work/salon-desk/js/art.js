// Fixed SVG drawn for this demo (never user data). Icons are path data on a 24x24 grid, stroke style.
export const I = Object.freeze({
  today: ['M4 4h7v7H4z', 'M13 4h7v4h-7z', 'M13 10h7v10h-7z', 'M4 13h7v7H4z'],
  cal: ['M4 5h16v15H4z', 'M4 10h16', 'M9 3v4', 'M15 3v4'],
  calPlus: ['M4 5h16v15H4z', 'M4 10h16', 'M9 3v4', 'M15 3v4', 'M12 13v5', 'M9.5 15.5h5'],
  queue: ['M6 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M2.5 14c.4-2.4 1.8-3.8 3.5-3.8s3.1 1.4 3.5 3.8', 'M14 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M10.5 14c.4-2.4 1.8-3.8 3.5-3.8s3.1 1.4 3.5 3.8', 'M3 18h18', 'M3 21h12'],
  till: ['M5 10h14l1 10H4z', 'M8 10V5h8v5', 'M10 7.5h4', 'M8 14h2', 'M14 14h2', 'M8 17h8'],
  people: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M3 20c.7-3.4 3-5.5 6-5.5s5.3 2.1 6 5.5', 'M16 5a3 3 0 0 1 0 6', 'M18 14.6c1.6.7 2.6 2.4 3 5.4'],
  scissors: ['M6.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M17.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M8.3 15.7L17 4', 'M15.7 15.7L7 4'],
  tag: ['M3.5 12.5V4h8.5l8.5 8.5-8 8z', 'M8 8.5h.01'],
  lock: ['M5 11h14v9H5z', 'M8 11V8a4 4 0 0 1 8 0v3', 'M12 15v2'],
  more: ['M4 6h16', 'M4 12h16', 'M4 18h16'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  print: ['M7 9V4h10v5', 'M6 17H4v-7h16v7h-2', 'M7 14h10v6H7z'],
  phone: ['M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z'],
  ext: ['M14 4h6v6', 'M20 4l-9 9', 'M18 14v6H4V6h6'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  chair: ['M8 3h8v7H8z', 'M6 13h12', 'M7 13l1 4h8l1-4', 'M12 17v3', 'M8 21h8', 'M6 10v3', 'M18 10v3'],
  tv: ['M3 5h18v12H3z', 'M8 21h8', 'M12 17v4'],
  wallet: ['M4 7h15a1 1 0 0 1 1 1v11H4z', 'M4 7l12-3v3', 'M16 13h2'],
  money: ['M3 6h18v12H3z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 9v.01', 'M18 15v.01'],
  stamp: ['M12 3l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z'],
  arrowR: ['M9 6l6 6-6 6'],
  arrowL: ['M15 6l-6 6 6 6'],
  alert: ['M12 4l9 16H3z', 'M12 10v4', 'M12 17v.01'],
  edit: ['M4 20h4L19 9l-4-4L4 16z', 'M13.5 6.5l4 4'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13'],
  box: ['M4 8l8-4 8 4v9l-8 4-8-4z', 'M4 8l8 4 8-4', 'M12 12v9'],
  play: ['M8 5l11 7-11 7z'],
  flag: ['M5 21V4', 'M5 4h11l-2 4 2 4H5'],
  move: ['M12 3v18', 'M8 7l4-4 4 4', 'M8 17l4 4 4-4'],
  userPlus: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M3 20c.7-3.4 3-5.5 6-5.5s5.3 2.1 6 5.5', 'M18 8v6', 'M15 11h6'],
  bell: ['M6 16V11a6 6 0 0 1 12 0v5l2 2H4z', 'M10 21h4'],
  coffee: ['M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z', 'M16 11h2a2 2 0 0 1 0 4h-2', 'M9 3v3', 'M12 3v3'],
  out: ['M14 17l5-5-5-5', 'M19 12H8', 'M10 4H5v16h5'],
});

// Brand mark: an open pair of barber's scissors.
export const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="6.6" cy="17.4" r="2.9"/><circle cx="17.4" cy="17.4" r="2.9"/><path d="M8.6 15.3L17.2 3.6"/><path d="M15.4 15.3L6.8 3.6"/><path d="M12 10.6h.01"/></svg>';

// Empty state: a barber's chair in front of a mirror.
export const CHAIR = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect x="46" y="6" width="68" height="46" rx="8" fill="rgba(255,255,255,.04)" stroke="rgba(238,240,236,.3)" stroke-width="2"/><path d="M58 18l14-6M58 28l24-10" stroke="rgba(238,240,236,.18)" stroke-width="2"/><rect x="66" y="30" width="28" height="30" rx="6" fill="rgba(232,84,94,.16)" stroke="#e8545e" stroke-width="2"/><path d="M58 64h44" stroke="#e8545e" stroke-width="2.4"/><path d="M60 64l4 12h32l4-12" fill="rgba(232,84,94,.1)" stroke="#e8545e" stroke-width="2"/><path d="M56 56v8M104 56v8" stroke="rgba(238,240,236,.45)" stroke-width="2"/><path d="M80 76v14" stroke="rgba(238,240,236,.45)" stroke-width="2.4"/><path d="M62 96h36" stroke="rgba(238,240,236,.45)" stroke-width="2.4"/><path d="M98 82l14 6" stroke="rgba(238,240,236,.35)" stroke-width="2"/><path d="M20 100h120" stroke="rgba(238,240,236,.2)" stroke-width="2"/></svg>';
