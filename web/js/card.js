/* A birthday or baby card on the screen. Shaped cards swing open and a small friend jumps out; painted cards open in six other ways. */
(function (g) {
  'use strict';
  var L, D, O, X, C, root, timers = [], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function h(tag, at) { var e = document.createElement(tag), k; at = at || {}; for (k in at) { var v = at[k]; if (v === null || v === undefined || v === false) continue; if (k === 'text') e.textContent = v; else if (k === 'on') for (var n in v) e.addEventListener(n, v[n]); else if (k === 'css') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v); } for (var i = 2; i < arguments.length; i++) [arguments[i]].flat(4).forEach(function (x) { if (x) e.append(x); }); return e; }
  function p(c, t) { return t ? h('p', { class: c || null, text: t }) : null; }
  function sec(c) { var e = h('section', { class: 's ' + c }); for (var i = 1; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (x) { if (x) e.append(x); }); return e; }
  function find(id) { var r; ['bd', 'nb'].some(function (k) { r = CARDS[k].filter(function (x) { return x.id === id; })[0]; return r; }); return r; }
  function vars(x) { return '--bg:' + x.bg + ';--ink:' + x.ink + ';--acc:' + x.acc + ';--deep:' + x.deep + ";--f:'" + x.f + "';--lh:" + ({ Pacifico: 1.5, 'Great Vibes': 1.2, 'Yesteryear': 1.25, Lobster: 1.22 }[x.f] || 1.12); }
  /* the cut between the lid and the body: a soft zigzag */
  var CUT = 46, KN = 9; function zig(top) { var a = [], i; for (i = 0; i <= KN * 2; i++) a.push((i / (KN * 2) * 100).toFixed(1) + '% ' + (CUT + (i % 2 ? 3.2 : -3.2)).toFixed(1) + '%'); return 'clip-path:polygon(' + (top ? '0 -5%,100% -5%,' + a.reverse().join(',') : a.join(',') + ',100% 105%,0 105%') + ')'; }
  function tall(x) { var r = x.sz[0] / x.sz[1]; if (r > .66) return ''; return ';--bw:84%;--bb:' + Math.max(30, 54 - 34 * r / (x.bz[0] / x.bz[1])).toFixed(0) + '%'; } /* tall shapes: a bigger friend, higher up */
  function toy(x, who, o) {
    o = o || {}; var P = '/img/c/' + (o.small ? 't' : ''), im = function (k) { return h('img', { src: P + k + '-' + x.id + '.webp', alt: '', loading: o.lazy ? 'lazy' : null, draggable: 'false' }); };
    return h('span', { class: 'toy ' + (o.cls || ''), css: '--r:' + (x.sz[0] / x.sz[1]).toFixed(3) + ';--br:' + (x.bz[0] / x.bz[1]).toFixed(3) + tall(x) }, h('span', { class: 'lid', css: zig(1) }, im('s')), h('span', { class: 'bud' }, im('b')), h('span', { class: 'pot', css: zig(0) }, im('s')), h('span', { class: 'tag' + (who.length > 11 ? ' long' : '') }, h('b', { text: who })));
  }
  function art(x, small) { return h('img', { class: 'art', src: small ? '/img/c/t-' + x.id + '.jpg' : '/img/c/a-' + x.id + '.jpg', alt: '' }); }

  /* ---------- small pieces that move ---------- */
  function rain(kind, n) { if (still) return null; var f = h('div', { class: 'rain ' + kind, 'aria-hidden': 'true' }); for (var i = 0; i < n; i++) f.append(h('i', { css: 'left:' + (i * 37 % 101) + '%;--t:' + (7 + i * 5 % 8) + 's;--w:-' + (i * 3.1 % 13).toFixed(1) + 's;--k:' + (.6 + i % 4 * .22).toFixed(2) + ';--h:' + i * 61 % 360 })); return f; }
  function burst(at) { if (still) return; var f = h('div', { class: 'burst', 'aria-hidden': 'true' }), pal = [C.deep, C.acc, '#ffd23f', '#ff7aa8', '#5cc4e8', '#7bcf6b']; for (var i = 0; i < 46; i++) { var a = i / 46 * 6.283, r = 90 + i * 53 % 190; f.append(h('i', { css: '--x:' + Math.round(Math.cos(a) * r) + 'px;--y:' + Math.round(Math.sin(a) * r - 110) + 'px;--c:' + pal[i % 6] + ';--q:' + i * 47 % 360 + 'deg' + (i % 3 ? '' : ';border-radius:50%') })); } at.append(f); setTimeout(function () { f.remove(); }, 2600); }

  /* ---------- sections ---------- */
  function words() { var a = []; if (O.guest && X.invite) a.push(h('p', { class: 'to' }, L.dear + ' ', h('b', { text: O.guest }))); if (X.dear) a.push(p('to', X.dear)); a.push(p('msg', X.line)); if (X.from) a.push(p('host', X.hostl), p('fromn', X.from)); return sec('words', a); }
  function calendar() {
    var w = X.t; if (!w.p) return null; var y = w.p.y, m = w.p.m, first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m, 0)).getUTCDate(), b = h('div', { class: 'cal', role: 'img', 'aria-label': w.wd + ', ' + w.long }), i;
    for (i = 0; i < 7; i++) b.append(h('b', { text: new Intl.DateTimeFormat({ en: 'en-GB', vi: 'vi-VN', fr: 'fr-FR', es: 'es-ES', de: 'de-DE' }[D.lang], { weekday: D.lang === 'vi' ? 'narrow' : 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))).replace('.', '') }));
    for (i = 0; i < first; i++) b.append(h('span')); for (i = 1; i <= n; i++) b.append(h('span', { class: i === w.p.d ? 'day' : '', text: i })); return b;
  }
  function details() {
    if (!X.t.p) return null; var w = X.t, q = [D.venue, D.addr].filter(Boolean).join(', '), f = function (x) { return new Date(x).toISOString().replace(/[-:]|\.\d+/g, ''); };
    if (!X.invite) return sec('details', h('h2', { text: L.bornon }), p('date', w.long), D.born ? p('time', Words.time(D.lang, D.born)) : null, p('lunar', w.lunar), X.stats.length ? h('div', { class: 'stats' }, X.stats.map(function (s) { return h('div', {}, h('b', { text: s[1] }), h('span', { text: s[0] })); })) : null);
    return sec('details', p('wd', w.wd), p('date', w.long), p('lunar', w.lunar), calendar(), h('div', { class: 'event' }, p('time', w.time), p('place', D.venue), p('addr', D.addr)), h('div', { class: 'btns' }, q ? h('a', { class: 'btn', href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q), target: '_blank', rel: 'noopener', text: L.map }) : null, D.at ? h('a', { class: 'btn', target: '_blank', rel: 'noopener', text: L.cal, href: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(X.big + ': ' + X.who) + '&dates=' + f(D.at) + '/' + f(D.at + 108e5) + '&location=' + encodeURIComponent(q) }) : null), p('note', D.note));
  }
  function count() { if (!D.at || !X.invite) return null; var bx = h('div', { class: 'count' }), cells = L.count.map(function (x) { var n = h('b', { text: '0' }); bx.append(h('div', {}, n, h('span', { text: x }))); return n; }), e = sec('counting', bx), tick = function () { var s = Math.floor((D.at - Date.now()) / 1000); if (s <= 0) { e.replaceChildren(p('done', s > -86400 ? L.today : L.past)); return; } [s / 86400, s / 3600 % 24, s / 60 % 60, s % 60].forEach(function (v, i) { cells[i].textContent = Math.floor(v); }); }; tick(); timers.push(setInterval(tick, 1000)); return e; }
  function photos() { var a = D.photos && D.photos.length ? D.photos : []; if (!a.length) return null; return sec('photos n' + Math.min(a.length, 3), a.map(function (u, i) { return h('figure', { css: '--q:' + [-3, 2.4, -1.6, 3.2, -2.2, 1.8][i % 6] + 'deg' }, h('img', { src: u, alt: X.who, loading: 'lazy' })); })); }
  /* blow out the candles: every tap puts one out */
  function candles() {
    if (D.kind !== 'bd') return null; var n = Math.max(1, Math.min(9, +D.age || 5)), left, cake = h('div', { class: 'cake', 'aria-hidden': 'false' }), row = h('div', { class: 'cs' }), txt = p('hint2', L.blow), again = h('button', { type: 'button', class: 'btn', text: L.again, hidden: true, on: { click: function () { fill(); } } }), e;
    function fill() { left = n; txt.textContent = L.blow; again.hidden = true; row.replaceChildren.apply(row, Array.apply(null, Array(n)).map(function (_, i) { return h('button', { type: 'button', class: 'c1', 'aria-label': L.blow, css: '--h:' + (i * 67 % 360), on: { click: function () { if (this.classList.contains('off')) return; this.classList.add('off'); if (!--left) { txt.textContent = L.blown; again.hidden = false; burst(cake); } } } }, h('i')); })); }
    fill(); cake.append(row, h('span', { class: 'l1' }), h('span', { class: 'l2' }), h('span', { class: 'pl' })); e = sec('candles', cake, txt, again); return e;
  }
  function rsvp() {
    if (!X.invite) return null; var come = null, num = 1, msg = h('p', { class: 'say', role: 'status' }), nm = h('input', { type: 'text', maxlength: 80, autocomplete: 'name', id: 'gname', value: O.guest || '' }), nb = h('output', { text: '1' }), wish = h('textarea', { rows: 3, maxlength: 500, id: 'gwish' }), step = function (d) { return function () { num = Math.max(1, Math.min(12, num + d)); nb.textContent = num; }; };
    var how = h('div', { class: 'how', hidden: true }, h('span', { text: L.people }), h('div', { class: 'step' }, h('button', { type: 'button', 'aria-label': '-', text: '−', on: { click: step(-1) } }), nb, h('button', { type: 'button', 'aria-label': '+', text: '+', on: { click: step(1) } }))), go = h('button', { type: 'submit', class: 'btn main', text: L.send }), rest = h('div', { class: 'rest', hidden: true }, h('label', { for: 'gname', text: L.name }), nm, how, h('label', { for: 'gwish', text: L.wish }), wish, D.wall ? p('shown', L.shown) : null, go);
    var y = h('button', { type: 'button', class: 'pick', 'aria-pressed': 'false', text: L.yes }), n = h('button', { type: 'button', class: 'pick', 'aria-pressed': 'false', text: L.no }), pick = function (v, b) { return function () { come = v; y.setAttribute('aria-pressed', b === y); n.setAttribute('aria-pressed', b === n); how.hidden = !v; rest.hidden = false; }; }; y.onclick = pick(true, y); n.onclick = pick(false, n);
    var form = h('form', { novalidate: true, on: { submit: function (e) { e.preventDefault(); msg.textContent = ''; if (!nm.value.trim()) { msg.textContent = L.needName; nm.focus(); return; }
      var ok = function () { if (D.wall && wish.value.trim() && root.addWish) root.addWish({ name: nm.value.trim(), wish: wish.value.trim() }); form.replaceChildren(h('p', { class: 'thanks', role: 'status', text: come ? L.sent : L.sentNo })); if (come) burst(form); }; if (!O.id) return ok(); go.disabled = true;
      fetch('/api/reply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: O.id, name: nm.value.trim(), come: come, people: come ? num : 0, wish: wish.value.trim() }) }).then(function (r) { if (!r.ok) throw 0; ok(); }).catch(function () { go.disabled = false; msg.textContent = L.fail; }); } } }, h('div', { class: 'picks' }, y, n), rest, msg); return sec('rsvp', h('h2', { text: L.rsvp }), form);
  }
  function wishes() { if (!D.wall || !X.invite) return null; var b = h('div', { class: 'wl' }), e = sec('wishes', h('h2', { text: L.wishes }), b), card = function (x) { return h('div', {}, p('', x.wish), h('b', { text: x.name })); }; e.hidden = true; root.addWish = function (x) { e.hidden = false; b.prepend(card(x)); }; if (O.id) fetch('/api/wishes?id=' + encodeURIComponent(O.id)).then(function (r) { return r.json(); }).then(function (r) { (r.list || []).forEach(function (x) { b.append(card(x)); }); if (r.list && r.list.length) e.hidden = false; }).catch(function () {}); return e; }
  function gift() {
    if (!D.g1a) return null; var q = vietQR(D.g1b, D.g1a), cv = q ? h('canvas', { role: 'img', 'aria-label': 'QR ' + D.g1b }) : null; if (q) { var go = function () { g.QR.draw(cv, q, 420); cv.removeAttribute('style'); }; if (g.QR) go(); else { var sc = h('script', { src: '/js/qr.js?v=17' }); sc.onload = go; document.head.append(sc); } }
    return sec('gift', h('h2', { text: L.gift }), cv, p('', D.g1b), p('no', D.g1a), p('', D.g1n), h('button', { type: 'button', class: 'btn', text: L.copy, on: { click: function (e) { var b = e.target; navigator.clipboard.writeText(D.g1a).then(function () { b.textContent = L.copied; setTimeout(function () { b.textContent = L.copy; }, 1700); }).catch(function () {}); } } }));
  }
  function tail() { return h('div', { class: 'tail' }, h('a', { href: (O.home || '/cards') + '?f=card', target: '_blank', text: L.own }), O.id ? h('button', { type: 'button', text: L.report, on: { click: function (e) { var b = e.target; fetch('/api/report', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: O.id }) }).then(function () { b.textContent = L.reported; b.disabled = true; }); } } }) : null); }

  /* ---------- the ways a painted card opens ---------- */
  var GATE = {
    fold: function () { return [h('span', { class: 'leaf' }, art(C), h('span', { class: 'front' }, h('b', { text: X.big }))), h('span', { class: 'spine' })]; },
    gift: function () { return [h('span', { class: 'gb' }, h('i', { class: 'bow' }), h('i', { class: 'top' }), h('i', { class: 'bot' }))]; },
    balloons: function () { return [h('span', { class: 'bs' }, Array.apply(null, Array(26)).map(function (_, i) { return h('i', { css: 'left:' + (i * 29 % 104 - 6) + '%;top:' + (i * 17 % 104 - 8) + '%;--k:' + (.8 + i % 5 * .16).toFixed(2) + ';--h:' + [345, 200, 45, 275, 150][i % 5] + ';--d:' + (i * 7 % 11 * .05).toFixed(2) + 's' }); }))]; },
    candle: function () { return [h('span', { class: 'one' }, h('i', { class: 'fl' }), h('i', { class: 'st' }), h('i', { class: 'ck' }))]; },
    stars: function () { return [h('span', { class: 'ss' }, Array.apply(null, Array(34)).map(function (_, i) { return h('i', { css: 'left:' + i * 41 % 100 + '%;top:' + i * 23 % 97 + '%;--k:' + (.4 + i % 4 * .3).toFixed(1) + ';--w:-' + i % 7 * .6 + 's' }); }), h('b', { class: 'star5' }))]; },
    clouds: function () { return [h('span', { class: 'cl l' }), h('span', { class: 'cl r' })]; },
    moon: function () { return [h('span', { class: 'ss' }, Array.apply(null, Array(22)).map(function (_, i) { return h('i', { css: 'left:' + i * 41 % 100 + '%;top:' + i * 23 % 97 + '%;--k:' + (.4 + i % 4 * .3).toFixed(1) + ';--w:-' + i % 7 * .6 + 's' }); })), h('span', { class: 'mo' })]; } };
  function lock(on) { document.documentElement.classList.toggle('shut', on); }
  function play() { if (O.quiet || !D.music || root.tune) return; var a = new Audio('/music/' + D.music + '.m4a'); a.loop = true; a.volume = .8; root.tune = a; var b = h('button', { type: 'button', class: 'tune on', 'aria-label': L.music, on: { click: function () { if (a.paused) { a.play(); b.classList.add('on'); } else { a.pause(); b.classList.remove('on'); } } } }, h('i'), h('i'), h('i')); root.append(b); a.play().catch(function () { b.classList.remove('on'); }); }

  function mount(el, d, o) {
    timers.forEach(clearInterval); timers.forEach(clearTimeout); timers = []; if (root && root.tune) root.tune.pause(); root = el; root.tune = null; D = d; O = o || {}; X = cardSays(d); L = X.L; C = find(d.tpl) || CARDS[d.kind][0];
    var head = [h('h1', { text: X.big }), p('who', X.who), X.sub && d.age ? p('age', X.sub) : null, X.t.p && d.use !== 'wish' ? p('hd', X.t.dots) : null], to = O.guest && X.invite ? h('span', { class: 'addr', text: L.dear + ' ' + O.guest }) : null, page, hero, gate, go;
    el.className = 'card ' + (C.s ? 'shaped' : 'painted') + (C.dark ? ' dark' : '') + ' k-' + d.kind + (still ? ' still' : ''); el.style.cssText = vars(C); el.lang = d.lang; el.dataset.big = X.big.length > 16 ? '1' : '';
    if (C.s) { var t = toy(C, X.who); hero = h('section', { class: 's hero' }, rain('conf', 16), h('button', { type: 'button', class: 'press', 'aria-label': L.tap }, t), h('span', { class: 'tapme' }, to, h('span', { text: L.tap })), h('div', { class: 'say' }, head)); }
    else hero = h('section', { class: 's hero' }, art(C), h('div', { class: 'say in', css: '--l:' + C.at[0] + '%;--t:' + C.at[1] + '%;--rr:' + (100 - C.at[2]) + '%;--b:' + (100 - C.at[3]) + '%' }, head));
    page = h('div', { class: 'page' }, hero, words(), photos(), details(), count(), candles(), rsvp(), wishes(), gift(), tail()); el.replaceChildren(page);
    if (!C.s) { gate = h('button', { type: 'button', class: 'gate g-' + C.o }, GATE[C.o](), h('span', { class: 'tapme' }, to, h('span', { text: L.tap }))); el.append(gate); }
    var opened = false; go = function () { if (opened) return; opened = true; el.classList.add('open'); el.classList.remove('shutc'); play(); setTimeout(function () { burst(hero); }, C.s ? 650 : 900); setTimeout(function () { lock(false); if (gate) gate.remove(); }, still ? 60 : C.s ? 1500 : 1900); O.onopen && O.onopen(); };
    if (O.skip) { el.classList.add('open', 'now'); if (gate) gate.remove(); lock(false); } else { el.classList.remove('open', 'now'); el.classList.add('shutc'); lock(true); scrollTo(0, 0); (gate || hero.querySelector('.press')).addEventListener('click', go); }
    el.openCard = go;
  }
  g.Card = { mount: mount, toy: toy, vars: vars, find: find, zig: zig, CUT: CUT, KN: KN };
})(window);
