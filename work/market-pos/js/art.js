// Drawn illustrations and icons for the minimarket (hand-made SVG, no stock images).
// Product pictures use class "t" / "t2" for the product's own colors (set as CSS variables
// --tone / --tone2 on the tile), so one drawing serves many products.

const P = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">${body}</svg>`;
const SH = '<ellipse cx="24" cy="43.5" rx="14" ry="2.4" fill="#2b2a1f" opacity=".1"/>';
const O = 'stroke="#2b2a1f" stroke-opacity=".22" stroke-width="1.2"';
const DK = 'fill="#000" opacity=".09"';
const HL = 'fill="#fff" opacity=".45"';

export const PRODUCT_ART = {
  // ---------------- dairy
  carton: P(`${SH}
<path d="M15 17l4-8h10l4 8z" fill="#eef2f5" ${O}/>
<rect x="18.5" y="5" width="11" height="4.5" rx="1" fill="#e3e9ee" ${O}/>
<rect x="15" y="17" width="18" height="24" rx="1.5" fill="#fff" ${O}/>
<rect x="15.6" y="24" width="16.8" height="10" class="t"/>
<path d="M24 25.5c2.1 2.6 3.1 4 3.1 5.2a3.1 3.1 0 0 1-6.2 0c0-1.2 1-2.6 3.1-5.2z" fill="#fff"/>
<rect x="28.5" y="17.6" width="3.9" height="22.8" ${DK}/>
<path d="M29 9l4 8h-3.5l-3-8z" ${DK}/>`),

  cup: P(`${SH}
<path d="M14.5 17h19l-2.6 22.2a2 2 0 0 1-2 1.8h-9.8a2 2 0 0 1-2-1.8z" fill="#fff" ${O}/>
<path d="M15.6 26h16.8l-1 9H16.6z" class="t"/>
<circle cx="24" cy="30.5" r="2.6" class="t2"/>
<rect x="12" y="13" width="24" height="5" rx="2" class="t2"/>
<rect x="12" y="13" width="24" height="2" rx="1" ${HL}/>
<path d="M29.8 17h3.7l-2.6 22.2a2 2 0 0 1-2 1.8h-1.4z" ${DK}/>`),

  cheese: P(`${SH}
<path d="M8 30.5L33 18.5l7 12z" class="t"/>
<path d="M8 30.5L33 18.5l7 12z" ${HL}/>
<path d="M8 30.5h32v9a1.5 1.5 0 0 1-1.5 1.5h-29A1.5 1.5 0 0 1 8 39.5z" class="t" ${O}/>
<circle cx="16" cy="35.5" r="2.2" ${DK}/><circle cx="26" cy="37" r="1.6" ${DK}/><circle cx="33" cy="34" r="2.6" ${DK}/>
<ellipse cx="27" cy="26" rx="2.4" ry="1.2" ${DK}/>`),

  block: P(`${SH}
<path d="M9 22l8-6h22l-8 6z" class="t"/>
<path d="M9 22l8-6h22l-8 6z" ${HL}/>
<path d="M31 22l8-6v17l-8 6z" class="t"/>
<path d="M31 22l8-6v17l-8 6z" ${DK}/>
<rect x="9" y="22" width="22" height="17" class="t" ${O}/>
<rect x="12" y="27" width="16" height="7" rx="1" fill="#fff" opacity=".85"/>
<path d="M15 30.5h10" stroke="#2b2a1f" stroke-opacity=".35" stroke-width="1.4" stroke-linecap="round"/>`),

  eggs: P(`${SH}
<ellipse cx="17" cy="27" rx="6" ry="7.5" class="t" ${O}/>
<ellipse cx="31" cy="27" rx="6" ry="7.5" class="t" ${O}/>
<ellipse cx="24" cy="25" rx="6" ry="7.5" class="t" ${O}/>
<ellipse cx="22" cy="22" rx="1.6" ry="2.6" ${HL}/>
<path d="M8 31h32l-2.5 9.5a1.5 1.5 0 0 1-1.4 1.1H11.9a1.5 1.5 0 0 1-1.4-1.1z" fill="#d8c3a0" ${O}/>
<path d="M14 31v10M24 31v10.5M34 31v10" stroke="#a88a5c" stroke-opacity=".5" stroke-width="1.2"/>`),

  // ---------------- bakery
  loaf: P(`${SH}
<rect x="7" y="25" width="30" height="10" rx="5" transform="rotate(-12 22 30)" fill="#cf8f4f"/>
<rect x="11" y="17" width="30" height="10" rx="5" transform="rotate(-12 26 22)" fill="#e0a565" ${O}/>
<rect x="11" y="17" width="30" height="4" rx="2" transform="rotate(-12 26 22)" ${HL}/>
<path d="M17 24.5l3-4M24 23l3-4M31 21.5l3-4" stroke="#a0612b" stroke-width="1.8" stroke-linecap="round"/>
<path d="M14 33l3-4M21 31.5l3-4M28 30l3-4" stroke="#8d5424" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>`),

  pita: P(`${SH}
<ellipse cx="24" cy="37" rx="17" ry="4.5" fill="#c98b4f"/>
<ellipse cx="24" cy="33" rx="17" ry="4.5" fill="#dba468"/>
<ellipse cx="24" cy="29" rx="17" ry="4.5" fill="#e8bb82" ${O}/>
<ellipse cx="22" cy="28" rx="10" ry="2" ${HL}/>
<circle cx="17" cy="29.5" r="1" fill="#a4692f"/><circle cx="27" cy="30" r="1.2" fill="#a4692f"/><circle cx="31" cy="27.8" r=".9" fill="#a4692f"/><circle cx="22" cy="31" r=".8" fill="#a4692f"/>`),

  toast: P(`${SH}
<path d="M12 40V22a8 8 0 0 1-1-4c0-5 6-9 13-9s13 4 13 9a8 8 0 0 1-1 4v18z" class="t" ${O}/>
<path d="M15 38.5V21.2a6 6 0 0 1-1-3.2c0-3.6 4.6-6.4 10-6.4s10 2.8 10 6.4a6 6 0 0 1-1 3.2v17.3z" fill="#f7e3b8"/>
<circle cx="20" cy="26" r=".9" fill="#d9b67a"/><circle cx="27" cy="22" r=".9" fill="#d9b67a"/><circle cx="25" cy="31" r=".9" fill="#d9b67a"/><circle cx="29" cy="34" r=".9" fill="#d9b67a"/>`),

  croissant: P(`${SH}
<path d="M7 33c1-6 4-10 7-11l3 12z" fill="#c9823f"/>
<path d="M41 33c-1-6-4-10-7-11l-3 12z" fill="#c9823f"/>
<path d="M13 22c2-3 5-4.5 7-5l2 17-6 1z" class="t"/>
<path d="M35 22c-2-3-5-4.5-7-5l-2 17 6 1z" class="t"/>
<path d="M19 17c2-1.5 3.4-2 5-2s3 .5 5 2l-1.5 18h-7z" class="t" ${O}/>
<path d="M20.5 18.5c1.4-.9 2.4-1.2 3.5-1.2" stroke="#fff" stroke-opacity=".6" stroke-width="1.4" stroke-linecap="round"/>
<path d="M19 17l1.5 18M29 17l-1.5 18M13 22l3 13M35 22l-3 13" stroke="#8d5424" stroke-opacity=".45" stroke-width="1.2"/>`),

  cake: P(`${SH}
<path d="M8 28l22-12 10 12z" fill="#fff3e0" ${O}/>
<path d="M8 28h32v12H8z" class="t" ${O}/>
<rect x="8" y="32.5" width="32" height="3" fill="#fff3e0"/>
<path d="M30 16l10 12h-3z" ${DK}/>
<circle cx="31" cy="15" r="3.2" fill="#d93a3a"/><path d="M31 12c.5-2 2-3 3.5-3.4" stroke="#3f7d3a" stroke-width="1.2" fill="none" stroke-linecap="round"/>
<circle cx="30" cy="14" r=".9" ${HL}/>`),

  // ---------------- drinks
  bottle: P(`${SH}
<rect x="20.5" y="4" width="7" height="4.5" rx="1" class="t"/>
<path d="M20 8.5h8v3c3.5 1.6 5 4 5 7.5V39a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 15 39V19c0-3.5 1.5-5.9 5-7.5z" fill="#dbeef9" ${O}/>
<path d="M15 22h18v10H15z" class="t"/>
<path d="M18.5 25.5c1.6 1.4 3.4 1.4 5 0s3.4-1.4 5 0" stroke="#fff" stroke-width="1.5" fill="none" stroke-linecap="round"/>
<path d="M18 14.5c-1 1.3-1.3 2.6-1.3 4.5v18" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".8"/>`),

  soda: P(`${SH}
<rect x="20.5" y="4" width="7" height="4" rx="1" fill="#d6372f"/>
<path d="M20.5 8h7v3.5c3.3 1.8 4.8 4.4 4.8 8V38a3.5 3.5 0 0 1-3.5 3.5h-9.6A3.5 3.5 0 0 1 15.7 38V19.5c0-3.6 1.5-6.2 4.8-8z" class="t" ${O}/>
<rect x="15.7" y="22" width="16.6" height="9" fill="#fff"/>
<path d="M15.7 26.5c3-2.6 6.5 2.6 16.6-1.5V28c-10 4-13.6-1.2-16.6 1.5z" class="t2"/>
<path d="M18.6 14.5c-.9 1.4-1.2 3-1.2 5V37" stroke="#fff" stroke-opacity=".5" stroke-width="1.8" stroke-linecap="round"/>`),

  can: P(`${SH}
<path d="M15 11h18v28a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3z" class="t" ${O}/>
<ellipse cx="24" cy="11" rx="9" ry="3" fill="#cfd6db" ${O}/>
<ellipse cx="24" cy="10.6" rx="5.8" ry="1.7" fill="#b7c0c7"/>
<path d="M15 20h18v8H15z" class="t2"/>
<rect x="18" y="13.5" width="3" height="26" rx="1.5" ${HL}/>
<path d="M29 13.6h4V39a3 3 0 0 1-3 3h-1z" ${DK}/>`),

  juicebox: P(`${SH}
<path d="M14 14l5-4h15l-5 4z" class="t"/>
<path d="M14 14l5-4h15l-5 4z" ${HL}/>
<path d="M29 14l5-4v27l-5 4z" class="t"/>
<path d="M29 14l5-4v27l-5 4z" ${DK}/>
<rect x="14" y="14" width="15" height="27" class="t" ${O}/>
<circle cx="21.5" cy="28" r="5" class="t2"/>
<path d="M21.5 23c.6-1.6 1.8-2.4 3.4-2.6" stroke="#3f7d3a" stroke-width="1.4" fill="none" stroke-linecap="round"/>
<path d="M26 12l3-9h2.2" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="19.5" cy="26" r="1.2" ${HL}/>`),

  teabox: P(`${SH}
<path d="M10 17l6-5h22l-6 5z" class="t"/>
<path d="M10 17l6-5h22l-6 5z" ${HL}/>
<path d="M32 17l6-5v23l-6 5z" class="t"/>
<path d="M32 17l6-5v23l-6 5z" ${DK}/>
<rect x="10" y="17" width="22" height="23" class="t" ${O}/>
<path d="M21 23c4 0 6.5 3 6.5 7-4 0-6.5-3-6.5-7z" fill="#fff" opacity=".9"/>
<path d="M21 23c1.5 2.5 3 4.5 6.5 7" stroke="#2b2a1f" stroke-opacity=".3" stroke-width="1" fill="none"/>
<path d="M14 21v9" stroke="#fff" stroke-width="1" stroke-opacity=".8"/>
<rect x="11.5" y="30" width="5" height="6" rx="1" fill="#fff"/>`),

  coffeepack: P(`${SH}
<path d="M14 9h20l-1 3 2 27a2.5 2.5 0 0 1-2.5 2.5h-17A2.5 2.5 0 0 1 13 39l2-27z" class="t" ${O}/>
<path d="M14 9h20l-1 3H15z" ${DK}/>
<rect x="16.5" y="19" width="15" height="13" rx="2" fill="#f3e3c7"/>
<ellipse cx="24" cy="25.5" rx="3.2" ry="4.4" transform="rotate(25 24 25.5)" class="t"/>
<path d="M22.8 22.4c1.8 1.6 1.2 4.8 2.4 6.2" stroke="#f3e3c7" stroke-width="1.1" fill="none" stroke-linecap="round"/>
<circle cx="29.5" cy="14.5" r="1.4" fill="#fff" opacity=".7"/>`),

  // ---------------- grocery
  sack: P(`${SH}
<path d="M17 10c2 1.4 4.4 2 7 2s5-.6 7-2l-1.5 5c4.5 3 6.5 9 6.5 15.5 0 6.5-2 10.5-4 11h-16c-2-.5-4-4.5-4-11 0-6.5 2-12.5 6.5-15.5z" fill="#f2e9d6" ${O}/>
<path d="M17.5 15h13" stroke="#b99b62" stroke-width="2.2" stroke-linecap="round"/>
<path d="M14 26h20v9H14z" class="t"/>
<circle cx="19" cy="30.5" r="1" fill="#fff"/><circle cx="24" cy="29.5" r="1" fill="#fff"/><circle cx="29" cy="31" r="1" fill="#fff"/><circle cx="21.5" cy="32.2" r=".8" fill="#fff"/><circle cx="26.5" cy="32.4" r=".8" fill="#fff"/>
<path d="M32 18c2 3 3 7 3 12" stroke="#000" stroke-opacity=".07" stroke-width="3" stroke-linecap="round" fill="none"/>`),

  oil: P(`${SH}
<rect x="21" y="4" width="6" height="4" rx="1" class="t2"/>
<path d="M21 8h6v2.5l2 2c2 .6 4 2.4 4 5.5v20.5a3 3 0 0 1-3 3H18a3 3 0 0 1-3-3V18c0-3.1 2-4.9 4-5.5l2-2z" class="t" ${O}/>
<path d="M15 24h18v9H15z" fill="#fff"/>
<path d="M24 26c1.6 2 2.4 3.1 2.4 4a2.4 2.4 0 0 1-4.8 0c0-.9.8-2 2.4-4z" class="t2"/>
<path d="M18 16c-.8 1.2-1 2.6-1 4v18" stroke="#fff" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/>`),

  tub: P(`${SH}
<path d="M11 21h26l-2 17.5a3 3 0 0 1-3 2.5H16a3 3 0 0 1-3-2.5z" fill="#fff" ${O}/>
<path d="M12 26h24l-1.1 9H13.1z" class="t2"/>
<rect x="9.5" y="16" width="29" height="6" rx="2" class="t" ${O}/>
<rect x="9.5" y="16" width="29" height="2.4" rx="1.2" ${HL}/>
<path d="M32 21h5l-2 17.5a3 3 0 0 1-3 2.5h-1.5z" ${DK}/>`),

  pasta: P(`${SH}
<path d="M14 6h20v33a2 2 0 0 1-2 2H16a2 2 0 0 1-2-2z" class="t" ${O}/>
<path d="M14 6h20v3H14z" ${DK}/>
<rect x="17.5" y="13" width="13" height="19" rx="6.5" fill="#f8e3a3"/>
<path d="M20 15v15M22.5 14v17M25 14v17M27.5 15v15" stroke="#e0b75a" stroke-width="1.2"/>
<rect x="17" y="34.5" width="14" height="3" rx="1.5" fill="#fff" opacity=".85"/>`),

  tin: P(`${SH}
<path d="M12 18h24v20a3 3 0 0 1-3 3H15a3 3 0 0 1-3-3z" fill="#c5cdd3" ${O}/>
<path d="M12 22h24v14H12z" class="t"/>
<ellipse cx="24" cy="18" rx="12" ry="3.4" fill="#dde2e6" ${O}/>
<ellipse cx="24" cy="17.8" rx="8.4" ry="2.1" fill="#c3cad0"/>
<circle cx="24" cy="29" r="4.2" class="t2"/>
<rect x="15" y="22" width="2.6" height="14" ${HL}/>`),

  jar: P(`${SH}
<rect x="15" y="9" width="18" height="6" rx="1.5" class="t2" ${O}/>
<path d="M16 15h16c2 1.5 3 3.6 3 6.5V38a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3V21.5c0-2.9 1-5 3-6.5z" class="t" ${O}/>
<rect x="13" y="24" width="22" height="9" fill="#fff" opacity=".92"/>
<path d="M18 28.5h12" stroke="#2b2a1f" stroke-opacity=".3" stroke-width="1.6" stroke-linecap="round"/>
<path d="M16.5 18c-.6 1.2-.8 2.4-.8 4v14" stroke="#fff" stroke-opacity=".55" stroke-width="1.8" stroke-linecap="round"/>`),

  // ---------------- cleaning
  powder: P(`${SH}
<path d="M10 13l6-4h22l-6 4z" class="t"/>
<path d="M10 13l6-4h22l-6 4z" ${HL}/>
<path d="M32 13l6-4v28l-6 4z" class="t"/>
<path d="M32 13l6-4v28l-6 4z" ${DK}/>
<rect x="10" y="13" width="22" height="28" class="t" ${O}/>
<rect x="16" y="15.5" width="10" height="3" rx="1.5" fill="#000" opacity=".18"/>
<circle cx="18" cy="29" r="5" fill="#fff"/><circle cx="25" cy="27" r="3.5" fill="#fff" opacity=".9"/><circle cx="23.5" cy="33.5" r="2.6" fill="#fff" opacity=".8"/>
<circle cx="18" cy="29" r="2.4" class="t2"/>`),

  jug: P(`${SH}
<path d="M20 6h7v4h-7z" class="t2"/>
<path d="M18 10h11l3 4c4 0 6 3 6 6v17.5a3.5 3.5 0 0 1-3.5 3.5h-20A3.5 3.5 0 0 1 11 37.5V19c0-4 3-9 7-9z" class="t" ${O}/>
<path d="M32 14c2.6 0 4 1.8 4 4v4h-5v-4z" fill="#fff" opacity=".9"/>
<rect x="14" y="25" width="16" height="10" rx="1.5" fill="#fff" opacity=".92"/>
<path d="M18 30h8" stroke="#2b2a1f" stroke-opacity=".3" stroke-width="1.6" stroke-linecap="round"/>
<path d="M14.5 16c-.8 1.2-1 2.4-1 3.6V22" stroke="#fff" stroke-opacity=".6" stroke-width="1.8" stroke-linecap="round"/>`),

  pump: P(`${SH}
<path d="M22 4h7v3h-3v3h-4z" fill="#fff" ${O}/>
<rect x="20" y="9.5" width="8" height="4" rx="1" fill="#fff" ${O}/>
<path d="M17 13.5h14c2 0 3 1.6 3 3.6V39a2.5 2.5 0 0 1-2.5 2.5h-15A2.5 2.5 0 0 1 14 39V17.1c0-2 1-3.6 3-3.6z" class="t" ${O}/>
<rect x="17" y="22" width="14" height="11" rx="2" fill="#fff" opacity=".92"/>
<circle cx="22" cy="27.5" r="2.4" class="t2"/><circle cx="26.5" cy="26" r="1.4" class="t2" opacity=".7"/>
<path d="M17 16.5c-.5.8-.6 1.6-.6 2.6V37" stroke="#fff" stroke-opacity=".5" stroke-width="1.8" stroke-linecap="round"/>`),

  tissue: P(`${SH}
<path d="M8 23l7-5h25l-7 5z" class="t"/>
<path d="M8 23l7-5h25l-7 5z" ${HL}/>
<path d="M33 23l7-5v15l-7 5z" class="t"/>
<path d="M33 23l7-5v15l-7 5z" ${DK}/>
<rect x="8" y="23" width="25" height="15" class="t" ${O}/>
<path d="M17 21c-1-5 2-9 6-11 1 3 4 5 7 5-1 3-3 5-6 6z" fill="#fff" ${O}/>
<path d="M12 30h17" stroke="#fff" stroke-opacity=".7" stroke-width="1.6" stroke-linecap="round"/>`),

  roll: P(`${SH}
<rect x="7" y="15" width="16" height="25" rx="2" fill="#fff" ${O}/>
<ellipse cx="15" cy="15" rx="8" ry="3" fill="#f3f3ef" ${O}/>
<ellipse cx="15" cy="15" rx="2.6" ry="1" fill="#c9b89a"/>
<rect x="25" y="15" width="16" height="25" rx="2" fill="#fff" ${O}/>
<ellipse cx="33" cy="15" rx="8" ry="3" fill="#f3f3ef" ${O}/>
<ellipse cx="33" cy="15" rx="2.6" ry="1" fill="#c9b89a"/>
<rect x="7" y="25" width="16" height="6" class="t"/><rect x="25" y="25" width="16" height="6" class="t"/>
<rect x="19" y="18" width="4" height="22" ${DK}/><rect x="37" y="18" width="4" height="22" ${DK}/>`),

  soap: P(`${SH}
<rect x="9" y="23" width="30" height="16" rx="7" class="t" ${O}/>
<rect x="11" y="23" width="26" height="9" rx="4.5" ${HL}/>
<rect x="17" y="27" width="14" height="5" rx="2.5" fill="#fff" opacity=".7"/>
<circle cx="15" cy="15" r="4" fill="#fff" ${O}/><circle cx="24" cy="10.5" r="2.6" fill="#fff" ${O}/><circle cx="31" cy="16" r="3" fill="#fff" ${O}/>
<circle cx="14" cy="14" r="1" fill="#cfe6f4"/><circle cx="30.2" cy="15.2" r=".8" fill="#cfe6f4"/>`),

  sponge: P(`${SH}
<rect x="9" y="22" width="30" height="17" rx="3" fill="#f5cf4a" ${O}/>
<rect x="9" y="16" width="30" height="7" rx="2.5" class="t" ${O}/>
<circle cx="15" cy="30" r="1.4" fill="#d9a92a"/><circle cx="22" cy="33.5" r="1.1" fill="#d9a92a"/><circle cx="29" cy="29" r="1.5" fill="#d9a92a"/><circle cx="34" cy="34" r="1" fill="#d9a92a"/><circle cx="18" cy="35.5" r=".9" fill="#d9a92a"/>
<rect x="9" y="16" width="30" height="2.6" rx="1.3" ${HL}/>`),

  // ---------------- snacks
  chips: P(`${SH}
<path d="M13 8h22l-1.5 2.5 1.5 2.5c1.6 5 2.4 10 2.4 15s-.8 7-2.4 10l1.5 2.5L35 43H13l1.5-2.5L13 38c-1.6-3-2.4-5-2.4-10s.8-10 2.4-15l1.5-2.5z" class="t" ${O}/>
<path d="M13 8h22l-1.5 2.5H14.5zM13 43h22l-1.5-2.5h-19z" ${DK}/>
<ellipse cx="24" cy="27" rx="8" ry="7" fill="#fff" opacity=".92"/>
<path d="M19 28.5c1.5-3.5 5-5 8.5-3.8-1 3.6-4.4 5.4-8.5 3.8z" fill="#f2c14e"/>
<path d="M22.5 31.5c2-2.4 4.6-2.8 6.8-1.6-1.6 2.2-4 3-6.8 1.6z" fill="#e6a93a"/>
<path d="M15 14c-1 3.5-1.6 7.5-1.6 12" stroke="#fff" stroke-opacity=".45" stroke-width="2" stroke-linecap="round"/>`),

  biscuit: P(`${SH}
<ellipse cx="24" cy="36.5" rx="14" ry="4.5" class="t" ${O}/>
<rect x="10" y="31" width="28" height="5.5" class="t"/>
<ellipse cx="24" cy="31" rx="14" ry="4.5" class="t" ${O}/>
<rect x="10" y="25.5" width="28" height="5.5" fill="#fff3dc"/>
<ellipse cx="24" cy="25.5" rx="14" ry="4.5" class="t" ${O}/>
<ellipse cx="24" cy="25" rx="10" ry="2.6" ${HL}/>
<circle cx="18" cy="25.5" r=".9" fill="#000" opacity=".2"/><circle cx="24" cy="24" r=".9" fill="#000" opacity=".2"/><circle cx="30" cy="25.5" r=".9" fill="#000" opacity=".2"/><circle cx="24" cy="27.3" r=".9" fill="#000" opacity=".2"/>
<path d="M22 10l3 7M28 12l-2 6M17 13l4 5" stroke="#d9a066" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>`),

  bar: P(`${SH}
<g transform="rotate(-18 24 26)">
<rect x="6" y="20" width="22" height="12" rx="1.5" class="t" ${O}/>
<rect x="6" y="20" width="22" height="3.2" rx="1.5" ${HL}/>
<path d="M28 20l2 2-1.5 2 1.5 2-1.5 2 1.5 2-2 2z" class="t"/>
<rect x="30" y="20" width="12" height="12" rx="1" fill="#6b3a1f" ${O}/>
<path d="M36 20v12M30 26h12" stroke="#4e2914" stroke-width="1.2"/>
<rect x="11" y="24" width="12" height="4" rx="1" fill="#fff" opacity=".85"/>
</g>`),

  pouch: P(`${SH}
<path d="M15 9h18l1 6c2 6 3 12 2 20-.3 3-2 6-5 6H17c-3 0-4.7-3-5-6-1-8 0-14 2-20z" class="t" ${O}/>
<path d="M15 9h18l.5 3h-19z" ${DK}/>
<ellipse cx="24" cy="27" rx="7" ry="8" fill="#fff" opacity=".9"/>
<ellipse cx="22" cy="25" rx="1.6" ry="2.6" transform="rotate(-20 22 25)" fill="#3b3b33"/>
<ellipse cx="26.5" cy="27" rx="1.6" ry="2.6" transform="rotate(25 26.5 27)" fill="#3b3b33"/>
<ellipse cx="23.5" cy="31" rx="1.6" ry="2.6" transform="rotate(-5 23.5 31)" fill="#3b3b33"/>
<path d="M22.4 24.2l.4 1.4M26.2 26.2l-.3 1.4" stroke="#fff" stroke-width=".9" stroke-linecap="round"/>`),

  // ---------------- produce
  round: P(`${SH}
<path d="M24 15c-6-3.5-15 .5-15 11 0 8.5 6.5 15.5 15 15.5S39 34.5 39 26c0-10.5-9-14.5-15-11z" class="t" ${O}/>
<path d="M14 22c1-3.6 4-5.2 7-5" stroke="#fff" stroke-opacity=".55" stroke-width="2.4" stroke-linecap="round" fill="none"/>
<path d="M30.5 34.5c3-2 4.6-5 4.8-8.4" stroke="#000" stroke-opacity=".08" stroke-width="4" stroke-linecap="round" fill="none"/>
<path d="M24 15.5c0-3 .8-5.5 2.5-7.5" stroke="#6b4a2b" stroke-width="2" stroke-linecap="round" fill="none"/>
<path d="M25.5 11.5c2.5-3.5 7-4 9.5-2.5-2 3.5-6 4.5-9.5 2.5z" class="t2"/>`),

  oval: P(`${SH}
<path d="M10 29c-1-8 6-13 14-14s15 3 14 11-6 14-15 14-12-4-13-11z" class="t" ${O}/>
<ellipse cx="18" cy="22" rx="4" ry="1.8" transform="rotate(-20 18 22)" ${HL}/>
<circle cx="17" cy="30" r="1.1" fill="#8a6a3c"/><circle cx="26" cy="25" r="1" fill="#8a6a3c"/><circle cx="31" cy="32" r="1.2" fill="#8a6a3c"/><circle cx="23" cy="35" r=".9" fill="#8a6a3c"/>`),

  onion: P(`${SH}
<path d="M24 12c-3 4-12 7-12 17 0 7 5.5 12.5 12 12.5S36 36 36 29c0-10-9-13-12-17z" class="t" ${O}/>
<path d="M24 14c-2 5-5 11-5 17s2.4 9 5 10.5M24 14c2 5 5 11 5 17s-2.4 9-5 10.5" stroke="#fff" stroke-opacity=".35" stroke-width="1.3" fill="none"/>
<path d="M24 12.5c-.5-3 .3-5.5 2-7.5M24 12.5c-1-2.4-3-4-5.5-4.5" stroke="#6f8f3a" stroke-width="1.8" stroke-linecap="round" fill="none"/>
<path d="M21 41.5c1 .5 2 .7 3 .7s2-.2 3-.7" stroke="#8a6a3c" stroke-width="1.5" stroke-linecap="round" fill="none"/>`),

  long: P(`${SH}
<rect x="6" y="22" width="36" height="11" rx="5.5" transform="rotate(-16 24 27.5)" class="t" ${O}/>
<rect x="9" y="22.5" width="28" height="3.4" rx="1.7" transform="rotate(-16 24 27.5)" ${HL}/>
<circle cx="16" cy="30" r=".9" fill="#fff" opacity=".6"/><circle cx="23" cy="27" r=".9" fill="#fff" opacity=".6"/><circle cx="30" cy="25.5" r=".9" fill="#fff" opacity=".6"/><circle cx="20" cy="31.6" r=".8" fill="#000" opacity=".15"/><circle cx="28" cy="29.5" r=".8" fill="#000" opacity=".15"/>
<path d="M40.5 20.5l2.5-1.5" stroke="#6f8f3a" stroke-width="2" stroke-linecap="round"/>`),

  carrot: P(`${SH}
<path d="M33 13c2 2 2.5 4.5 1.4 6.4L15.5 40.5c-1.2 1.2-3.2-.2-2.6-1.8L26.6 14.6C28.4 12.3 31 11.3 33 13z" class="t" ${O}/>
<path d="M24 22l3 1.6M21 27.5l2.6 1.4M18 33l2.2 1.2" stroke="#000" stroke-opacity=".18" stroke-width="1.3" stroke-linecap="round"/>
<path d="M32.5 13c1-3.5 3.5-6 6.5-6.5-.5 3-3 5.6-6.5 6.5zM33.5 14c3-1 6.4-.4 8.5 1.5-2.6 1.6-6 1.2-8.5-1.5zM31.5 12.5c-.4-3 .6-6 3-8-.2 3-1 5.6-3 8z" class="t2"/>`),

  banana: P(`${SH}
<path d="M9 22c3 9 11 15 21 15 4 0 7-1 9-3 1-1 .5-2.5-1-2.4-12 .9-20-4.5-24.5-11.6-.8-1.3-2.5-1.6-3.6-.6-.6.7-1 1.6-.9 2.6z" class="t" ${O}/>
<path d="M11 21.5c4 8 11 12.5 21 12.8" stroke="#fff" stroke-opacity=".5" stroke-width="2" stroke-linecap="round" fill="none"/>
<path d="M9.5 21.2c-.8-1.3-1-2.7-.4-4" stroke="#6b4a2b" stroke-width="2.2" stroke-linecap="round" fill="none"/>
<path d="M38.5 33.5l1.8 1" stroke="#4a3a24" stroke-width="2" stroke-linecap="round"/>
<path d="M14 28c3 5 9 9.5 17 10.5" stroke="#000" stroke-opacity=".08" stroke-width="3" stroke-linecap="round" fill="none"/>`),
};

