/* English certificate PDF (A4 landscape) with a vector QR code. */
(function () {
  "use strict";
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function longDate(iso) { var p = iso.split("-"); return (+p[2]) + " " + MONTHS[+p[1] - 1] + " " + p[0]; }

  function verifyUrl(code) { return location.origin + location.pathname + "#/verify/" + encodeURIComponent(code); }

  function qrModules(text) {
    var q = window.qrcode(0, "M"); q.addData(text); q.make();
    var n = q.getModuleCount(), m = [];
    for (var r = 0; r < n; r++) { m.push([]); for (var c = 0; c < n; c++) m[r].push(q.isDark(r, c)); }
    return m;
  }
  function qrSvg(text, label) {
    var m = qrModules(text), n = m.length, pad = 4, size = n + pad * 2, d = "";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) d += "M" + (c + pad) + " " + (r + pad) + "h1v1h-1z";
    return '<svg viewBox="0 0 ' + size + " " + size + '" role="img" aria-label="' + label + '" shape-rendering="crispEdges"><rect width="' + size + '" height="' + size + '" fill="#fff"/><path d="' + d + '" fill="#111"/></svg>';
  }
  function drawQR(doc, text, x, y, w) {
    var m = qrModules(text), n = m.length, s = w / n;
    doc.setFillColor(255, 255, 255); doc.rect(x - 2, y - 2, w + 4, w + 4, "F");
    doc.setFillColor(17, 17, 17);
    for (var r = 0; r < n; r++) {
      var c = 0;
      while (c < n) {
        if (m[r][c]) { var start = c; while (c < n && m[r][c]) c++; doc.rect(x + start * s, y + r * s, (c - start) * s, s, "F"); }
        else c++;
      }
    }
  }

  function fitText(doc, text, maxW, size, min) {
    doc.setFontSize(size);
    while (size > min && doc.getTextWidth(text) > maxW) { size -= 0.5; doc.setFontSize(size); }
    return size;
  }

  function build(cert) {
    var S = window.REG.state.settings, sn = cert.snap || {};
    var course = { titleEn: sn.titleEn, hours: sn.hours }, tr = { nameEn: sn.trainerEn };
    var JsPDF = window.jspdf.jsPDF;
    var doc = new JsPDF({ orientation: "landscape", unit: "mm", format: "a4", compress: true });
    var W = 297, H = 210, cx = W / 2;
    var gold = [170, 134, 58], navy = [24, 33, 48], grey = [96, 102, 112];

    doc.setProperties({ title: "Certificate " + cert.code, subject: "Certificate of Completion", author: S.nameEn, creator: S.nameEn + " (demo)" });

    // paper + frame
    doc.setFillColor(252, 250, 245); doc.rect(0, 0, W, H, "F");
    doc.setDrawColor.apply(doc, gold); doc.setLineWidth(1.4); doc.rect(9, 9, W - 18, H - 18);
    doc.setLineWidth(0.35); doc.rect(12.5, 12.5, W - 25, H - 25);
    // corner ticks
    [[12.5, 12.5, 1, 1], [W - 12.5, 12.5, -1, 1], [12.5, H - 12.5, 1, -1], [W - 12.5, H - 12.5, -1, -1]].forEach(function (k) {
      doc.setLineWidth(0.9); doc.line(k[0], k[1] + 9 * k[3], k[0] + 9 * k[2], k[1] + 9 * k[3]); doc.line(k[0] + 9 * k[2], k[1], k[0] + 9 * k[2], k[1] + 9 * k[3]);
    });

    // header
    doc.setTextColor.apply(doc, navy); doc.setFont("helvetica", "bold");
    fitText(doc, S.nameEn.toUpperCase(), 210, 11, 7);
    doc.setCharSpace(0.6); doc.text(S.nameEn.toUpperCase(), cx, 31, { align: "center" }); doc.setCharSpace(0);
    doc.setDrawColor.apply(doc, gold); doc.setLineWidth(0.4); doc.line(cx - 22, 35.5, cx + 22, 35.5);

    doc.setFont("times", "bold"); doc.setFontSize(32); doc.setTextColor.apply(doc, navy);
    doc.text("Certificate of Completion", cx, 53, { align: "center" });

    doc.setFont("times", "italic"); doc.setFontSize(13); doc.setTextColor.apply(doc, grey);
    doc.text("This is to certify that", cx, 67, { align: "center" });

    doc.setFont("times", "bolditalic"); doc.setTextColor.apply(doc, navy);
    fitText(doc, cert.nameEn, 220, 30, 16);
    doc.text(cert.nameEn, cx, 84, { align: "center" });
    doc.setDrawColor.apply(doc, gold); doc.setLineWidth(0.3); doc.line(cx - 70, 88, cx + 70, 88);

    doc.setFont("times", "italic"); doc.setFontSize(13); doc.setTextColor.apply(doc, grey);
    doc.text("has successfully completed the training program", cx, 99, { align: "center" });

    doc.setFont("helvetica", "bold"); doc.setTextColor.apply(doc, navy);
    fitText(doc, course.titleEn || "", 230, 17, 10);
    doc.text(course.titleEn || "", cx, 111, { align: "center" });

    doc.setFont("helvetica", "normal"); doc.setFontSize(10.5); doc.setTextColor.apply(doc, grey);
    var meta = (course.hours ? course.hours + " training hours" : "") + (tr.nameEn ? "   |   Trainer: " + tr.nameEn : "") + "   |   Issued on " + longDate(cert.issued);
    fitText(doc, meta, 240, 10.5, 8);
    doc.text(meta, cx, 121, { align: "center" });

    // footer: QR (left), code (center), signature line (right)
    var qx = 26, qy = 140, qw = 34;
    drawQR(doc, verifyUrl(cert.code), qx, qy, qw);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor.apply(doc, grey);
    doc.text("Scan to verify", qx + qw / 2, qy + qw + 6, { align: "center" });

    doc.setFontSize(8.5); doc.text("CERTIFICATE NO.", cx, 158, { align: "center" });
    doc.setFont("courier", "bold"); doc.setFontSize(13); doc.setTextColor.apply(doc, navy);
    doc.text(cert.code, cx, 165, { align: "center" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor.apply(doc, grey);
    doc.text("Verify by scanning the QR code or entering this number on the registry website.", cx, 172, { align: "center" });

    doc.setDrawColor.apply(doc, grey); doc.setLineWidth(0.3); doc.line(W - 86, 164, W - 30, 164);
    doc.setFontSize(9); doc.text("Registry Director", W - 58, 170, { align: "center" });

    // demo notice: this PDF must never pass as a real certificate
    doc.setFontSize(7.5); doc.setTextColor(150, 120, 60);
    doc.text("SAMPLE ONLY: generated by a portfolio demo for a fictional registry. Not a real certificate.", cx, H - 16.5, { align: "center" });

    // light diagonal SAMPLE mark on every demo PDF
    if (doc.GState) { doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity: 0.07 })); }
    doc.setTextColor(120, 100, 60); doc.setFont("helvetica", "bold"); doc.setFontSize(110);
    doc.text("SAMPLE", cx, 140, { align: "center", angle: 18 });
    if (doc.GState) doc.restoreGraphicsState();

    if (cert.status === "revoked") {
      doc.saveGraphicsState && doc.saveGraphicsState();
      if (doc.GState) doc.setGState(new doc.GState({ opacity: 0.22 }));
      doc.setTextColor(190, 30, 45); doc.setFont("helvetica", "bold"); doc.setFontSize(96);
      doc.text("REVOKED", cx, 118, { align: "center", angle: 18 });
      doc.restoreGraphicsState && doc.restoreGraphicsState();
    }
    return doc;
  }

  window.REG_PDF = {
    verifyUrl: verifyUrl,
    qrSvg: qrSvg,
    longDate: longDate,
    download: function (cert) { build(cert).save(cert.code + ".pdf"); },
    blobUrl: function (cert) { return build(cert).output("bloburl"); }
  };
})();
