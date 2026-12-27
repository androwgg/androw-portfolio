// The street on the first screen: one shop per branch of work, drawn in SVG and CSS. No photos, no DOM.
// sign = sign colour, ink = text on it, wall = building colour, bits = what hangs on it. The number of floors comes from the number of samples.
export const SHOPS = {
  auto: { sign: '#b3261e', ink: '#ffffff', wall: '#e2cfae', trim: '#c9b28a', bits: ['balcony', 'dish'] },
  app: { sign: '#0b5f56', ink: '#ffffff', wall: '#c4d8cf', trim: '#9dbcae', bits: ['ac', 'tank'] },
  store: { sign: '#f2b705', ink: '#1d1500', wall: '#d8a183', trim: '#ba7f60', bits: ['balcony', 'wash'] },
  learn: { sign: '#a4244f', ink: '#ffffff', wall: '#f0e6d2', trim: '#d5c5a4', bits: ['shutter', 'pots'] },
  screen: { sign: '#123f7c', ink: '#ffffff', wall: '#bfd0dc', trim: '#98afbf', bits: ['ac', 'dish'] },
  tool: { sign: '#c2490c', ink: '#ffffff', wall: '#b5674a', trim: '#8f8a83', bits: ['brick'] },
  system: { sign: '#16324f', ink: '#ffffff', wall: '#e9d9b8', trim: '#c8b288', bits: ['balcony', 'tank', 'ac'] },
  game: { sign: '#161616', ink: '#ffe14a', wall: '#e3b04b', trim: '#b8862a', bits: ['arch', 'flags'] },
  doc: { sign: '#fbf8ef', ink: '#1b2a41', stripe: '#1b2a41', wall: '#a9b8c6', trim: '#8496a6', bits: ['shutter', 'tank'] },
  calc: { sign: '#5b3a1e', ink: '#ffe9c4', wall: '#e8d3bd', trim: '#c9ab8c', bits: ['brick'] },
  dash: { sign: '#0a6d92', ink: '#ffffff', wall: '#d7dee2', trim: '#aebbc2', bits: ['glass', 'dish'] },
  media: { sign: '#ffb9c9', ink: '#3a0a1c', stripe: '#a4244f', wall: '#bcd3c0', trim: '#94b39a', bits: ['arch', 'pots'] },
  site: { sign: '#1f6b34', ink: '#ffffff', wall: '#d3dcc6', trim: '#afbd9b', bits: ['shutter', 'pots', 'dish'] },
};
const FH = 60, W = 180;
const win = (x, y, lit, kind) => `<g class="w${lit ? ' l' : ''}"><rect x="${x}" y="${y}" width="30" height="40"/><path d="M${x + 15} ${y}v40M${x} ${y + 14}h30"/></g>` + (kind === 'shutter' ? `<path class="sh" d="M${x - 9} ${y}h8v40h-8zM${x + 31} ${y}h8v40h-8z"/>` : kind === 'arch' ? `<path class="tr" d="M${x - 4} ${y + 11}V${y + 4}q19-17 38 0v7h-4V${y + 6}q-15-11-30 0v5z"/>` : '');
const balcony = (x, y) => `<path class="tr" d="M${x - 10} ${y + 44}h50v5h-50z"/><path class="ln" d="M${x - 8} ${y + 24}h46M${x - 8} ${y + 24}v20M${x + 1} ${y + 24}v20M${x + 10} ${y + 24}v20M${x + 20} ${y + 24}v20M${x + 29} ${y + 24}v20M${x + 38} ${y + 24}v20"/>`;
export function building(type, seed, up) {
  const s = SHOPS[type], b = new Set(s.bits), H = up * FH, top = 38; let o = `<rect class="wl" y="${top}" width="${W}" height="${H}"/>`;
  if (b.has('brick')) { // red brick between concrete columns, with the steel left up for the next floor
    o += `<path class="bk" d="${Array.from({ length: Math.floor(H / 9) }, (_, i) => `M8 ${top + 9 + i * 9}h164`).join('')}"/>` + [0, 86, 172].map((x) => `<rect class="tr" x="${x}" y="${top - 8}" width="8" height="${H + 8}"/><path class="ln" d="M${x + 2} ${top - 8}v-15M${x + 6} ${top - 8}v-20"/>`).join('') + Array.from({ length: up }, (_, f) => `<rect class="tr" y="${top + f * FH}" width="${W}" height="6"/>`).join('');
  } else o += `<rect class="tr" x="-1" y="${top - 5}" width="${W + 2}" height="7"/>`;
  for (let f = 0; f < up; f++) [22, 75, 128].forEach((x, i) => {
    const y = top + 8 + f * FH, k = (seed * 7 + f * 5 + i * 3) % 4;
    if (b.has('glass')) { if (!i) o += `<g class="w${k < 2 ? ' l' : ''}"><rect x="14" y="${y + 2}" width="152" height="36"/><path d="M52 ${y + 2}v36M90 ${y + 2}v36M128 ${y + 2}v36"/></g>`; return; }
    o += win(x, y, k < 2, b.has('shutter') ? 'shutter' : b.has('arch') ? 'arch' : '');
    if (b.has('balcony') && i === 1) o += balcony(x, y);
    if (b.has('ac') && i === ((f + seed) % 2) * 2) o += `<rect class="ac" x="${x + 3}" y="${y + 43}" width="24" height="11" rx="1.5"/><path class="ln" d="M${x + 7} ${y + 46}h9M${x + 7} ${y + 49}h9M${x + 7} ${y + 52}h9"/>`;
    if (b.has('pots') && f === up - 1 && i !== 1) o += `<path class="lf" d="M${x + 2} ${y + 40}q3-11 7 0q3-14 7 0q3-11 7 0q3-9 5 0z"/><rect class="pt" x="${x - 1}" y="${y + 39}" width="32" height="6"/>`;
  });
  if (b.has('wash')) o += `<path class="ln" d="M12 ${top + 50}q25 4 50 0"/><path fill="#fff" d="M17 ${top + 51}h11v12h-11z"/><path fill="#c9402f" d="M31 ${top + 52}h9v10h-9z"/><path fill="#2f6fb0" d="M43 ${top + 52}h13v13h-13z"/>`;
  if (b.has('flags')) o += `<path class="ln" d="M2 ${top + 4}q88 26 176 0"/>` + Array.from({ length: 9 }, (_, i) => { const x = 14 + i * 18.5, y = top + 4 + 13 * (1 - ((x - 90) / 88) ** 2); return `<path fill="${['#c9402f', '#fff', '#1f6b34', '#f2b705'][i % 4]}" d="M${x.toFixed(1)} ${y.toFixed(1)}h11l-5.5 12z"/>`; }).join('');
  if (b.has('dish')) o += `<path class="ac" d="M136 ${top - 26}a15 15 0 0 0 21 21z"/><path class="ln" d="M147 ${top - 15}l9-9M148 ${top - 14}v10"/>`;
  if (b.has('tank')) o += `<path class="ln" d="M28 ${top - 5}v-7M52 ${top - 5}v-7"/><rect class="pt" x="22" y="${top - 31}" width="36" height="20" rx="3"/>`;
  return `<svg class="up" viewBox="0 0 ${W} ${top + H}" aria-hidden="true" focusable="false">${o}</svg>`;
}

