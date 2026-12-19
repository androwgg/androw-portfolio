// Drawn illustrations and icons for Tirs Auto Service (hand-made SVG, no stock images).
// Every string here is a constant written in this file; none of it carries visitor data.

// Faint blueprint grid as one path, built once from fixed numbers.
function grid(x0, y0, x1, y1, step) {
  let d = '';
  for (let x = x0; x <= x1; x += step) d += `M${x} ${y0}V${y1}`;
  for (let y = y0; y <= y1; y += step) d += `M${x0} ${y}H${x1}`;
  return d;
}

// Brand mark: a gear (ترس) with a bolt hole.
export const MARK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
<path d="M10.3 2.6h3.4l.5 2.4 1.6.7 2-1.4 2.4 2.4-1.4 2 .7 1.6 2.4.5v3.4l-2.4.5-.7 1.6 1.4 2-2.4 2.4-2-1.4-1.6.7-.5 2.4h-3.4l-.5-2.4-1.6-.7-2 1.4-2.4-2.4 1.4-2-.7-1.6-2.4-.5v-3.4l2.4-.5.7-1.6-1.4-2 2.4-2.4 2 1.4 1.6-.7z"/>
<path d="M12 8.6l2.9 1.7v3.4L12 15.4l-2.9-1.7v-3.4z"/></svg>`;

// Car raised on a two-post lift, for the dark readout panel on the board.
export const LIFT = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 120">
<path d="${grid(0, 0, 260, 120, 13)}" class="ad-grid"/>
<rect x="20" y="106" width="220" height="6" class="ad-hazard"/>
<path d="M20 106h220" class="ad-floor"/>
<rect x="30" y="20" width="12" height="86" rx="2" class="ad-post"/><rect x="218" y="20" width="12" height="86" rx="2" class="ad-post"/>
<rect x="27" y="14" width="18" height="8" rx="2" class="ad-acc"/><rect x="215" y="14" width="18" height="8" rx="2" class="ad-acc"/>
<rect x="42" y="72" width="34" height="5" rx="2" class="ad-acc"/><rect x="184" y="72" width="34" height="5" rx="2" class="ad-acc"/>
<rect x="66" y="69" width="12" height="6" rx="1.5" class="ad-post2"/><rect x="182" y="69" width="12" height="6" rx="1.5" class="ad-post2"/>
<path d="M56 64Q53 53 64 51L94 47Q106 33 124 31H160Q177 32 189 45L204 49Q213 51 213 61V66Q213 70 207 70H60Q56 70 56 66Z" class="ad-car"/>
<path d="M102 46Q110 36 124 35H138V47Z" class="ad-glass"/><path d="M142 35H158Q170 36 179 47H142Z" class="ad-glass"/>
<path d="M140 49V68M98 50h3M144 50h3" class="ad-seam"/>
<rect x="206" y="54" width="6" height="4" rx="1" class="ad-acc"/><rect x="57" y="55" width="5" height="4" rx="1" class="ad-tail"/>
<circle cx="84" cy="72" r="12" class="ad-tire"/><circle cx="84" cy="72" r="4.5" class="ad-hub"/>
<circle cx="182" cy="72" r="12" class="ad-tire"/><circle cx="182" cy="72" r="4.5" class="ad-hub"/>
<path d="M56 92h157M56 88v8M213 88v8" class="ad-dim"/>
</svg>`;