// Which drawings fit which category (used by the icon picker in the product form).
export const ART_BY_CAT = {
  dairy: ['carton', 'cup', 'cheese', 'block', 'eggs', 'tub'],
  bakery: ['loaf', 'pita', 'toast', 'croissant', 'cake', 'biscuit'],
  drinks: ['bottle', 'soda', 'can', 'juicebox', 'teabox', 'coffeepack'],
  grocery: ['sack', 'oil', 'tub', 'pasta', 'tin', 'jar'],
  clean: ['powder', 'jug', 'pump', 'tissue', 'roll', 'soap', 'sponge'],
  snacks: ['chips', 'biscuit', 'bar', 'pouch', 'cake'],
  produce: ['round', 'oval', 'onion', 'long', 'carrot', 'banana'],
};

// ---------------------------------------------------------------- brand
export const MARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 9l1.6-5h13.8l1.6 5"/><path d="M3.5 9a2.1 2.1 0 0 0 4.2 0 2.1 2.1 0 0 0 4.3 0 2.1 2.1 0 0 0 4.3 0 2.1 2.1 0 0 0 4.2 0"/><path d="M5 11.5V20h14v-8.5"/><path d="M10 20v-4.5h4V20"/></svg>';

// Striped shop awning across the top of the sidebar (drawn for a 252px wide column).
export const AWNING = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 252 40" preserveAspectRatio="xMidYMin slice">
<rect width="252" height="22" fill="#1d7a40"/>
<g fill="#f3ecd8">
<rect x="18" width="18" height="22"/><rect x="54" width="18" height="22"/><rect x="90" width="18" height="22"/><rect x="126" width="18" height="22"/><rect x="162" width="18" height="22"/><rect x="198" width="18" height="22"/><rect x="234" width="18" height="22"/>
</g>
<g>
<path d="M0 22h18v2a9 9 0 0 1-18 0z" fill="#1d7a40"/><path d="M18 22h18v2a9 9 0 0 1-18 0z" fill="#f3ecd8"/><path d="M36 22h18v2a9 9 0 0 1-18 0z" fill="#1d7a40"/><path d="M54 22h18v2a9 9 0 0 1-18 0z" fill="#f3ecd8"/><path d="M72 22h18v2a9 9 0 0 1-18 0z" fill="#1d7a40"/><path d="M90 22h18v2a9 9 0 0 1-18 0z" fill="#f3ecd8"/><path d="M108 22h18v2a9 9 0 0 1-18 0z" fill="#1d7a40"/><path d="M126 22h18v2a9 9 0 0 1-18 0z" fill="#f3ecd8"/><path d="M144 22h18v2a9 9 0 0 1-18 0z" fill="#1d7a40"/><path d="M162 22h18v2a9 9 0 0 1-18 0z" fill="#f3ecd8"/><path d="M180 22h18v2a9 9 0 0 1-18 0z" fill="#1d7a40"/><path d="M198 22h18v2a9 9 0 0 1-18 0z" fill="#f3ecd8"/><path d="M216 22h18v2a9 9 0 0 1-18 0z" fill="#1d7a40"/><path d="M234 22h18v2a9 9 0 0 1-18 0z" fill="#f3ecd8"/>
</g>
<path d="M0 22h252" stroke="#145c30" stroke-opacity=".25"/>
</svg>`;

// Empty basket on the register before the first item is scanned.
export const BASKET = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 130">
<ellipse cx="90" cy="118" rx="64" ry="7" fill="#e9e3d3"/>
<path d="M52 52c4-22 18-34 38-34s34 12 38 34" fill="none" stroke="#1d7a40" stroke-width="5" stroke-linecap="round"/>
<path d="M30 52h120l-12 56a8 8 0 0 1-8 6H50a8 8 0 0 1-8-6z" fill="#e3f1e7"/>
<path d="M30 52h120l-1.8 9H31.8z" fill="#1d7a40"/>
<g stroke="#1d7a40" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"><path d="M60 68l4 38M90 68v38M120 68l-4 38M42 78h96M46 94h88"/></g>
<g transform="rotate(-14 142 28)"><path d="M126 18h28a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3h-28l-8-10z" fill="#f2b632"/><circle cx="127" cy="28" r="3" fill="#fffdf6"/><path d="M135 25h14M135 31h9" stroke="#3a2a00" stroke-width="2.4" stroke-linecap="round"/></g>

</svg>`;

