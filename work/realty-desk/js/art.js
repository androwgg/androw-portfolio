// Fixed SVG drawn for this demo (never user data). Icons are path data on a 24x24 grid, stroke style.
export const I = Object.freeze({
  today: ['M4 5h16v15H4z', 'M4 10h16', 'M9 3v4', 'M15 3v4', 'M8 14h3v3H8z'],
  units: ['M4 21V8l8-5 8 5v13', 'M9 21v-6h6v6', 'M3 21h18', 'M9 10h.01', 'M15 10h.01'],
  leads: ['M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z', 'M3 20c.7-3.4 3-5.5 6-5.5s5.3 2.1 6 5.5', 'M16 5a3 3 0 0 1 0 6', 'M18 14.6c1.6.7 2.6 2.4 3 5.4'],
  eye: ['M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'],
  deals: ['M4 5h4v14H4z', 'M10 5h4v9h-4z', 'M16 5h4v6h-4z'],
  inst: ['M4 5h16v15H4z', 'M4 10h16', 'M9 3v4', 'M15 3v4', 'M9.5 16.5c.4.6 1.3 1 2.5 1 1.4 0 2.5-.6 2.5-1.6 0-2.2-5-1-5-3.2 0-.9 1-1.6 2.5-1.6 1.1 0 2 .4 2.4 1'],
  key: ['M8 15a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M12 11h9', 'M18 11v3', 'M15.5 11v2'],
  chart: ['M4 20V4', 'M4 20h16', 'M8 16v-4', 'M12 16V8', 'M16 16v-6'],
  plus: ['M12 5v14', 'M5 12h14'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  phone: ['M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z'],
  chat: ['M4 5h16v11H9l-5 4z', 'M8 9h8', 'M8 12h5'],
  note: ['M6 3h9l4 4v14H6z', 'M14 3v5h5', 'M9 13h7', 'M9 17h5'],
  check: ['M5 12.5l4.5 4.5L19 7'],
  back: ['M9 6l6 6-6 6'],
  fwd: ['M15 6l-6 6 6 6'],
  print: ['M7 9V4h10v5', 'M6 17H4v-7h16v7h-2', 'M7 14h10v6H7z'],
  edit: ['M4 20h4L19 9l-4-4L4 16z', 'M13.5 6.5l4 4'],
  trash: ['M4 7h16', 'M9 7V4h6v3', 'M6 7l1 13h10l1-13'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  money: ['M3 6h18v12H3z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M6 9v.01', 'M18 15v.01'],
  wallet: ['M4 7h15a1 1 0 0 1 1 1v11H4z', 'M4 7l12-3v3', 'M16 13h2'],
  alert: ['M12 4l9 16H3z', 'M12 10v4', 'M12 17v.01'],
  pin: ['M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z', 'M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z'],
  bed: ['M3 18V7', 'M3 14h18v4', 'M21 14v-2a3 3 0 0 0-3-3h-7v5', 'M7 11.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z'],
  bath: ['M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z', 'M6 12V6a2 2 0 0 1 4 0', 'M7 19l-1 2', 'M17 19l1 2'],
  area: ['M4 4h16v16H4z', 'M4 9h3', 'M4 14h3', 'M9 4v3', 'M14 4v3'],
  stairs: ['M4 20h4v-4h4v-4h4V8h4', 'M4 20V8'],
  layers: ['M12 4l9 5-9 5-9-5z', 'M3 14l9 5 9-5'],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  handshake: ['M3 11l4-4 4 2 3-2 7 5', 'M7 7v6l4 4 2-1 2 2 4-4', 'M11 17l2-2', 'M13 19l2-2'],
  star: ['M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z'],
  user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21c.9-4 4-6.5 8-6.5s7.1 2.5 8 6.5'],
  refresh: ['M20 12a8 8 0 1 1-2.3-5.7', 'M20 4v4h-4'],
  stop: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M7 7l10 10'],
});

// Brand mark: a key whose bow is a small house.
export const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5L9 6l5.5 4.5V16h-11z"/><path d="M7.4 16v-3h3.2v3"/><path d="M14.5 13h6"/><path d="M18 13v2.5"/><path d="M20.5 13v2"/></svg>';

// Empty state: a door with a key tag on it.
export const DOOR = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M20 100h120" stroke="rgba(238,240,236,.3)" stroke-width="2"/><rect x="52" y="14" width="56" height="86" rx="3" fill="rgba(255,255,255,.04)" stroke="rgba(238,240,236,.45)" stroke-width="2"/><rect x="60" y="22" width="40" height="30" rx="2" stroke="rgba(238,240,236,.25)" stroke-width="1.5"/><rect x="60" y="58" width="40" height="34" rx="2" stroke="rgba(238,240,236,.25)" stroke-width="1.5"/><circle cx="98" cy="58" r="2.4" fill="#3cc59a"/><path d="M98 60v8" stroke="#3cc59a" stroke-width="1.6"/><rect x="92" y="68" width="12" height="16" rx="2" fill="rgba(60,197,154,.16)" stroke="#3cc59a" stroke-width="1.6"/></svg>';

// ---------- floor plans drawn from a unit's numbers
// A plan is computed (never typed by a visitor): rooms are rectangles placed by a fixed rule from
// the room count, with small width changes from the unit's own id so neighbours look different.
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, String(v)); if (parent) parent.appendChild(n); return n; };
const r1 = (n) => Math.round(n * 10) / 10;
function hashOf(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }

function room(g, x, y, w, hgt, kind, label) {
  el('rect', { x: r1(x), y: r1(y), width: r1(w), height: r1(hgt), class: `rm-${kind}` }, g);
  if (label && w >= 19 && hgt >= 11) { const t = el('text', { x: r1(x + w / 2), y: r1(y + hgt / 2 + 2), 'text-anchor': 'middle' }, g); t.textContent = label; }
}
const wall = (g, x1, y1, x2, y2, cls = 'iw') => el('line', { x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), class: cls }, g);
// A door swing: quarter circle from a wall.
const door = (g, x, y, r, dir) => {
  const [sx, sy] = dir === 'dn' ? [x + r, y] : dir === 'up' ? [x + r, y] : [x, y + r];
  const ex = dir === 'dn' ? x : dir === 'up' ? x : x + r;
  const ey = dir === 'dn' ? y + r : dir === 'up' ? y - r : y;
  el('path', { d: `M${r1(x)} ${r1(y)} L${r1(sx)} ${r1(sy)} A${r} ${r} 0 0 ${dir === 'up' ? 0 : 1} ${r1(ex)} ${r1(ey)}`, class: 'door' }, g);
};

// One apartment floor inside the box (x, y, w, h): bedrooms and wet rooms along the top band,
// the living room, kitchen and any extra bath along the bottom band.
function flat(g, x, y, w, hgt, bedsIn, baths, seed, kitchen = true) {
  const lowBed = !kitchen && bedsIn >= 2;
  const beds = lowBed ? bedsIn - 1 : bedsIn;
  const topH = hgt * (0.46 + (seed % 7) / 100);
  const botH = hgt - topH;
  const topBaths = Math.min(baths, 1);
  const unitsTop = beds + topBaths * 0.55;
  const bw = w / Math.max(unitsTop, 1);
  let cx = x;
  for (let i = 0; i < beds; i++) {
    const ww = bw * (i % 2 ? 0.94 : 1.06) * (beds % 2 && i === beds - 1 ? (1 / 1.06) : 1);
    const real = i === beds - 1 && !topBaths ? x + w - cx : ww;
    room(g, cx, y, real, topH, 'bed', 'نوم');
    door(g, cx + real * 0.62, y + topH, Math.min(5, real * 0.25), 'up');
    cx += real;
    if (cx < x + w - 0.5) wall(g, cx, y, cx, y + topH);
  }
  if (topBaths) {
    room(g, cx, y, x + w - cx, topH, 'wet', 'حمام');
    door(g, cx + 1.5, y + topH, Math.min(4, (x + w - cx) * 0.3), 'up');
  }
  wall(g, x, y + topH, x + w, y + topH);
  // bottom band: kitchen, extra baths, living
  const kw = w * (0.24 + (seed % 5) / 100);
  room(g, x, y + topH, kw, botH, lowBed ? 'bed' : 'wet', lowBed ? 'نوم' : kitchen ? 'مطبخ' : 'صالة');
  wall(g, x + kw, y + topH, x + kw, y + hgt);
  let lx = x + kw;
  const extra = Math.max(0, baths - topBaths);
  for (let i = 0; i < extra; i++) {
    const ew = w * 0.13;
    room(g, lx, y + topH, ew, botH * 0.42, 'liv', '');
    room(g, lx, y + topH + botH * 0.42, ew, botH * 0.58, 'wet', 'حمام');
    wall(g, lx, y + topH + botH * 0.42, lx + ew, y + topH + botH * 0.42);
    wall(g, lx + ew, y + topH + botH * 0.42, lx + ew, y + hgt);
    lx += ew;
  }
  room(g, lx, y + topH, x + w - lx, botH, 'liv', kitchen ? 'ريسبشن' : 'صالة');
  // front door on the bottom wall of the living room
  door(g, x + w - Math.min(14, (x + w - lx) * 0.3), y + hgt, 6, 'up');
}

