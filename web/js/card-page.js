(function () {
  'use strict'; var el = document.getElementById('card'), x = JSON.parse(document.getElementById('data').textContent), q = new URLSearchParams(location.search);
  if (x) { Card.mount(el, x.d, { id: x.id, home: x.home, guest: (q.get('to') || '').slice(0, 80) }); try { if (parent === window && !localStorage.getItem('wi-me')) fetch('/api/hit', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: '{"e":"guest"}' }).catch(function () {}); } catch (e) {} return; }
  if (parent === window) { location.replace('/'); return; } /* inside the maker: the page around us sends the words */
  var run = 0; ['pointerdown', 'wheel', 'touchstart', 'keydown'].forEach(function (n) { addEventListener(n, function () { run++; }, { passive: true }); });
  addEventListener('message', function (e) {
    if (e.origin !== location.origin || e.source !== parent || !e.data || !e.data.d) return; var y = scrollY, me = ++run; Card.mount(el, e.data.d, { skip: e.data.skip, guest: e.data.guest, quiet: true }); if (e.data.skip) { scrollTo(0, y); return; }
    if (e.data.auto) setTimeout(function () { if (me !== run) return; el.openCard(); setTimeout(function () { var last = 0, py = 0, f = function (t) { if (me !== run) return; if (last) { py += Math.min(60, t - last) * .08; scrollTo(0, py); } last = t; if (py < document.documentElement.scrollHeight - innerHeight) requestAnimationFrame(f); }; requestAnimationFrame(f); }, 4200); }, 1500);
  }); parent.postMessage({ ready: 1 }, location.origin);
})();