// Top view of a sedan, front at the top. Each panel carries data-z, each number marker data-m.
// Clicks on panels are a mouse shortcut; the real buttons are in the legend beside it.
export const CAR_TOP = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-36 -34 312 532">
<path d="${grid(-36, -34, 276, 498, 16)}" class="cz-grid"/>
<text x="120" y="-12" class="cz-dir" text-anchor="middle">قدّام</text>
<text x="120" y="490" class="cz-dir" text-anchor="middle">ورا</text>
<text x="-17" y="246" class="cz-dir" text-anchor="middle">شمال</text>
<text x="257" y="246" class="cz-dir" text-anchor="middle">يمين</text>
<rect x="22" y="72" width="16" height="54" rx="6" class="cz-wheel"/><rect x="202" y="72" width="16" height="54" rx="6" class="cz-wheel"/>
<rect x="22" y="356" width="16" height="54" rx="6" class="cz-wheel"/><rect x="202" y="356" width="16" height="54" rx="6" class="cz-wheel"/>
<path d="M36 158L20 152Q13 160 20 168L36 171Z" class="cz-base"/><path d="M204 158L220 152Q227 160 220 168L204 171Z" class="cz-base"/>
<path d="M70 14Q120 4 170 14Q202 22 205 50L206 424Q204 452 172 459Q120 468 68 459Q36 452 34 424L35 50Q38 22 70 14Z" class="cz-base"/>
<path data-z="bumper_f" class="cz" d="M72 19Q120 10 168 19Q194 26 199 46L200 52H40L41 46Q46 26 72 19Z"/>
<path data-z="fender_fl" class="cz" d="M40 56H57L61 148H40Z"/>
<path data-z="fender_fr" class="cz" d="M200 56H183L179 148H200Z"/>
<path data-z="hood" class="cz" d="M61 56H179L175 148H65Z"/>
<path class="cz-glass" d="M66 152H174L163 194H77Z"/>
<path data-z="door_fl" class="cz" d="M40 152H63L73 194V250H40Z"/>
<path data-z="door_fr" class="cz" d="M200 152H177L167 194V250H200Z"/>
<rect data-z="roof" class="cz" x="77" y="198" width="86" height="128" rx="7"/>
<path data-z="door_rl" class="cz" d="M40 254H73V330L64 346H40Z"/>
<path data-z="door_rr" class="cz" d="M200 254H167V330L176 346H200Z"/>
<path class="cz-glass" d="M77 330H163L172 350H68Z"/>
<path data-z="fender_rl" class="cz" d="M40 350H64L60 422H40Z"/>
<path data-z="fender_rr" class="cz" d="M200 350H176L180 422H200Z"/>
<path data-z="trunk" class="cz" d="M68 354H172L176 422H64Z"/>
<path data-z="bumper_r" class="cz" d="M40 426H200L199 432Q194 450 168 455Q120 462 72 455Q46 450 41 432Z"/>
<path d="M88 120h64M92 132h56M100 382h40" class="cz-detail"/>
<g data-m="bumper_f" class="cz-m"><circle cx="120" cy="34" r="9"/><text x="120" y="34">1</text></g>
<g data-m="hood" class="cz-m"><circle cx="120" cy="98" r="9"/><text x="120" y="98">2</text></g>
<g data-m="fender_fl" class="cz-m"><circle cx="50" cy="102" r="8.5"/><text x="50" y="102">3</text></g>
<g data-m="fender_fr" class="cz-m"><circle cx="190" cy="102" r="8.5"/><text x="190" y="102">4</text></g>
<g data-m="door_fl" class="cz-m"><circle cx="56" cy="218" r="9"/><text x="56" y="218">5</text></g>
<g data-m="door_fr" class="cz-m"><circle cx="184" cy="218" r="9"/><text x="184" y="218">6</text></g>
<g data-m="roof" class="cz-m"><circle cx="120" cy="262" r="9"/><text x="120" y="262">7</text></g>
<g data-m="door_rl" class="cz-m"><circle cx="56" cy="294" r="9"/><text x="56" y="294">8</text></g>
<g data-m="door_rr" class="cz-m"><circle cx="184" cy="294" r="9"/><text x="184" y="294">9</text></g>
<g data-m="fender_rl" class="cz-m"><circle cx="51" cy="386" r="9"/><text x="51" y="386">10</text></g>
<g data-m="fender_rr" class="cz-m"><circle cx="189" cy="386" r="9"/><text x="189" y="386">11</text></g>
<g data-m="trunk" class="cz-m"><circle cx="120" cy="394" r="9"/><text x="120" y="394">12</text></g>
<g data-m="bumper_r" class="cz-m"><circle cx="120" cy="442" r="9"/><text x="120" y="442">13</text></g>
</svg>`;

// Fuel gauge: E on the left, F on the right like a real dashboard. The needle group is rotated from JS.
export const FUEL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 104">
<path d="M22 88A68 68 0 0 1 158 88" class="fg-arc"/>
<path d="M22 88A68 68 0 0 1 32 52.6" class="fg-arc fg-low"/>
<path d="M22 88h10M42 40l7 7M90 20v10M138 40l-7 7M158 88h-10" class="fg-tick"/>
<text x="16" y="102" class="fg-t" text-anchor="middle">E</text>
<text x="164" y="102" class="fg-t" text-anchor="middle">F</text>
<path d="M58 64h9v14h-9zM67 67l3 2v6a1.6 1.6 0 0 0 3.2 0V65l-2.4-2.4M60 67.5h5" class="fg-pump"/>
<g class="fg-needle"><path d="M90 88V30"/><circle cx="90" cy="88" r="7"/></g>
</svg>`;

