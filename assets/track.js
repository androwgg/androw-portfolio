// Visits and opens, through Google's own tag. tools/track.mjs writes the IDs on the script element and adds this file to every page.
// Nothing is asked from Google before the visitor says yes, and nothing typed in a sample is ever sent.
(function () {
  var tag = document.currentScript, ids = (tag.dataset.ids || '').split(',').filter(Boolean), KEY = 'visits-ok';
  if (!ids.length) return;
  var slug = (location.pathname.match(/\/work\/([a-z0-9-]+)/) || [])[1] || '', en = function () { return document.documentElement.lang === 'en'; };
  var read = function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } }, keep = function (v) { try { localStorage.setItem(KEY, v); } catch (e) { /* asked again next time */ } };
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  var on = false, send = function (name, more) { if (on) gtag('event', name, more || {}); };

  // Google's tag reports outside links and downloads by itself, and a WhatsApp link holds the visitor's message: only the site's name may leave
  function wash(s) { return s.replace(/((?:^|&|\n|\?)ep\.(?:link_url|form_destination)=https?%3A%2F%2F[^%&\n]+)[^&\n]*/gi, '$1').replace(/(^|&|\n|\?)ep\.(?:link_text|file_name)=[^&\n]*/gi, '$1'); }
  function guard() {
    var ours = function (u) { return /^https:\/\/[^/]*(google-analytics|analytics\.google|googletagmanager)\.com\//.test(u); }, text = function (b) { return typeof b === 'string' ? wash(b) : b; };
    var f = window.fetch, k = navigator.sendBeacon, o = XMLHttpRequest.prototype.open, x = XMLHttpRequest.prototype.send;
    window.fetch = function (u, i) { if (typeof u === 'string' && ours(u)) { u = wash(u); if (i && i.body) i = Object.assign({}, i, { body: text(i.body) }); } return f.call(window, u, i); };
    if (k) navigator.sendBeacon = function (u, b) { return ours(String(u)) ? k.call(navigator, wash(String(u)), text(b)) : k.call(navigator, u, b); };
    XMLHttpRequest.prototype.open = function (m, u) { this.visits = ours(String(u)); if (this.visits) arguments[1] = wash(String(u)); return o.apply(this, arguments); };
    XMLHttpRequest.prototype.send = function (b) { return x.call(this, this.visits ? text(b) : b); };
    var d = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
    Object.defineProperty(HTMLImageElement.prototype, 'src', { configurable: true, enumerable: true, get: d.get, set: function (u) { d.set.call(this, ours(String(u)) ? wash(String(u)) : u); } });
  }

  function start() {
    if (on) return; on = true;
    guard();
    gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
    gtag('js', new Date());
    ids.forEach(function (id) { gtag('config', id, { page_location: location.origin + location.pathname, allow_google_signals: false }); });
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ids[0]; document.head.append(s);
    if (slug) send('sample_view', { sample: slug });
  }
  // what gets pressed: names of samples only, never the text of a message
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href],button'); if (!a) return;
    var href = a.getAttribute('href') || '', open = href.match(/^(?:\.\/)?work\/([a-z0-9-]+)/);
    if (/wa\.me|whatsapp/.test(href)) send('whatsapp_click', { sample: slug || 'portfolio' });
    else if (!slug && open) send('sample_open', { sample: open[1] });
    else if (!slug && a.matches('.play')) { var c = a.closest('.card'), l = c && c.querySelector('a[href*="work/"]'); if (l) send('sample_preview', { sample: l.getAttribute('href').match(/work\/([a-z0-9-]+)/)[1] }); }
  }, true);
  if (slug) { var used = function (e) { if (e.target.closest && e.target.closest('#visits')) return; if (on) { send('sample_try', { sample: slug }); removeEventListener('pointerdown', used, true); removeEventListener('keydown', used, true); } }; addEventListener('pointerdown', used, true); addEventListener('keydown', used, true); }

  function ask() {
    if (document.getElementById('visits')) return;
    var t = en() ? ['May I count this visit?', 'Google Analytics tells me which samples get opened. No ads, and nothing you type.', 'Yes', 'No', 'Details'] : ['أعدّ زيارتك؟', 'Google Analytics بيعرّفني النماذج اللي بتتفتح. من غير إعلانات، ومن غير أي حاجة بتكتبها.', 'موافق', 'لأ', 'التفاصيل'];
    var box = document.createElement('section'); box.id = 'visits'; box.setAttribute('aria-label', t[0]); box.dir = en() ? 'ltr' : 'rtl';
    box.style.cssText = 'position:fixed;z-index:2147483000;inset-inline-start:12px;bottom:12px;max-width:min(360px,calc(100vw - 24px));box-sizing:border-box;padding:14px 16px;border-radius:12px;background:#1d2124;color:#f2f4ef;border:1px solid #596064;font:400 15px/1.5 Plex,"IBM Plex Sans Arabic",system-ui,sans-serif;text-align:start;box-shadow:0 12px 34px rgba(0,0,0,.4)';
    var b = document.createElement('b'), p = document.createElement('p'), row = document.createElement('div'), link = document.createElement('a'); b.textContent = t[0]; p.textContent = t[1] + ' '; p.style.cssText = 'margin:2px 0 10px;color:#d5dad3';
    link.href = tag.dataset.home + 'privacy/'; link.textContent = t[4]; link.style.color = '#d6f25f'; p.append(link); row.style.cssText = 'display:flex;gap:8px';
    [['yes', t[2]], ['no', t[3]]].forEach(function (x) { var k = document.createElement('button'); k.type = 'button'; k.textContent = x[1]; k.style.cssText = 'flex:1;min-height:44px;border-radius:9px;border:1px solid #d6f25f;background:#1d2124;color:#d6f25f;font-family:inherit;font-size:15px;font-weight:600;cursor:pointer'; k.onclick = function () { keep(x[0]); box.remove(); if (x[0] === 'yes') start(); }; row.append(k); });
    box.append(b, p, row); document.body.append(box);
  }
  var was = read(); if (was === 'yes') start(); else if (was !== 'no') { if (document.readyState === 'loading') addEventListener('DOMContentLoaded', ask); else ask(); }
  // the privacy page has a button to change the answer
  addEventListener('DOMContentLoaded', function () { var c = document.getElementById('visits-again'); if (c) c.onclick = function () { keep(''); if (on) location.reload(); else ask(); }; });
})();