// far away behind the shops: rooftops, a water tower and palms, in one flat tone
export const skyline = () => { let x = 0, i = 0, d = 'M0 220'; const H = [70, 96, 58, 112, 84, 50, 124, 76, 92, 62, 104, 80], Wd = [58, 40, 66, 46, 72, 50, 38, 62, 44, 70, 48, 56]; while (x < 1440) { d += `V${220 - H[i % 12]}H${x += Wd[i * 5 % 12]}`; i++; }
  return `<svg class="far" viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><path d="${d}V220z"/><path d="M300 220V96h-7v-8h9l4-34h6V30h3v24h6l4 34h9v8h-7v124z"/><path d="M180 220q8-60 2-108q-22-14-34 8q4-22 28-18q-12-16-30-10q18-16 36 8q8-24 30-14q-20 0-24 18q24-6 30 16q-14-16-30-8q8 50 0 108zM505 220q8-60 2-108q-22-14-34 8q4-22 28-18q-12-16-30-10q18-16 36 8q8-24 30-14q-20 0-24 18q24-6 30 16q-14-16-30-8q8 50 0 108zM1190 220q8-60 2-108q-22-14-34 8q4-22 28-18q-12-16-30-10q18-16 36 8q8-24 30-14q-20 0-24 18q24-6 30 16q-14-16-30-8q8 50 0 108z"/></svg>`; };