// Open cardboard box: no products match the search.
export const BOX = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 120">
<ellipse cx="85" cy="108" rx="60" ry="7" fill="#e9e3d3"/>
<path d="M38 50h94v50a6 6 0 0 1-6 6H44a6 6 0 0 1-6-6z" fill="#e2c595"/>
<path d="M85 50h47v50a6 6 0 0 1-6 6H85z" fill="#d4b27c"/>
<path d="M38 50l-14-18h48l13 18z" fill="#ecd4a8"/><path d="M132 50l14-18H98L85 50z" fill="#d9bb88"/>
<rect x="56" y="72" width="30" height="14" rx="3" fill="#fffdf6"/><path d="M61 79h20" stroke="#b99b62" stroke-width="2.4" stroke-linecap="round"/>
<circle cx="120" cy="22" r="11" fill="none" stroke="#1d7a40" stroke-width="4"/><path d="M128 30l9 9" stroke="#1d7a40" stroke-width="4.5" stroke-linecap="round"/>
</svg>`;

// Receipt roll: no sales in the chosen days.
export const ROLL = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 120">
<ellipse cx="85" cy="110" rx="58" ry="6" fill="#e9e3d3"/>
<path d="M56 30h58v74l-7.25-5-7.25 5-7.25-5-7.25 5-7.25-5-7.25 5-7.25-5-7.25 5z" fill="#fffdf6" stroke="#d8d1bf" stroke-width="2"/>
<rect x="44" y="16" width="82" height="20" rx="10" fill="#e3f1e7"/><ellipse cx="44" cy="26" rx="6" ry="10" fill="#1d7a40"/><ellipse cx="44" cy="26" rx="2" ry="4" fill="#e3f1e7"/>
<path d="M68 50h34M68 60h22M68 70h28" stroke="#cfc7b2" stroke-width="3" stroke-linecap="round"/>
<path d="M68 84h34" stroke="#1d7a40" stroke-width="3.5" stroke-linecap="round"/>
</svg>`;

