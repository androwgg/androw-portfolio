/* SALB barbell drawing + plate maths. Used by the page (window.SalbBar) and by the bake script (module.exports). */
(function (root) {
  'use strict';

  // Calibrated plate set: kg, diameter mm, thickness mm, colour key
  var PLATES = [
    { kg: 25, d: 450, t: 30, c: 'red' },
    { kg: 20, d: 450, t: 26, c: 'blue' },
    { kg: 15, d: 400, t: 23, c: 'yellow' },
    { kg: 10, d: 325, t: 21, c: 'green' },
    { kg: 5, d: 230, t: 19, c: 'white' },
    { kg: 2.5, d: 190, t: 15, c: 'black' },
    { kg: 1.25, d: 160, t: 12, c: 'chrome' }
  ];

  var COLOURS = {
    red:    { base: '#d42a2f', hi: '#e8595d', lo: '#9e1b20', edge: '#5e0f13' },
    blue:   { base: '#1d5cc4', hi: '#4c82dc', lo: '#143f8c', edge: '#0b2552' },
    yellow: { base: '#ffc400', hi: '#ffd75c', lo: '#c99a00', edge: '#7a5c00' },
    green:  { base: '#1d8a4c', hi: '#3cae6c', lo: '#13633a', edge: '#0a3d23' },
    white:  { base: '#e8e6df', hi: '#fbfaf6', lo: '#bdbaaf', edge: '#6f6c62' },
    black:  { base: '#2b2c30', hi: '#47494e', lo: '#1a1b1d', edge: '#5f6166' },
    chrome: { base: '#b6bac0', hi: '#e2e4e7', lo: '#858a90', edge: '#53575c' }
  };

  var BARS = {
    20: { len: 2200, sleeve: 415, shaftD: 29, sleeveD: 50 },
    15: { len: 2010, sleeve: 320, shaftD: 25, sleeveD: 50 }
  };
  var COLLAR_KG = 2.5;
  var FLANGE_W = 30, FLANGE_D = 78;
  var COMP_W = 62, COMP_D = 104;
  var GAP = 1.5;

  function r1(n) { return Math.round(n * 10) / 10; }

  // Greedy split for one side (the set is canonical for greedy).
  function split(perSide) {
    var out = [];
    var rest = Math.round(perSide * 100);
    for (var i = 0; i < PLATES.length; i++) {
      var p = Math.round(PLATES[i].kg * 100);
      while (rest >= p) { out.push(PLATES[i]); rest -= p; }
    }
    return { plates: out, rest: rest / 100 };
  }

  function stackWidth(plates, collars) {
    var w = 0;
    for (var i = 0; i < plates.length; i++) w += plates[i].t + GAP;
    if (collars) w += COMP_W + GAP;
    return w;
  }

  // Heaviest total that still fits on the sleeve.
  function maxLoad(bar, collars) {
    var room = BARS[bar].sleeve - (collars ? COMP_W + GAP : 0);
    var n = Math.floor(room / (PLATES[0].t + GAP));
    var w = n * (PLATES[0].t + GAP);
    var side = n * 25;
    for (var i = 1; i < PLATES.length; i++) {
      if (w + PLATES[i].t + GAP <= room) { w += PLATES[i].t + GAP; side += PLATES[i].kg; }
    }
    return bar + (collars ? COLLAR_KG * 2 : 0) + side * 2;
  }

  /* Solve a target. Returns { status, plates, total, low, high, min, max }
     status: ok | bar | light | near | heavy */
  function solve(target, bar, collars) {
    var base = bar + (collars ? COLLAR_KG * 2 : 0);
    var max = maxLoad(bar, collars);
    if (!(target >= 0) || !isFinite(target)) return { status: 'invalid', plates: [], total: base, min: base, max: max };
    if (target < base) return { status: 'light', plates: [], total: base, min: base, max: max };
    if (target > max) {
      return { status: 'heavy', plates: split((max - base) / 2).plates, total: max, min: base, max: max };
    }
    var per = (target - base) / 2;
    var s = split(per);
    var total = base + 2 * (per - s.rest);
    total = Math.round(total * 100) / 100;
    if (s.rest > 0.001) {
      return { status: 'near', plates: s.plates, total: total, low: total, high: Math.min(total + 2.5, max), min: base, max: max };
    }
    return { status: total === base ? 'bar' : 'ok', plates: s.plates, total: total, min: base, max: max };
  }

  // Group a side list into [{plate, n}]
  function group(plates) {
    var g = [];
    for (var i = 0; i < plates.length; i++) {
      var last = g[g.length - 1];
      if (last && last.plate.kg === plates[i].kg) last.n++;
      else g.push({ plate: plates[i], n: 1 });
    }
    return g;
  }

  /* ---------- SVG drawing (1 unit = 1 mm). Floor top at y = 0. ---------- */
  function plateOutline(x, cy, p) {
    var h = p.d / 2, t = p.t;
    var rh = Math.max(16, Math.min(30, p.d * 0.07));
    var r = Math.max(1.5, t * 0.11);
    var hh = Math.min(66, h - rh - 14);
    var y0 = cy - h, y1 = cy + h;
    var pts = [
      [x, y0], [x + t, y0], [x + t, y0 + rh], [x + t - r, y0 + rh + r],
      [x + t - r, cy - hh - r], [x + t, cy - hh], [x + t, cy + hh], [x + t - r, cy + hh + r],
      [x + t - r, y1 - rh - r], [x + t, y1 - rh], [x + t, y1], [x, y1], [x, y1 - rh], [x + r, y1 - rh - r],
      [x + r, cy + hh + r], [x, cy + hh], [x, cy - hh], [x + r, cy - hh - r], [x + r, y0 + rh + r], [x, y0 + rh]
    ];
    return 'M' + pts.map(function (q) { return r1(q[0]) + ' ' + r1(q[1]); }).join('L') + 'Z';
  }

  function plateSVG(id, x, cy, p, extra, cls) {
    var c = COLOURS[p.c], h = p.d / 2;
    var d = plateOutline(x, cy, p);
    var s = '<g class="pl' + (cls ? ' ' + cls : '') + '"' + (extra || '') + '>';
    s += '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath>';
    s += '<rect x="' + r1(x) + '" y="' + r1(cy - h + 6) + '" width="' + r1(p.t) + '" height="' + r1(p.d - 12) + '" fill="' + c.edge + '"/>';
    s += '<path d="' + d + '" fill="' + c.base + '"/>';
    s += '<g clip-path="url(#' + id + ')">';
    s += '<rect x="' + r1(x - 2) + '" y="' + r1(cy - h) + '" width="' + r1(p.t + 4) + '" height="' + r1(p.d * 0.16) + '" fill="' + c.hi + '"/>';
    s += '<rect x="' + r1(x - 2) + '" y="' + r1(cy + h - p.d * 0.2) + '" width="' + r1(p.t + 4) + '" height="' + r1(p.d * 0.2) + '" fill="' + c.lo + '"/>';
    s += '<rect x="' + r1(x - 2) + '" y="' + r1(cy - 4) + '" width="' + r1(p.t + 4) + '" height="8" fill="' + c.lo + '" opacity=".55"/>';
    s += '</g>';
    s += '<path d="' + d + '" fill="none" stroke="' + c.edge + '" stroke-width="2.2" stroke-linejoin="round"/>';
    s += '</g>';
    return s;
  }

  function steel(x, y, w, h, kind) {
    var c = kind === 'sleeve' ? { b: '#b3b7bc', hi: '#e4e6e8', lo: '#7b8086', e: '#4d5156' }
      : kind === 'flange' ? { b: '#a4a8ae', hi: '#d6d9dc', lo: '#6b7075', e: '#43474b' }
      : { b: '#8f949a', hi: '#c9ccd0', lo: '#5e6268', e: '#3d4044' };
    var s = '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" fill="' + c.b + '"/>';
    s += '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h * 0.3) + '" fill="' + c.hi + '"/>';
    s += '<rect x="' + r1(x) + '" y="' + r1(y + h * 0.74) + '" width="' + r1(w) + '" height="' + r1(h * 0.26) + '" fill="' + c.lo + '"/>';
    s += '<rect x="' + r1(x) + '" y="' + r1(y) + '" width="' + r1(w) + '" height="' + r1(h) + '" fill="none" stroke="' + c.e + '" stroke-width="1.6"/>';
    return s;
  }

  /* opts: { plates:[], bar:20|15, collars:bool, id:'h', theme:'dark'|'chalk', anim:bool, annot:bool, label:'230 kg' } */
  function draw(opts) {
    var B = BARS[opts.bar || 20];
    var id = opts.id || 'b';
    var plates = opts.plates || [];
    var maxD = B.sleeveD;
    for (var i = 0; i < plates.length; i++) maxD = Math.max(maxD, plates[i].d);
    if (opts.collars) maxD = Math.max(maxD, COMP_D);
    var cy = -maxD / 2;
    var x0 = (2200 - B.len) / 2;
    var xa = x0 + B.sleeve + FLANGE_W, xb = x0 + B.len - B.sleeve - FLANGE_W;
    var mid = 1100;
    var dark = opts.theme !== 'chalk';
    var s = '';

    // defs
    s += '<defs><pattern id="' + id + '-kn" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<path d="M0 0V7M0 0H7" stroke="#3b3e42" stroke-width="1.4" opacity=".8"/></pattern></defs>';

    // floor: lifting platform front edge (rubber | wood | rubber)
    var fl = dark ? { rub: '#222427', top: '#3a3d41', wood: '#3a332b', woodTop: '#5a4e40', grain: '#463d33', side: '#1a1b1e' }
                  : { rub: '#2b2c2f', top: '#46484c', wood: '#a89a83', woodTop: '#c4b7a1', grain: '#958870', side: '#1f2022' };
    s += '<g class="floor">';
    var fx = opts.bleed ? -2400 : -400, fw = opts.bleed ? 7000 : 3000;
    s += '<rect x="' + fx + '" y="0" width="' + fw + '" height="46" fill="' + fl.rub + '"/>';
    s += '<rect x="' + fx + '" y="0" width="' + fw + '" height="4" fill="' + fl.top + '"/>';
    s += '<rect x="640" y="0" width="920" height="46" fill="' + fl.wood + '"/>';
    s += '<rect x="640" y="0" width="920" height="4" fill="' + fl.woodTop + '"/>';
    for (var gy = 12; gy < 46; gy += 10) s += '<path d="M640 ' + gy + 'H1560" stroke="' + fl.grain + '" stroke-width="1.6"/>';
    s += '<path d="M640 0V46M1560 0V46" stroke="' + fl.side + '" stroke-width="3"/>';
    s += '<rect x="' + fx + '" y="46" width="' + fw + '" height="10" fill="' + fl.side + '"/>';
    s += '</g>';

    // contact shadow under the load
    s += '<g class="bar">';
    // shaft
    s += steel(xa, cy - B.shaftD / 2, xb - xa, B.shaftD, 'shaft');
    // knurl: outer zones + centre knurl, smooth ring marks at 810 mm apart
    var kTop = cy - B.shaftD / 2, kH = B.shaftD;
    var zones = [[xa + 70, mid - 150], [mid + 150, xb - 70], [mid - 75, mid + 75]];
    if (opts.bar === 15) zones = [[xa + 70, mid - 120], [mid + 120, xb - 70]];
    for (var z = 0; z < zones.length; z++) {
      s += '<rect x="' + r1(zones[z][0]) + '" y="' + r1(kTop + 1) + '" width="' + r1(zones[z][1] - zones[z][0]) + '" height="' + r1(kH - 2) + '" fill="url(#' + id + '-kn)"/>';
    }
    var ring = dark ? '#c9ccd0' : '#d7d9dc';
    [mid - 405, mid + 405].forEach(function (rx) {
      s += '<rect x="' + (rx - 4) + '" y="' + r1(kTop + 1) + '" width="8" height="' + r1(kH - 2) + '" fill="' + ring + '"/>';
    });
    // chalk on the grip
    if (opts.chalk) {
      [[mid - 300, 3], [mid - 270, -4], [mid - 230, 2], [mid + 240, -3], [mid + 285, 4], [mid + 320, -2]].forEach(function (c) {
        s += '<ellipse cx="' + c[0] + '" cy="' + r1(cy + c[1]) + '" rx="15" ry="6" fill="#ecebe6" opacity=".3"/>';
      });
    }
    // flanges
    s += steel(xa - FLANGE_W, cy - FLANGE_D / 2, FLANGE_W, FLANGE_D, 'flange');
    s += steel(xb, cy - FLANGE_D / 2, FLANGE_W, FLANGE_D, 'flange');
    s += steel(xa - FLANGE_W - 8, cy - 32, 8, 64, 'flange');
    s += steel(xb + FLANGE_W, cy - 32, 8, 64, 'flange');
    // sleeves
    s += steel(x0, cy - B.sleeveD / 2, B.sleeve - 8, B.sleeveD, 'sleeve');
    s += steel(xb + FLANGE_W + 8, cy - B.sleeveD / 2, B.sleeve - 8, B.sleeveD, 'sleeve');
    // end caps + grooves
    s += steel(x0 - 6, cy - B.sleeveD / 2 + 3, 6, B.sleeveD - 6, 'flange');
    s += steel(x0 + B.len, cy - B.sleeveD / 2 + 3, 6, B.sleeveD - 6, 'flange');
    [x0 + 18, x0 + 26, x0 + B.len - 26, x0 + B.len - 18].forEach(function (gx) {
      s += '<path d="M' + gx + ' ' + r1(cy - B.sleeveD / 2 + 1) + 'V' + r1(cy + B.sleeveD / 2 - 1) + '" stroke="#6b7076" stroke-width="1.6"/>';
    });
    s += '</g>';

    // plates: inner first
    var lx = x0 + B.sleeve - 8, rx2 = xb + FLANGE_W + 8;
    var lEnd = x0, rEnd = x0 + B.len;
    var html = '';
    for (var k = 0; k < plates.length; k++) {
      var p = plates[k];
      lx -= p.t + GAP;
      var isNew = opts.animFrom != null && k >= opts.animFrom;
      var dist = opts.anim ? 160 : 70;
      var dk = opts.anim ? k * 70 : (k - (opts.animFrom || 0)) * 45;
      var on = opts.anim || isNew;
      var dl = on ? ' style="--d:' + dk + 'ms;--dx:' + r1(opts.anim ? -(lx - lEnd + p.t + dist) : -dist) + 'px"' : '';
      var dr = on ? ' style="--d:' + dk + 'ms;--dx:' + r1(opts.anim ? (rEnd - rx2 + dist) : dist) + 'px"' : '';
      html += plateSVG(id + '-l' + k, lx, cy, p, dl, isNew ? 'is-new' : '');
      html += plateSVG(id + '-r' + k, rx2 + GAP, cy, p, dr, isNew ? 'is-new' : '');
      rx2 += p.t + GAP;
    }
    if (opts.collars) {
      lx -= COMP_W + GAP;
      var ca = opts.anim ? ' style="--d:' + (plates.length * 70) + 'ms;--dx:' + r1(-(lx - lEnd + 220)) + 'px"' : '';
      var cb = opts.anim ? ' style="--d:' + (plates.length * 70) + 'ms;--dx:' + r1(rEnd - rx2 + 220) + 'px"' : '';
      html += '<g class="pl"' + ca + '>' + collarSVG(lx, cy) + '</g>';
      html += '<g class="pl"' + cb + '>' + collarSVG(rx2 + GAP, cy) + '</g>';
    }
    s += '<g class="plates">' + html + '</g>';

    if (opts.annot) {
      var ac = '#8f8e88', top = -560;
      s += '<g class="annot" fill="none" stroke="' + ac + '" stroke-width="2">';
      s += '<path d="M' + x0 + ' ' + (top - 18) + 'V' + (top + 18) + 'M' + (x0 + B.len) + ' ' + (top - 18) + 'V' + (top + 18) + 'M' + x0 + ' ' + top + 'H' + (mid - 170) + 'M' + (mid + 170) + ' ' + top + 'H' + (x0 + B.len) + '"/>';
      // diameter callout just inside the right flange
      var big = plates[0];
      if (big) {
        var px = xb - 46, yt = cy - big.d / 2, yb = cy + big.d / 2;
        s += '<path d="M' + (px - 14) + ' ' + r1(yt) + 'H' + (px + 14) + 'M' + (px - 14) + ' ' + r1(yb) + 'H' + (px + 14) + 'M' + px + ' ' + r1(yt) + 'V' + r1(cy - 40) + 'M' + px + ' ' + r1(cy + 40) + 'V' + r1(yb) + '"/>';
      }
      s += '</g>';
      s += '<g class="annot" fill="' + ac + '" font-family="Alexandria, sans-serif" font-weight="500" font-size="30" text-anchor="middle">';
      // i18n: baked copies carry data-i18n keys so the page can swap the units with the language
      var tx = function (x, y, txt, key) {
        return '<text x="' + x + '" y="' + y + '"' + (key ? ' data-i18n="' + key + '"' : ' direction="ltr"') + '>' + txt + '</text>';
      };
      s += tx(mid, top + 10, opts.dims || '2200 mm', opts.dimsKey);
      if (big) s += tx(xb - 46, r1(cy - big.d / 2 - 22), opts.dia || ('Ø ' + big.d + ' mm'), opts.diaKey);
      s += '</g>';
    }
    return s;
  }

  function collarSVG(x, cy) {
    var s = steel(x, cy - COMP_D / 2, COMP_W, COMP_D, 'sleeve');
    s += '<rect x="' + r1(x + 8) + '" y="' + r1(cy - COMP_D / 2) + '" width="' + (COMP_W - 16) + '" height="' + COMP_D + '" fill="none" stroke="#5c6066" stroke-width="1.4"/>';
    s += steel(x + COMP_W / 2 - 9, cy - COMP_D / 2 - 26, 18, 26, 'flange');
    s += '<rect x="' + r1(x + COMP_W / 2 - 20) + '" y="' + r1(cy - COMP_D / 2 - 36) + '" width="40" height="12" rx="3" fill="#2b2c30" stroke="#5f6166" stroke-width="1.4"/>';
    return s;
  }

  var api = { PLATES: PLATES, COLOURS: COLOURS, BARS: BARS, COLLAR_KG: COLLAR_KG, split: split, solve: solve, group: group, maxLoad: maxLoad, draw: draw, stackWidth: stackWidth };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SalbBar = api;
})(typeof window !== 'undefined' ? window : globalThis);
