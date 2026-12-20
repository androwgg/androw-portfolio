// Drawn icons and the tooth glyphs for the dental chart (hand-made SVG, no stock images).
const SVG_NS = 'http://www.w3.org/2000/svg';

// Clinic mark: a molar outline.
export const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 3.5c1.6 0 2.7.9 4.5.9s2.9-.9 4.5-.9c2.6 0 4 2.1 4 4.9 0 2.4-1 4-1.6 6.1-.6 2.3-.8 6-2.6 6-1.6 0-1.6-4.8-4.3-4.8s-2.7 4.8-4.3 4.8c-1.8 0-2-3.7-2.6-6-.6-2.1-1.6-3.7-1.6-6.1 0-2.8 1.4-4.9 4-4.9z"/><path d="M9.5 7.6c.9.4 1.7.6 2.5.6"/></svg>';

// Empty state: a tooth beside a blank card.
export const EMPTY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 110">
<rect class="art-card" x="58" y="14" width="88" height="74" rx="12"/>
<path class="art-line2" d="M72 36h56M72 48h44M72 60h50M72 72h30"/>
<path class="art-tooth" d="M26 30c5 0 8 2.5 13 2.5S47 30 52 30c8 0 12 6 12 14 0 7-3 11.5-5 18-1.7 6.5-2.4 17-7.5 17-4.6 0-4.6-13.5-12.5-13.5S30.6 79 26 79c-5.1 0-5.8-10.5-7.5-17-2-6.5-5-11-5-18 0-8 4-14 12.5-14z"/>
<path class="art-line" d="M32 41c2.8 1.2 5 1.6 7 1.6"/>
</svg>`;

export const I = {
  today: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 7v5l3 2'],
  cal: ['M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M4 10h16', 'M8 3v4', 'M16 3v4'],
  users: ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M2 21a7 7 0 0 1 14 0', 'M16 3.5a4 4 0 0 1 0 7.5', 'M18 14.5a6 6 0 0 1 4 6.5'],
  wallet: ['M3 7a2 2 0 0 1 2-2h13v4', 'M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z', 'M16 14.5h.01'],
  gear: ['M4 6h9', 'M17 6h3', 'M4 12h3', 'M11 12h9', 'M4 18h11', 'M19 18h1', 'M15 4v4', 'M9 10v4', 'M17 16v4'],
  plus: 'M12 5v14M5 12h14',
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  alert: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
  print: ['M6 9V3h12v6', 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 14h12v7H6z'],
  back: 'M9 6l6 6-6 6',
  next: 'M15 6l-6 6 6 6',
  check: 'M5 12l5 5L20 7',
  x: 'M6 6l12 12M18 6L6 18',
  edit: 'M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z',
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  door: ['M14 4h5v16h-5', 'M10 8l-4 4 4 4', 'M6 12h10'],
  chair: ['M7 4v8a2 2 0 0 0 2 2h7l3 6', 'M5 20h6', 'M8 14l-2 6', 'M14 10h5'],
  file: ['M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z', 'M14 3v5h5', 'M9 13h6', 'M9 17h4'],
  list: ['M9 6h11', 'M9 12h11', 'M9 18h11', 'M4.5 6h.01', 'M4.5 12h.01', 'M4.5 18h.01'],
  coin: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5', 'M12 6.5v1.5', 'M12 16v1.5'],
  scan: ['M4 8V5a1 1 0 0 1 1-1h3', 'M16 4h3a1 1 0 0 1 1 1v3', 'M20 16v3a1 1 0 0 1-1 1h-3', 'M8 20H5a1 1 0 0 1-1-1v-3', 'M8 12h8'],
  home: ['M4 11l8-7 8 7', 'M6 9.5V20h12V9.5'],
  tooth: 'M7.5 3.5c1.6 0 2.7.9 4.5.9s2.9-.9 4.5-.9c2.6 0 4 2.1 4 4.9 0 2.4-1 4-1.6 6.1-.6 2.3-.8 6-2.6 6-1.6 0-1.6-4.8-4.3-4.8s-2.7 4.8-4.3 4.8c-1.8 0-2-3.7-2.6-6-.6-2.1-1.6-3.7-1.6-6.1 0-2.8 1.4-4.9 4-4.9z',
};

// ------------------------------------------------------------------ tooth glyphs
// Drawn on a 32x48 grid for an upper tooth: roots at the top, the biting edge at the bottom.
// Lower teeth use the same drawing flipped, so the biting edges of both arches face the middle line.
const CROWN = {
  inc: 'M10 26H22L23 39Q22.4 46 16 46Q9.6 46 9 39Z',
  can: 'M9.5 26H22.5L23 37Q20.5 44.5 16 47Q11.5 44.5 9 37Z',
  pre: 'M8 26H24Q26 33 25 39.5Q24 46 16 46Q8 46 7 39.5Q6 33 8 26Z',
  mol: 'M4 26H28Q30.5 33 29.5 40Q28.5 46.5 22.5 46Q19.2 44.6 16 46Q12.8 44.6 9.5 46Q3.5 46.5 2.5 40Q1.5 33 4 26Z',
};
const ROOT = {
  inc: 'M11 27Q11.4 10 15 3.2Q16 2.2 17 3.2Q20.6 10 21 27',
  can: 'M10.6 27Q11 8 15.2 1.6Q16 .8 16.8 1.6Q21 8 21.4 27',
  preU: 'M9 27Q9.4 12 12 5Q13 4 14 5Q15.2 12 16 17Q16.8 12 18 5Q19 4 20 5Q22.6 12 23 27',
  preL: 'M10 27Q10.4 10 15 3.6Q16 2.6 17 3.6Q21.6 10 22 27',
  molU: 'M5 27Q4 14 6 6Q7.2 4.4 8.6 6Q10.6 14 13 19Q14.8 10 15.8 5.6Q16.4 4.6 17.2 5.6Q18.6 12 19.4 19Q22 13 23.8 6Q25.2 4.4 26.4 6Q28 14 27 27',
  molL: 'M5 27Q4.6 15 7 7Q8.6 5 10.2 7Q12.2 15 14.6 20Q16 19.4 17.4 20Q19.8 15 21.8 7Q23.4 5 25 7Q27.4 15 27 27',
};
const CANAL = {
  inc: 'M16 6V27',
  can: 'M16 4.5V27',
  preU: 'M12.6 8Q14 18 15 27M19.4 8Q18 18 17 27',
  preL: 'M16 6V27',
  molU: 'M7.6 9Q10 19 11.5 27M16.5 8.5V27M24.6 9Q22 19 20.5 27',
  molL: 'M8.8 10Q11 19 12 27M23.2 10Q21 19 20 27',
};
const FILL = {
  inc: 'M12.6 31H19.4L19.6 37H12.4Z',
  can: 'M12.2 31H19.8L19.6 37.5H12.4Z',
  pre: 'M10.5 30.5H21.5Q22.4 34 20.6 38H11.4Q9.6 34 10.5 30.5Z',
  mol: 'M7.5 30.5H24.5Q25.6 34.5 23.6 38.5H8.4Q6.4 34.5 7.5 30.5Z',
};
const CARIES = {
  inc: [[14.4, 34, 1.9], [18.2, 38.5, 1.4]],
  can: [[14.2, 33, 1.9], [18, 37.5, 1.4]],
  pre: [[12.6, 33.5, 2.1], [19.2, 37.5, 1.6]],
  mol: [[9.5, 33.5, 2.2], [19.5, 34.5, 2], [14.5, 39.5, 1.5]],
};
const CAPLINE = { inc: 'M9 27.5H23', can: 'M8.5 27.5H23.5', pre: 'M7 27.5H25', mol: 'M3 27.5H29' };
const IMPLANT = { body: 'M12.2 4.5H19.8L19 27H13Z', threads: 'M11.6 8.5H20.4M11.9 12.5H20.1M12.2 16.5H19.8M12.5 20.5H19.5M12.8 24H19.2' };

// FDI position digit to the drawing family.
export function toothKind(n) {
  const pos = n % 10; const q = Math.floor(n / 10);
  const child = q >= 5;
  if (pos <= 2) return 'inc';
  if (pos === 3) return 'can';
  if (child) return 'mol';
  return pos <= 5 ? 'pre' : 'mol';
}

function el(name, attrs) {
  const x = document.createElementNS(SVG_NS, name);
  for (const [k, v] of Object.entries(attrs)) x.setAttribute(k, String(v));
  return x;
}

// One tooth drawn for its condition. Every condition has its own shape mark, not only its color,
// so the chart reads the same in grayscale and for colour-blind users.
export function toothSvg(n, cond) {
  const q = Math.floor(n / 10);
  const upper = q === 1 || q === 2 || q === 5 || q === 6;
  const kind = toothKind(n);
  const crownKind = kind;
  const rootKind = kind === 'pre' ? (upper ? 'preU' : 'preL') : kind === 'mol' ? (upper ? 'molU' : 'molL') : kind;
  const s = el('svg', { viewBox: '0 0 32 48', class: 'tg', 'aria-hidden': 'true', focusable: 'false' });
  const g = el('g', upper ? {} : { transform: 'matrix(1 0 0 -1 0 48)' });
  s.appendChild(g);
  if (cond === 'missing') {
    g.append(el('path', { d: ROOT[rootKind], class: 'tg-ghost' }), el('path', { d: CROWN[crownKind], class: 'tg-ghost' }));
    return s;
  }
  if (cond === 'implant') {
    g.append(el('path', { d: IMPLANT.body, class: 'tg-imp' }), el('path', { d: IMPLANT.threads, class: 'tg-thread' }));
  } else {
    g.append(el('path', { d: ROOT[rootKind], class: 'tg-root' }));
  }
  if (cond === 'rct') g.append(el('path', { d: CANAL[rootKind], class: 'tg-canal' }));
  g.append(el('path', { d: CROWN[crownKind], class: cond === 'crown' || cond === 'implant' ? 'tg-crown tg-cap' : 'tg-crown' }));
  if (cond === 'crown' || cond === 'implant') g.append(el('path', { d: CAPLINE[crownKind], class: 'tg-capline' }));
  if (cond === 'filling') g.append(el('path', { d: FILL[crownKind], class: 'tg-fill' }));
  if (cond === 'caries') for (const [cx, cy, r] of CARIES[crownKind]) g.append(el('circle', { cx, cy, r, class: 'tg-dot' }));
  if (cond === 'extracted') {
    s.classList.add('tg-faded');
    s.append(el('path', { d: 'M6 9L26 41M26 9L6 41', class: 'tg-x' }));
  }
  return s;
}