// Shelves with goods, used in the stock page header.
export const SHELF = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 150">
<ellipse cx="130" cy="142" rx="120" ry="6" fill="#e9e3d3"/>
<rect x="22" y="10" width="190" height="128" rx="6" fill="#fffdf6" stroke="#e1dac6" stroke-width="2"/>
<rect x="22" y="52" width="190" height="6" fill="#d8cfb8"/><rect x="22" y="96" width="190" height="6" fill="#d8cfb8"/>
<rect x="36" y="22" width="16" height="30" rx="3" fill="#3f86c6"/><rect x="36" y="30" width="16" height="10" fill="#fff"/>
<rect x="56" y="22" width="16" height="30" rx="3" fill="#3f86c6"/><rect x="56" y="30" width="16" height="10" fill="#fff"/>
<rect x="76" y="28" width="22" height="24" rx="3" fill="#f2b632"/><rect x="80" y="34" width="14" height="8" rx="1" fill="#fff"/>
<rect x="104" y="18" width="12" height="34" rx="3" fill="#2f7d4a"/><rect x="120" y="18" width="12" height="34" rx="3" fill="#2f7d4a"/>
<rect x="138" y="30" width="26" height="22" rx="4" fill="#e45d3a"/><rect x="168" y="30" width="26" height="22" rx="4" fill="#e45d3a"/>
<rect x="36" y="70" width="28" height="26" rx="3" fill="#e8c69a"/><path d="M36 78h28" stroke="#c9a46e" stroke-width="2"/>
<rect x="68" y="66" width="18" height="30" rx="2" fill="#2f6fae"/><rect x="72" y="74" width="10" height="10" rx="5" fill="#fff"/>
<rect x="90" y="66" width="18" height="30" rx="2" fill="#2f6fae"/><rect x="94" y="74" width="10" height="10" rx="5" fill="#fff"/>
<rect x="114" y="74" width="22" height="22" rx="3" fill="#c9cfd4"/><rect x="114" y="79" width="22" height="11" fill="#d6372f"/>
<rect x="140" y="74" width="22" height="22" rx="3" fill="#c9cfd4"/><rect x="140" y="79" width="22" height="11" fill="#d6372f"/>
<rect x="168" y="62" width="30" height="34" rx="3" fill="#7fbf95"/>
<rect x="36" y="112" width="40" height="26" rx="3" fill="#f2e9d6" stroke="#d8cfb8" stroke-width="1.5"/><rect x="36" y="118" width="40" height="8" fill="#1d7a40"/>
<rect x="82" y="108" width="40" height="30" rx="3" fill="#f2e9d6" stroke="#d8cfb8" stroke-width="1.5"/><rect x="82" y="116" width="40" height="8" fill="#e8a33d"/>
<path d="M190 104h56l-6 34h-44z" fill="#2f7d4a"/><path d="M190 104h56" stroke="#1d5c35" stroke-width="3" stroke-linecap="round"/>
<circle cx="204" cy="100" r="8" fill="#e04a35"/><circle cx="219" cy="98" r="8" fill="#f08a24"/><circle cx="233" cy="101" r="7" fill="#e04a35"/>
<path d="M200 118h36M202 128h32" stroke="#fff" stroke-opacity=".35" stroke-width="2"/>
<g transform="rotate(8 232 30)"><path d="M216 18h30a3 3 0 0 1 3 3v14a3 3 0 0 1-3 3h-30l-8-10z" fill="#f2b632"/><circle cx="217" cy="28" r="3" fill="#fffdf6"/><path d="M225 25h16M225 31h10" stroke="#3a2a00" stroke-width="2.4" stroke-linecap="round"/></g>
</svg>`;

// Delivery crate, used in the purchase order dialog.
export const CRATE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 90">
<ellipse cx="70" cy="82" rx="56" ry="5" fill="#e9e3d3"/>
<circle cx="48" cy="38" r="12" fill="#e04a35"/><circle cx="68" cy="34" r="13" fill="#f08a24"/><circle cx="88" cy="38" r="12" fill="#7fbf95"/><path d="M68 21c1-4 4-6 8-6" stroke="#3f7d3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<path d="M24 42h92l-6 36H30z" fill="#1d7a40"/>
<path d="M30 52h80M32 64h76" stroke="#fff" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/>
<rect x="56" y="54" width="28" height="12" rx="2" fill="#f2b632"/>
</svg>`;

