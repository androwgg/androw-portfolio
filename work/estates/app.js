if (window.top !== window.self) { try { window.top.location = window.self.location.href; } catch (e) { document.documentElement.style.display = 'none'; } }
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const UNITS = JSON.parse($('#units-data').textContent);
  const byId = Object.fromEntries(UNITS.map(u => [u.id, u]));
  const nf = new Intl.NumberFormat('ar-EG', { numberingSystem: 'latn', maximumFractionDigits: 0 });
  const nf2 = new Intl.NumberFormat('ar-EG', { numberingSystem: 'latn', maximumFractionDigits: 2 });
  const egp = v => nf.format(Math.round(v)) + '\u00A0ج.م';
  // strip control, zero-width and bidi-override characters before text goes into a message
  const clean = s => String(s).replace(/[\u0000-\u001F\u007F\u061C\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
  const instCount = (n, q) => (n >= 3 && n <= 10) ? `${n} أقساط ${q ? 'ربع سنوية' : 'شهرية'}` : `${n} قسط ${q ? 'ربع سنوي' : 'شهري'}`;
  const mil = v => nf2.format(v / 1e6) + ' مليون';
  const yearsTxt = y => y === 1 ? 'سنة' : y === 2 ? 'سنتين' : y + ' سنين';
  // Cairo calendar date (the office's time zone), whatever the visitor's clock says
  const cairoYMD = () => { const o = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date()).forEach(x => { if (x.type !== 'literal') o[x.type] = +x.value; }); return o; };
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Arabic-Indic / Persian digits to Latin
  const toLatin = s => String(s).replace(/[\u0660-\u0669]/g, d => d.charCodeAt(0) - 0x0660).replace(/[\u06F0-\u06F9]/g, d => d.charCodeAt(0) - 0x06F0);

  /* ---------- mobile nav ---------- */
  const navBtn = $('.nav-toggle'), nav = $('#site-nav');
  navBtn.addEventListener('click', () => {
    const open = navBtn.getAttribute('aria-expanded') !== 'true';
    navBtn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
  });
  nav.addEventListener('click', e => {
    if (e.target.closest('a') && navBtn.getAttribute('aria-expanded') === 'true') { navBtn.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { navBtn.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); navBtn.focus(); }
  });
  document.addEventListener('click', e => {
    if (nav.classList.contains('open') && !e.target.closest('#site-nav, .nav-toggle')) { navBtn.setAttribute('aria-expanded', 'false'); nav.classList.remove('open'); }
  });

  /* ---------- range fill (track colour) ---------- */
  const paintRange = r => { const p = (r.value - r.min) / (r.max - r.min) * 100; r.style.setProperty('--fill', p + '%'); };
  $$('.range').forEach(r => { paintRange(r); r.addEventListener('input', () => paintRange(r)); });

  /* ---------- filters ---------- */
  const form = $('#filters'), grid = $('#unit-grid'), cards = $$('.unit', grid);
  const countEl = $('#count'), emptyEl = $('#empty'), resetBtn = $('#reset'), budget = $('#budget'), budgetOut = $('#budget-out'), sortSel = $('#sort');
  const BUDGET_MAX = +budget.max;
  form.addEventListener('submit', e => e.preventDefault());
  // delivery bucket from the contract month, relative to this month in Cairo
  (function setBuckets() {
    const t = cairoYMD(), now = t.year * 12 + (t.month - 1);
    cards.forEach(c => {
      const r = c.dataset.ready; if (!r) return;
      if (r === 'now') { c.dataset.deliv = 'now'; return; }
      const [y, m] = r.split('-').map(Number);
      c.dataset.deliv = (y * 12 + (m - 1) - now) <= 12 ? 'y1' : 'later';
    });
  })();
  const countText = n => n === 0 ? 'مفيش وحدات مطابقة' : n === 1 ? '<strong>1</strong> وحدة مطابقة' : n === 2 ? '<strong>2</strong> وحدتين مطابقتين' : n <= 10 ? `<strong>${n}</strong> وحدات مطابقة` : `<strong>${n}</strong> وحدة مطابقة`;
  const state = () => {
    const fd = new FormData(form);
    return { area: fd.get('area'), type: fd.get('type'), beds: fd.get('beds'), deliv: fd.get('deliv'), max: +budget.value };
  };
  function applyFilters() {
    const s = state();
    budgetOut.textContent = s.max >= BUDGET_MAX ? 'أي سعر' : 'لحد ' + mil(s.max);
    budget.setAttribute('aria-valuetext', budgetOut.textContent);
    let n = 0;
    cards.forEach(c => {
      const d = c.dataset;
      const ok = (s.area === 'all' || d.area === s.area) && (s.type === 'all' || d.type === s.type) &&
        (s.beds === 'all' || d.beds === s.beds) && (s.deliv === 'all' || d.deliv === s.deliv) && (+d.price <= s.max || s.max >= BUDGET_MAX);
      c.hidden = !ok; if (ok) n++;
    });
    countEl.innerHTML = countText(n);
    emptyEl.hidden = n !== 0;
    grid.hidden = n === 0;
    const dirty = s.area !== 'all' || s.type !== 'all' || s.beds !== 'all' || s.deliv !== 'all' || s.max < BUDGET_MAX;
    resetBtn.hidden = !dirty;
  }
  function applySort() {
    const k = sortSel.value;
    const key = { order: 'order', price: 'price', monthly: 'monthly', down: 'down' }[k];
    const sorted = cards.slice().sort((a, b) => (+a.dataset[key] - +b.dataset[key]) || (+a.dataset.order - +b.dataset.order));
    sorted.forEach(c => grid.appendChild(c));
  }
  function resetFilters(focusTarget) {
    form.reset(); budget.value = budget.max; paintRange(budget); applyFilters();
    if (focusTarget) focusTarget.focus();
  }
  form.addEventListener('input', applyFilters);
  form.addEventListener('change', applyFilters);
  sortSel.addEventListener('change', applySort);
  resetBtn.addEventListener('click', () => resetFilters(form.querySelector('input[name="area"]')));
  $('#empty-reset').addEventListener('click', () => resetFilters(form.querySelector('input[name="area"]')));
  applyFilters();

  // area section shortcut buttons
  $$('[data-area-go]').forEach(b => b.addEventListener('click', () => {
    form.reset(); budget.value = budget.max; paintRange(budget);
    const r = form.querySelector(`input[name="area"][value="${b.dataset.areaGo}"]`);
    r.checked = true; applyFilters();
    $('#units').scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
    r.focus({ preventScroll: true });
  }));
  // highlight map zone when an area column is hovered / focused
  $$('.area').forEach(a => {
    const z = $(`.mp-zone[data-zone="${a.dataset.zone}"]`);
    const on = () => z && z.classList.add('on'), off = () => z && z.classList.remove('on');
    a.addEventListener('mouseenter', on); a.addEventListener('mouseleave', off);
    a.addEventListener('focusin', on); a.addEventListener('focusout', off);
  });

  /* ---------- calculator ---------- */
  function compute({ price, downPct, years, freq, maintPct }) {
    const down = price * downPct / 100;
    const per = freq === 'q' ? 4 : 12;
    const count = years * per;
    const inst = (price - down) / count;
    const maint = price * maintPct / 100;
    return { price, downPct, years, freq, maintPct, down, count, inst, maint, total: price + maint, perYear: inst * per };
  }
  const SVGNS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs) => { const e = document.createElementNS(SVGNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

  function makeCalc(root, opts = {}) {
    const p = root.dataset.calc;
    const downIn = $(`#${p}-down`, root), yrsIn = $(`#${p}-years`, root), maintIn = $(`#${p}-maint`, root);
    const priceIn = $(`#${p}-price`, root), unitSel = $(`#${p}-unit`, root);
    const out = k => $(`[data-out="${k}"]`, root);
    const svg = $('.sched-svg', root), gBars = $('.sched-bars', svg), gLbl = $('.sched-lbl', svg), gGrid = $('.sched-grid', svg);
    let fixedPrice = null, last = null, barCount = -1;
    const priceErr = priceIn ? $(`#${p}-price-err`, root) : null;

    const readPrice = () => {
      if (fixedPrice != null) return fixedPrice;
      if (!priceIn) return NaN;
      // digits with optional thousands separators; decimals are dropped; anything else is invalid
      let raw = toLatin(priceIn.value).replace(/[\s,\u066C\u060C']/g, '').replace(/\u066B/g, '.');
      if (!raw) return NaN;
      if (!/^\d+(\.\d*)?$/.test(raw)) return NaN;
      return parseInt(raw.split('.')[0], 10);
    };
    const freqVal = () => (root.querySelector(`input[name="${p}-freq"]:checked`) || {}).value || 'm';

    let lastW = 0, lastH = 0;
    function drawChart(r) {
      const bw0 = Math.round(svg.getBoundingClientRect().width);
      const W = bw0 > 200 ? bw0 : 560, left = 8, right = W - 8, top = 26;
      const narrow = W < 470;
      const H = opts.tall && !narrow ? 250 : 190, base = H - 30;
      if (W !== lastW || H !== lastH) { svg.setAttribute('viewBox', `0 0 ${W} ${H}`); lastW = W; lastH = H; barCount = -1; }
      const items = [{ k: 'down', v: r.down, lbl: narrow ? 'عقد' : 'التعاقد' }];
      for (let y = 1; y <= r.years; y++) items.push({ k: 'inst', v: r.perYear, lbl: (narrow ? '' : 'سنة ') + y });
      if (r.maint > 0) items.push({ k: 'maint', v: r.maint, lbl: narrow ? 'استلام' : 'الاستلام' });
      const max = Math.max(...items.map(i => i.v)) || 1;
      const n = items.length, slot = (right - left) / n, bw = Math.min(30, slot * 0.56);
      if (barCount !== n) {
        gBars.textContent = ''; gLbl.textContent = ''; gGrid.textContent = '';
        [0.5, 1].forEach(f => gGrid.appendChild(el('line', { class: 'gl', x1: left, x2: right, y1: base - (base - top) * f, y2: base - (base - top) * f })));
        gGrid.appendChild(el('line', { class: 'base', x1: left, x2: right, y1: base, y2: base }));
        items.forEach((it, i) => {
          const cx = right - slot * (i + 0.5); // RTL: first payment on the right
          gBars.appendChild(el('rect', { class: 'bar b-' + it.k, x: (cx - bw / 2).toFixed(1), y: top, width: bw.toFixed(1), height: base - top }));
          const t = el('text', { x: cx.toFixed(1), y: base + 20, 'text-anchor': 'middle' });
          if (!narrow && n > 9 && it.k === 'inst' && i % 2 === 0 && i !== n - 1) t.setAttribute('opacity', '0');
          gLbl.appendChild(t);
          const v = el('text', { class: 'v', x: cx.toFixed(1), y: top - 6, 'text-anchor': 'middle' });
          gLbl.appendChild(v);
        });
        barCount = n;
      }
      const rects = $$('rect', gBars), texts = $$('text:not(.v)', gLbl), vals = $$('text.v', gLbl);
      items.forEach((it, i) => {
        const s = Math.max(it.v / max, 0.004);
        rects[i].setAttribute('class', 'bar b-' + it.k);
        rects[i].style.transform = `scaleY(${s.toFixed(4)})`;
        texts[i].textContent = it.lbl;
        const showVal = it.k !== 'inst' || i === 1;
        vals[i].textContent = showVal ? nf2.format(it.v / 1e6) : '';
        vals[i].setAttribute('y', (base - (base - top) * s - 6).toFixed(1));
      });
    }

    function update() {
      const price = readPrice();
      const valid = Number.isFinite(price) && price >= 500000 && price <= 200000000;
      if (priceIn) {
        if (!valid) {
          priceErr.textContent = !Number.isFinite(price) ? 'اكتب سعر الوحدة بالأرقام، زي 6400000.' : price < 500000 ? 'السعر ده أقل من أي وحدة عندنا، اكتب السعر كامل بالجنيه.' : 'السعر ده كبير جدًا، راجع عدد الأصفار.';
          priceErr.hidden = false; priceIn.setAttribute('aria-invalid', 'true');
        } else { priceErr.hidden = true; priceIn.removeAttribute('aria-invalid'); }
      }
      const downPct = +downIn.value, years = +yrsIn.value, freq = freqVal(), maintPct = +maintIn.value;
      out('downPct').textContent = downPct + '%';
      out('yearsTxt').textContent = yearsTxt(years);
      downIn.setAttribute('aria-valuetext', downPct + '%');
      yrsIn.setAttribute('aria-valuetext', yearsTxt(years));
      if (!valid) {
        root.classList.add('is-invalid'); last = null;
        ['inst', 'down', 'count', 'maint', 'total'].forEach(k => { if (out(k)) out(k).textContent = ''; });
        out('wait').hidden = false;
        out('summary').textContent = 'اكتب السعر عشان نحسب';
        if (opts.onChange) opts.onChange(null); return;
      }
      root.classList.remove('is-invalid'); out('wait').hidden = true;
      const r = compute({ price, downPct, years, freq, maintPct });
      last = r;
      if (out('price')) out('price').textContent = egp(price);
      out('instLabel').textContent = freq === 'q' ? 'القسط كل 3 شهور' : 'القسط الشهري';
      out('inst').textContent = nf.format(Math.round(r.inst));
      out('down').textContent = egp(r.down);
      out('count').textContent = instCount(r.count, freq === 'q');
      out('maint').textContent = maintPct ? egp(r.maint) : 'مش محسوبة';
      out('total').textContent = egp(r.total);
      out('summary').textContent = `المقدم ${egp(r.down)}، و${instCount(r.count, freq === 'q')} كل قسط ${egp(r.inst)}، والإجمالي ${egp(r.total)}.`;
      drawChart(r);
      if (opts.onChange) opts.onChange(r);
    }
    if ('ResizeObserver' in window) {
      let raf = 0;
      new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { const w = Math.round(svg.getBoundingClientRect().width); if (w > 200 && w !== lastW && last) drawChart(last); }); }).observe(svg);
    }
    root.addEventListener('input', update);
    root.addEventListener('change', update);
    if (priceIn) {
      priceIn.addEventListener('blur', () => { const v = readPrice(); if (Number.isFinite(v)) priceIn.value = new Intl.NumberFormat('en-US').format(v); });
      priceIn.addEventListener('input', () => { if (unitSel) unitSel.value = ''; });
    }
    if (unitSel) unitSel.addEventListener('change', () => {
      const u = byId[unitSel.value]; if (!u) return;
      priceIn.value = new Intl.NumberFormat('en-US').format(u.price);
      downIn.value = u.down; yrsIn.value = u.years; maintIn.value = String(u.maint);
      [downIn, yrsIn].forEach(paintRange); update();
    });
    update();
    return {
      setUnit(u) {
        fixedPrice = u.price; downIn.value = u.down; yrsIn.value = u.years; maintIn.value = String(u.maint);
        const m = root.querySelector(`input[name="${p}-freq"][value="m"]`); m.checked = true;
        [downIn, yrsIn].forEach(paintRange); barCount = -1; update();
      },
      get result() { return last; },
      get unitId() { return unitSel ? unitSel.value : ''; },
    };
  }
  const calc1 = makeCalc($('[data-calc="c1"]'), { tall: true });
  const calc2 = makeCalc($('[data-calc="c2"]'));

  const planLine = (r) => `مقدم ${r.downPct}% (${egp(r.down)})، وقسط ${r.freq === 'q' ? 'ربع سنوي' : 'شهري'} ${egp(r.inst)} لمدة ${yearsTxt(r.years)}` + (r.maintPct ? `، ووديعة صيانة ${r.maintPct}% (${egp(r.maint)}) عند الاستلام` : '');

  /* ---------- dialogs: focus return ---------- */
  const openers = new WeakMap();
  function openDialog(d, opener) {
    openers.set(d, opener || document.activeElement);
    d.showModal();
  }
  $$('dialog').forEach(d => {
    d.addEventListener('close', () => { const o = openers.get(d); if (o && document.contains(o)) o.focus(); });
    d.addEventListener('click', e => {
      if (e.target.closest('[data-close]')) { d.close(); return; }
      if (e.target === d) { // backdrop click
        const r = d.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
      }
    });
  });

  /* ---------- unit detail ---------- */
  const ud = $('#unit-dlg');
  let current = null;
  function showView(form) {
    $('#ud-calc-view').hidden = form; $('#ud-form-view').hidden = !form;
  }
  const mqMobile = window.matchMedia('(max-width:680px)');
  // planFull / planMobile are static markup generated at build time from the units JSON
  function drawPlan() { if (current) $('#ud-sheet').innerHTML = mqMobile.matches ? current.planMobile : current.planFull; }
  mqMobile.addEventListener('change', () => { if (ud.open) drawPlan(); });
  function fillUnit(u) {
    current = u;
    $('#ud-where').textContent = `${u.id}، ${u.compound}، ${u.areaName}`;
    $('#ud-title').textContent = `${u.title}، ${u.m2} م²`;
    drawPlan();
    $('#ud-net').textContent = `مخطط تقريبي للتوضيح. المساحة ${u.m2} م² شاملة الحوايط ونصيب الخدمات، والصافي الداخلي حوالي ${u.net} م².`;
    const specs = [['النوع', u.typeName], ['أوض النوم', String(u.beds)], ['الدور', u.floor], ['الاستلام', u.delivText], ['المطور', u.dev], ['السعر الكلي', egp(u.price)]];
    $('#ud-specs').innerHTML = specs.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    calc2.setUnit(u);
    showView(false);
  }
  grid.addEventListener('click', e => {
    const b = e.target.closest('[data-open]'); if (!b) return;
    fillUnit(byId[b.dataset.open]);
    openDialog(ud, b);
    ud.scrollTop = 0;
    $('#ud-title').focus();
  });

  /* ---------- request form ---------- */
  const rqForm = $('#rq-form'), daysBox = $('#rq-days');
  // next 6 days on Cairo's calendar; rebuilt every time the request form opens
  function buildDays() {
    const df = new Intl.DateTimeFormat('ar-EG', { numberingSystem: 'latn', weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
    const t = cairoYMD();
    const prev = (rqForm.querySelector('input[name="day"]:checked') || {}).value;
    let html = '';
    for (let i = 1; i <= 6; i++) {
      const d = new Date(Date.UTC(t.year, t.month - 1, t.day + i, 12));
      const label = df.format(d).replace('،', '');
      const [wd, ...rest] = label.split(' ');
      html += `<label><input type="radio" name="day" value="${label}"${label === prev ? ' checked' : ''}><span>${wd}<br>${rest.join(' ')}</span></label>`;
    }
    daysBox.innerHTML = html;
  }
  buildDays();

  $('#ud-request').addEventListener('click', () => {
    const r = calc2.result; if (!r || !current) return;
    $('#rq-plan').textContent = `${current.id}: ${current.title}، ${current.m2} م²، ${current.compound}. نظام السداد: ${planLine(r)}.`;
    buildDays();
    showView(true);
    $('#ud-form-view').scrollIntoView({ block: 'start' });
    $('#rq-h').focus({ preventScroll: true });
  });
  $('#ud-back').addEventListener('click', () => { showView(false); $('#ud-calc-view').scrollIntoView({ block: 'start' }); $('#ud-request').focus({ preventScroll: true }); });

  const setErr = (input, errEl, msg) => {
    if (msg) { errEl.textContent = msg; errEl.hidden = false; input.setAttribute('aria-invalid', 'true'); }
    else { errEl.textContent = ''; errEl.hidden = true; input.removeAttribute('aria-invalid'); }
    return !msg;
  };
  function normPhone(v) {
    let s = toLatin(v).replace(/[\s\-().]/g, '');
    if (s.startsWith('00')) s = '+' + s.slice(2);
    return s;
  }
  function phoneMsg(raw) {
    const v = raw.trim();
    if (!v) return 'محتاجين رقم موبايل عشان نأكد معاك المعاد.';
    let s = normPhone(v);
    if (/[^\d+]/.test(s)) return 'الرقم فيه حروف أو رموز، اكتبه أرقام بس.';
    if (s.startsWith('+20')) s = '0' + s.slice(3);
    if (s.startsWith('0') || /^1[0125]/.test(s)) {
      if (/^1[0125]\d{8}$/.test(s)) s = '0' + s;
      if (/^01[0125]\d{8}$/.test(s)) return '';
      if (s.startsWith('01')) return 'رقم الموبايل المصري 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.';
    }
    // Gulf: +966 / +971 / +965 / +974 / +973 / +968 with 7 to 9 local digits
    const g = s.match(/^\+(966|971|965|974|973|968)(\d{7,9})$/);
    if (g) return '';
    if (/^05\d{8}$/.test(s)) return 'لو الرقم خليجي اكتبه بكود الدولة، زي +966 5x xxx xxxx.';
    return 'الرقم ده مش واضح. اكتب رقم مصري زي 01012345678 أو رقم خليجي بكود الدولة.';
  }
  const nameIn = $('#rq-name'), phoneIn = $('#rq-phone'), consentIn = $('#rq-consent');
  const vName = () => setErr(nameIn, $('#rq-name-err'), clean(nameIn.value).length < 2 ? 'اكتب اسمك عشان نعرف نكلمك بيه.' : '');
  const vPhone = () => setErr(phoneIn, $('#rq-phone-err'), phoneMsg(phoneIn.value));
  const vDay = () => {
    const ok = !!rqForm.querySelector('input[name="day"]:checked');
    const fs = daysBox.closest('fieldset'), e = $('#rq-day-err');
    if (ok) { e.hidden = true; fs.removeAttribute('aria-invalid'); } else { e.textContent = 'اختار يوم من الأيام اللي فاتحين فيها.'; e.hidden = false; fs.setAttribute('aria-invalid', 'true'); }
    return ok;
  };
  const vConsent = () => setErr(consentIn, $('#rq-consent-err'), consentIn.checked ? '' : 'محتاجين موافقتك عشان نقدر نتواصل معاك بخصوص الطلب.');
  // errors appear only after the first submit attempt, so typing never shifts the layout under the pointer
  let tried = false;
  nameIn.addEventListener('blur', () => { if (tried) vName(); });
  phoneIn.addEventListener('blur', () => { if (tried) vPhone(); });
  nameIn.addEventListener('input', () => { if (nameIn.hasAttribute('aria-invalid')) vName(); });
  phoneIn.addEventListener('input', () => { if (phoneIn.hasAttribute('aria-invalid')) vPhone(); });
  daysBox.addEventListener('change', () => { if (tried) vDay(); });
  consentIn.addEventListener('change', () => { if (tried) vConsent(); });

  rqForm.addEventListener('submit', e => {
    e.preventDefault();
    tried = true;
    const checks = [[vName(), nameIn], [vPhone(), phoneIn], [vDay(), daysBox.querySelector('input')], [vConsent(), consentIn]];
    const bad = checks.find(c => !c[0]);
    if (bad) { bad[1].focus(); return; }
    const fd = new FormData(rqForm), r = calc2.result, u = current;
    const phone = clean(normPhone(phoneIn.value));
    const msg = [
      `السلام عليكم، أنا ${clean(nameIn.value)}.`,
      `ممكن أحجز معاينة للوحدة ${u.id}: ${u.title}، ${u.m2} م² في ${u.compound}، ${u.areaName}؟`,
      `السعر الكلي: ${egp(u.price)}، والاستلام: ${u.delivText}.`,
      `نظام السداد اللي حسبته: ${planLine(r)}.`,
      `المعاينة: ${clean(fd.get('mode'))}، يوم ${clean(fd.get('day'))}، ${clean(fd.get('time'))}.`,
      `رقمي: ${phone}`,
    ].join('\n');
    showWA(msg, e.submitter || rqForm.querySelector('[type="submit"]'));
  });

  /* ---------- standalone calc: send ---------- */
  $('#calc-send').addEventListener('click', e => {
    const r = calc1.result;
    if (!r) { $('#c1-price').focus(); return; }
    const u = byId[calc1.unitId];
    const msg = [
      'السلام عليكم،',
      u ? `حسبت نظام سداد للوحدة ${u.id}: ${u.title}، ${u.m2} م² في ${u.compound}، ${u.areaName}.` : `حسبت نظام سداد لوحدة سعرها ${egp(r.price)}.`,
      `${planLine(r)}.`,
      `عدد الأقساط ${r.count}، والإجمالي ${egp(r.total)}.`,
      'ممكن ترشحولي وحدات قريبة من الحسبة دي؟',
    ].join('\n');
    showWA(msg, e.currentTarget);
  });

  /* ---------- WhatsApp demo dialog ---------- */
  const wa = $('#wa-dlg'), waMsg = $('#wa-msg'), waStatus = $('#wa-status');
  function showWA(text, opener) {
    waMsg.textContent = text; waStatus.textContent = '';
    openDialog(wa, opener);
    $('#wa-copy').focus();
  }
  $('#wa-copy').addEventListener('click', async () => {
    const text = waMsg.textContent;
    let ok = false;
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); ok = true; } } catch (_) { ok = false; }
    if (!ok) {
      const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      wa.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      ta.remove();
    }
    waStatus.textContent = ok ? 'اتنسخت. تقدر تلصقها في أي محادثة.' : 'مقدرناش ننسخ تلقائي، حدد النص وانسخه بنفسك.';
  });
})();
