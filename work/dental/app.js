if (window.top !== window.self) { try { window.top.location = window.self.location.href; } catch (e) { document.documentElement.style.display = 'none'; } }
(function () {
  'use strict';
  // strip control, zero-width and bidi characters from free text before it goes into the message
  var clean = function (s) { return String(s).replace(/[\u0000-\u001F\u007F\u061C\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '').replace(/\s+/g, ' ').trim(); };
  var NS = 'http://www.w3.org/2000/svg';
  var nf = new Intl.NumberFormat('en-US');
  function fmt(n) { return nf.format(n); }
  function $(id) { return document.getElementById(id); }

  /* ---------- nav menu ---------- */
  var menuBtn = document.querySelector('.menu-btn');
  var nav = $('nav');
  menuBtn.addEventListener('click', function () {
    var open = menuBtn.getAttribute('aria-expanded') === 'true';
    menuBtn.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('open', !open);
  });
  var menuY = 0;
  function closeMenu(refocus) {
    if (!nav.classList.contains('open')) return;
    menuBtn.setAttribute('aria-expanded', 'false'); nav.classList.remove('open');
    if (refocus) menuBtn.focus();
  }
  menuBtn.addEventListener('click', function () { menuY = window.scrollY; });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(true); });
  document.addEventListener('pointerdown', function (e) {
    if (!nav.classList.contains('open')) return;
    if (!nav.contains(e.target) && !menuBtn.contains(e.target)) closeMenu(false);
  });
  window.addEventListener('scroll', function () {
    if (nav.classList.contains('open') && Math.abs(window.scrollY - menuY) > 80) closeMenu(false);
  }, { passive: true });

  /* ---------- clinic time (Cairo), whatever the visitor's device is set to ---------- */
  var cairoFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23' });
  function cairoNow() {
    var o = {};
    cairoFmt.formatToParts(new Date()).forEach(function (x) { o[x.type] = x.value; });
    var h = +o.hour % 24;
    // noon UTC on the Cairo calendar date: safe to add whole days and read the weekday with getUTCDay
    return { day: new Date(Date.UTC(+o.year, +o.month - 1, +o.day, 12)), hour: h };
  }

  /* ---------- hours: mark today ---------- */
  var trToday = document.querySelector('#hours tr[data-d="' + cairoNow().day.getUTCDay() + '"]');
  if (trToday) trToday.classList.add('today');

  /* ---------- tooth data ---------- */
  // index 1..8 from the midline. w = width along the arch, d = depth (cheek to tongue), in mm-like units
  var DIM = {
    U: { w: [8.6, 6.8, 7.8, 7.2, 6.9, 10.2, 9.4, 8.8], d: [7.2, 6.6, 8.4, 9.4, 9.2, 11.2, 10.8, 10.2] },
    L: { w: [6.4, 6.7, 7.0, 7.2, 7.4, 10.9, 10.3, 9.9], d: [6.2, 6.4, 7.8, 8.0, 8.4, 10.4, 10.0, 9.6] }
  };
  function kindOf(n) { return n <= 2 ? 'incisor' : n === 3 ? 'canine' : n <= 5 ? 'premolar' : 'molar'; }
  function nameOf(t) {
    var up = t.arch === 'U', side = t.side === 'R' ? 'يمين' : 'شمال';
    if (t.kind === 'incisor') return 'سنة أمامية ' + (up ? 'علوية' : 'سفلية') + ' ' + side + ' رقم ' + t.n;
    if (t.kind === 'canine') return 'ناب ' + (up ? 'علوي' : 'سفلي') + ' ' + side + ' رقم ' + t.n;
    if (t.kind === 'premolar') return 'ضرس صغير ' + (up ? 'علوي' : 'سفلي') + ' ' + side + ' رقم ' + t.n;
    if (t.n === 8) return 'ضرس عقل ' + (up ? 'علوي' : 'سفلي') + ' ' + side + ' رقم 8';
    return 'ضرس ' + (up ? 'علوي' : 'سفلي') + ' ' + side + ' رقم ' + t.n;
  }
  function fdi(t) {
    var q = t.arch === 'U' ? (t.side === 'R' ? 1 : 2) : (t.side === 'L' ? 3 : 4);
    return String(q) + t.n;
  }

  /* ---------- shapes (occlusal view, local coords: x along arch, +y = outer cheek side) ---------- */
  function outline(kind, w, d) {
    var a = w / 2, b = d / 2, pts = [], N = 44;
    var n = kind === 'molar' ? 3.0 : kind === 'premolar' ? 2.5 : kind === 'canine' ? 2.2 : 2.4;
    for (var i = 0; i < N; i++) {
      var th = (i / N) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      var x = a * Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
      var y = b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
      if (kind === 'incisor' && y < 0) x *= 1 - 0.42 * (-y / b);          // narrow toward the tongue
      if (kind === 'canine' && y > 0) x *= 1 - 0.30 * (y / b);            // pointed cusp toward the lip
      if (kind === 'canine' && y < 0) x *= 1 - 0.18 * (-y / b);
      if (kind === 'molar') { x *= 1 + 0.05 * (y / b); }                  // slight rhomboid
      if (kind === 'premolar') { x *= 1 + 0.06 * (y / b); }
      pts.push([x, y]);
    }
    // smooth closed path through points (Catmull-Rom to Bezier)
    var p = 'M' + r(pts[0][0]) + ' ' + r(pts[0][1]);
    for (var j = 0; j < N; j++) {
      var p0 = pts[(j - 1 + N) % N], p1 = pts[j], p2 = pts[(j + 1) % N], p3 = pts[(j + 2) % N];
      p += 'C' + r(p1[0] + (p2[0] - p0[0]) / 6) + ' ' + r(p1[1] + (p2[1] - p0[1]) / 6) + ' ' +
        r(p2[0] - (p3[0] - p1[0]) / 6) + ' ' + r(p2[1] - (p3[1] - p1[1]) / 6) + ' ' + r(p2[0]) + ' ' + r(p2[1]);
    }
    return p + 'Z';
  }
  function fissure(kind, w, d, upper) {
    var a = w / 2, b = d / 2;
    if (kind === 'molar') {
      if (upper) {
        return 'M' + r(-a * .52) + ' ' + r(-b * .05) + 'C' + r(-a * .2) + ' ' + r(b * .12) + ' ' + r(a * .15) + ' ' + r(-b * .2) + ' ' + r(a * .5) + ' ' + r(-b * .02) +
          'M' + r(-a * .08) + ' ' + r(b * .02) + 'L' + r(-a * .02) + ' ' + r(b * .58) +
          'M' + r(a * .2) + ' ' + r(-b * .1) + 'L' + r(a * .32) + ' ' + r(-b * .56);
      }
      return 'M' + r(-a * .56) + ' ' + r(0) + 'C' + r(-a * .2) + ' ' + r(b * .1) + ' ' + r(a * .2) + ' ' + r(-b * .1) + ' ' + r(a * .56) + ' 0' +
        'M' + r(-a * .18) + ' ' + r(b * .03) + 'L' + r(-a * .22) + ' ' + r(b * .58) +
        'M' + r(a * .2) + ' ' + r(-b * .03) + 'L' + r(a * .26) + ' ' + r(b * .58) +
        'M' + r(0) + ' ' + r(0) + 'L' + r(a * .02) + ' ' + r(-b * .56);
    }
    if (kind === 'premolar') {
      return 'M' + r(-a * .48) + ' ' + r(-b * .02) + 'C' + r(-a * .15) + ' ' + r(b * .1) + ' ' + r(a * .15) + ' ' + r(b * .1) + ' ' + r(a * .48) + ' ' + r(-b * .02);
    }
    if (kind === 'canine') {
      return 'M' + r(-a * .35) + ' ' + r(-b * .2) + 'L0 ' + r(b * .42) + 'L' + r(a * .35) + ' ' + r(-b * .2);
    }
    return 'M' + r(-a * .62) + ' ' + r(b * .32) + 'Q0 ' + r(b * .52) + ' ' + r(a * .62) + ' ' + r(b * .32);
  }
  function r(v) { return Math.round(v * 100) / 100; }

  /* ---------- arch layout ---------- */
  var S = 5.6;          // px per unit
  var GAP = 0.55;       // space between teeth
  var CX = 340;
  function curve(a, b) {
    // elliptical arch: front of the arch at theta=0, back teeth past 90 degrees
    var samples = [], acc = 0, px = 0, py = 0;
    for (var i = 0; i <= 2400; i++) {
      var th = (i / 2400) * Math.PI * 0.75, x = a * Math.sin(th), y = b * (1 - Math.cos(th));
      if (i) acc += Math.hypot(x - px, y - py);
      var nx = b * Math.sin(th), ny = -a * Math.cos(th), l = Math.hypot(nx, ny);
      samples.push({ x: x, y: y, s: acc, nx: nx / l, ny: ny / l });
      px = x; py = y;
    }
    return samples;
  }
  function at(samples, s) {
    var lo = 0, hi = samples.length - 1;
    while (lo < hi) { var mid = (lo + hi) >> 1; if (samples[mid].s < s) lo = mid + 1; else hi = mid; }
    return samples[lo];
  }

  var teeth = [];   // all tooth objects
  function buildChart() {
    var host = $('chartSvg');
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('role', 'group');
    svg.setAttribute('aria-label', 'رسمة السنان: الفك العلوي فوق والفك السفلي تحت، يمينك على يمين الرسمة');
    svg.setAttribute('aria-describedby', 'kbd-hint');

    var arches = {
      U: { top: 50, dir: 1, a: 36, b: 47 },
      L: { top: 694, dir: -1, a: 33.5, b: 43 }
    };
    var gumLayer = el('g'), toothLayer = el('g');
    svg.appendChild(gumLayer); svg.appendChild(toothLayer);

    ['U', 'L'].forEach(function (A) {
      var cfg = arches[A], dims = DIM[A], samples = curve(cfg.a, cfg.b);
      var grp = el('g', { role: 'group', 'aria-label': A === 'U' ? 'الفك العلوي' : 'الفك السفلي' });
      toothLayer.appendChild(grp);
      var placed = { R: [], L: [] };
      ['R', 'L'].forEach(function (side) {
        // mirror view: user's right is on the screen's right
        var sx = side === 'R' ? 1 : -1, s = GAP / 2;
        for (var i = 0; i < 8; i++) {
          var w = dims.w[i], d = dims.d[i];
          var c = at(samples, s + w / 2);
          s += w + GAP;
          var x = CX + sx * c.x * S, y = cfg.top + cfg.dir * c.y * S;
          // outward normal
          var nx = sx * c.nx, ny = cfg.dir * c.ny;
          var ang = Math.atan2(-nx, ny) * 180 / Math.PI;
          var t = { arch: A, side: side, n: i + 1, kind: kindOf(i + 1), x: x, y: y, nx: nx, ny: ny, ang: ang, w: w * S, d: d * S };
          t.id = A + side + t.n; t.name = nameOf(t); t.fdi = fdi(t);
          placed[side].push(t);
        }
      });
      // gum band behind each arch
      var pathPts = placed.L.slice().reverse().concat(placed.R);
      var gum = '';
      pathPts.forEach(function (t, k) { gum += (k ? 'L' : 'M') + r(t.x) + ' ' + r(t.y); });
      gumLayer.appendChild(el('path', { d: gum, fill: 'none', stroke: '#f8e1e4', 'stroke-width': 86, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      gumLayer.appendChild(el('path', { d: gum, fill: 'none', stroke: '#f1c9ce', 'stroke-width': 1.2, 'stroke-linecap': 'round', transform: '' }));

      pathPts.forEach(function (t) { grp.appendChild(drawTooth(t)); teeth.push(t); });
      // keep screen order for keyboard: left to right
      if (A === 'U') rowsOrder.U = pathPts; else rowsOrder.L = pathPts;
    });

    // labels in the middle
    var mid = el('g', { 'aria-hidden': 'true' });
    mid.appendChild(txt(CX, 330, 'الفك العلوي', 'arch-label'));
    mid.appendChild(txt(CX, 432, 'الفك السفلي', 'arch-label'));
    mid.appendChild(el('path', { d: 'M' + (CX - 100) + ' 377H' + (CX + 100), stroke: '#c9d2dc', 'stroke-width': 1, 'stroke-dasharray': '3 5' }));
    mid.appendChild(txt(CX + 138, 382, 'يمينك', 'side-label'));
    mid.appendChild(txt(CX - 138, 382, 'شمالك', 'side-label'));
    svg.appendChild(mid);

    // tight viewBox from the drawn teeth and their number badges, so the chart uses the full width
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    function grow(x, y) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    teeth.forEach(function (t) {
      var a = t.ang * Math.PI / 180, c = Math.cos(a), s2 = Math.sin(a);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k) {
        var lx = k[0] * t.w / 2, ly = k[1] * t.d / 2;
        grow(t.x + lx * c - ly * s2, t.y + lx * s2 + ly * c);
      });
      grow(t.bx - 12, t.by - 12); grow(t.bx + 12, t.by + 12);
    });
    var PAD = 10;
    svg.setAttribute('viewBox', r(x0 - PAD) + ' ' + r(y0 - PAD) + ' ' + r(x1 - x0 + PAD * 2) + ' ' + r(y1 - y0 + PAD * 2));
    host.appendChild(svg);
    // roving tabindex
    setFocusable(rowsOrder.U[7]);
  }
  var rowsOrder = { U: [], L: [] };
  function el(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function txt(x, y, s, cls) {
    var e = el('text', { x: x, y: y, 'text-anchor': 'middle', class: cls });
    e.textContent = s; return e;
  }
  function drawTooth(t) {
    var g = el('g', {
      class: 'tooth', role: 'button', tabindex: '-1', 'aria-pressed': 'false', 'aria-label': t.name,
      'data-id': t.id
    });
    var inner = el('g', { transform: 'translate(' + r(t.x) + ' ' + r(t.y) + ') rotate(' + r(t.ang) + ')' });
    var hw = t.w / 2 + GAP * S / 2, hd = t.d / 2;
    // hit area reaches out to the number so small teeth are easier to tap
    inner.appendChild(el('path', { class: 't-hit', d: 'M' + r(-hw) + ' ' + r(-hd - 8) + 'H' + r(hw) + 'V' + r(hd + 38) + 'H' + r(-hw) + 'Z' }));
    inner.appendChild(el('rect', { class: 't-ring', x: r(-t.w / 2 - 5), y: r(-t.d / 2 - 5), width: r(t.w + 10), height: r(t.d + 10), rx: 6 }));
    inner.appendChild(el('path', { class: 't-body', d: outline(t.kind, t.w, t.d) }));
    inner.appendChild(el('path', { class: 't-fis', d: fissure(t.kind, t.w, t.d, t.arch === 'U') }));
    g.appendChild(inner);
    // number badge outside the arch, kept upright
    var off = t.d / 2 + 17;
    var bx = t.x + t.nx * off, by = t.y + t.ny * off;
    t.bx = bx; t.by = by;
    g.appendChild(el('circle', { class: 't-badge', cx: r(bx), cy: r(by), r: 11 }));
    var num = el('text', { class: 't-num', x: r(bx), y: r(by) });
    num.textContent = t.n;
    g.appendChild(num);
    t.node = g;
    return g;
  }

  /* ---------- treatments and prices (illustrative EGP) ---------- */
  var EXAM = [400, 600], CLEAN = [800, 1400];
  var TX = {
    // v = visits, the same numbers as the price table
    xray: { label: 'أشعة إضافية لو احتاجت', price: function () { return [150, 250]; }, v: [1, 1], work: false, msg: 'العلاج يتحدد بعد الكشف' },
    fill: { label: 'حشو عادي', price: function () { return [900, 1500]; }, v: [1, 1], work: true, msg: 'حشو عادي' },
    rct: { label: 'حشو عصب', price: function (t) { return t.kind === 'molar' ? [3500, 5500] : t.kind === 'premolar' ? [2500, 3800] : [2000, 3000]; }, v: [1, 2], work: true, msg: 'حشو عصب' },
    ext: { label: 'خلع بسيط', price: function (t) { return t.n === 8 ? [1200, 2500] : [600, 1000]; }, v: [1, 1], work: true, msg: 'خلع' },
    crown: { label: 'تاج زيركون', price: function () { return [6000, 9000]; }, v: [2, 3], work: true, msg: 'تاج زيركون' }
  };
  var TX_ORDER = ['xray', 'fill', 'rct', 'ext', 'crown'];

  var selected = [];          // [{t, tx}]
  var mode = 'est';
  var examOnly = false;

  function findSel(id) { for (var i = 0; i < selected.length; i++) if (selected[i].t.id === id) return i; return -1; }
  function byId(id) { for (var i = 0; i < teeth.length; i++) if (teeth[i].id === id) return teeth[i]; return null; }

  function toggle(t) {
    var i = findSel(t.id);
    if (i >= 0) { selected.splice(i, 1); t.node.setAttribute('aria-pressed', 'false'); announce('شيلت ' + t.name + '.'); }
    else { selected.push({ t: t, tx: 'xray' }); t.node.setAttribute('aria-pressed', 'true'); announce('اخترت ' + t.name + '.'); }
    render(true, i < 0 ? t.id : null);
  }

  function totals() {
    var lo = EXAM[0], hi = EXAM[1], vMin = 1, vMax = 1, work = 0;
    selected.forEach(function (x) {
      var T = TX[x.tx], p = T.price(x.t);
      lo += p[0]; hi += p[1];
      vMin = Math.max(vMin, T.v[0]); vMax = Math.max(vMax, T.v[1]);
      if (T.work) work++;
    });
    if ($('clean').checked) { lo += CLEAN[0]; hi += CLEAN[1]; }
    // up to 3 teeth fit in the visits the table shows; more teeth add a visit per 3
    if (work > 3) vMax += Math.floor((work - 1) / 3);
    return { lo: lo, hi: hi, vMin: vMin, vMax: vMax };
  }
  function visitsWord(n) { return n === 1 ? 'زيارة واحدة' : n === 2 ? 'زيارتين' : n <= 10 ? n + ' زيارات' : n + ' زيارة'; }
  function visitsText(a, b) {
    if (a === b) return visitsWord(a);
    if (a === 1 && b === 2) return 'زيارة أو زيارتين';
    return 'من ' + a + ' لـ ' + b + (b <= 10 ? ' زيارات' : ' زيارة');
  }
  function range(a, b) { return 'من ' + fmt(a) + ' لـ ' + fmt(b) + ' جنيه'; }

  var rowsEl = $('rows');
  function render(bump, focusNew) {
    var T = totals();
    var v = $('totalV');
    v.textContent = range(T.lo, T.hi);
    if (bump) { v.classList.remove('bump'); void v.offsetWidth; v.classList.add('bump'); }
    $('visitsV').textContent = visitsText(T.vMin, T.vMax) + ' تقريبًا';

    // rows
    var keep = rowsEl.querySelector('.fixed');
    while (rowsEl.lastChild !== keep) rowsEl.removeChild(rowsEl.lastChild);
    selected.forEach(function (x) {
      var li = document.createElement('li'); li.className = 'row';
      var nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = x.t.name;
      var pr = document.createElement('span'); pr.className = 'pr';
      var p = TX[x.tx].price(x.t); pr.textContent = fmt(p[0]) + ' لـ ' + fmt(p[1]);
      var ctl = document.createElement('div'); ctl.className = 'ctl';
      var wrap = document.createElement('div'); wrap.className = 'sel';
      var sel = document.createElement('select');
      sel.setAttribute('aria-label', 'العلاج المتوقع لـ ' + x.t.name);
      sel.dataset.id = x.t.id;
      TX_ORDER.forEach(function (k) {
        var o = document.createElement('option'); o.value = k; o.textContent = TX[k].label;
        if (k === x.tx) o.selected = true; sel.appendChild(o);
      });
      wrap.appendChild(sel);
      var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'icon-btn'; rm.dataset.rm = x.t.id;
      rm.setAttribute('aria-label', 'شيل ' + x.t.name);
      rm.innerHTML = '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4L4 14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
      ctl.appendChild(wrap); ctl.appendChild(rm);
      li.appendChild(nm); li.appendChild(pr); li.appendChild(ctl);
      rowsEl.appendChild(li);
    });
    var has = selected.length > 0;
    $('empty').hidden = has;
    var any = has || $('clean').checked;
    var b = $('toBook');
    b.setAttribute('aria-disabled', any ? 'false' : 'true');
    if (any) b.removeAttribute('aria-describedby'); else b.setAttribute('aria-describedby', 'whyDis');
    $('whyDis').hidden = any;
    b.textContent = has ? 'احجز كشف للسنان دي' : $('clean').checked ? 'احجز كشف وتنظيف جير' : 'احجز كشف للسنان دي';
    $('count').textContent = has ? ('اخترت ' + countWord(selected.length)) : 'لسه مختارتش سنان';
    // the booking summary follows the chart if it changes while booking is open
    if (mode === 'book') $('bookSum').innerHTML = summaryHTML();
    $('mbarCount').textContent = has ? 'اخترت ' + countWord(selected.length) : 'تنظيف جير وتلميع';
    $('mbarTotal').textContent = range(T.lo, T.hi);
    updateBar();
  }
  function countWord(n) { return n === 1 ? 'سنة واحدة' : n === 2 ? 'سنتين' : n <= 10 ? n + ' سنان' : n + ' سنة'; }

  var liveT;
  function announce(prefix) {
    clearTimeout(liveT);
    liveT = setTimeout(function () {
      var T = totals();
      $('live').textContent = (prefix ? prefix + ' ' : '') + 'التكلفة التقريبية ' + range(T.lo, T.hi) + '.';
    }, 250);
  }

  rowsEl.addEventListener('change', function (e) {
    var s = e.target.closest('select'); if (!s) return;
    var i = findSel(s.dataset.id); if (i < 0) return;
    selected[i].tx = s.value;
    render(true);
    var again = rowsEl.querySelector('select[data-id="' + s.dataset.id + '"]'); if (again) again.focus();
    announce(TX[s.value].label + ' لـ ' + selected[i].t.name + '.');
  });
  rowsEl.addEventListener('click', function (e) {
    var b = e.target.closest('[data-rm]'); if (!b) return;
    var t = byId(b.dataset.rm); if (!t) return;
    var idx = findSel(t.id);
    toggle(t);
    // move focus to the next remove button, or the chart
    var btns = rowsEl.querySelectorAll('[data-rm]');
    if (btns.length) btns[Math.min(idx, btns.length - 1)].focus(); else focusTooth(t);
  });
  $('clean').addEventListener('change', function () { render(true); announce(this.checked ? 'ضفت تنظيف الجير.' : 'شيلت تنظيف الجير.'); });

  /* ---------- keyboard + pointer on the chart ---------- */
  var current = null;
  function setFocusable(t) {
    if (current && current.node) current.node.setAttribute('tabindex', '-1');
    current = t; t.node.setAttribute('tabindex', '0');
  }
  function focusTooth(t) { setFocusable(t); t.node.focus(); }

  function onChartClick(e) {
    var g = e.target.closest('.tooth'); if (!g) return;
    var t = byId(g.getAttribute('data-id'));
    setFocusable(t); toggle(t);
  }
  function nearestIn(row, t) {
    var best = row[0], bd = 1e9;
    row.forEach(function (o) { var dd = Math.abs(o.x - t.x); if (dd < bd) { bd = dd; best = o; } });
    return best;
  }
  function onChartKey(e) {
    var g = e.target.closest('.tooth'); if (!g) return;
    var t = byId(g.getAttribute('data-id')), row = rowsOrder[t.arch], i = row.indexOf(t), nxt = null;
    switch (e.key) {
      case 'ArrowRight': nxt = row[Math.min(row.length - 1, i + 1)]; break;
      case 'ArrowLeft': nxt = row[Math.max(0, i - 1)]; break;
      case 'ArrowUp': nxt = t.arch === 'L' ? nearestIn(rowsOrder.U, t) : t; break;
      case 'ArrowDown': nxt = t.arch === 'U' ? nearestIn(rowsOrder.L, t) : t; break;
      case 'Home': nxt = row[0]; break;
      case 'End': nxt = row[row.length - 1]; break;
      case 'Enter': case ' ': case 'Spacebar': e.preventDefault(); toggle(t); return;
      default: return;
    }
    e.preventDefault();
    if (nxt) focusTooth(nxt);
  }

  /* ---------- booking view ---------- */
  var DAY_NAMES = ['الحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'];
  var dateFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  var SLOTS = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21];
  function slotLabel(h) {
    var h12 = h > 12 ? h - 12 : h;
    var part = h < 15 ? 'الظهر' : h < 18 ? 'العصر' : 'بالليل';
    return h12 + ':00 ' + part;
  }
  var days = [];
  function dayKey(d) { return d.toISOString().slice(0, 10); }
  function buildDays() {
    var box = $('days');
    var prevDay = box.querySelector('input[name=day]:checked');
    var prevKey = prevDay ? prevDay.dataset.key : null;
    var prevSlot = $('slotsWrap').querySelector('input[name=slot]:checked');
    var prevH = prevSlot ? prevSlot.value : null;
    box.innerHTML = '';
    days = [];
    var base = cairoNow().day;
    for (var i = 0; i < 7; i++) {
      var d = new Date(base.getTime() + i * 864e5);
      var fri = d.getUTCDay() === 5;
      days.push(d);
      var lab = document.createElement('label'); lab.className = 'tile';
      var inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'day'; inp.value = String(i);
      inp.dataset.key = dayKey(d);
      if (fri) inp.disabled = true;
      var sp = document.createElement('span');
      var top = i === 0 ? 'النهارده' : i === 1 ? 'بكرة' : DAY_NAMES[d.getUTCDay()];
      sp.innerHTML = '<b style="font-weight:inherit"></b><small></small>';
      sp.firstChild.textContent = top;
      sp.lastChild.textContent = fri ? 'مقفول' : dateFmt.format(d);
      if (fri) inp.setAttribute('aria-label', top + '، ' + dateFmt.format(d) + '، العيادة مقفولة');
      else inp.setAttribute('aria-label', (i < 2 ? top + '، ' + DAY_NAMES[d.getUTCDay()] : top) + '، ' + dateFmt.format(d));
      lab.appendChild(inp); lab.appendChild(sp); box.appendChild(lab);
    }
    // keep the visitor's earlier choice if that day is still in the list
    var keep = prevKey && box.querySelector('input[data-key="' + prevKey + '"]:not(:disabled)');
    if (keep) {
      keep.checked = true; buildSlots(+keep.value);
      var s = prevH && $('slotsWrap').querySelector('input[name=slot][value="' + prevH + '"]:not(:disabled)');
      if (s) s.checked = true;
    } else {
      $('slotsWrap').innerHTML = '<p class="slots-empty">اختار اليوم الأول عشان تظهر المواعيد.</p>';
    }
  }
  function isTaken(d, idx) { return ((d.getUTCDate() * 3 + idx * 7) % 5) === 0 || ((d.getUTCDate() + idx) % 7) === 3; }
  function buildSlots(di) {
    var wrap = $('slotsWrap'); wrap.innerHTML = '';
    var d = days[di], nowH = cairoNow().hour, isToday = di === 0, free = 0;
    var box = document.createElement('div'); box.className = 'slots';
    SLOTS.forEach(function (h, idx) {
      var past = isToday && (h < nowH + 1);
      var taken = !past && isTaken(d, idx);
      var lab = document.createElement('label'); lab.className = 'tile';
      var inp = document.createElement('input'); inp.type = 'radio'; inp.name = 'slot'; inp.value = String(h);
      var sp = document.createElement('span');
      var t = slotLabel(h);
      if (past || taken) {
        inp.disabled = true;
        sp.innerHTML = '<s></s><small></small>';
        sp.firstChild.textContent = t; sp.lastChild.textContent = past ? 'فات' : 'محجوز';
        inp.setAttribute('aria-label', t + '، ' + (past ? 'الميعاد فات' : 'محجوز'));
      } else { sp.textContent = t; free++; }
      lab.appendChild(inp); lab.appendChild(sp); box.appendChild(lab);
    });
    if (!free) {
      var p = document.createElement('p'); p.className = 'slots-empty';
      p.textContent = 'مفيش مواعيد فاضية في اليوم ده. اختار يوم تاني.';
      wrap.appendChild(p);
    } else wrap.appendChild(box);
  }
  $('days').addEventListener('change', function (e) {
    if (e.target.name !== 'day') return;
    buildSlots(+e.target.value);
    clearErr('e-day', $('fsDay'));
    clearErr('e-slot', $('fsSlot'));
  });
  $('slotsWrap').addEventListener('change', function (e) { if (e.target.name === 'slot') clearErr('e-slot', $('fsSlot')); });

  function isExam() { return examOnly || (!selected.length && !$('clean').checked); }
  function summaryHTML() {
    var parts = [], examOnly = isExam();
    if (examOnly) parts.push('<b>كشف بس</b>، والدكتور هيحدد المشكلة بعد الأشعة.');
    else {
      if (selected.length) parts.push('<b>' + countWord(selected.length) + ':</b> ' + selected.map(function (x) { return esc(x.t.name) + ' (' + TX[x.tx].msg + ')'; }).join('، '));
      if ($('clean').checked) parts.push('<b>تنظيف جير وتلميع</b>');
    }
    var T = examOnly ? { lo: EXAM[0], hi: EXAM[1] } : totals();
    parts.push('التكلفة التقريبية: <b>' + range(T.lo, T.hi) + '</b> (تقديري)');
    return parts.join('<br>');
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function openBooking(exam) {
    examOnly = exam;
    $('bookSum').innerHTML = summaryHTML();
    buildDays();
    $('pvEst').hidden = true; $('pvBook').hidden = false; mode = 'book';
    updateBar();
    $('book-h').focus({ preventScroll: true });
    var top = $('panel').getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * .5) $('panel').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
  $('toBook').addEventListener('click', function () {
    if (this.getAttribute('aria-disabled') === 'true') {
      announce('اختار سنة من الرسمة أو تنظيف الجير الأول، أو دوس «مش عارف، عايز كشف بس».');
      return;
    }
    openBooking(false);
  });
  $('toBookExam').addEventListener('click', function () { openBooking(true); });
  $('backBtn').addEventListener('click', function () {
    $('pvBook').hidden = true; $('pvEst').hidden = false; mode = 'est';
    $('est-h').focus();
    updateBar();
  });

  /* ---------- validation ---------- */
  function normMobile(v) {
    v = String(v || '').replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
      .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); })
      .replace(/[\s\-().\u200e\u200f]/g, '');
    if (v.indexOf('+20') === 0) v = '0' + v.slice(3);
    else if (v.indexOf('0020') === 0) v = '0' + v.slice(4);
    else if (/^201\d{9}$/.test(v)) v = '0' + v.slice(2);
    return v;
  }
  var ICON_ERR = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M8 4.5v4.2M8 11v.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  function setErr(id, field, msg) {
    var e = $(id); e.innerHTML = ICON_ERR + '<span></span>'; e.lastChild.textContent = msg; e.classList.add('on');
    if (field) field.setAttribute('aria-invalid', 'true');
  }
  function clearErr(id, field) { var e = $(id); e.classList.remove('on'); e.textContent = ''; if (field) field.removeAttribute('aria-invalid'); }

  function checkName() {
    var v = clean($('nm').value);
    if (!v) { setErr('e-nm', $('nm'), 'اكتب اسمك عشان نعرف نناديك بيه.'); return false; }
    if (v.replace(/\s/g, '').length < 2) { setErr('e-nm', $('nm'), 'الاسم قصير أوي، اكتبه كامل لو سمحت.'); return false; }
    clearErr('e-nm', $('nm')); return true;
  }
  function checkMob() {
    var raw = $('mob').value, v = normMobile(raw);
    if (!raw.trim()) { setErr('e-mob', $('mob'), 'محتاجين رقم موبايل عشان نأكدلك الميعاد.'); return false; }
    if (!/^01[0125][0-9]{8}$/.test(v)) { setErr('e-mob', $('mob'), 'الرقم لازم يكون موبايل مصري من 11 رقم، يبدأ بـ 010 أو 011 أو 012 أو 015.'); return false; }
    clearErr('e-mob', $('mob')); return true;
  }
  $('nm').addEventListener('blur', function () { if (this.value) checkName(); });
  $('mob').addEventListener('blur', function () { if (this.value) checkMob(); });
  $('nm').addEventListener('input', function () { if (this.getAttribute('aria-invalid')) checkName(); });
  $('mob').addEventListener('input', function () { if (this.getAttribute('aria-invalid')) checkMob(); });
  $('agree').addEventListener('change', function () { if (this.checked) clearErr('e-agree', this); });

  $('bookForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var firstBad = null;
    var day = this.querySelector('input[name=day]:checked');
    var slot = this.querySelector('input[name=slot]:checked');
    if (!day) { setErr('e-day', $('fsDay'), 'اختار اليوم اللي يناسبك.'); firstBad = firstBad || this.querySelector('input[name=day]:not(:disabled)'); }
    if (day && !slot) { setErr('e-slot', $('fsSlot'), 'اختار ميعاد من المواعيد المتاحة.'); firstBad = firstBad || this.querySelector('input[name=slot]:not(:disabled)') || day; }
    if (!checkName()) firstBad = firstBad || $('nm');
    if (!checkMob()) firstBad = firstBad || $('mob');
    if (!$('agree').checked) { setErr('e-agree', $('agree'), 'لازم توافق عشان نقدر نتواصل معاك بخصوص الحجز.'); firstBad = firstBad || $('agree'); }
    if (firstBad) { firstBad.focus(); return; }
    openDialog(buildMessage(days[+day.value], +slot.value), e.submitter || this.querySelector('[type=submit]'));
  });

  function buildMessage(d, h) {
    var L = [];
    L.push('أهلاً عيادة بسمة، ده طلب حجز كشف من الموقع.');
    L.push('');
    var examOnly = isExam();
    L.push('الاسم: ' + clean($('nm').value));
    L.push('الموبايل: ' + clean(normMobile($('mob').value)));
    L.push('الميعاد: ' + DAY_NAMES[d.getUTCDay()] + ' ' + dateFmt.format(d) + '، الساعة ' + slotLabel(h));
    L.push('');
    if (examOnly) {
      L.push('المشكلة لسه مش واضحة، ممكن أحجز كشف بس والدكتور يحدد بعد الأشعة.');
    } else {
      if (selected.length) {
        L.push('السنان اللي تعباني:');
        selected.forEach(function (x) { L.push('- ' + x.t.name + ' (' + x.t.fdi + '): ' + TX[x.tx].msg); });
      }
      if ($('clean').checked) L.push('- تنظيف جير وتلميع');
    }
    var T = examOnly ? { lo: EXAM[0], hi: EXAM[1], vMin: 1, vMax: 1 } : totals();
    L.push('');
    L.push('التكلفة التقريبية من الموقع: ' + range(T.lo, T.hi) + '، والسعر النهائي بيتحدد بعد الكشف.');
    L.push('');
    L.push('في انتظار تأكيد الموعد.');
    return L.join('\n');
  }

  /* ---------- dialog ---------- */
  var dlg = $('dlg'), lastFocus = null;
  function openDialog(msg, from) {
    lastFocus = from || document.activeElement;
    $('waMsg').textContent = msg;
    $('copied').textContent = '';
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    $('copyBtn').focus();
  }
  function closeDialog() { if (dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); } }
  dlg.addEventListener('close', function () { if (lastFocus && lastFocus.focus) lastFocus.focus(); });
  $('dlgX').addEventListener('click', closeDialog);
  $('dlgClose').addEventListener('click', closeDialog);
  dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDialog(); });
  $('copyBtn').addEventListener('click', function () {
    var text = $('waMsg').textContent;
    function done(ok) { $('copied').textContent = ok ? 'اتنسخت. تقدر تلزقها في أي شات.' : 'معرفناش ننسخ تلقائيًا. حدد النص وانسخه يدوي.'; }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(fallbackCopy(text)); });
    } else done(fallbackCopy(text));
  });
  function fallbackCopy(text) {
    var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.opacity = '0';
    dlg.appendChild(ta); ta.select();
    var ok = false; try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    dlg.removeChild(ta); $('copyBtn').focus();
    return ok;
  }

  /* ---------- phones: a small bar with the running total while the chart is on screen ---------- */
  var bar = $('mbar'), chartBox = document.querySelector('.chart-box'), barMQ = matchMedia('(max-width: 900px)'), barRaf = 0;
  function updateBar() {
    if (barRaf) return;
    barRaf = requestAnimationFrame(function () {
      barRaf = 0;
      var any = selected.length > 0 || $('clean').checked;
      var show = false;
      if (barMQ.matches && any && mode === 'est') {
        // shown while the chart is on screen and the total in the panel is not
        var cb = chartBox.getBoundingClientRect(), tb = document.querySelector('#pvEst .total').getBoundingClientRect(), vh = window.innerHeight;
        show = cb.bottom > 80 && cb.top < vh && tb.bottom > vh - 8;
      }
      if (bar.hidden === show) bar.hidden = !show;
    });
  }
  window.addEventListener('scroll', updateBar, { passive: true });
  window.addEventListener('resize', updateBar);
  $('mbarGo').addEventListener('click', function () {
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('panel').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    $('est-h').focus({ preventScroll: true });
  });

  /* ---------- init ---------- */
  buildChart();
  var svgEl = $('chartSvg').querySelector('svg');
  svgEl.addEventListener('click', onChartClick);
  svgEl.addEventListener('keydown', onChartKey);
  render(false);
})();