// Empty search: a car key with a plate tag over the blueprint grid.
export const KEYS = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
<rect x="8" y="8" width="144" height="100" rx="8" class="a-paper2"/>
<path d="${grid(8, 8, 152, 108, 12)}" class="a-grid"/>
<ellipse cx="80" cy="108" rx="54" ry="6" class="a-shadow"/>
<rect x="34" y="40" width="40" height="56" rx="12" class="a-ink"/>
<circle cx="54" cy="56" r="5" class="a-steel"/><rect x="46" y="70" width="16" height="6" rx="3" class="a-steel"/>
<path d="M74 66h48l6 6-6 6h-6v6h-8v-6h-6v6h-8v-6H74z" class="a-steel"/>
<circle cx="54" cy="34" r="10" class="a-ring"/>
<rect x="88" y="22" width="52" height="30" rx="4" class="a-paper" transform="rotate(8 114 37)"/>
<rect x="88" y="22" width="52" height="8" rx="3" class="a-blue" transform="rotate(8 114 37)"/>
<path d="M96 41h14M116 41h18" class="a-line" transform="rotate(8 114 37)"/>
</svg>`;

// Not found: a traffic cone.
export const CONE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120">
<rect x="8" y="8" width="144" height="100" rx="8" class="a-paper2"/>
<path d="${grid(8, 8, 152, 108, 12)}" class="a-grid"/>
<rect x="40" y="96" width="80" height="10" rx="3" class="a-ink"/>
<path d="M72 18h16l22 78H50z" class="a-acc"/>
<path d="M66 40h28l5 18H61zM57 72h46l4 14H53z" class="a-paper"/>
<rect x="70" y="14" width="20" height="6" rx="3" class="a-ink"/>
</svg>`;

