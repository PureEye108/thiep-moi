(function () {
  'use strict';
  var el = document.getElementById('inv'), x = JSON.parse(document.getElementById('data').textContent), q = new URLSearchParams(location.search);
  if (x) { Invite.mount(el, x.d, { id: x.id, guest: (q.get('to') || '').slice(0, 80) }); try { if (parent === window && !localStorage.getItem('wi-me')) fetch('/api/hit', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: '{"e":"guest"}' }).catch(function () {}); } catch (e) {} return; }
  /* inside the editor: the page beside us sends the words while they are being typed */
  if (parent === window) { location.replace('/'); return; }
  var run = 0, stop = function () { run++; };
  ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(function (n) { addEventListener(n, stop, { passive: true }); });
  /* the show: opens by itself, then walks slowly down the page until somebody touches it */
  function show() {
    var me = ++run, g = document.querySelector('.gate'), walk = function () { if (me !== run) return; var y = 0, last = 0, f = function (t) { if (me !== run) return; if (last) { y += Math.min(60, t - last) * .085; scrollTo(0, y); } last = t; if (y < document.documentElement.scrollHeight - innerHeight) requestAnimationFrame(f); }; requestAnimationFrame(f); };
    setTimeout(function () { if (me !== run) return; if (g) { (g.querySelector('.btn') || g).click(); setTimeout(walk, 4600); } else walk(); }, g ? 1900 : 2600);
  }
  addEventListener('message', function (e) {
    if (e.origin !== location.origin || e.source !== parent || !e.data || !e.data.d) return; var y = scrollY; Invite.mount(el, e.data.d, { sample: e.data.sample, skip: e.data.skip, guest: e.data.guest, quiet: e.data.quiet, wishes: e.data.wishes, onopen: function () { parent.postMessage({ opened: 1 }, location.origin); } }); if (e.data.skip) scrollTo(0, y); else run++; if (e.data.auto) show();
  });
  parent.postMessage({ ready: 1 }, location.origin);
})();