export function floorPlan(u, cls = 'fp') {
  const W = 160; const H = 100;
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', `0 0 ${W} ${H}`);
  s.setAttribute('class', cls);
  s.setAttribute('aria-hidden', 'true');
  s.setAttribute('focusable', 'false');
  const g = el('g', {}, s);
  const seed = hashOf(u.id);
  const beds = Math.max(0, Math.min(6, Number(u.rooms) || 0));
  const baths = Math.max(0, Math.min(4, Number(u.baths) || 0));
  const m = 6;
  if (u.type === 'أرض') {
    const pts = [[m + 6, m + 4], [W - m - 2, m], [W - m - 8, H - m - 2], [m, H - m - 8]];
    el('polygon', { points: pts.map((p) => p.join(',')).join(' '), class: 'rm-gar' }, g);
    el('polygon', { points: pts.map((p) => p.join(',')).join(' '), class: 'w', 'stroke-dasharray': '4 3' }, g);
    for (const [a, b] of [[0, 1], [1, 2]]) {
      const [x1, y1] = pts[a]; const [x2, y2] = pts[b];
      const mx = (x1 + x2) / 2; const my = (y1 + y2) / 2;
      el('circle', { cx: mx, cy: my, r: 1.4, class: 'dim' }, g);
    }
    const t = el('text', { x: W / 2, y: H / 2 - 2, 'text-anchor': 'middle' }, g); t.textContent = 'أرض فضا';
    const a = el('text', { x: W / 2, y: H / 2 + 9, 'text-anchor': 'middle' }, g); a.textContent = `${Math.round(Number(u.area) || 0)} م²`;
    return s;
  }
  if (u.type === 'محل') {
    el('rect', { x: m, y: m, width: W - 2 * m, height: H - 2 * m, class: 'rm-liv' }, g);
    room(g, W - m - 30, m, 30, 26, 'wet', 'مخزن');
    wall(g, W - m - 30, m, W - m - 30, m + 26); wall(g, W - m - 30, m + 26, W - m, m + 26);
    room(g, W - m - 16, m + 26, 16, 18, 'wet', '');
    wall(g, W - m - 16, m + 26, W - m - 16, m + 44); wall(g, W - m - 16, m + 44, W - m, m + 44);
    const t = el('text', { x: (W - 30) / 2, y: H / 2 + 2, 'text-anchor': 'middle' }, g); t.textContent = 'صالة عرض';
    el('rect', { x: m, y: m, width: W - 2 * m, height: H - 2 * m, class: 'w' }, g);
    el('line', { x1: m + 12, y1: H - m, x2: W - m - 40, y2: H - m, class: 'glass' }, g);
    door(g, W - m - 30, H - m, 9, 'up');
    return s;
  }
  if (u.type === 'مكتب') {
    const n = Math.max(1, beds);
    el('rect', { x: m, y: m, width: W - 2 * m, height: H - 2 * m, class: 'rm-liv' }, g);
    const bandH = (H - 2 * m) * 0.44;
    const rw = (W - 2 * m - 26) / n;
    for (let i = 0; i < n; i++) {
      room(g, m + i * rw, m, rw, bandH, 'bed', i === 0 ? 'مدير' : 'مكتب');
      wall(g, m + (i + 1) * rw, m, m + (i + 1) * rw, m + bandH);
      wall(g, m + i * rw, m + bandH, m + i * rw + rw * 0.55, m + bandH);
      door(g, m + i * rw + rw * 0.58, m + bandH, 5, 'up');
    }
    room(g, W - m - 26, m, 26, bandH, 'wet', 'حمام');
    wall(g, W - m - 26, m + bandH, W - m, m + bandH);
    const t = el('text', { x: W / 2, y: m + bandH + (H - 2 * m - bandH) / 2 + 2, 'text-anchor': 'middle' }, g); t.textContent = 'استقبال وانتظار';
    el('rect', { x: m, y: m, width: W - 2 * m, height: H - 2 * m, class: 'w' }, g);
    door(g, W / 2, H - m, 7, 'up');
    return s;
  }
  if (u.type === 'دوبلكس' || u.type === 'فيلا') {
    const gap = 8;
    const villa = u.type === 'فيلا';
    const inset = villa ? 6 : 0;
    if (villa) {
      el('rect', { x: 2, y: 2, width: W - 4, height: H - 4, class: 'rm-gar' }, g);
      el('rect', { x: 2, y: 2, width: W - 4, height: H - 4, class: 'dim', 'stroke-dasharray': '3 3' }, g);
    }
    const fw = (W - 2 * m - gap - 2 * inset) / 2;
    const fh = H - 2 * m - 2 * inset;
    const lowBeds = Math.floor(beds / 2);
    const upBeds = beds - lowBeds;
    const x1 = m + inset; const x2 = m + inset + fw + gap; const y = m + inset;
    // ground floor: living, kitchen, one bedroom; upper floor: the other bedrooms
    flat(g, x1, y, fw, fh, lowBeds, Math.max(1, Math.floor(baths / 2)), seed);
    flat(g, x2, y, fw, fh, Math.max(1, upBeds), Math.max(1, baths - Math.floor(baths / 2)), seed >> 3, false);
    el('rect', { x: x1, y, width: fw, height: fh, class: 'w' }, g);
    el('rect', { x: x2, y, width: fw, height: fh, class: 'w' }, g);
    el('path', { d: `M${x1 + fw - 9} ${y + fh * 0.48} h7 M${x1 + fw - 9} ${y + fh * 0.56} h7 M${x1 + fw - 9} ${y + fh * 0.64} h7`, class: 'iw' }, g);
    return s;
  }
  // apartment
  const wv = W - 2 * m - (seed % 3) * 4;
  const hv = H - 2 * m;
  const x0 = (W - wv) / 2;
  flat(g, x0, m, wv, hv, Math.max(1, beds), Math.max(1, baths), seed);
  el('rect', { x: x0, y: m, width: wv, height: hv, class: 'w' }, g);
  // balcony on the living side
  el('rect', { x: x0 + wv * 0.62, y: H - m, width: wv * 0.3, height: 3.5, class: 'dim' }, g);
  return s;
}
