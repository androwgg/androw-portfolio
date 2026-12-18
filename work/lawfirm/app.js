if (window.top !== window.self) { try { window.top.location = window.self.location.href; } catch (e) { document.documentElement.style.display = 'none'; } }

(() => {
  'use strict';

  /* ---------- data ---------- */
  const ID = 'بطاقة الرقم القومي سارية (صورة الوشين)';
  const SUMMARY = 'ورقة واحدة فيها ملخص المشكلة بالتواريخ، بخط إيدك أو مطبوعة';
  const YN = [['yes', 'أيوه'], ['no', 'لأ'], ['unsure', 'مش أكيد']];

  const AREAS = [
    {
      id: 'family', name: 'الأسرة والأحوال الشخصية',
      icon: '<circle cx="8.5" cy="7" r="3"/><path d="M3 20c0-3.6 2.4-6.2 5.5-6.2S14 16.4 14 20"/><circle cx="17" cy="10.2" r="2.3"/><path d="M14.6 15.6c.7-.9 1.5-1.3 2.4-1.3 1.9 0 3.3 2.2 3.5 5.7"/>',
      subs: [
        { id: 'nafaqa', name: 'نفقة', base: ['وثيقة الزواج أو صورة منها'],
          qs: [
            { id: 'prev', t: 'في حكم نفقة سابق في نفس الموضوع؟', yes: ['صورة حكم النفقة السابق ورقم القضية'] },
            { id: 'income', t: 'عندك أي ورقة توضح دخل الطرف التاني؟', yes: ['أي مستند عن دخل الطرف التاني (مفردات مرتب، سجل تجاري، صور عقود)'], no: 'مش مشكلة. المحامي هيشرح لك طرق إثبات الدخل في الجلسة.' },
            { id: 'kids', t: 'في أطفال؟', yes: ['شهادات ميلاد الأطفال', 'إيصالات مصاريف المدارس والعلاج لآخر سنة'] }
          ] },
        { id: 'hadana', name: 'حضانة ورؤية', base: ['شهادات ميلاد الأطفال'],
          qs: [
            { id: 'divorced', t: 'الطلاق تم رسمي؟', yes: ['إشهاد الطلاق'], no: ['وثيقة الزواج'] },
            { id: 'prevcase', t: 'في قضية أو حكم سابق بخصوص الأطفال؟', yes: ['صور الأحكام أو أرقام القضايا السابقة'] },
            { id: 'school', t: 'الأطفال في مدارس؟', yes: ['ورقة من المدرسة بمرحلة كل طفل ومكان الدراسة'] }
          ] },
        { id: 'talaq', name: 'طلاق أو خلع', base: ['وثيقة الزواج أو صورة منها'],
          qs: [
            { id: 'list', t: 'في قائمة منقولات؟', yes: ['صورة قائمة المنقولات الموقّعة'] },
            { id: 'reports', t: 'في محاضر أو مراسلات بخصوص الخلاف؟', yes: ['صور المحاضر أو المراسلات (واتساب أو جوابات) بالتواريخ'] },
            { id: 'since', t: 'الزواج كان من إمتى تقريبا؟', type: 'month', optional: true }
          ] }
      ]
    },
    {
      id: 'rent', name: 'الإيجارات والعقارات',
      icon: '<path d="M4 10.5 12 4l8 6.5V20H4z"/><circle cx="12" cy="12.6" r="2"/><path d="M12 14.6V18"/>',
      subs: [
        { id: 'evict', name: 'إخلاء', base: ['عقد الإيجار أو صورة منه'],
          qs: [
            { id: 'side', t: 'إنت المالك ولا المستأجر؟', type: 'choice', opts: [['owner', 'المالك'], ['tenant', 'المستأجر']],
              map: { owner: ['ما يثبت ملكيتك للعين (عقد مسجل، أو عقد بيع مع حكم صحة ونفاذ)'], tenant: ['آخر إيصالات إيجار دفعتها، أو ما يثبت التحويل'] } },
            { id: 'notice', t: 'في إنذار رسمي على يد محضر وصلك أو بعته؟', yes: ['صورة الإنذار، ومكتوب عليها تاريخ الاستلام'] },
            { id: 'start', t: 'العقد بدأ من إمتى تقريبا؟', type: 'month', optional: true }
          ] },
        { id: 'raise', name: 'زيادة الإيجار', base: ['عقد الإيجار أو صورة منه', 'إيصالات الإيجار لآخر سنة'],
          qs: [
            { id: 'side', t: 'إنت المالك ولا المستأجر؟', type: 'choice', opts: [['owner', 'المالك'], ['tenant', 'المستأجر']] },
            { id: 'kind', t: 'نوع العقد؟', type: 'choice', opts: [['old', 'إيجار قديم'], ['new', 'إيجار جديد'], ['unsure', 'مش أكيد']] },
            { id: 'written', t: 'الخلاف على المبلغ اتكتب في أي رسالة أو إخطار؟', yes: ['الرسائل أو الإخطارات اللي فيها الخلاف على المبلغ'] }
          ] },
        { id: 'newlease', name: 'عقد إيجار جديد', base: ['مسودة العقد لو موجودة'],
          qs: [
            { id: 'side', t: 'إنت المالك ولا المستأجر؟', type: 'choice', opts: [['owner', 'المالك'], ['tenant', 'المستأجر']],
              map: { owner: ['ما يثبت ملكية الشقة أو توكيل من المالك'], tenant: [] } },
            { id: 'deposit', t: 'اتدفع مقدم أو تأمين قبل التوقيع؟', yes: ['إيصال أو تحويل بأي مبلغ اتدفع'] }
          ] }
      ]
    },
    {
      id: 'contracts', name: 'العقود والشركات الصغيرة',
      icon: '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M8 7.5h8M8 10.5h8M8 13.5h5"/><path d="M8 18c1-1.8 1.8-1.8 2.3-.2.4 1.3 1.2 1.2 2-.3.7-1.3 1.6-1 2.2.1.4.7 1 .8 1.5.4"/>',
      subs: [
        { id: 'review', name: 'كتابة أو مراجعة عقد', base: ['مسودة العقد أو العرض اللي وصلك'],
          qs: [
            { id: 'company', t: 'الطرف التاني شركة؟', yes: ['اسم الشركة، وصورة السجل التجاري لو متاحة'] },
            { id: 'paid', t: 'اتدفع أي مبلغ قبل التوقيع؟', yes: ['إيصالات أو تحويلات المبالغ اللي اتدفعت'] }
          ] },
        { id: 'found', name: 'تأسيس شركة صغيرة', base: ['اسم مقترح للشركة، 2 أو 3 اختيارات'],
          qs: [
            { id: 'partners', t: 'عدد الشركاء كام؟', type: 'choice', opts: [['one', 'لوحدي'], ['few', '2 أو 3'], ['many', 'أكتر من 3']],
              map: { one: [], few: ['صورة بطاقة كل شريك'], many: ['صورة بطاقة كل شريك', 'نسبة كل شريك في رأس المال مكتوبة'] } },
            { id: 'hq', t: 'عندك مقر للشركة؟', yes: ['عقد إيجار أو تمليك المقر'], no: 'ممكن نبدأ من غير مقر ونتكلم في البدائل في الاستشارة.' }
          ] },
        { id: 'dispute', name: 'خلاف على عقد قائم', base: ['العقد الموقّع أو صورة منه', 'المراسلات مع الطرف التاني'],
          qs: [
            { id: 'notice', t: 'بعت أو وصلك إنذار رسمي؟', yes: ['صورة الإنذار'] },
            { id: 'when', t: 'المشكلة بدأت إمتى تقريبا؟', type: 'month', optional: true }
          ] }
      ]
    },
    {
      id: 'labor', name: 'قضايا العمل',
      icon: '<rect x="3" y="8" width="18" height="12" rx="1.5"/><path d="M9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8"/><path d="M3 13h18"/>',
      subs: [
        { id: 'fired', name: 'فصل من الشغل', base: ['عقد العمل أو أي ورقة تثبت إنك شغال هناك (كارنيه، إيميلات)', 'آخر 3 مفردات مرتب'],
          qs: [
            { id: 'ins', t: 'إنت مؤمَّن عليك في الشغل ده؟', yes: ['برنت التأمينات'], unsure: 'المحامي هيقولك إزاي تعرف ده من التأمينات.' },
            { id: 'letter', t: 'استلمت جواب فصل مكتوب؟', yes: ['جواب الفصل أو أي رسالة بالقرار'] },
            { id: 'last', t: 'آخر يوم شغل كان إمتى؟', type: 'month', optional: true }
          ] },
        { id: 'dues', name: 'مستحقات متأخرة', base: ['عقد العمل', 'كشف حساب البنك أو إيصالات المرتب'],
          qs: [
            { id: 'asked', t: 'طالبت بالمستحقات كتابة قبل كده؟', yes: ['الرسائل أو الإيميلات اللي طالبت فيها'] },
            { id: 'still', t: 'لسه شغال في نفس المكان؟', type: 'choice', opts: [['yes', 'أيوه'], ['no', 'لأ، سبته']],
              map: { yes: [], no: ['أي ورقة بتاريخ ترك الشغل'] } }
          ] },
        { id: 'employer', name: 'صاحب شغل: عقود ولائحة', base: ['نموذج عقد العمل اللي بتستخدمه حاليا'],
          qs: [
            { id: 'staff', t: 'عدد الموظفين تقريبا؟', type: 'choice', opts: [['s', 'أقل من 10'], ['m', 'من 10 لـ 50'], ['l', 'أكتر من 50']] },
            { id: 'policy', t: 'عندك لائحة داخلية مكتوبة؟', yes: ['اللائحة الحالية'] }
          ] }
      ]
    },
    {
      id: 'debt', name: 'تحصيل الديون والشيكات',
      icon: '<rect x="2.5" y="6" width="19" height="12" rx="1"/><path d="M5.5 10h7M5.5 13.5h4.5"/><rect x="14.5" y="12" width="4.5" height="3"/><path d="M14.5 9.5H19"/>',
      subs: [
        { id: 'cheque', name: 'شيك مرتجع', base: ['أصل الشيك (هات صورته، والأصل معاك)', 'إفادة البنك بسبب الرجوع'],
          qs: [
            { id: 'date', t: 'تاريخ الشيك إمتى؟', type: 'month', optional: true },
            { id: 'other', t: 'في ورق تاني بالمديونية غير الشيك؟', yes: ['أي عقد أو فاتورة أو رسالة فيها أصل المديونية'] }
          ] },
        { id: 'receipt', name: 'إيصال أمانة أو كمبيالة', base: ['أصل الإيصال أو الكمبيالة (هات صورته، والأصل معاك)'],
          qs: [
            { id: 'asked', t: 'طالبت بالمبلغ ودّي قبل كده؟', yes: ['الرسائل اللي طالبت فيها بالمبلغ'] },
            { id: 'witness', t: 'في شهود على الاتفاق؟', yes: ['أسماء الشهود وأرقامهم'] }
          ] },
        { id: 'invoices', name: 'فواتير متأخرة لشركة', base: ['الفواتير المتأخرة', 'أمر الشراء أو العقد مع العميل', 'كشف حساب العميل'],
          qs: [
            { id: 'ack', t: 'العميل اعترف بالمبلغ كتابة؟', yes: ['الرسالة أو الإيميل اللي فيه الاعتراف'] },
            { id: 'reg', t: 'عندك سجل تجاري ساري؟', yes: ['صورة السجل التجاري والبطاقة الضريبية'] }
          ] }
      ]
    }
  ];

  /* ---------- helpers ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NUM = new Intl.NumberFormat('ar-EG-u-nu-latn');
  const tick = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const monthFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const clean = s => String(s).replace(/[\u0000-\u001F\u007F\u061C\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
  const toLatin = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  const TZ = 'Africa/Cairo';
  // today's calendar date in Cairo, as a UTC-noon Date so day arithmetic never drifts
  function cairoToday() {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map(x => [x.type, x.value]));
    return new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day, 12));
  }
  const ymOf = d => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  const MONTH_MIN = '1950-01';
  function parseMonth(raw) {
    const v = toLatin(raw).trim().replace(/[\/.]/g, '-');
    const m = v.match(/^(\d{4})-(\d{1,2})$/);
    if (!m) return { err: 'اكتب السنة والشهر بالشكل ده: \u20662019-03\u2069.' };
    const y = +m[1], mo = +m[2];
    if (mo < 1 || mo > 12) return { err: 'الشهر لازم يكون رقم من 1 لـ 12.' };
    const ym = `${y}-${String(mo).padStart(2, '0')}`;
    if (ym < MONTH_MIN) return { err: 'اكتب تاريخ من سنة 1950 أو بعدها.' };
    if (ym > ymOf(cairoToday())) return { err: 'التاريخ ده لسه ماجاش. اختار شهر عدّى أو الشهر الحالي.' };
    return { ym };
  }

  /* ---------- menu ---------- */
  const menuBtn = $('.menu-btn'), nav = $('#site-nav');
  menuBtn.addEventListener('click', () => {
    const open = menuBtn.getAttribute('aria-expanded') !== 'true';
    menuBtn.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  });
  const closeMenu = (focusBtn) => { menuBtn.setAttribute('aria-expanded', 'false'); nav.classList.remove('is-open'); if (focusBtn) menuBtn.focus(); };
  nav.addEventListener('click', e => { if (e.target.closest('a')) closeMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) closeMenu(true);
  });
  document.addEventListener('pointerdown', e => {
    if (nav.classList.contains('is-open') && !nav.contains(e.target) && !menuBtn.contains(e.target)) closeMenu(false);
  });
  [nav, menuBtn].forEach(el => el.addEventListener('focusout', e => {
    const to = e.relatedTarget;
    if (nav.classList.contains('is-open') && to && !nav.contains(to) && !menuBtn.contains(to)) closeMenu(false);
  }));

  /* ---------- wizard ---------- */
  const state = { step: 1, area: null, sub: null, answers: {}, checked: new Set() };
  const form = $('#wiz-form'), live = $('#wiz-live');
  const areaGrid = $('#area-grid'), subSet = $('#sub-set'), subGrid = $('#sub-grid');
  const btnBack = $('#wiz-back'), btnNext = $('#wiz-next'), navBar = $('#wiz-nav');
  const getArea = () => AREAS.find(a => a.id === state.area);
  const getSub = () => getArea()?.subs.find(s => s.id === state.sub);

  areaGrid.innerHTML = AREAS.map(a => `
    <label class="opt">
      <input type="radio" name="area" value="${a.id}">
      <span class="opt__box">
        <span class="opt__top"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${a.icon}</svg><span class="opt__tick" aria-hidden="true">${tick}</span></span>
        <span>${a.name}</span>
      </span>
    </label>`).join('');

  function renderSubs() {
    const a = getArea();
    if (!a) { subSet.hidden = true; return; }
    $('.sub-set__legend').textContent = `${a.name}: بالتحديد إيه؟`;
    subGrid.innerHTML = a.subs.map(s => `
      <label class="opt">
        <input type="radio" name="sub" value="${s.id}" ${state.sub === s.id ? 'checked' : ''}>
        <span class="opt__box"><span class="opt__tick" aria-hidden="true">${tick}</span><span>${s.name}</span></span>
      </label>`).join('');
    subSet.hidden = false;
  }

  function setArea(id, focusSub) {
    if (state.area !== id) { state.sub = null; state.answers = {}; state.checked.clear(); }
    state.area = id;
    const r = $(`input[name="area"][value="${id}"]`); if (r) r.checked = true;
    renderSubs();
    $('#err-step1').textContent = '';
    if (focusSub) { const first = $('input[name="sub"]', subGrid); first && first.focus(); }
  }

  areaGrid.addEventListener('change', e => { if (e.target.name === 'area') setArea(e.target.value, false); });
  subGrid.addEventListener('change', e => {
    if (e.target.name === 'sub') {
      if (state.sub !== e.target.value) { state.answers = {}; state.checked.clear(); }
      state.sub = e.target.value; $('#err-step1').textContent = '';
    }
  });

  function qMarkup(q, i) {
    const n = `<span class="q__num">${NUM.format(i + 1)}.</span>`;
    if (q.type === 'month') {
      const v = state.answers[q.id] || '';
      return `<div class="q q--month" data-q="${q.id}">
        <label class="q__text" for="q-${q.id}">${n}${q.t} <span class="q__opt">(اختياري)</span></label>
        <input type="month" class="q__month" id="q-${q.id}" name="q-${q.id}" value="${esc(v)}" min="${MONTH_MIN}" max="${ymOf(cairoToday())}" maxlength="7" dir="ltr" aria-describedby="err-${q.id}">
        <p class="field-err" id="err-${q.id}"></p>
      </div>`;
    }
    const opts = q.type === 'choice' ? q.opts : YN;
    return `<fieldset class="q" data-q="${q.id}" aria-describedby="err-${q.id}">
      <legend class="q__text">${n}${q.t}</legend>
      <div class="seg">${opts.map(([v, l]) => `<label class="seg__opt"><input type="radio" name="q-${q.id}" value="${v}" ${state.answers[q.id] === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
      <p class="field-err" id="err-${q.id}"></p>
    </fieldset>`;
  }

  function renderQuestions() {
    const s = getSub();
    $('#q-for').textContent = s.name;
    $('#q-list').innerHTML = s.qs.map(qMarkup).join('');
    // browsers without a month picker (Safari on Mac, older Firefox) show a plain text box
    $$('#q-list .q--month input').forEach(el => {
      if (el.type !== 'month') { el.setAttribute('placeholder', '2019-03'); el.setAttribute('inputmode', 'numeric'); }
    });
  }
  function onAnswer(e) {
    const m = e.target.name && e.target.name.match(/^q-(.+)$/);
    if (!m) return;
    const box = e.target.closest('.q'), err = $('.field-err', box);
    if (box.classList.contains('q--month')) {
      // re-check the date as soon as it changes, so the message always matches the box
      const raw = e.target.value.trim(), r = raw ? parseMonth(raw) : {};
      if (r.err) { if (box.classList.contains('q--invalid')) { err.textContent = r.err; } return; }
      if (r.ym) state.answers[m[1]] = r.ym; else delete state.answers[m[1]];
    } else state.answers[m[1]] = e.target.value;
    box.classList.remove('q--invalid');
    e.target.removeAttribute('aria-invalid');
    if (err) err.textContent = '';
    if (!$('#q-list .q--invalid')) $('#err-step2').textContent = '';
  }
  // month boxes are checked while typing, so the layout settles before the person reaches Next
  $('#q-list').addEventListener('change', onAnswer);
  $('#q-list').addEventListener('input', e => { if (e.target.closest('.q--month')) onAnswer(e); });

  function buildList() {
    const s = getSub();
    const items = [ID, ...s.base];
    const notes = [];
    for (const q of s.qs) {
      const v = state.answers[q.id];
      if (q.type === 'month' || !v) continue;
      if (q.map && q.map[v]) items.push(...q.map[v]);
      const extra = q[v];
      if (Array.isArray(extra)) items.push(...extra);
      else if (typeof extra === 'string') notes.push(extra);
    }
    items.push(SUMMARY);
    return { items: [...new Set(items)], notes };
  }

  function renderResult() {
    const a = getArea(), s = getSub();
    $('#r-title').textContent = s.name;
    const rows = [['المجال', a.name], ['المسألة', s.name]];
    for (const q of s.qs) {
      const v = state.answers[q.id];
      if (!v) continue;
      let label;
      if (q.type === 'month') { const [y, mo] = v.split('-').map(Number); const d = new Date(Date.UTC(2000, mo - 1, 1, 12)); d.setUTCFullYear(y); label = monthFmt.format(d); }
      else label = (q.type === 'choice' ? q.opts : YN).find(o => o[0] === v)?.[1];
      rows.push([q.t.replace(/[؟?]$/, ''), label]);
    }
    $('#r-summary').innerHTML = rows.map(([k, v]) => `<div><dt>${esc(k)}:</dt><dd>${esc(v)}</dd></div>`).join('');
    const { items, notes } = buildList();
    $('#checklist').innerHTML = items.map((t, i) => {
      const m = t.match(/^(.*?)\s*\((.+)\)$/);
      const main = m ? m[1] : t, sub = m ? m[2] : '';
      return `<li><label class="check"><input type="checkbox" id="doc-${i}" data-item="${esc(t)}" ${state.checked.has(t) ? 'checked' : ''}><span class="check__t"><span class="check__main">${esc(main)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</span></label></li>`;
    }).join('');
    $('#r-notes').innerHTML = notes.map(n => `<p>${esc(n)}</p>`).join('');
    updateCount();
  }

  function counts() {
    const boxes = $$('#checklist input');
    return { done: boxes.filter(b => b.checked).length, total: boxes.length };
  }
  function updateCount() {
    const { done, total } = counts();
    $('#r-count').textContent = done === total && total ? `جهّزت الورق كله، ${NUM.format(total)} من ${NUM.format(total)}` : `جهّزت ${NUM.format(done)} من ${NUM.format(total)}`;
    $('#r-bar').style.transform = `scaleX(${total ? done / total : 0})`;
  }
  $('#checklist').addEventListener('change', e => {
    const t = e.target.dataset.item;
    if (t) { if (e.target.checked) state.checked.add(t); else state.checked.delete(t); }
    updateCount();
  });

  function validate(step) {
    if (step === 1) {
      const err = $('#err-step1');
      if (!state.area) { err.textContent = 'اختار نوع المسألة الأول.'; $('input[name="area"]').focus(); return false; }
      if (!state.sub) { err.textContent = 'اختار المسألة بالتحديد عشان نعرف نسألك الأسئلة المناسبة.'; $('input[name="sub"]', subGrid).focus(); return false; }
      return true;
    }
    if (step === 2) {
      let first = null;
      for (const q of getSub().qs) {
        if (q.optional) continue;
        const box = $(`.q[data-q="${q.id}"]`);
        if (!state.answers[q.id]) {
          box.classList.add('q--invalid');
          $('.field-err', box).textContent = 'اختار إجابة للسؤال ده. لو مش متأكد، «مش أكيد» كمان اختيار.';
          if (q.type === 'choice' && !q.opts.some(o => o[0] === 'unsure')) $('.field-err', box).textContent = 'اختار إجابة للسؤال ده.';
          first = first || box;
        }
      }
      let firstEl = first ? $('input', first) : null;
      // optional month answers: empty is fine, anything else must be a real past month
      for (const q of getSub().qs) {
        if (q.type !== 'month') continue;
        const el = $(`#q-${q.id}`); if (!el) continue;
        const box = el.closest('.q'), err = $('.field-err', box);
        const raw = el.value.trim();
        if (!raw) { delete state.answers[q.id]; el.removeAttribute('aria-invalid'); err.textContent = ''; continue; }
        const r = parseMonth(raw);
        if (r.err) { err.textContent = r.err; el.setAttribute('aria-invalid', 'true'); box.classList.add('q--invalid'); firstEl = firstEl || el; delete state.answers[q.id]; }
        else { state.answers[q.id] = r.ym; el.removeAttribute('aria-invalid'); err.textContent = ''; box.classList.remove('q--invalid'); }
      }
      if (firstEl) { $('#err-step2').textContent = first ? 'في أسئلة لسه ماتجاوبتش.' : 'في تاريخ محتاج تصحيح.'; firstEl.focus(); return false; }
      $('#err-step2').textContent = '';
      return true;
    }
    return true;
  }

  function show(step, focus = true) {
    state.step = step;
    $$('.wiz-panel').forEach(p => {
      const on = Number(p.dataset.step) === step;
      p.hidden = !on;
      p.classList.remove('is-entering');
      if (on) { void p.offsetWidth; p.classList.add('is-entering'); }
    });
    $$('[data-step-ind]').forEach(li => {
      const n = Number(li.dataset.stepInd);
      if (n === step) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      li.classList.toggle('is-done', n < step);
    });
    btnBack.hidden = step === 1;
    btnNext.hidden = step === 3;
    navBar.classList.toggle('is-last', step === 3);
    btnNext.textContent = '';
    btnNext.insertAdjacentHTML('afterbegin', step === 2 ? 'اعرض قائمة الورق <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : 'التالي <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    const titles = { 1: 'نوع المسألة', 2: 'أسئلة قصيرة', 3: 'قائمة الورق' };
    live.textContent = `الخطوة ${NUM.format(step)} من 3: ${titles[step]}`;
    if (focus) {
      const t = $(`.wiz-panel[data-step="${step}"] .wiz-panel__t`);
      t && t.focus({ preventScroll: true });
      const top = $('#wizard').getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * .5) $('#wizard').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    }
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate(state.step)) return;
    if (state.step === 1) { renderQuestions(); show(2); }
    else if (state.step === 2) { renderResult(); show(3); }
  });
  btnBack.addEventListener('click', () => {
    if (state.step === 2) {
      for (const q of getSub().qs) if (q.type === 'month') {
        const el = $(`#q-${q.id}`); if (!el) continue;
        const r = el.value.trim() ? parseMonth(el.value) : {};
        if (r.ym) state.answers[q.id] = r.ym; else delete state.answers[q.id];
      }
      show(1);
    } else if (state.step === 3) {
      closeBook(false);
      renderQuestions();
      show(2);
    }
  });
  $('#restart').addEventListener('click', () => {
    state.area = null; state.sub = null; state.answers = {}; state.checked.clear();
    $$('input[name="area"]').forEach(r => r.checked = false);
    subSet.hidden = true; subGrid.innerHTML = '';
    closeBook(false);
    show(1);
  });

  // practice-area shortcuts
  $$('.toc__go').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    if (state.step !== 1) { closeBook(false); show(1, false); }
    setArea(a.dataset.area, false);
    $('#prepare').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
    const first = $('input[name="sub"]', subGrid);
    setTimeout(() => first && first.focus({ preventScroll: true }), reduced() ? 0 : 450);
    live.textContent = `اخترت ${getArea().name}. اختار المسألة بالتحديد.`;
  }));

  /* ---------- print ---------- */
  function buildPrint() {
    let root = $('#print-root');
    if (!root) { root = document.createElement('div'); root.id = 'print-root'; document.body.appendChild(root); }
    const clone = $('#print-area').cloneNode(true);
    const orig = $$('#print-area input');
    $$('input', clone).forEach((inp, i) => { if (orig[i].checked) inp.setAttribute('checked', ''); });
    clone.removeAttribute('id');
    $$('[id]', clone).forEach(el => el.removeAttribute('id'));
    $$('[tabindex]', clone).forEach(el => el.removeAttribute('tabindex'));
    root.replaceChildren(clone);
  }
  addEventListener('beforeprint', () => { if (state.step === 3) buildPrint(); });
  $('#print-btn').addEventListener('click', () => { buildPrint(); window.print(); });

  /* ---------- booking ---------- */
  const book = $('#book');
  const dayFmt = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
  // Sun to Thu over the next two weeks, counted from today in Cairo; rebuilt each time the form opens
  function fillDays() {
    const sel = $('#b-day'), prev = sel.value;
    const opts = ['<option value="">اختار يوم</option>'];
    const d = cairoToday();
    for (let i = 1; i <= 14; i++) {
      const x = new Date(d); x.setUTCDate(d.getUTCDate() + i);
      if (x.getUTCDay() <= 4) { const v = x.toISOString().slice(0, 10); opts.push(`<option value="${v}"${v === prev ? ' selected' : ''}>${dayFmt.format(x)}</option>`); }
    }
    sel.innerHTML = opts.join('');
  }
  fillDays();

  function openBook() {
    fillDays();
    book.hidden = false;
    $('#book-open').setAttribute('aria-expanded', 'true');
    const h = $('#book-t'); h.focus({ preventScroll: true });
    book.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
  }
  function closeBook(focusBack = true) {
    book.hidden = true;
    $('#book-open').setAttribute('aria-expanded', 'false');
    if (focusBack) $('#book-open').focus();
  }
  $('#book-open').setAttribute('aria-controls', 'book');
  $('#book-open').setAttribute('aria-expanded', 'false');
  $('#book-open').addEventListener('click', () => (book.hidden ? openBook() : closeBook(false)));
  $('#book-cancel').addEventListener('click', () => closeBook(true));

  function normPhone(v) {
    let p = toLatin(v).replace(/[\s\-().]/g, '');
    if (p.startsWith('+20')) p = '0' + p.slice(3);
    else if (p.startsWith('0020')) p = '0' + p.slice(4);
    else if (/^20\d{10}$/.test(p)) p = '0' + p.slice(2);
    return p;
  }
  function setErr(input, errEl, msg) {
    errEl.textContent = msg || '';
    if (input) { if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
    return !msg;
  }
  function checkField(name) {
    if (name === 'name') {
      const el = $('#b-name'), v = clean(el.value);
      return setErr(el, $('#b-name-err'), !v ? 'اكتب اسمك عشان نعرف نخاطبك بيه.' : v.length < 2 ? 'الاسم قصير أوي، اكتبه زي ما تحب نناديك.' : '');
    }
    if (name === 'phone') {
      const el = $('#b-phone'), raw = el.value.trim(), p = normPhone(raw);
      let msg = '';
      if (!raw) msg = 'اكتب رقم موبايلك عشان نأكد معاك الميعاد.';
      else if (/[^\d+\s\-().٠-٩۰-۹]/.test(raw)) msg = 'الرقم فيه حروف. اكتب أرقام بس، زي 01012345678.';
      else if (!/^01[0125]\d{8}$/.test(p)) msg = 'الرقم ده مش شكل رقم موبايل مصري. لازم يبدأ بـ 010 أو 011 أو 012 أو 015 ويكون 11 رقم.';
      return setErr(el, $('#b-phone-err'), msg);
    }
    if (name === 'day') {
      const el = $('#b-day');
      return setErr(el, $('#b-day-err'), el.value ? '' : 'اختار يوم من الأيام المتاحة.');
    }
    if (name === 'fmt') {
      const ok = !!$('input[name="fmt"]:checked');
      $('.field--radios .seg').style.boxShadow = ok ? '' : '0 0 0 2px var(--err)';
      return setErr(null, $('#b-fmt-err'), ok ? '' : 'اختار الاستشارة تكون في المكتب ولا بالفيديو.');
    }
    if (name === 'consent') {
      const el = $('#b-consent');
      return setErr(el, $('#b-consent-err'), el.checked ? '' : 'محتاجين موافقتك على استخدام بياناتك للتواصل بس، عشان نقدر نرد عليك.');
    }
  }
  $('#b-name').addEventListener('blur', () => $('#b-name').value && checkField('name'));
  $('#b-phone').addEventListener('blur', () => $('#b-phone').value && checkField('phone'));
  $('#b-name').addEventListener('input', () => $('#b-name').hasAttribute('aria-invalid') && checkField('name'));
  $('#b-phone').addEventListener('input', () => $('#b-phone').hasAttribute('aria-invalid') && checkField('phone'));
  $('#b-day').addEventListener('change', () => checkField('day'));
  $$('input[name="fmt"]').forEach(r => r.addEventListener('change', () => checkField('fmt')));
  $('#b-consent').addEventListener('change', () => checkField('consent'));

  const dlg = $('#wa-dialog');
  let lastFocus = null;
  book.addEventListener('submit', e => {
    e.preventDefault();
    const order = ['name', 'phone', 'day', 'fmt', 'consent'];
    const results = order.map(n => [n, checkField(n)]);
    const bad = results.find(r => !r[1]);
    if (bad) {
      const map = { name: '#b-name', phone: '#b-phone', day: '#b-day', fmt: 'input[name="fmt"]', consent: '#b-consent' };
      $(map[bad[0]]).focus();
      return;
    }
    const a = getArea(), s = getSub(), { done, total } = counts();
    const daySel = $('#b-day'), dayText = daySel.options[daySel.selectedIndex].text;
    const fmt = $('input[name="fmt"]:checked').value === 'office' ? 'في المكتب' : 'مكالمة فيديو';
    const lines = [
      'السلام عليكم،',
      `أنا ${clean($('#b-name').value)}، ممكن أحجز استشارة أولى؟`,
      '',
      `المسألة: ${clean(a.name)}، ${clean(s.name)}`,
      `اليوم المناسب: ${clean(dayText)}`,
      `طريقة الاستشارة: ${fmt}`,
      `الورق: جهّزت ${NUM.format(done)} من ${NUM.format(total)} من القائمة`,
      `رقمي: ${clean(normPhone($('#b-phone').value))}`,
      '',
      'في انتظار تأكيد الميعاد، وشكرا.'
    ];
    $('#wa-msg').textContent = lines.join('\n');
    $('#wa-status').textContent = '';
    lastFocus = $('#book-submit');
    dlg.showModal();
    $('#wa-copy').focus();
  });

  function closeDlg() { dlg.close(); }
  dlg.addEventListener('close', () => { (lastFocus || $('#book-submit')).focus(); });
  $('#wa-close').addEventListener('click', closeDlg);
  $('#wa-x').addEventListener('click', closeDlg);
  dlg.addEventListener('click', e => { if (e.target === dlg) closeDlg(); });

  $('#wa-copy').addEventListener('click', async () => {
    const text = $('#wa-msg').textContent;
    const status = $('#wa-status');
    let ok = false;
    try { if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); ok = true; } } catch (_) { ok = false; }
    if (!ok) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      dlg.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      ta.remove();
      $('#wa-copy').focus();
    }
    status.textContent = ok ? 'اتنسخت الرسالة.' : 'مقدرناش ننسخ تلقائي. حدّد النص وانسخه بإيدك.';
  });

  show(1, false);
})();
