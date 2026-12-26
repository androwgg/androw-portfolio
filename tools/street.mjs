// The street on the first screen: one shop per branch of work, drawn in SVG and CSS. No photos, no DOM.
// sign = sign colour, ink = text on it, wall = building colour, up = floors above the shop.
export const SHOPS = {
  auto: { sign: '#b3261e', ink: '#ffffff', wall: '#e2cfae', trim: '#c9b28a', up: 2, bits: ['balcony', 'dish'] },
  app: { sign: '#0b5f56', ink: '#ffffff', wall: '#c4d8cf', trim: '#9dbcae', up: 3, bits: ['ac', 'tank'] },
  store: { sign: '#f2b705', ink: '#1d1500', wall: '#d8a183', trim: '#ba7f60', up: 1, bits: ['balcony', 'wash'] },
  learn: { sign: '#a4244f', ink: '#ffffff', wall: '#f0e6d2', trim: '#d5c5a4', up: 2, bits: ['shutter', 'pots'] },
  screen: { sign: '#123f7c', ink: '#ffffff', wall: '#bfd0dc', trim: '#98afbf', up: 3, bits: ['ac', 'dish'] },
  tool: { sign: '#c2490c', ink: '#ffffff', wall: '#b5674a', trim: '#8f8a83', up: 2, bits: ['brick'] },
  system: { sign: '#16324f', ink: '#ffffff', wall: '#e9d9b8', trim: '#c8b288', up: 3, bits: ['balcony', 'tank', 'ac'] },
  site: { sign: '#1f6b34', ink: '#ffffff', wall: '#d3dcc6', trim: '#afbd9b', up: 1, bits: ['shutter', 'pots', 'dish'] },
};
const FH = 74, W = 180;
const win = (x, y, lit, kind) => `<g class="w${lit ? ' l' : ''}"><rect x="${x}" y="${y}" width="30" height="40"/><path d="M${x + 15} ${y}v40M${x} ${y + 14}h30"/></g>` + (kind === 'shutter' ? `<path class="sh" d="M${x - 9} ${y}h8v40h-8zM${x + 31} ${y}h8v40h-8z"/>` : '');
const balcony = (x, y) => `<path class="tr" d="M${x - 10} ${y + 44}h50v5h-50z"/><path class="ln" d="M${x - 8} ${y + 24}h46M${x - 8} ${y + 24}v20M${x + 1} ${y + 24}v20M${x + 10} ${y + 24}v20M${x + 20} ${y + 24}v20M${x + 29} ${y + 24}v20M${x + 38} ${y + 24}v20"/>`;
export function building(type, seed) {
  const s = SHOPS[type], b = new Set(s.bits), H = s.up * FH, top = 34; let o = `<rect class="wl" y="${top}" width="${W}" height="${H}"/>`;
  if (b.has('brick')) { // red brick between concrete columns, with the steel left up for the next floor
    o += `<path class="bk" d="${Array.from({ length: Math.floor(H / 9) }, (_, i) => `M8 ${top + 9 + i * 9}h164`).join('')}"/>` + [0, 86, 172].map((x) => `<rect class="tr" x="${x}" y="${top - 8}" width="8" height="${H + 8}"/><path class="ln" d="M${x + 2} ${top - 8}v-15M${x + 6} ${top - 8}v-20"/>`).join('') + Array.from({ length: s.up }, (_, f) => `<rect class="tr" y="${top + f * FH}" width="${W}" height="6"/>`).join('');
  } else o += `<rect class="tr" x="-1" y="${top - 5}" width="${W + 2}" height="7"/>`;
  for (let f = 0; f < s.up; f++) [22, 75, 128].forEach((x, i) => {
    const y = top + 17 + f * FH, k = (seed * 7 + f * 5 + i * 3) % 4;
    o += win(x, y, k < 2, b.has('shutter') ? 'shutter' : '');
    if (b.has('balcony') && i === 1) o += balcony(x, y);
    if (b.has('ac') && i === ((f + seed) % 2) * 2) o += `<rect class="ac" x="${x + 3}" y="${y + 43}" width="24" height="11" rx="1.5"/><path class="ln" d="M${x + 7} ${y + 46}h9M${x + 7} ${y + 49}h9M${x + 7} ${y + 52}h9"/>`;
    if (b.has('pots') && f === s.up - 1 && i !== 1) o += `<path class="lf" d="M${x + 2} ${y + 40}q3-11 7 0q3-14 7 0q3-11 7 0q3-9 5 0z"/><rect class="pt" x="${x - 1}" y="${y + 39}" width="32" height="6"/>`;
  });
  if (b.has('wash')) o += `<path class="ln" d="M12 ${top + 58}q25 4 50 0"/><path fill="#fff" d="M17 ${top + 59}h11v12h-11z"/><path fill="#c9402f" d="M31 ${top + 60}h9v10h-9z"/><path fill="#2f6fb0" d="M43 ${top + 60}h13v13h-13z"/>`;
  if (b.has('dish')) o += `<path class="ac" d="M136 ${top - 26}a15 15 0 0 0 21 21z"/><path class="ln" d="M147 ${top - 15}l9-9M148 ${top - 14}v10"/>`;
  if (b.has('tank')) o += `<path class="ln" d="M28 ${top - 5}v-7M52 ${top - 5}v-7"/><rect class="pt" x="22" y="${top - 31}" width="36" height="20" rx="3"/>`;
  return `<svg class="up" viewBox="0 0 ${W} ${top + H}" aria-hidden="true" focusable="false">${o}</svg>`;
}