// ---------------------------------------------------------------- stroke icons (24 grid)
export const I = {
  pos: ['M4 10h16v10H4z', 'M7 10V5h10v5', 'M9 7h6', 'M8 14h2', 'M12 14h2', 'M16 14h0', 'M8 17h8'],
  box: ['M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z', 'M3.5 7.5L12 12l8.5-4.5', 'M12 12v9', 'M7.8 5.2l8.4 4.6'],
  receipt: ['M6 3h12v18l-2-1.5-2 1.5-2-1.5-2 1.5-2-1.5L6 21z', 'M9 8h6', 'M9 12h6', 'M9 16h3'],
  chart: ['M4 20h16', 'M7 16v-5', 'M12 16V6', 'M17 16v-8'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  scan: ['M4 8V5a1 1 0 0 1 1-1h3', 'M16 4h3a1 1 0 0 1 1 1v3', 'M20 16v3a1 1 0 0 1-1 1h-3', 'M8 20H5a1 1 0 0 1-1-1v-3', 'M8 8v8', 'M11 8v8', 'M13.5 8v8', 'M16 8v8'],
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  x: 'M6 6l12 12M18 6L6 18',
  trash: ['M4 7h16', 'M10 11v6', 'M14 11v6', 'M6 7l1 13h10l1-13', 'M9 7V4h6v3'],
  edit: 'M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z',
  print: ['M6 9V3h12v6', 'M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2', 'M6 14h12v7H6z'],
  truck: ['M3 6h11v10H3z', 'M14 9h4l3 3v4h-7', 'M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
  copy: ['M9 9h11v11H9z', 'M5 15H4V4h11v1'],
  history: ['M3 12a9 9 0 1 0 3-6.7', 'M3 4v4h4', 'M12 8v4l3 2'],
  tag: ['M3 12V4h8l9.5 9.5a1.5 1.5 0 0 1 0 2.1l-5.9 5.9a1.5 1.5 0 0 1-2.1 0z', 'M7.5 8h0'],
  cash: ['M3 7h18v10H3z', 'M12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M6 10v4', 'M18 10v4'],
  card: ['M3 6h18v12H3z', 'M3 10h18', 'M7 15h4'],
  phone: ['M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', 'M11 18h2', 'M10 8l2 2 3-3'],
  percent: ['M19 5L5 19', 'M7 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', 'M17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],
  keys: ['M3 6h18v12H3z', 'M7 10h0', 'M11 10h0', 'M15 10h0', 'M7 14h10'],
  check: 'M5 12l5 5L20 7',
  alert: ['M12 9v4', 'M12 17h0', 'M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
  back: 'M9 6l6 6-6 6',
  user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
  next: 'M15 6l-6 6 6 6',
  undo: ['M9 14L4 9l5-5', 'M4 9h10a6 6 0 0 1 0 12h-3'],
  layers: ['M12 3l9 5-9 5-9-5z', 'M3 13l9 5 9-5'],
  basket: ['M5 9h14l-1.5 10a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1z', 'M8 9l3-5', 'M16 9l-3-5', 'M3 9h18'],
  drawer: ['M3 5h18v6H3z', 'M3 11h18v8H3z', 'M10 8h4', 'M10 15h4'],
  clip: ['M9 4h6v3H9z', 'M7 5H5v16h14V5h-2', 'M9 12h6', 'M9 16h4'],
};
