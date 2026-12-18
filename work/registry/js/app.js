(function () {
  "use strict";
  var R = window.REG, P = window.REG_PDF;
  // GitHub Pages cannot send frame-ancestors headers, so refuse to run inside someone else's frame.
  if (window.top !== window.self) {
    document.getElementById("main").textContent = "افتح هذه الصفحة مباشرة في المتصفح.";
    try { window.top.location = window.self.location.href; } catch (e) {}
    return;
  }
  var main = document.getElementById("main");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- tiny DOM builder (all user data goes in as text, never as HTML) ---------- */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.slice(0, 2) === "on") el.addEventListener(k.slice(2), v);
      else if (k === "html") el.innerHTML = v; // only ever used with constant markup written in this file
      else el.setAttribute(k, v === true ? "" : v);
    });
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
  }
  var ICONS = {
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    qr: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/>',
    file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
    edit: '<path d="M4 20l4-1 11-11-3-3L5 16l-1 4z"/><path d="M14 6l3 3"/>',
    ban: '<circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/>',
    undo: '<path d="M9 6l-4 4 4 4"/><path d="M5 10h9a5 5 0 0 1 0 10h-4"/>',
    upload: '<path d="M12 20V9M7 13.5l5-5 5 5M5 4h14"/>',
    phone: '<path d="M6 3h3l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M4 7l8 6 8-6"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    chat: '<path d="M4 18.5V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H8z"/>',
    shield: '<path d="M12 3l7 3v5.5c0 4.3-3 8-7 9.5-4-1.5-7-5.2-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>',
    book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v16H5.5A1.5 1.5 0 0 1 4 18.5zM20 5.5A1.5 1.5 0 0 0 18.5 4H13v16h5.5a1.5 1.5 0 0 0 1.5-1.5z"/>',
    chart: '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.2a3 3 0 0 1 0 5.6M17.5 19a5 5 0 0 0-2.3-4.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'
  };
  function icon(name) { var s = h("span", { class: "ic", "aria-hidden": "true" }); s.innerHTML = '<svg viewBox="0 0 24 24">' + ICONS[name] + "</svg>"; return s; }

  function toast(msg, bad) {
    var t = document.getElementById("toast");
    t.textContent = ""; t.className = "toast" + (bad ? " bad" : "");
    void t.offsetWidth; t.textContent = msg; t.classList.add("on");
    clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("on"); }, bad ? 9000 : 4500);
  }
  function savedMsg(r, ok) {
    if (r.error) { toast(r.error, true); return false; }
    if (r.saved === false) toast("حُفظ مؤقتًا، لكن المتصفح لا يسمح بالحفظ الدائم (وضع التصفح الخاص).", true);
    else toast(ok);
    return true;
  }

  var AR_DATE = new Intl.DateTimeFormat("ar-EG", { dateStyle: "long", numberingSystem: "latn" });
  function arDate(iso) { var p = iso.split("-"); return AR_DATE.format(new Date(+p[0], +p[1] - 1, +p[2])).replace(/[\u200f\u061c]/g, ""); }
  // Arabic number agreement: 1 / 2 / 3-10 / 11+
  // [one, two, 3-10, 11-99, base singular for 100, 101, 102...]
  var NOUNS = { cert: ["شهادة واحدة", "شهادتان", "شهادات", "شهادة", "شهادة"], row: ["صف واحد", "صفان", "صفوف", "صفًا", "صف"],
    min: ["دقيقة واحدة", "دقيقتين", "دقائق", "دقيقة", "دقيقة"], course: ["دورة واحدة", "دورتان", "دورات", "دورة", "دورة"], hour: ["ساعة واحدة", "ساعتان", "ساعات", "ساعة", "ساعة"] };
  function count(n, k) {
    var w = NOUNS[k], r = n % 100;
    if (n === 1) return w[0]; if (n === 2) return w[1];
    return n + " " + (r >= 3 && r <= 10 ? w[2] : r >= 11 ? w[3] : w[4]);
  }
  function ltr(text, cls) { return h("bdi", { dir: "ltr", class: cls || null, text: text }); }

  function statusBadge(c) {
    return c.status === "valid"
      ? h("span", { class: "badge ok" }, icon("check"), "سارية")
      : h("span", { class: "badge no" }, icon("ban"), "ملغاة");
  }

  /* ---------- dialog ---------- */
  var dlg = document.getElementById("dlg"), dlgBody = document.getElementById("dlgBody"), dlgFt = document.getElementById("dlgFt");
  var lastFocus = null;
  function openDialog(title, body, actions) {
    lastFocus = document.activeElement;
    document.getElementById("dlgTitle").textContent = title;
    dlgBody.textContent = ""; dlgFt.textContent = "";
    add(dlgBody, body); add(dlgFt, actions);
    dlg.showModal();
    var f = dlgBody.querySelector("input,textarea,select") || dlgFt.querySelector("button");
    if (f) f.focus();
  }
  function closeDialog() { if (dlg.open) dlg.close(); }
  dlg.addEventListener("close", function () { if (lastFocus && lastFocus.isConnected) lastFocus.focus(); });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) closeDialog(); });
  document.getElementById("dlgX").addEventListener("click", closeDialog);
  // Enter inside a dialog field runs the dialog's main action instead of closing it.
  document.getElementById("dlgForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var main = dlgFt.querySelector(".b1, .bdanger"); if (main) main.click();
  });

  /* ---------- form helpers ---------- */
  var fid = 0;
  function field(label, input, hint, req) {
    var id = input.id || ("f" + (++fid)); input.id = id;
    var hintEl = hint ? h("small", { class: "hint", id: id + "-h", text: hint }) : null;
    if (hintEl) input.setAttribute("aria-describedby", id + "-h");
    if (req) input.setAttribute("required", "");
    return h("div", { class: "field" }, h("label", { for: id }, label, req ? h("span", { class: "req", "aria-hidden": "true", text: " *" }) : null), input, hintEl);
  }
  function courseSelect(id, value, includeEmpty) {
    var s = h("select", { id: id });
    if (includeEmpty) s.appendChild(h("option", { value: "", text: "اختر الدورة" }));
    R.state.courses.forEach(function (c) { s.appendChild(h("option", { value: c.id, text: c.code + " | " + c.titleAr, selected: c.id === value })); });
    return s;
  }
  function trainerSelect(id, value) {
    var s = h("select", { id: id }, h("option", { value: "", text: "اختر المدرب" }));
    R.state.trainers.forEach(function (t) { s.appendChild(h("option", { value: t.id, text: t.nameAr, selected: t.id === value })); });
    return s;
  }
  function formError(form, msg) {
    var box = form.querySelector(".form-err");
    if (!box) { box = h("p", { class: "form-err", role: "alert" }); form.appendChild(box); }
    box.textContent = msg || ""; box.hidden = !msg;
  }

  /* ---------- views: public ---------- */
  function pageHead(kick, title, sub) {
    return h("div", { class: "phead" }, h("span", { class: "kick", text: kick }), h("h1", { tabindex: "-1", text: title }), sub ? h("p", { class: "lead", text: sub }) : null);
  }

  function verifyForm(prefill, compact) {
    var input = h("input", { type: "text", id: compact ? "qv" : "code", dir: "ltr", inputmode: "text", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", maxlength: "40", placeholder: "CONS-2026-TR01-0001-XXXX", value: prefill || "" });
    var form = h("form", { class: "vform" + (compact ? " compact" : ""), novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var code = R.normCode(input.value);
      if (!code) { formError(form, "اكتب كود الشهادة كما هو مكتوب عليها."); input.focus(); return; }
      fromSubmit = true;
      if (location.hash === "#/verify/" + encodeURIComponent(code)) route(); else location.hash = "#/verify/" + encodeURIComponent(code);
    } },
      field("كود الشهادة", input, compact ? null : "الكود مكتوب أسفل الشهادة. الحروف الكبيرة والصغيرة سواء."),
      h("button", { class: "btn b1", type: "submit" }, icon("search"), "تحقق"));
    return form;
  }

  function viewHome() {
    var S = R.state.settings;
    var hero = h("div", { class: "hero" },
      h("section", { class: "glass panel", "aria-labelledby": "hh" },
        h("span", { class: "kick", text: "سجل استشارات ودراسات متخصصة" }),
        h("h1", { id: "hh", tabindex: "-1", html: "شهادات تدريب موثّقة<br><em>تتحقق منها في ثوانٍ</em>" }),
        h("p", { class: "lead", text: "كل شهادة يصدرها السجل تحمل كودًا فريدًا ورمز QR. أي جهة عمل تستطيع التأكد من أنها سارية بإدخال الكود هنا أو بمسح الرمز بكاميرا الهاتف." }),
        h("div", { class: "row" }, h("a", { class: "btn b1", href: "#/verify" }, icon("shield"), "تحقق من شهادة"), h("a", { class: "btn b2", href: "#/about", text: "تعرّف على السجل" })),
        h("ul", { class: "facts" },
          h("li", { class: "fact glass2" }, h("span", { class: "dot" }, icon("qr")), h("div", null, h("b", { text: "رمز QR على كل شهادة" }), h("span", { text: "يفتح صفحة التحقق مباشرة" }))),
          h("li", { class: "fact glass2" }, h("span", { class: "dot" }, icon("shield")), h("div", null, h("b", { text: "الحالة تظهر فورًا" }), h("span", { text: "سارية أو ملغاة" }))),
          h("li", { class: "fact glass2" }, h("span", { class: "dot" }, icon("file")), h("div", null, h("b", { text: "شهادة PDF بالإنجليزية" }), h("span", { text: "جاهزة للطباعة" }))))),
      h("aside", { class: "glass side", "aria-labelledby": "qh" },
        h("h2", { id: "qh", class: "h3", text: "تحقق سريع" }),
        h("p", { class: "muted", text: "اكتب الكود المطبوع على الشهادة." }),
        verifyForm("", true),
        h("div", { class: "shows" }, h("p", { class: "small muted", text: "يظهر لك عند التحقق:" }),
          h("ul", null, ["حالة الشهادة: سارية أو ملغاة", "اسم المتدرب كما في الشهادة", "البرنامج والمدرب وعدد الساعات", "تاريخ الإصدار"].map(function (x) { return h("li", null, icon("check"), h("span", { text: x })); }))),
        demoCodes()));

    var steps = h("section", { class: "glass sec", "aria-labelledby": "sh" },
      h("span", { class: "kick", text: "طريقة التحقق" }), h("h2", { id: "sh", text: "ثلاث خطوات للتأكد من أي شهادة" }),
      h("ol", { class: "steps" },
        h("li", { class: "glass2" }, h("span", { class: "n", text: "01" }), h("h3", { text: "امسح الرمز أو اكتب الكود" }), h("p", { text: "رمز QR موجود أسفل الشهادة، والكود مكتوب بجانبه." })),
        h("li", { class: "glass2" }, h("span", { class: "n", text: "02" }), h("h3", { text: "تظهر حالة الشهادة" }), h("p", { text: "سارية أو ملغاة، مع تاريخ الإصدار." })),
        h("li", { class: "glass2" }, h("span", { class: "n", text: "03" }), h("h3", { text: "تطابق البيانات" }), h("p", { text: "اسم المتدرب والبرنامج والمدرب وعدد الساعات." }))));

    var courses = h("section", { class: "glass sec", "aria-labelledby": "ch" },
      h("div", { class: "hd" }, h("div", null, h("span", { class: "kick", text: "البرامج" }), h("h2", { id: "ch", text: "برامج التدريب الحالية" }))),
      h("ul", { class: "cgrid" }, R.state.courses.map(function (c) {
        var t = R.trainer(c.trainerId);
        return h("li", { class: "glass2 citem" },
          h("span", { class: "chip" }, ltr(c.code)),
          h("h3", { text: c.titleAr }), h("p", { class: "en" }, ltr(c.titleEn)),
          h("p", { class: "muted", text: (t ? t.nameAr + " · " : "") + count(c.hours, "hour") + " تدريب" }));
      })));

    return [hero, steps, courses];
  }

  function demoCodes() {
    var valid = R.state.certs.find(function (c) { return c.status === "valid" && R.isSeed(c.code); }) || R.state.certs.find(function (c) { return c.status === "valid"; });
    var rev = R.state.certs.find(function (c) { return c.status === "revoked"; });
    var list = [valid && { c: valid, label: "شهادة سارية" }, rev && { c: rev, label: "شهادة ملغاة" }].filter(Boolean);
    if (!list.length) return null;
    return h("div", { class: "democodes glass2" },
      h("p", { class: "small", text: "أكواد للتجربة في النموذج:" }),
      h("ul", null, list.map(function (x) {
        return h("li", null, h("a", { href: "#/verify/" + encodeURIComponent(x.c.code) }, ltr(x.c.code, "mono")), h("span", { class: "muted small", text: x.label }));
      })));
  }

  function viewAbout() {
    var S = R.state.settings;
    var paras = S.about.split(/\n\s*\n/).map(function (p) { return h("p", { text: p.trim() }); });
    return [
      h("section", { class: "glass panel narrow", "aria-labelledby": "ah" }, pageHead("من نحن", S.nameAr), h("div", { class: "prose" }, paras)),
      h("section", { class: "glass sec", "aria-labelledby": "th" },
        h("span", { class: "kick", text: "المدربون" }), h("h2", { id: "th", text: "فريق التدريب" }),
        h("ul", { class: "tgrid" }, R.state.trainers.map(function (t) {
          return h("li", { class: "glass2 titem" }, h("span", { class: "dot" }, icon("users")), h("div", null, h("h3", { text: t.nameAr }), h("p", { class: "muted", text: t.role || "" })));
        })))
    ];
  }

  function viewContact() {
    var S = R.state.settings;
    function row(ic, label, value, href) {
      if (!value) return null;
      var v = href ? h("a", { href: href, dir: "ltr", text: value }) : (ic === "phone" || ic === "chat" ? ltr(value) : h("span", { text: value }));
      return h("li", { class: "glass2 crow" }, h("span", { class: "dot" }, icon(ic)), h("div", null, h("span", { class: "small muted", text: label }), h("p", null, v)));
    }
    return [h("section", { class: "glass panel", "aria-labelledby": "coh" },
      pageHead("تواصل معنا", "تواصل مع السجل", "لأي استفسار عن البرامج أو عن شهادة صادرة من السجل."),
      h("ul", { class: "clist" },
        row("phone", "الهاتف", S.phone),
        row("chat", "واتساب", S.whatsapp),
        row("mail", "البريد الإلكتروني", S.email, S.email ? "mailto:" + S.email : null),
        row("pin", "العنوان", S.address),
        row("clock", "مواعيد العمل", S.hours)),
      h("p", { class: "note", text: "الأرقام في هذا النموذج وهمية، لذلك لا تعمل كروابط اتصال. في الموقع الفعلي تصبح أزرار اتصال وواتساب مباشرة." }))];
  }

  function viewVerify(code) {
    var head = pageHead("خدمة عامة", "التحقق من شهادة", "اكتب الكود المطبوع على الشهادة، أو امسح رمز QR بكاميرا الهاتف وستفتح هذه الصفحة بالنتيجة مباشرة.");
    var result = h("div", { class: "result", "aria-live": "polite" });
    var panel = h("section", { class: "glass panel narrow", "aria-labelledby": "vh" }, head, verifyForm(code || ""), result);
    if (code) {
      var wait = R.lockedFor();
      if (wait) {
        result.appendChild(h("div", { class: "rcard glass2 warn" }, h("h2", { id: "rh", tabindex: "-1", class: "h3", text: "محاولات كثيرة" }), h("p", { text: "حاول مرة أخرى بعد " + count(Math.ceil(wait / 60000), "min") + "." })));
      } else {
        var c = R.cert(code);
        if (!c) { if (fromSubmit) R.noteFail(); result.appendChild(notFound(code)); }
        else result.appendChild(certResult(c));
      }
    } else {
      add(panel, demoCodes());
    }
    return [panel];
  }
  function notFound(code) {
    return h("div", { class: "rcard glass2 no" },
      h("div", { class: "rhead" }, h("span", { class: "badge no" }, icon("x"), "غير موجودة"), ltr(R.normCode(code), "mono small")),
      h("h2", { id: "rh", tabindex: "-1", class: "h3", text: "لا توجد شهادة بهذا الكود" }),
      h("p", { text: "لا توجد شهادة بهذا الكود في السجل. راجع الكود حرفًا حرفًا كما هو مطبوع، وإن استمرت المشكلة تواصل مع السجل." }));
  }
  function certResult(c) {
    var sn = c.snap || {}, course = { titleAr: sn.titleAr, titleEn: sn.titleEn, hours: sn.hours }, t = { nameAr: sn.trainerAr };
    var ok = c.status === "valid";
    return h("article", { class: "rcard glass2 " + (ok ? "ok" : "no"), "aria-labelledby": "rh" },
      h("div", { class: "rhead" }, statusBadge(c), ltr(c.code, "mono small")),
      h("h2", { id: "rh", tabindex: "-1", class: "h3", text: ok ? "الشهادة سارية وصادرة من السجل" : "هذه الشهادة ملغاة ولم تعد سارية" }),
      ok ? null : h("p", { class: "muted", text: "تم إلغاؤها بتاريخ " + arDate(c.revokedAt) + "." }),
      h("dl", { class: "dl" },
        h("div", null, h("dt", { text: "اسم المتدرب" }), h("dd", null, ltr(c.nameEn), c.nameAr ? h("span", { class: "muted", text: " · " + c.nameAr }) : null)),
        h("div", null, h("dt", { text: "البرنامج" }), h("dd", null, h("span", { text: course.titleAr || "" }), h("br"), ltr(course.titleEn || "", "muted small"))),
        h("div", null, h("dt", { text: "المدرب" }), h("dd", { text: t.nameAr || "" })),
        h("div", null, h("dt", { text: "عدد الساعات" }), h("dd", { text: count(course.hours, "hour") })),
        h("div", null, h("dt", { text: "تاريخ الإصدار" }), h("dd", { text: arDate(c.issued) }))),
      h("p", { class: "note", text: "هذه الصفحة تعرض شهادة واحدة فقط بالكود الصحيح، ولا تسمح بتصفح باقي الشهادات." }));
  }

  /* ---------- views: admin ---------- */
  var TABS = [
    ["overview", "نظرة عامة", "chart"], ["certs", "الشهادات", "file"], ["issue", "إضافة متدربين", "plus"],
    ["courses", "الدورات", "book"], ["trainers", "المدربون", "users"], ["content", "محتوى الموقع", "edit"]
  ];
  function viewAdmin(tab) {
    if (!TABS.some(function (t) { return t[0] === tab; })) tab = "overview";
    var nav = h("nav", { class: "atabs glass", "aria-label": "أقسام لوحة التحكم" }, TABS.map(function (t) {
      return h("a", { href: "#/admin/" + t[0], "aria-current": t[0] === tab ? "page" : null }, icon(t[2]), h("span", { text: t[1] }));
    }));
    var body = ({ overview: aOverview, certs: aCerts, issue: aIssue, courses: aCourses, trainers: aTrainers, content: aContent })[tab]();
    var title = TABS.find(function (t) { return t[0] === tab; })[1];
    return [
      h("div", { class: "amode glass2", role: "note" }, icon("shield"),
        h("p", null, h("b", { text: "وضع تجريبي: " }), "أي زائر يستطيع تجربة اللوحة، والتعديلات تُحفظ في متصفحك فقط. في النسخة الفعلية تكون اللوحة خلف تسجيل دخول للأدمن، والبيانات على السيرفر في قاعدة MySQL.")),
      h("div", { class: "admin" }, nav,
        h("section", { class: "glass apanel", "aria-labelledby": "adh" }, h("div", { class: "ahead" }, h("span", { class: "kick", text: "لوحة التحكم" }), h("h1", { id: "adh", tabindex: "-1", text: title })), body))
    ];
  }

  function aOverview() {
    var st = R.state, valid = st.certs.filter(function (c) { return c.status === "valid"; }).length;
    var recent = st.certs.slice().sort(function (a, b) { return a.issued < b.issued ? 1 : -1; }).slice(0, 5);
    return [
      h("ul", { class: "stats" },
        h("li", { class: "glass2" }, h("b", { text: String(st.certs.length) }), h("span", { text: "شهادة في السجل" })),
        h("li", { class: "glass2" }, h("b", { text: String(valid) }), h("span", { text: "سارية" })),
        h("li", { class: "glass2" }, h("b", { text: String(st.certs.length - valid) }), h("span", { text: "ملغاة" })),
        h("li", { class: "glass2" }, h("b", { text: String(st.courses.length) }), h("span", { text: "دورة" }))),
      h("p", { class: "note", text: "الأعداد محسوبة من بيانات النموذج الحالية في متصفحك." }),
      h("h2", { class: "h3 mt", text: "آخر الشهادات" }), certTable(recent, "لا توجد شهادات بعد."),
      h("div", { class: "row mt" },
        h("a", { class: "btn b1", href: "#/admin/issue" }, icon("plus"), "إضافة متدربين"),
        h("button", { class: "btn b2", type: "button", onclick: function () {
          openDialog("إرجاع بيانات النموذج", h("p", { text: "سيتم حذف كل التعديلات التي أجريتها في هذا المتصفح، والعودة إلى بيانات النموذج الأصلية." }),
            [h("button", { class: "btn b2", type: "button", onclick: closeDialog, text: "إلغاء" }),
             h("button", { class: "btn bdanger", type: "button", text: "إرجاع البيانات", onclick: function () { R.reset(); closeDialog(); toast("استُعيدت بيانات النموذج الأصلية."); route(); } })]);
        } }, icon("undo"), "إرجاع بيانات النموذج"))
    ];
  }

  function certActions(c) {
    var wrap = h("div", { class: "acts" });
    wrap.appendChild(h("button", { class: "ibtn", type: "button", "aria-label": "تحميل PDF للشهادة " + c.code, title: "تحميل PDF", onclick: function () { P.download(c); } }, icon("download")));
    wrap.appendChild(h("button", { class: "ibtn", type: "button", "aria-label": "عرض رمز QR للشهادة " + c.code, title: "رمز QR", onclick: function () { showQR(c); } }, icon("qr")));
    wrap.appendChild(h("button", { class: "ibtn", type: "button", "aria-label": "تعديل الشهادة " + c.code, title: "تعديل", onclick: function () { editDialog(c); } }, icon("edit")));
    if (c.status === "valid") wrap.appendChild(h("button", { class: "ibtn danger", type: "button", "aria-label": "إلغاء الشهادة " + c.code, title: "إلغاء الشهادة", onclick: function () { revokeDialog(c); } }, icon("ban")));
    else wrap.appendChild(h("button", { class: "ibtn", type: "button", "aria-label": "إعادة تفعيل الشهادة " + c.code, title: "إعادة التفعيل", onclick: function () { var r = R.restore(c.code); if (savedMsg(r, "أصبحت الشهادة سارية مجددًا.")) rerender("إعادة تفعيل"); } }, icon("undo")));
    return wrap;
  }
  function certTable(list, emptyText) {
    if (!list.length) return h("p", { class: "empty glass2", text: emptyText || "لا توجد شهادات تطابق البحث." });
    return h("div", { class: "tscroll", role: "region", "aria-label": "جدول الشهادات", tabindex: "0" },
      h("table", { class: "tbl" },
        h("thead", null, h("tr", null, ["الكود", "المتدرب", "الدورة", "تاريخ الإصدار", "الحالة", "إجراءات"].map(function (x) { return h("th", { scope: "col", text: x }); }))),
        h("tbody", null, list.map(function (c) {
          var co = c.snap || {};
          return h("tr", null,
            h("td", null, h("a", { href: "#/verify/" + encodeURIComponent(c.code), class: "mono small" }, ltr(c.code))),
            h("td", null, ltr(c.nameEn), c.nameAr ? h("div", { class: "muted small", text: c.nameAr }) : null),
            h("td", null, ltr(co.code || ""), h("div", { class: "muted small", text: co.titleAr || "" })),
            h("td", { class: "nowrap", text: c.issued }),
            h("td", null, statusBadge(c), c.status === "revoked" && c.revokeReason ? h("div", { class: "muted small", text: "السبب: " + c.revokeReason }) : null),
            h("td", null, certActions(c)));
        }))));
  }

  var certFilter = { q: "", s: "all" };
  function aCerts() {
    var out = h("div");
    var q = h("input", { type: "search", id: "cq", value: certFilter.q, placeholder: "اسم أو كود", autocomplete: "off" });
    var s = h("select", { id: "cs" }, [["all", "كل الحالات"], ["valid", "سارية"], ["revoked", "ملغاة"]].map(function (o) { return h("option", { value: o[0], text: o[1], selected: certFilter.s === o[0] }); }));
    var countEl = h("p", { class: "small muted", "aria-live": "polite" });
    var holder = h("div");
    function draw() {
      certFilter.q = q.value; certFilter.s = s.value;
      var term = q.value.trim().toLowerCase(), codeTerm = R.normCode(q.value);
      var list = R.state.certs.filter(function (c) {
        if (s.value !== "all" && c.status !== s.value) return false;
        if (!term) return true;
        return c.nameEn.toLowerCase().indexOf(term) > -1 || (c.nameAr && c.nameAr.indexOf(q.value.trim()) > -1) || (codeTerm && c.code.indexOf(codeTerm) > -1);
      }).slice().reverse();
      holder.textContent = ""; holder.appendChild(certTable(list));
      countEl.textContent = "المعروض " + list.length + " من إجمالي " + count(R.state.certs.length, "cert");
    }
    q.addEventListener("input", draw); s.addEventListener("change", draw);
    out.appendChild(h("div", { class: "filters" }, field("بحث", q), field("الحالة", s)));
    out.appendChild(countEl); out.appendChild(holder);
    draw();
    return out;
  }

  function showQR(c) {
    var url = P.verifyUrl(c.code);
    var box = h("div", { class: "qrbox" }); box.innerHTML = P.qrSvg(url, "رمز QR لشهادة " + c.code.replace(/[^A-Z0-9-]/g, ""));
    openDialog("رمز QR للشهادة", [box, h("p", { class: "small muted", text: "الرمز يفتح صفحة التحقق لهذه الشهادة:" }), h("p", { class: "url" }, ltr(url, "mono small")),
      R.isSeed(c.code) ? null : h("p", { class: "note", text: "في النموذج، الشهادات التي تصدرها أنت محفوظة في متصفحك فقط، فمسح الرمز من موبايل آخر لن يجدها. في النسخة الفعلية تُحفظ على السيرفر وتعمل من أي جهاز." })],
      [h("button", { class: "btn b2", type: "button", onclick: closeDialog, text: "إغلاق" })]);
  }

  function editDialog(c) {
    var en = h("input", { type: "text", dir: "ltr", value: c.nameEn, autocomplete: "off", maxlength: "80" });
    var ar = h("input", { type: "text", dir: "auto", value: c.nameAr || "", autocomplete: "off", maxlength: "80" });
    var dt = h("input", { type: "date", value: c.issued, max: R.today(), dir: "ltr" });
    var form = document.getElementById("dlgForm");
    openDialog("تعديل الشهادة", [h("p", { class: "small muted" }, "الكود ثابت ولا يتغير: ", ltr(c.code, "mono")),
      field("الاسم بالإنجليزية", en, "يظهر على شهادة الـ PDF.", true), field("الاسم بالعربية", ar, "اختياري، يظهر في صفحة التحقق."), field("تاريخ الإصدار", dt, null, true),
      h("p", { class: "note", text: "لتغيير الدورة: ألغِ هذه الشهادة وأصدر شهادة جديدة، لأن كود الدورة جزء من كود الشهادة." })],
      [h("button", { class: "btn b2", type: "button", onclick: closeDialog, text: "إلغاء" }),
       h("button", { class: "btn b1", type: "button", text: "حفظ التعديل", onclick: function () {
         var r = R.editCert(c.code, { nameEn: en.value, nameAr: ar.value, issued: dt.value });
         if (r.error) { formError(dlgBody, r.error); return; }
         closeDialog(); savedMsg(r, "حُفظ التعديل."); rerender();
       } })]);
  }
  function revokeDialog(c) {
    var reason = h("input", { type: "text", maxlength: "200", autocomplete: "off" });
    openDialog("إلغاء الشهادة", [h("p", null, "بعد الإلغاء ستظهر الشهادة ", h("b", { text: "ملغاة" }), " لأي شخص يتحقق منها. تستطيع إعادة تفعيلها لاحقًا."),
      h("p", { class: "small" }, ltr(c.code, "mono"), " · ", ltr(c.nameEn)),
      field("سبب الإلغاء", reason, "اختياري، يظهر في لوحة التحكم فقط.")],
      [h("button", { class: "btn b2", type: "button", onclick: closeDialog, text: "تراجع" }),
       h("button", { class: "btn bdanger", type: "button", text: "إلغاء الشهادة", onclick: function () { var r = R.revoke(c.code, reason.value); closeDialog(); if (savedMsg(r, "أصبحت الشهادة ملغاة.")) rerender(); } })]);
  }

  function aIssue() {
    // single
    var en = h("input", { type: "text", dir: "ltr", autocomplete: "off", maxlength: "80", placeholder: "Mariam Adel Hassan" });
    var ar = h("input", { type: "text", dir: "auto", autocomplete: "off", maxlength: "80" });
    var co = courseSelect("sc", "", true);
    var dt = h("input", { type: "date", value: R.today(), max: R.today(), dir: "ltr" });
    var done = h("div", { "aria-live": "polite" });
    var single = h("form", { class: "glass2 box", novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var r = R.issueOne({ nameEn: en.value, nameAr: ar.value, courseId: co.value, issued: dt.value });
      if (r.error) { formError(single, r.error); return; }
      formError(single, "");
      savedMsg(r, "صدرت الشهادة.");
      done.textContent = "";
      done.appendChild(h("div", { class: "issued" }, h("p", null, "صدرت شهادة ", ltr(r.cert.nameEn), " بالكود ", ltr(r.cert.code, "mono")),
        h("div", { class: "row" }, h("button", { class: "btn b1 sm", type: "button", onclick: function () { P.download(r.cert); } }, icon("download"), "تحميل PDF"),
          h("button", { class: "btn b2 sm", type: "button", onclick: function () { showQR(r.cert); } }, icon("qr"), "رمز QR"))));
      en.value = ""; ar.value = ""; en.focus();
    } },
      h("h2", { class: "h3", text: "متدرب واحد" }),
      field("الاسم بالإنجليزية", en, "يظهر على الشهادة. حروف إنجليزية فقط.", true),
      field("الاسم بالعربية", ar, "اختياري، يظهر في صفحة التحقق فقط."),
      h("div", { class: "two" }, field("الدورة", co, null, true), field("تاريخ الإصدار", dt, null, true)),
      h("button", { class: "btn b1", type: "submit" }, icon("plus"), "إصدار الشهادة"), done);

    // bulk
    var file = h("input", { type: "file", id: "bf", class: "vh", accept: ".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "aria-describedby": "bf-h" });
    var fname = h("span", { class: "muted small", text: "لم يتم اختيار ملف" });
    file.addEventListener("change", function () { fname.textContent = file.files && file.files[0] ? file.files[0].name : "لم يتم اختيار ملف"; });
    var dco = courseSelect("bc", "", true);
    var bdt = h("input", { type: "date", value: R.today(), max: R.today(), dir: "ltr" });
    var preview = h("div", { "aria-live": "polite" });
    var bulk = h("div", { class: "glass2 box" },
      h("h2", { class: "h3", text: "ملف Excel أو CSV" }),
      h("p", { class: "small muted" }, "أول صف عناوين الأعمدة: ", ltr("name_en, name_ar, course_code, issue_date"), ". المطلوب عمود الاسم بالإنجليزية فقط، والباقي اختياري."),
      h("p", { class: "small dl-links" }, h("a", { href: "sample/trainees-sample.csv", download: "trainees-sample.csv" }, icon("download"), "نموذج CSV"), h("a", { href: "sample/trainees-sample.xlsx", download: "trainees-sample.xlsx" }, icon("download"), "نموذج Excel")),
      h("div", { class: "field" }, h("span", { class: "flabel", id: "bf-l", text: "الملف" }),
        h("div", { class: "picker" }, file, h("label", { for: "bf", class: "btn b2 sm" }, icon("upload"), "اختر ملفًا"), fname),
        h("small", { class: "hint", id: "bf-h", text: "CSV أو XLSX، بحد أقصى 2 ميغابايت و500 متدرب." })),
      h("div", { class: "two" }, field("الدورة الافتراضية", dco, "تُستخدم إذا خلا الملف من عمود course_code."), field("تاريخ الإصدار الافتراضي", bdt)),
      preview);
    function readFile() {
      preview.textContent = "";
      var f = file.files && file.files[0]; if (!f) return;
      if (f.size > 2 * 1024 * 1024) { preview.appendChild(h("p", { class: "form-err", role: "alert", text: "حجم الملف أكبر من 2 ميغابايت." })); return; }
      var isX = /\.xlsx$/i.test(f.name), isC = /\.csv$/i.test(f.name);
      if (!isX && !isC) { preview.appendChild(h("p", { class: "form-err", role: "alert", text: "يجب أن يكون الملف بصيغة CSV أو XLSX." })); return; }
      if (isX) {
        // Check the sizes declared inside the .xlsx (a zip) before unpacking it, so a "zip bomb"
        // cannot freeze the page. 20 MB of sheet XML is far more than 500 trainees need.
        f.arrayBuffer().then(function (buf) {
          var total = zipDeclaredSize(buf);
          if (total < 0) { preview.appendChild(h("p", { class: "form-err", role: "alert", text: "الملف ليس ملف Excel سليمًا." })); return; }
          if (total > 20 * 1024 * 1024) { preview.appendChild(h("p", { class: "form-err", role: "alert", text: "محتوى الملف أكبر من المسموح. قسّمه إلى ملفات أصغر." })); return; }
          parse();
        });
        return;
      }
      parse();
      function parse() {
      var timer;
      var p = isX ? Promise.race([
          new Promise(function (_, no) { timer = setTimeout(function () { no(new Error("timeout")); }, 15000); }),
          window.readXlsxFile(f)
        ]).then(function (res) {
        clearTimeout(timer);
        // read-excel-file v9 returns [{ sheet, data }]; older versions return the rows directly.
        var rows = res && res[0] && res[0].data ? res[0].data : res;
        return rows.map(function (r) { return r.map(function (v) { return v == null ? "" : v; }); }); })
                  : f.text().then(R.parseCSV);
      p.then(function (table) { showPreview(R.mapRows(table, dco.value, bdt.value)); })
       .catch(function () { preview.appendChild(h("p", { class: "form-err", role: "alert", text: "تعذّرت قراءة الملف. تأكد أنه ملف Excel أو CSV سليم." })); });
      }
    }
    function showPreview(res) {
      preview.textContent = "";
      if (res.error) { preview.appendChild(h("p", { class: "form-err", role: "alert", text: res.error })); return; }
      var good = res.rows.filter(function (r) { return !r.error; }), bad = res.rows.length - good.length;
      preview.appendChild(h("p", { class: "small" }, (good.length ? "جاهز للإصدار: " + count(good.length, "row") : "لا توجد صفوف جاهزة للإصدار"), bad ? h("span", { class: "errtxt", text: (good.length ? "، و" : "، ") + "بها أخطاء ولن تصدر: " + count(bad, "row") }) : null, "."));
      preview.appendChild(h("div", { class: "tscroll", role: "region", "aria-label": "معاينة الملف", tabindex: "0" }, h("table", { class: "tbl" },
        h("thead", null, h("tr", null, ["صف", "الاسم", "الدورة", "التاريخ", "ملاحظة"].map(function (x) { return h("th", { scope: "col", text: x }); }))),
        h("tbody", null, res.rows.slice(0, 200).map(function (r) {
          return h("tr", { class: r.error ? "rowbad" : null }, h("td", { text: String(r.line) }), h("td", null, ltr(r.nameEn || "-"), r.nameAr ? h("div", { class: "muted small", text: r.nameAr }) : null),
            h("td", null, ltr(r.courseLabel || "-")), h("td", { class: "nowrap" }, ltr(r.issued || "-")),
            h("td", { class: "small" }, r.error ? h("span", { class: "errtxt", text: r.error }) : (r.dup ? h("span", { class: "warntxt", text: "قد تكون مكررة" }) : h("span", { class: "muted", text: "جاهز" }))));
        })))));
      if (res.rows.length > 200) preview.appendChild(h("p", { class: "small muted", text: "معروض أول 200 صف فقط من الملف." }));
      if (good.length) preview.appendChild(h("button", { class: "btn b1 mt", type: "button", onclick: function (e) {
        if (e.currentTarget.disabled) return;
        e.currentTarget.disabled = true; // a double click must not issue everything twice
        var r = R.issueMany(good);
        savedMsg(r, "صدرت " + count(r.certs.length, "cert") + ".");
        file.value = ""; location.hash = "#/admin/certs";
      } }, icon("upload"), "إصدار " + (good.length > 2 ? count(good.length, "cert") : good.length === 1 ? "الشهادة" : "الشهادتين")));
    }
    file.addEventListener("change", readFile); dco.addEventListener("change", readFile); bdt.addEventListener("change", readFile);
    return h("div", { class: "split" }, single, bulk);
  }

  function confirmDelete(title, text, act, ok) {
    openDialog(title, h("p", { text: text }),
      [h("button", { class: "btn b2", type: "button", onclick: closeDialog, text: "تراجع" }),
       h("button", { class: "btn bdanger", type: "button", text: "حذف", onclick: function () { var r = act(); closeDialog(); if (savedMsg(r, ok)) rerender(); } })]);
  }
  /* Sum of uncompressed sizes in a zip's central directory; -1 if it is not a readable zip. */
  function zipDeclaredSize(buf) {
    var v = new DataView(buf), n = buf.byteLength, eocd = -1;
    for (var i = n - 22; i >= Math.max(0, n - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return -1;
    var entries = v.getUint16(eocd + 10, true), off = v.getUint32(eocd + 16, true), total = 0;
    if (entries > 2000) return Infinity;
    for (var e = 0; e < entries; e++) {
      if (off + 46 > n || v.getUint32(off, true) !== 0x02014b50) return -1;
      total += v.getUint32(off + 24, true);
      off += 46 + v.getUint16(off + 28, true) + v.getUint16(off + 30, true) + v.getUint16(off + 32, true);
    }
    return total;
  }
  function aCourses() {
    var list = h("ul", { class: "mlist" }, R.state.courses.map(function (c) {
      var t = R.trainer(c.trainerId), used = R.state.certs.filter(function (x) { return x.courseId === c.id; }).length;
      return h("li", { class: "glass2 mitem" },
        h("div", null, h("span", { class: "chip" }, ltr(c.code)), h("h3", { text: c.titleAr }), h("p", { class: "small" }, ltr(c.titleEn, "muted")),
          h("p", { class: "small muted", text: (t ? t.nameAr : "بدون مدرب") + " · " + count(c.hours, "hour") + " · " + (used ? count(used, "cert") : "بدون شهادات") })),
        h("div", { class: "acts" },
          h("button", { class: "ibtn", type: "button", "aria-label": "تعديل الدورة " + c.code, title: "تعديل", onclick: function () { courseDialog(c); } }, icon("edit")),
          h("button", { class: "ibtn danger", type: "button", "aria-label": "حذف الدورة " + c.code, title: "حذف", onclick: function () { confirmDelete("حذف الدورة", "سيتم حذف الدورة " + c.code + " نهائيًا.", function () { return R.deleteCourse(c.id); }, "حُذفت الدورة."); } }, icon("trash"))));
    }));
    return [h("button", { class: "btn b1", type: "button", onclick: function () { courseDialog(null); } }, icon("plus"), "دورة جديدة"), list];
  }
  function courseDialog(c) {
    c = c || {};
    var code = h("input", { type: "text", dir: "ltr", value: c.code || "", maxlength: "4", placeholder: "TR05", autocomplete: "off" });
    var en = h("input", { type: "text", dir: "ltr", value: c.titleEn || "", maxlength: "90", autocomplete: "off" });
    var ar = h("input", { type: "text", dir: "auto", value: c.titleAr || "", maxlength: "90", autocomplete: "off" });
    var hrs = h("input", { type: "number", dir: "ltr", min: "1", max: "500", value: c.hours || "", inputmode: "numeric" });
    var tr = trainerSelect("ct", c.trainerId);
    openDialog(c.id ? "تعديل الدورة" : "دورة جديدة", [
      h("div", { class: "two" }, field("كود الدورة", code, "حرفان ثم رقمان، ويدخل في كود الشهادة.", true), field("عدد الساعات", hrs, null, true)),
      field("اسم الدورة بالإنجليزية", en, "يظهر على الشهادة.", true), field("اسم الدورة بالعربية", ar, null, true), field("المدرب", tr, null, true)],
      [h("button", { class: "btn b2", type: "button", onclick: closeDialog, text: "إلغاء" }),
       h("button", { class: "btn b1", type: "button", text: "حفظ", onclick: function () {
         var r = R.saveCourse({ id: c.id, code: code.value, titleEn: en.value, titleAr: ar.value, hours: hrs.value, trainerId: tr.value });
         if (r.error) { formError(dlgBody, r.error); return; }
         closeDialog(); savedMsg(r, "حُفظت الدورة."); rerender();
       } })]);
  }

  function aTrainers() {
    var list = h("ul", { class: "mlist" }, R.state.trainers.map(function (t) {
      var n = R.state.courses.filter(function (c) { return c.trainerId === t.id; }).length;
      return h("li", { class: "glass2 mitem" },
        h("div", null, h("h3", { text: t.nameAr }), h("p", { class: "small" }, ltr(t.nameEn, "muted")), h("p", { class: "small muted", text: (t.role ? t.role + " · " : "") + (n ? count(n, "course") : "بدون دورات") })),
        h("div", { class: "acts" },
          h("button", { class: "ibtn", type: "button", "aria-label": "تعديل المدرب " + t.nameAr, title: "تعديل", onclick: function () { trainerDialog(t); } }, icon("edit")),
          h("button", { class: "ibtn danger", type: "button", "aria-label": "حذف المدرب " + t.nameAr, title: "حذف", onclick: function () { confirmDelete("حذف المدرب", "سيتم حذف " + t.nameAr + " من قائمة المدربين نهائيًا.", function () { return R.deleteTrainer(t.id); }, "حُذف المدرب."); } }, icon("trash"))));
    }));
    return [h("button", { class: "btn b1", type: "button", onclick: function () { trainerDialog(null); } }, icon("plus"), "مدرب جديد"), list];
  }
  function trainerDialog(t) {
    t = t || {};
    var ar = h("input", { type: "text", dir: "auto", value: t.nameAr || "", maxlength: "70", autocomplete: "off" });
    var en = h("input", { type: "text", dir: "ltr", value: t.nameEn || "", maxlength: "70", autocomplete: "off" });
    var role = h("input", { type: "text", dir: "auto", value: t.role || "", maxlength: "80", autocomplete: "off" });
    openDialog(t.id ? "تعديل المدرب" : "مدرب جديد", [field("الاسم بالعربية", ar, null, true), field("الاسم بالإنجليزية", en, "يظهر على الشهادة.", true), field("التخصص", role)],
      [h("button", { class: "btn b2", type: "button", onclick: closeDialog, text: "إلغاء" }),
       h("button", { class: "btn b1", type: "button", text: "حفظ", onclick: function () {
         var r = R.saveTrainer({ id: t.id, nameAr: ar.value, nameEn: en.value, role: role.value });
         if (r.error) { formError(dlgBody, r.error); return; }
         closeDialog(); savedMsg(r, "حُفظ المدرب."); rerender();
       } })]);
  }

  function aContent() {
    var S = R.state.settings;
    var about = h("textarea", { rows: "9", dir: "auto", maxlength: "3000" }); about.value = S.about;
    var phone = h("input", { type: "tel", dir: "ltr", value: S.phone, maxlength: "20" });
    var wa = h("input", { type: "tel", dir: "ltr", value: S.whatsapp, maxlength: "20" });
    var email = h("input", { type: "email", dir: "ltr", value: S.email, maxlength: "100" });
    var addr = h("input", { type: "text", dir: "auto", value: S.address, maxlength: "160" });
    var hours = h("input", { type: "text", dir: "auto", value: S.hours, maxlength: "120" });
    var form = h("form", { class: "cform", novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var r = R.saveSettings({ about: about.value, phone: phone.value, whatsapp: wa.value, email: email.value, address: addr.value, hours: hours.value });
      if (r.error) { formError(form, r.error); return; }
      formError(form, ""); savedMsg(r, "حُفظ المحتوى، وظهر في صفحتي «من نحن» و«تواصل معنا».");
    } },
      field("نص «من نحن»", about, "اترك سطرًا فارغًا بين الفقرات لبدء فقرة جديدة.", true),
      h("h2", { class: "h3 mt", text: "بيانات التواصل" }),
      h("div", { class: "two" }, field("الهاتف", phone), field("واتساب", wa)),
      h("div", { class: "two" }, field("البريد الإلكتروني", email), field("العنوان", addr)),
      field("مواعيد العمل", hours),
      h("div", { class: "row" }, h("button", { class: "btn b1", type: "submit", text: "حفظ المحتوى" }), h("a", { class: "btn b2", href: "#/about", text: "عرض صفحة «من نحن»" })));
    return form;
  }

  function viewMissing() {
    return [h("section", { class: "glass panel narrow" }, pageHead("الصفحة غير موجودة", "هذه الصفحة غير موجودة"), h("a", { class: "btn b1", href: "#/", text: "الرئيسية" }))];
  }

  /* ---------- router ---------- */
  var TITLES = { home: "الرئيسية", about: "من نحن", contact: "تواصل معنا", verify: "التحقق من شهادة", admin: "لوحة التحكم" };
  var first = true, fromSubmit = false;
  function route(opts) {
    opts = opts && opts.keep ? opts : {};
    var hash = location.hash.replace(/^#\/?/, "");
    var parts = hash.split("/"), name = parts[0] || "home", arg = "";
    var view;
    try {
      arg = parts[1] ? decodeURIComponent(parts[1]) : "";
      view = name === "home" ? viewHome() : name === "about" ? viewAbout() : name === "contact" ? viewContact()
        : name === "verify" ? viewVerify(arg) : name === "admin" ? viewAdmin(arg) : viewMissing();
    } catch (e) { view = viewMissing(); }
    main.textContent = ""; add(main, view);
    document.querySelectorAll("[data-nav]").forEach(function (a) {
      if (a.dataset.nav === name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = (TITLES[name] || "صفحة غير موجودة") + " | " + R.state.settings.nameAr + " (نموذج تجريبي)";
    closeMenu();
    if (opts.keep) {
      // stay where the user was: put focus back on the same control, or on the panel title
      var btns = [].slice.call(main.querySelectorAll("button[aria-label]")), tail = opts.focus ? opts.focus.split(" ").pop() : "";
      var back = opts.focus && (btns.find(function (b) { return b.getAttribute("aria-label").indexOf(opts.focus) === 0; }) ||
        btns.find(function (b) { return tail.length > 6 && b.getAttribute("aria-label").slice(-tail.length) === tail; }));
      (back || main.querySelector("h1")).focus({ preventScroll: true });
      window.scrollTo(0, opts.y);
    } else if (!first || (name === "verify" && arg)) {
      if (!first) window.scrollTo({ top: 0, behavior: "auto" });
      var target = (name === "verify" && arg && main.querySelector("#rh")) || main.querySelector("h1");
      if (target) target.focus({ preventScroll: first });
    }
    first = false; fromSubmit = false;
  }
  function rerender(focusLabel) {
    var a = document.activeElement, lbl = focusLabel || (a && a !== document.body && a.getAttribute && a.getAttribute("aria-label")) || (lastFocus && lastFocus.getAttribute && lastFocus.getAttribute("aria-label"));
    route({ keep: true, y: window.scrollY, focus: lbl });
  }
  window.addEventListener("hashchange", route);

  /* mobile menu */
  var menuBtn = document.getElementById("menuBtn"), mnav = document.getElementById("mnav");
  function closeMenu() { mnav.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); }
  menuBtn.addEventListener("click", function () { var open = mnav.hidden; mnav.hidden = !open; menuBtn.setAttribute("aria-expanded", String(open)); if (open) mnav.querySelector("a").focus(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !mnav.hidden) { closeMenu(); menuBtn.focus(); } });

  route();
})();