// Settings: a workshop toolbox with a wrench and a screwdriver standing in it.
export const TOOLBOX = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150">
<path d="${grid(4, 4, 196, 146, 12)}" class="a-grid"/>
<ellipse cx="100" cy="138" rx="80" ry="6" class="a-shadow"/>
<g transform="translate(58 24) rotate(-11)">
<rect x="-4.5" y="0" width="9" height="62" rx="4.5" class="a-steel"/>
<circle cx="0" cy="-5" r="12" class="a-steel"/><rect x="-4.6" y="-19" width="9.2" height="12" rx="1.5" class="a-bg"/>
</g>
<g transform="translate(142 14) rotate(10)">
<rect x="-7.5" y="0" width="15" height="32" rx="6" class="a-blue"/><path d="M-3 7v18M3 7v18" class="a-groove"/>
<rect x="-4.5" y="31" width="9" height="6" rx="1.5" class="a-steel2"/><rect x="-2" y="36" width="4" height="40" class="a-steel"/>
</g>
<path d="M74 58V47a8 8 0 0 1 8-8h36a8 8 0 0 1 8 8v11" class="a-handle"/>
<rect x="28" y="56" width="144" height="80" rx="8" class="a-ink"/>
<path d="M28 64a8 8 0 0 1 8-8h128a8 8 0 0 1 8 8v16H28z" class="a-acc"/>
<rect x="90" y="73" width="20" height="13" rx="2.5" class="a-steel"/><rect x="96" y="78" width="8" height="3" rx="1.5" class="a-ink"/>
<path d="M40 100h120M40 118h120" class="a-seam"/>
<rect x="88" y="104" width="24" height="5" rx="2.5" class="a-steel"/><rect x="88" y="122" width="24" height="5" rx="2.5" class="a-steel"/>
<circle cx="38" cy="90" r="2" class="a-steel2"/><circle cx="162" cy="90" r="2" class="a-steel2"/>
</svg>`;

// Stroke icons on a 24 grid. Bolt heads are hexagons.
export const I = {
  board: ['M5 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M10.5 4h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M16 4h3a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z'],
  intake: ['M5 13l1.6-4.6A2 2 0 0 1 8.5 7h7a2 2 0 0 1 1.9 1.4L19 13', 'M4 13h16v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', 'M6.5 18v2M17.5 18v2', 'M7 15.5h1.5M15.5 15.5H17', 'M12 2v3M10.5 3.5h3'],
  key: ['M14.5 4a5.5 5.5 0 1 1-4.6 8.5L4 18.4V21h3v-2h2v-2h2l1.6-1.6', 'M16 8h.01'],
  team: ['M14.7 6.3a4 4 0 0 0-5.4 5.1L3.8 17a1.4 1.4 0 0 0 0 2l1.2 1.2a1.4 1.4 0 0 0 2 0l5.6-5.5a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.4-.4-2.4z'],
  bolt: ['M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z', 'M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z'],
  plus: 'M12 5v14M5 12h14',
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  clock: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 7v5l3 2'],
  print: ['M6 9V3h12v6', 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 14h12v7H6z'],
  back: 'M9 6l6 6-6 6',
  next: 'M15 6l-6 6 6 6',
  check: 'M5 12l5 5L20 7',
  x: 'M6 6l12 12M18 6L6 18',
  edit: 'M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z',
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  copy: ['M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1z', 'M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1'],
  alert: ['M12 9v4', 'M12 17h.01', 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
  note: ['M5 4h14a1 1 0 0 1 1 1v10l-5 5H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z', 'M15 20v-5h5', 'M8 9h8M8 13h5'],
  user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21a8 8 0 0 1 16 0'],
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  gauge: ['M4 17a8 8 0 1 1 16 0', 'M12 17l4-5', 'M7 13l.01.01M12 9v.01M17 13v.01'],
  part: ['M12 3l7.8 4.5v9L12 21l-7.8-4.5v-9z', 'M12 8l3.5 2v4L12 16l-3.5-2v-4z'],
  hours: ['M7 3h10M7 21h10', 'M8 3c0 5 8 5 8 9s-8 4-8 9', 'M16 3c0 5-8 5-8 9'],
  car: ['M5 13l1.6-4.6A2 2 0 0 1 8.5 7h7a2 2 0 0 1 1.9 1.4L19 13', 'M4 13h16v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', 'M6.5 18v2M17.5 18v2', 'M7 15.5h1.5M15.5 15.5H17'],
  flag: ['M5 21V4', 'M5 4h12l-2 4 2 4H5'],
  // service tiles
  drop: ['M12 3c3.5 4.2 6 7.6 6 10.6A6 6 0 0 1 6 13.6C6 10.6 8.5 7.2 12 3z'],
  disc: ['M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z', 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M5 7.5a9 9 0 0 1 4-3'],
  spring: ['M8 3h8', 'M8 21h8', 'M8 6l8 2-8 2 8 2-8 2 8 2-8 2'],
  elec: 'M13 2L5 14h6l-1 8 8-12h-6z',
  snow: ['M12 2v20', 'M3.3 7l17.4 10', 'M3.3 17L20.7 7', 'M9.5 3.5L12 6l2.5-2.5', 'M9.5 20.5L12 18l2.5 2.5'],
  temp: ['M10 4a2 2 0 0 1 4 0v10a4 4 0 1 1-4 0z', 'M12 9v8'],
  plug: ['M9 3h6v4H9z', 'M10 7v4h4V7', 'M12 11v4', 'M10 15h4l-1 6h-2z'],
  spray: ['M9 8h6v13H9z', 'M10 8V5h4v3', 'M17 4h.01M19 6h.01M17 8h.01M20 3h.01'],
  scan: ['M4 8V5a1 1 0 0 1 1-1h3', 'M16 4h3a1 1 0 0 1 1 1v3', 'M20 16v3a1 1 0 0 1-1 1h-3', 'M8 20H5a1 1 0 0 1-1-1v-3', 'M8 12h8'],
};
