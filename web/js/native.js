/* Android, Windows and Linux: joins the pages with the app around them. The iPhone and Mac app has its own bridge. */
(function () {
  'use strict'; if (window.__ios) return;
  var P = window.AndroidApp, desk = !P && (location.protocol === 'thiepmoi:' || /^thiepmoi\.localhost$/.test(location.hostname)); if (!P && !desk) return;
  var LG = ['en', 'vi', 'fr', 'es', 'de'], get = function () { try { return JSON.parse(localStorage.getItem('wi-lang')); } catch (e) { return null; } };
  try { localStorage.setItem('wi-me', '1'); if (LG.indexOf(get()) < 0) { var l = (navigator.languages || [navigator.language || 'en']).map(function (x) { return x.slice(0, 2).toLowerCase(); }).filter(function (x) { return LG.indexOf(x) >= 0; })[0] || 'en'; localStorage.setItem('wi-lang', JSON.stringify(l)); } } catch (e) {} /* no visit counting in the app; the language of the device at the first start */
  var W = { saved: ['Saved: ', 'Đã lưu: ', 'Enregistré : ', 'Guardado: ', 'Gespeichert: '], fail: ['The file could not be saved.', 'Không lưu được tệp.', 'Le fichier n’a pas pu être enregistré.', 'No se pudo guardar el archivo.', 'Die Datei konnte nicht gespeichert werden.'], contacts: ['Choose from contacts', 'Chọn từ danh bạ', 'Choisir dans les contacts', 'Elegir de los contactos', 'Aus Kontakten wählen'] };
  var T = function (k) { return W[k][Math.max(0, LG.indexOf(get()))]; };
  var toast = window.__toast = function (s) { var e = document.createElement('div'); e.className = 'apptoast'; e.setAttribute('role', 'status'); e.textContent = s; document.body.appendChild(e); setTimeout(function () { e.remove(); }, 5000); };
  var old = window.fetch.bind(window); window.fetch = function (u, o) { return u === '/api/hit' ? Promise.resolve(new Response('{}')) : o && o.body instanceof Blob ? o.body.arrayBuffer().then(function (a) { return old(u, Object.assign({}, o, { body: a })); }) : old(u, o); };
  var put = function (k, v) { try { Object.defineProperty(navigator, k, { value: v, configurable: true }); } catch (e) {} };
  if (P) {
    window.Native = {
      file: function (b, n) { var r = new FileReader(); r.onload = function () { var s = String(r.result), i = s.indexOf(',') + 1, z = 700000; P.begin(n, b.type || ''); for (; i < s.length; i += z) P.part(s.slice(i, i + z)); if (!P.end()) toast(T('fail')); }; r.readAsDataURL(b); },
      print: function () { P.print(); }
    };
    put('share', function (x) { P.share((x.text ? x.text + ' ' : '') + (x.url || '')); return Promise.resolve(); }); put('canShare', undefined);
    put('clipboard', { writeText: function (t) { P.copy(String(t)); return Promise.resolve(); } });
    window.__contact = function (n) { var g = document.querySelector('textarea[data-k=guests]'); if (!g || !n) return; var have = g.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean); if (have.indexOf(n) < 0) have.push(n); g.value = have.join('\n'); g.dispatchEvent(new Event('input', { bubbles: true })); };
    if (window === top) document.addEventListener('DOMContentLoaded', function () { new MutationObserver(function () { var g = document.querySelector('textarea[data-k=guests]'); if (!g || g.dataset.c) return; g.dataset.c = 1; var b = document.createElement('button'); b.type = 'button'; b.className = 'btn fromcontacts'; b.textContent = T('contacts'); b.onclick = function () { P.contact(); }; g.after(b); }).observe(document.body, { childList: true, subtree: true }); });
  } else {
    put('share', undefined); put('canShare', undefined);
    window.Native = { file: function (b, n) { b.arrayBuffer().then(function (a) { return old('/app/save?name=' + encodeURIComponent(n), { method: 'POST', body: a }); }).then(function (r) { return r.json(); }).then(function (r) { if (r.path) toast(T('saved') + r.path); else if (r.error) toast(T('fail')); }).catch(function () { toast(T('fail')); }); }, print: function () { window.print(); } };
  }
})();
