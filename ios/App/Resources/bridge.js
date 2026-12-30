/* Joins the drawing pages with the app. Runs before each page. */
(function () {
  'use strict';
  window.__ios = 1; if (document.documentElement) document.documentElement.classList.add('ios');
  document.addEventListener('DOMContentLoaded', function () { document.documentElement.classList.add('ios'); });
  var A = window.webkit.messageHandlers.app, cfg = __CFG__, ask = function (m) { return A.postMessage(m); };
  try { localStorage.setItem('wi-me', '1'); localStorage.setItem('wi-lang', JSON.stringify(cfg.lang)); } catch (e) {} /* no visit counting in the app; the language of the app */
  var b64 = function (blob) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1] || ''); }; r.onerror = no; r.readAsDataURL(blob); }); };
  window.Native = { file: function (b, n) { b64(b).then(function (s) { ask({ do: 'file', name: n, data: s }); }); }, print: function () { ask({ do: 'print' }); } };
  /* the server is reached by the app itself */
  var old = window.fetch.bind(window);
  window.fetch = function (u, o) {
    if (typeof u !== 'string' || u.indexOf('/api/') !== 0) return old(u, o); o = o || {}; if (u === '/api/hit') return Promise.resolve(new Response('{}'));
    var h = o.headers || {}, b = o.body, go = function (t, s) { return ask({ do: 'api', path: u, method: o.method || 'GET', key: h['x-key'] || '', type: h['content-type'] || '', text: t, data: s }).then(function (r) { return new Response(r.body, { status: r.status, headers: { 'content-type': 'application/json' } }); }); };
    return b instanceof Blob ? b64(b).then(function (s) { return go(null, s); }) : go(b === undefined ? null : b, null);
  };
  var put = function (k, v) { try { Object.defineProperty(navigator, k, { value: v, configurable: true }); } catch (e) {} };
  put('share', function (x) { return ask({ do: 'share', text: x.text || '', url: x.url || '' }); }); put('canShare', undefined);
  put('clipboard', { writeText: function (t) { return ask({ do: 'copy', text: String(t) }); } });
  if (window !== top) return;
  /* finished cards: the app opens its own page for them */
  var lists = function () { var o = {}; ['cm-mine', 'wi-mine'].forEach(function (k) { try { o[k] = JSON.parse(localStorage.getItem(k)) || []; } catch (e) { o[k] = []; } }); return o; };
  var where = function () { var m = /^#\/my\/([^/]+)\/([^/]+)/.exec(location.hash); if (m) ask({ do: 'made', id: decodeURIComponent(m[1]), key: decodeURIComponent(m[2]), lists: lists() }); };
  addEventListener('hashchange', where);
  document.addEventListener('DOMContentLoaded', function () {
    if (cfg.change) { var n = 0, t = setInterval(function () { var b = document.getElementById('chgbtn'); if (b || ++n > 200) clearInterval(t); if (b) b.click(); }, 100); }
    /* names of guests from the address book of the phone */
    new MutationObserver(function () {
      var g = document.querySelector('textarea[data-k=guests]'); if (!g || g.dataset.c) return; g.dataset.c = 1; var b = document.createElement('button'); b.type = 'button'; b.className = 'btn fromcontacts'; b.textContent = cfg.contacts; b.onclick = function () { ask({ do: 'contacts' }).then(function (l) { if (!l || !l.length) return; var have = g.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean); l.forEach(function (x) { if (have.indexOf(x) < 0) have.push(x); }); g.value = have.join('\n'); g.dispatchEvent(new Event('input', { bubbles: true })); }); }; g.after(b);
    }).observe(document.body, { childList: true, subtree: true });
  });
})();
