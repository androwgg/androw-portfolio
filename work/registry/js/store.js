/* Data layer for the demo. In the real (Laravel + MySQL) version this lives on the server;
   here it is kept in the visitor's own browser (localStorage). */
(function () {
  "use strict";
  var KEY = "rakeeza-registry-demo-v1";
  var CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // no 0/O, 1/I/L
  var listeners = [];

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function uid(p) {
    var a = new Uint32Array(2); crypto.getRandomValues(a);
    return p + a[0].toString(36) + a[1].toString(36);
  }

  function valid(s) {
    return s && s.v === 1 && s.settings && Array.isArray(s.trainers) && Array.isArray(s.courses) && Array.isArray(s.certs) &&
      s.certs.every(function (c) { return c && typeof c.code === "string" && typeof c.nameEn === "string" && typeof c.issued === "string"; });
  }

  var state, persistent = true;
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) { persistent = false; }
    if (raw) {
      try { var s = JSON.parse(raw); if (valid(s)) { state = s; migrate(); return; } } catch (e) { /* fall through to seed */ }
    }
    state = clone(window.REG_SEED);
    migrate();
    state.certs.forEach(function (c) { c.history = [{ at: c.issued, act: "issued" }]; if (c.status === "revoked") c.history.push({ at: c.revokedAt, act: "revoked" }); });
  }
  function migrate() {
    // Each certificate keeps a copy of its course and trainer as they were when it was issued,
    // so renaming a course later never changes certificates already in people's hands.
    state.certs.forEach(function (c) { if (!c.snap) c.snap = snapshot(c.courseId); });
  }
  function snapshot(courseId) {
    var co = course(courseId) || {}, t = trainer(co.trainerId) || {};
    return { code: co.code || "", titleEn: co.titleEn || "", titleAr: co.titleAr || "", hours: co.hours || 0, trainerEn: t.nameEn || "", trainerAr: t.nameAr || "" };
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (e) { persistent = false; return false; }
  }
  function changed() { var ok = save(); listeners.forEach(function (f) { f(); }); return ok; }

  /* ---------- text helpers ---------- */
  var AR_DIGITS = "٠١٢٣٤٥٦٧٨٩", FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
  function latinDigits(s) {
    return String(s).replace(/[٠-٩]/g, function (d) { return AR_DIGITS.indexOf(d); })
                    .replace(/[۰-۹]/g, function (d) { return FA_DIGITS.indexOf(d); });
  }
  function normCode(s) {
    return latinDigits(s || "").toUpperCase()
      .replace(/[\u2010-\u2015\u2212_\u0640]/g, "-")
      .replace(/[^A-Z0-9-]/g, "")
      .replace(/-+/g, "-").replace(/^-|-$/g, "")
      .slice(0, 40);
  }
  var BIDI = /[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
  function cleanSpaces(s) { return String(s == null ? "" : s).replace(BIDI, "").replace(/\s+/g, " ").trim(); }

  // English names go on the PDF, which uses standard Latin fonts.
  var EN_NAME = /^[A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF][A-Za-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u00FF .'\-]{1,78}$/;
  var AR_TEXT = /^[\u0600-\u06FF\u0750-\u077F\s.'\-]{2,80}$/;
  function checkNameEn(s) {
    s = cleanSpaces(s);
    if (!s) return "الاسم بالإنجليزية مطلوب.";
    if (!EN_NAME.test(s)) return "اكتب الاسم بالحروف الإنجليزية فقط (من 2 إلى 80 حرفًا).";
    return "";
  }
  function checkNameAr(s) {
    s = cleanSpaces(s);
    if (!s) return "";
    if (!AR_TEXT.test(s)) return "الاسم العربي يُكتب بالحروف العربية فقط.";
    return "";
  }
  function checkDate(s) {
    if (/^\?/.test(s || "")) return "التاريخ غير واضح (يوم أم شهر؟). اكتبه بالصيغة YYYY-MM-DD.";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s || "")) return "اكتب التاريخ بالصيغة YYYY-MM-DD.";
    var y = +s.slice(0, 4), m = +s.slice(5, 7), dd = +s.slice(8, 10);
    var d = new Date(Date.UTC(y, m - 1, dd));
    if (d.getUTCFullYear() !== y || d.getUTCMonth() !== m - 1 || d.getUTCDate() !== dd) return "التاريخ غير صحيح.";
    if (y < 2000) return "التاريخ غير صحيح.";
    if (s > today()) return "تاريخ الإصدار لا يمكن أن يكون في المستقبل.";
    return "";
  }

  /* ---------- lookups ---------- */
  function course(id) { return state.courses.find(function (c) { return c.id === id; }) || null; }
  function courseByCode(code) { code = (code || "").toUpperCase().trim(); return state.courses.find(function (c) { return c.code === code; }) || null; }
  function trainer(id) { return state.trainers.find(function (t) { return t.id === id; }) || null; }
  function cert(code) {
    var flat = normCode(code).replace(/-/g, ""); if (!flat) return null;
    return state.certs.find(function (c) { return c.code.replace(/-/g, "") === flat; }) || null;
  }

  /* ---------- certificate codes ----------
     Format: PREFIX-YEAR-COURSE-NNNN-XXXX
     The 4 random characters at the end stop anyone from guessing a neighbour's code
     by counting 0001, 0002, 0003... */
  function randomPart() {
    var a = new Uint32Array(4), out = ""; crypto.getRandomValues(a);
    for (var i = 0; i < 4; i++) out += CODE_ALPHABET[a[i] % CODE_ALPHABET.length];
    return out;
  }
  function nextCode(courseObj, issued) {
    var base = state.settings.codePrefix + "-" + issued.slice(0, 4) + "-" + courseObj.code + "-";
    var max = 0;
    state.certs.forEach(function (c) {
      if (c.code.indexOf(base) === 0) { var n = parseInt(c.code.slice(base.length, base.length + 4), 10); if (n > max) max = n; }
    });
    var code;
    do { code = base + String(max + 1).padStart(4, "0") + "-" + randomPart(); } while (cert(code));
    return code;
  }

  /* ---------- mutations ---------- */
  function issue(input) {
    var c = course(input.courseId);
    var err = checkNameEn(input.nameEn) || checkNameAr(input.nameAr) || (c ? "" : "اختر الدورة.") || checkDate(input.issued);
    if (err) return { error: err };
    var rec = {
      code: nextCode(c, input.issued),
      nameEn: cleanSpaces(input.nameEn), nameAr: cleanSpaces(input.nameAr),
      courseId: c.id, snap: snapshot(c.id), issued: input.issued, status: "valid",
      history: [{ at: today(), act: "issued" }]
    };
    state.certs.push(rec);
    return { cert: rec };
  }
  function issueOne(input) { var r = issue(input); if (r.cert) r.saved = changed(); return r; }
  function issueMany(rows) {
    var out = [];
    rows.forEach(function (r) { var x = issue(r); if (x.cert) out.push(x.cert); });
    var saved = changed();
    return { certs: out, saved: saved };
  }
  function editCert(code, patch) {
    var c = cert(code); if (!c) return { error: "الشهادة غير موجودة." };
    var err = checkNameEn(patch.nameEn) || checkNameAr(patch.nameAr) || checkDate(patch.issued);
    if (err) return { error: err };
    if (patch.issued.slice(0, 4) !== c.issued.slice(0, 4)) return { error: "سنة الإصدار جزء من كود الشهادة ولا يمكن تغييرها. ألغِ الشهادة وأصدر واحدة جديدة." };
    c.nameEn = cleanSpaces(patch.nameEn); c.nameAr = cleanSpaces(patch.nameAr); c.issued = patch.issued;
    c.history.push({ at: today(), act: "edited" });
    return { cert: c, saved: changed() };
  }
  function revoke(code, reason) {
    var c = cert(code); if (!c) return { error: "الشهادة غير موجودة." };
    c.status = "revoked"; c.revokedAt = today(); c.revokeReason = cleanSpaces(reason).slice(0, 200);
    c.history.push({ at: today(), act: "revoked" });
    return { cert: c, saved: changed() };
  }
  function restore(code) {
    var c = cert(code); if (!c) return { error: "الشهادة غير موجودة." };
    c.status = "valid"; delete c.revokedAt; delete c.revokeReason;
    c.history.push({ at: today(), act: "restored" });
    return { cert: c, saved: changed() };
  }

  function saveCourse(input) {
    var code = (input.code || "").toUpperCase().trim();
    if (!/^[A-Z]{2}\d{2}$/.test(code)) return { error: "كود الدورة حرفان ثم رقمان، مثل TR05." };
    var dup = state.courses.find(function (c) { return c.code === code && c.id !== input.id; });
    if (dup) return { error: "كود الدورة مستخدم بالفعل." };
    var titleEn = cleanSpaces(input.titleEn), titleAr = cleanSpaces(input.titleAr);
    if (!/^[A-Za-z0-9][A-Za-z0-9 &,.'()\-:]{2,90}$/.test(titleEn)) return { error: "اسم الدورة بالإنجليزية مطلوب، بحروف إنجليزية فقط." };
    if (titleAr.length < 3 || titleAr.length > 90) return { error: "اسم الدورة بالعربية مطلوب." };
    var hours = parseInt(latinDigits(input.hours), 10);
    if (!(hours >= 1 && hours <= 500)) return { error: "عدد الساعات من 1 إلى 500." };
    if (!trainer(input.trainerId)) return { error: "اختر المدرب." };
    if (input.id) {
      var c = course(input.id); if (!c) return { error: "الدورة غير موجودة." };
      var used = state.certs.some(function (x) { return x.courseId === c.id; });
      if (used && c.code !== code) return { error: "لا يمكن تغيير كود دورة صدرت لها شهادات، لأنه جزء من أكوادها." };
      Object.assign(c, { code: code, titleEn: titleEn, titleAr: titleAr, hours: hours, trainerId: input.trainerId });
    } else {
      state.courses.push({ id: uid("c"), code: code, titleEn: titleEn, titleAr: titleAr, hours: hours, trainerId: input.trainerId });
    }
    return { saved: changed() };
  }
  function deleteCourse(id) {
    if (state.certs.some(function (x) { return x.courseId === id; })) return { error: "لا يمكن حذف دورة صدرت لها شهادات." };
    state.courses = state.courses.filter(function (c) { return c.id !== id; });
    return { saved: changed() };
  }
  function saveTrainer(input) {
    var nameEn = cleanSpaces(input.nameEn), nameAr = cleanSpaces(input.nameAr), role = cleanSpaces(input.role);
    if (!/^[A-Za-z][A-Za-z .'\-]{1,70}$/.test(nameEn)) return { error: "اسم المدرب بالإنجليزية مطلوب، بحروف إنجليزية فقط." };
    if (nameAr.length < 2 || nameAr.length > 70) return { error: "اسم المدرب بالعربية مطلوب." };
    if (role.length > 80) return { error: "التخصص أطول من اللازم." };
    if (input.id) {
      var t = trainer(input.id); if (!t) return { error: "المدرب غير موجود." };
      Object.assign(t, { nameEn: nameEn, nameAr: nameAr, role: role });
    } else {
      state.trainers.push({ id: uid("t"), nameEn: nameEn, nameAr: nameAr, role: role });
    }
    return { saved: changed() };
  }
  function deleteTrainer(id) {
    if (state.courses.some(function (c) { return c.trainerId === id; })) return { error: "المدرب مرتبط بدورة. غيّر مدرب الدورة أولًا." };
    state.trainers = state.trainers.filter(function (t) { return t.id !== id; });
    return { saved: changed() };
  }
  function saveSettings(input) {
    var s = state.settings;
    var about = String(input.about || "").replace(/\r/g, "").replace(BIDI, "").trim();
    if (about.length < 20 || about.length > 3000) return { error: "نص «من نحن» من 20 إلى 3000 حرف." };
    var email = cleanSpaces(input.email);
    if (email && !/^[A-Za-z0-9._+\-]+@[A-Za-z0-9\-]+(\.[A-Za-z0-9\-]+)*\.[A-Za-z]{2,}$/.test(email)) return { error: "البريد الإلكتروني غير صحيح." };
    var phone = cleanSpaces(latinDigits(input.phone)), wa = cleanSpaces(latinDigits(input.whatsapp));
    if (phone && !/^\+?[0-9 ()\-]{6,20}$/.test(phone)) return { error: "رقم الهاتف غير صحيح." };
    if (wa && !/^\+?[0-9 ()\-]{6,20}$/.test(wa)) return { error: "رقم واتساب غير صحيح." };
    s.about = about; s.email = email; s.phone = phone; s.whatsapp = wa;
    s.address = cleanSpaces(input.address).slice(0, 160); s.hours = cleanSpaces(input.hours).slice(0, 120);
    return { saved: changed() };
  }
  function reset() { try { localStorage.removeItem(KEY); } catch (e) {} load(); listeners.forEach(function (f) { f(); }); }

  /* ---------- verify attempt limit ----------
     Cosmetic in a static demo (anyone can clear storage). The real version enforces it on the server. */
  var LIM_KEY = "rakeeza-verify-fails", LIMIT = 8, WINDOW = 10 * 60 * 1000;
  function fails() {
    var a = [];
    try { a = JSON.parse(sessionStorage.getItem(LIM_KEY) || "[]"); } catch (e) {}
    var now = Date.now();
    return (Array.isArray(a) ? a : []).filter(function (t) { return typeof t === "number" && now - t < WINDOW; });
  }
  function lockedFor() {
    var a = fails(); if (a.length < LIMIT) return 0;
    return Math.max(0, WINDOW - (Date.now() - a[a.length - LIMIT]));
  }
  function noteFail() { var a = fails(); a.push(Date.now()); try { sessionStorage.setItem(LIM_KEY, JSON.stringify(a.slice(-LIMIT * 2))); } catch (e) {} }

  /* ---------- CSV ---------- */
  function parseCSV(text) {
    text = String(text).replace(/^\uFEFF/, "");
    var delim = (text.split("\n")[0].split(";").length > text.split("\n")[0].split(",").length) ? ";" : ",";
    var rows = [], row = [], f = "", q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; }
        else f += ch;
      } else if (ch === '"') q = true;
      else if (ch === delim) { row.push(f); f = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(f); f = ""; rows.push(row); row = [];
      } else f += ch;
    }
    if (f !== "" || row.length) { row.push(f); rows.push(row); }
    return rows;
  }

  var HEADER_MAP = {
    nameEn: ["name_en", "english name", "name (english)", "name", "الاسم بالإنجليزية", "الاسم بالانجليزية", "الاسم الإنجليزي"],
    nameAr: ["name_ar", "arabic name", "name (arabic)", "الاسم بالعربية", "الاسم العربي"],
    course: ["course_code", "course", "كود الدورة", "الدورة"],
    issued: ["issue_date", "date", "issued", "تاريخ الإصدار", "التاريخ"]
  };
  function dateCell(v) {
    if (v instanceof Date && !isNaN(v)) return v.getUTCFullYear() + "-" + String(v.getUTCMonth() + 1).padStart(2, "0") + "-" + String(v.getUTCDate()).padStart(2, "0");
    var s = latinDigits(cleanSpaces(v)).replace(/\//g, "-");
    var m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/); // DD-MM-YYYY
    // 03/04/2026 could be 3 April or March 4: refuse to guess.
    if (m && +m[1] <= 12 && +m[2] <= 12 && m[1] !== m[2]) return "?" + s;
    if (m) return m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0");
    m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return m[1] + "-" + m[2].padStart(2, "0") + "-" + m[3].padStart(2, "0");
    return s;
  }
  /* rows: array of arrays, first row = headers. Returns {rows:[{line,nameEn,nameAr,courseId,courseLabel,issued,error,dup}], error} */
  function mapRows(table, defaultCourseId, defaultDate) {
    if (!table.length) return { error: "الملف فارغ." };
    var head = table[0].map(function (h) { return cleanSpaces(h).toLowerCase(); });
    var idx = {};
    Object.keys(HEADER_MAP).forEach(function (k) {
      idx[k] = head.findIndex(function (h) { return HEADER_MAP[k].indexOf(h) > -1; });
    });
    if (idx.nameEn < 0) return { error: "لم نجد عمود الاسم بالإنجليزية. أول صف لازم يكون عناوين الأعمدة، مثل name_en." };
    var body = table.slice(1).map(function (r, i) { return { r: r, line: i + 2 }; })
      .filter(function (x) { return x.r.some(function (c) { return cleanSpaces(c) !== ""; }); });
    if (body.length > 500) return { error: "الحد الأقصى 500 متدرب في الملف الواحد." };
    var seen = {};
    var rows = body.map(function (x) {
      var r = x.r;
      var g = function (k) { return idx[k] > -1 ? r[idx[k]] : ""; };
      var nameEn = cleanSpaces(g("nameEn")), nameAr = cleanSpaces(g("nameAr"));
      var c = idx.course > -1 && cleanSpaces(g("course")) ? courseByCode(cleanSpaces(g("course"))) : course(defaultCourseId);
      var issued = idx.issued > -1 && cleanSpaces(g("issued")) ? dateCell(g("issued")) : defaultDate;
      var error = checkNameEn(nameEn) || checkNameAr(nameAr) ||
        (c ? "" : (idx.course > -1 && cleanSpaces(g("course")) ? "كود الدورة غير موجود: " + cleanSpaces(g("course")).slice(0, 12) : "اختر دورة افتراضية.")) ||
        checkDate(issued);
      var key = (nameEn.toLowerCase() + "|" + (c ? c.id : ""));
      var dup = !error && (seen[key] || state.certs.some(function (x) { return x.nameEn.toLowerCase() === nameEn.toLowerCase() && c && x.courseId === c.id && x.status === "valid"; }));
      seen[key] = true;
      return { line: x.line, nameEn: nameEn, nameAr: nameAr, courseId: c ? c.id : "", courseLabel: c ? c.code : "", issued: issued, error: error, dup: !!dup };
    });
    return { rows: rows };
  }

  load();
  window.REG = {
    get state() { return state; }, get persistent() { return persistent; },
    on: function (f) { listeners.push(f); },
    today: today, normCode: normCode, latinDigits: latinDigits,
    course: course, trainer: trainer, cert: cert,
    issueOne: issueOne, issueMany: issueMany, editCert: editCert, revoke: revoke, restore: restore,
    saveCourse: saveCourse, deleteCourse: deleteCourse, saveTrainer: saveTrainer, deleteTrainer: deleteTrainer,
    saveSettings: saveSettings, reset: reset,
    lockedFor: lockedFor, noteFail: noteFail,
    parseCSV: parseCSV, mapRows: mapRows,
    isSeed: function (code) { return window.REG_SEED.certs.some(function (c) { return c.code === code; }); }
  };
})();
