/* The web invitations. The same words in very different forms, each with its own way of opening. */
(function (g) {
  'use strict';
  var L, D, O, root, timers = [], still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function h(tag, at) {
    var e = document.createElement(tag), k; at = at || {};
    for (k in at) { var v = at[k]; if (v === null || v === undefined || v === false) continue; if (k === 'text') e.textContent = v; else if (k === 'on') for (var n in v) e.addEventListener(n, v[n]); else if (k === 'css') e.style.cssText = v; else e.setAttribute(k, v === true ? '' : v); }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; (Array.isArray(c) ? c : [c]).forEach(function (x) { if (x) e.append(x); }); } return e;
  }
  function svg(s) { var d = document.createElement('div'); d.innerHTML = s; return d.firstChild; } /* only ever called with our own fixed drawings */
  function hy() { var r = ''; [-1, 1].forEach(function (d) { [[2, -46, 44, 6.5], [21, -50, 6.5, 17], [8, -35, 32, 6], [9, -25, 30, 6], [9, -25, 6, 18], [33, -25, 6, 18], [9, -11, 30, 6], [13, -3, 6, 9], [29, -3, 6, 9], [8, 18, 32, 6], [8, 18, 6, 27], [34, 18, 6, 27], [8, 40, 32, 6.5]].forEach(function (a) { r += '<rect x="' + (d < 0 ? -a[0] - a[2] : a[0]) + '" y="' + a[1] + '" width="' + a[2] + '" height="' + a[3] + '"/>'; }); }); return svg('<svg class="hy" viewBox="-52 -52 104 104" aria-hidden="true" fill="currentColor">' + r + '<rect x="-48" y="7" width="96" height="6.5"/></svg>'); }
  function ini(s) { var a = (s || '').trim().split(/\s+/); return (D.lang === 'vi' ? a[a.length - 1] : a[0] || '').charAt(0).toLocaleUpperCase(); }
  function short(s) { var a = (s || '').trim().split(/\s+/); return a.length > 2 && D.lang === 'vi' ? a[a.length - 1] : s; }
  function t() { return Words.when(D.lang, D.date, D.time); }
  function p(cls, s) { return s ? h('p', { class: cls, text: s }) : null; }
  function amp() { return D.lang === 'vi' ? '&' : L.and; }
  function photos() { return (D.photos && D.photos.length ? D.photos : O.sample || []); }
  function img(u, cls, eager) { return h('img', { src: u, class: cls || '', alt: D.n1 + ' ' + amp() + ' ' + D.n2, loading: eager ? 'eager' : 'lazy', decoding: 'async' }); }
  function sec(cls) { var e = h('section', { class: 's ' + cls }); for (var i = 1; i < arguments.length; i++) if (arguments[i]) e.append.apply(e, [].concat(arguments[i])); return e; }

  /* ---------- parts that every invitation has ---------- */
  function names(tag) { return h(tag || 'h1', { class: 'names' }, h('span', { text: D.n1 }), h('i', { text: amp() }), h('span', { text: D.n2 })); }
  function words() {
    var vi = D.lang === 'vi', a = [];
    if (O.guest) a.push(p('to', L.inviteG), h('p', { class: 'guest', text: O.guest })); else if (!D.msg) a.push(p('to', L.announce));
    a.push(p('invite', D.msg || (O.guest ? (vi ? L.guestline : L.closing) : L.invite))); return sec('words', a);
  }
  function families() {
    var f = [[D.p1a, D.p1b, D.sw ? L.of2 : L.of], [D.p2a, D.p2b, D.sw ? L.of : L.of2]].filter(function (x) { return x[0] || x[1]; }); if (!f.length) return null;
    return sec('families', f.map(function (x) { return h('div', {}, p('lab', x[2]), p('', x[0]), p('', x[1])); }));
  }
  function calendar() {
    var w = t(); if (!w.p) return null; var y = w.p.y, m = w.p.m, first = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, n = new Date(Date.UTC(y, m, 0)).getUTCDate(), b = h('div', { class: 'cal', role: 'img', 'aria-label': w.wd + ', ' + w.long }), i;
    for (i = 0; i < 7; i++) b.append(h('b', { text: new Intl.DateTimeFormat({ en: 'en-GB', vi: 'vi-VN', fr: 'fr-FR', es: 'es-ES', de: 'de-DE' }[D.lang], { weekday: D.lang === 'vi' ? 'narrow' : 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i))).replace('.', '') }));
    for (i = 0; i < first; i++) b.append(h('span')); for (i = 1; i <= n; i++) b.append(h('span', { class: i === w.p.d ? 'day' : '', text: i })); return h('div', {}, p('calm', w.mon + ' ' + w.y), b);
  }
  function event(lab, time, place, addr, map) {
    if (!time && !place) return null; var q = [place, addr].filter(Boolean).join(', ');
    return h('div', { class: 'event' }, p('lab', lab), p('time', time), p('place', place), p('addr', addr), map && q ? h('a', { class: 'btn', href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q), target: '_blank', rel: 'noopener', text: L.map }) : null);
  }
  function google() {
    if (!D.at) return null; var f = function (x) { return new Date(x).toISOString().replace(/[-:]|\.\d+/g, ''); };
    return h('a', { class: 'btn', target: '_blank', rel: 'noopener', text: L.cal, href: 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(D.n1 + ' & ' + D.n2) + '&dates=' + f(D.at) + '/' + f(D.at + 144e5) + '&location=' + encodeURIComponent([D.venue, D.addr].filter(Boolean).join(', ')) });
  }
  function details() { var w = t(); return sec('details', p('wd', w.wd), p('date', w.long), p('lunar', w.lunar), calendar(), h('div', { class: 'events' }, event(L.ceremony, Words.time(D.lang, D.e1time), D.e1place, '', true), event(L.party, w.time, D.venue, D.addr, true)), google(), p('note', D.note)); }
  function count() {
    if (!D.at) return null; var box = h('div', { class: 'count' }), cells = L.count.map(function (x) { var n = h('b', { text: '0' }); box.append(h('div', {}, n, h('span', { text: x }))); return n; }), e = sec('counting', box);
    var tick = function () { var s = Math.floor((D.at - Date.now()) / 1000); if (s <= 0) { e.replaceChildren(p('done', s > -86400 ? L.today : L.past)); return; } [s / 86400, s / 3600 % 24, s / 60 % 60, s % 60].forEach(function (v, i) { cells[i].textContent = Math.floor(v); }); }; tick(); timers.push(setInterval(tick, 1000)); return e;
  }
  function gallery(from) { var a = photos().slice(from || 0); if (!a.length) return null; return sec('gallery n' + a.length, h('h2', { text: L.photos }), h('div', { class: 'pics' }, a.map(function (u) { return img(u); }))); }
  function rsvp() {
    var come = null, msg = h('p', { class: 'msg', role: 'status' }), nm = h('input', { type: 'text', maxlength: 80, autocomplete: 'name', id: 'gname', value: O.guest || '' }), num = 1, nb = h('output', { text: '1' }), wish = h('textarea', { rows: 3, maxlength: 500, id: 'gwish' });
    var how = h('div', { class: 'how', hidden: true }, h('span', { text: L.people }), h('div', { class: 'step' }, h('button', { type: 'button', 'aria-label': '-', text: '−', on: { click: function () { num = Math.max(1, num - 1); nb.textContent = num; } } }), nb, h('button', { type: 'button', 'aria-label': '+', text: '+', on: { click: function () { num = Math.min(12, num + 1); nb.textContent = num; } } })));
    var pick = function (v, b) { return function () { come = v; [].forEach.call(b.parentNode.children, function (x) { x.setAttribute('aria-pressed', x === b); }); how.hidden = !v; rest.hidden = false; }; };
    var y = h('button', { type: 'button', class: 'pick', 'aria-pressed': 'false', text: L.yes }), n = h('button', { type: 'button', class: 'pick', 'aria-pressed': 'false', text: L.no });
    y.onclick = pick(true, y); n.onclick = pick(false, n);
    var go = h('button', { type: 'submit', class: 'btn main', text: L.send }), rest = h('div', { class: 'rest', hidden: true }, h('label', { for: 'gname', text: L.name }), nm, how, h('label', { for: 'gwish', text: L.wish }), wish, D.wall ? h('p', { class: 'shown', text: L.shown }) : null, go);
    var form = h('form', { novalidate: true, on: { submit: function (e) {
      e.preventDefault(); msg.textContent = ''; if (!nm.value.trim()) { msg.textContent = L.needName; nm.focus(); return; }
      var ok = function () { if (D.wall && wish.value.trim() && root.addWish) root.addWish({ name: nm.value.trim(), wish: wish.value.trim() }); form.replaceChildren(h('p', { class: 'thanks', role: 'status', text: come ? L.sent : L.sentNo })); };
      if (!O.id) return ok(); go.disabled = true;
      fetch('/api/reply', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: O.id, name: nm.value.trim(), come: come, people: come ? num : 0, wish: wish.value.trim() }) }).then(function (r) { if (!r.ok) throw 0; ok(); }).catch(function () { go.disabled = false; msg.textContent = L.fail; });
    } } }, h('div', { class: 'picks' }, y, n), rest, msg);
    return sec('rsvp', h('h2', { text: L.rsvp }), form);
  }
  /* the day, hour by hour: every line starts with a time */
  function plan() {
    var a = (D.plan || '').split('\n').map(function (x) { x = x.trim(); var m = /^(\d{1,2})\s*(?:[:.hg]\s*(\d\d)?)?\s*(am|pm)?\s*[-–:,]?\s+(.+)$/i.exec(x); if (!m) return x ? ['', x] : null; var H = +m[1] % 24; if (m[3]) H = H % 12 + (/pm/i.test(m[3]) ? 12 : 0); return [Words.time(D.lang, ('0' + H).slice(-2) + ':' + (m[2] && +m[2] < 60 ? m[2] : '00')), m[4]]; }).filter(Boolean).slice(0, 10);
    return a.length ? sec('plan', h('h2', { text: L.plan }), h('ol', {}, a.map(function (x) { return h('li', {}, h('b', { text: x[0] }), h('span', { text: x[1] })); }))) : null;
  }
  function dress() { var a = (D.dress || '').split(',').filter(function (x) { return /^#[0-9a-f]{6}$/i.test(x); }); return a.length || D.dressn ? sec('dress', h('h2', { text: L.dress }), a.length ? h('div', { class: 'cols5' }, a.map(function (x) { return h('i', { css: 'background:' + x }); })) : null, p('', D.dressn)) : null; }
  function wishes() {
    if (!D.wall) return null; var box = h('div', { class: 'wl' }), e = sec('wishes', h('h2', { text: L.wishes }), box), card = function (x) { return h('div', { class: 'w1' }, p('', x.wish), h('b', { text: x.name })); }; e.hidden = true;
    root.addWish = function (x) { e.hidden = false; if (e.parentNode) e.parentNode.classList.remove('empty'); box.prepend(card(x)); }; var fill = function (l) { l.forEach(function (x) { box.append(card(x)); }); if (l.length) { e.hidden = false; if (e.parentNode) e.parentNode.classList.remove('empty'); } };
    if (O.id) fetch('/api/wishes?id=' + encodeURIComponent(O.id)).then(function (r) { return r.json(); }).then(function (r) { fill(r.list || []); }).catch(function () {}); else fill(O.wishes || []); return e;
  }
  /* Vietnamese banks read one common kind of QR code (NAPAS). We draw it here, nothing is sent anywhere. */
  var BANK = { vietcombank: 970436, vcb: 970436, techcombank: 970407, tcb: 970407, mbbank: 970422, mb: 970422, acb: 970416, vpbank: 970432, bidv: 970418, vietinbank: 970415, agribank: 970405, tpbank: 970423, sacombank: 970403, vib: 970441, hdbank: 970437, shb: 970443, msb: 970426, ocb: 970448, seabank: 970440, eximbank: 970431, lpbank: 970449, namabank: 970428, ncb: 970419, abbank: 970425, bacabank: 970409, vietbank: 970433, pvcombank: 970412, saigonbank: 970400, kienlongbank: 970452, scb: 970429 };
  function vietqr(bank, no) {
    var b = BANK[(bank || '').toLowerCase().replace(/[^a-z]/g, '')], f = function (i, v) { return i + ('0' + v.length).slice(-2) + v; }; if (!b || !no) return '';
    var s = f('00', '01') + f('01', '11') + f('38', f('00', 'A000000727') + f('01', f('00', '' + b) + f('01', no)) + f('02', 'QRIBFTTA')) + f('53', '704') + f('58', 'VN') + '6304', c = 65535; for (var i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (var j = 0; j < 8; j++) c = (c & 32768 ? c << 1 ^ 4129 : c << 1) & 65535; } return s + ('000' + c.toString(16).toUpperCase()).slice(-4);
  }
  function gift() {
    var l = [[D.g1b, D.g1a, D.g1n], [D.g2b, D.g2a, D.g2n]].filter(function (x) { return x[1]; }); if (!l.length) return null;
    var inside = h('div', { class: 'accs', hidden: true }, l.map(function (x) {
      var q = vietqr(x[0], x[1]), cv = q ? h('canvas', { role: 'img', 'aria-label': 'QR ' + x[0] }) : null; if (q) { var go = function () { g.QR.draw(cv, q, 480); }; if (g.QR) go(); else { var sc = h('script', { src: '/js/qr.js?v=5' }); sc.onload = go; document.head.append(sc); } }
      return h('div', { class: 'acc' }, cv, p('bank', x[0]), h('p', { class: 'no', text: x[1] }), p('', x[2]), h('button', { type: 'button', class: 'btn', text: L.copy, on: { click: function (e) { var b = e.target, ok = function () { b.textContent = L.copied; setTimeout(function () { b.textContent = L.copy; }, 1800); }, old = function () { var t = h('textarea'); t.value = x[1]; document.body.append(t); t.select(); try { if (document.execCommand('copy')) ok(); } catch (z) {} t.remove(); }; if (navigator.clipboard) navigator.clipboard.writeText(x[1]).then(ok).catch(old); else old(); } } })); }));
    var box = h('button', { type: 'button', class: 'giftb', 'aria-label': L.giftb, on: { click: function () { box.classList.add('go'); setTimeout(function () { inside.hidden = false; box.hidden = true; }, still ? 0 : 750); } } }, h('span', { class: 'bx' }, h('i', { class: 'lid' }), h('i', { class: 'bow' }), h('i', { class: 'bo' })), h('span', { class: 'gl', text: L.giftb }));
    return sec('gift', h('h2', { text: L.gift }), box, inside);
  }
  /* these four come after the parts they belong to, in every design */
  function extras(page) { var a = page.querySelectorAll('.s.details'), r = page.querySelector('.s.rsvp'); a = a[a.length - 1]; if (a) a.after.apply(a, [plan(), dress()].filter(Boolean)); if (r) { var host = r.closest('.slab') || r; host.after.apply(host, [wishes(), gift()].filter(Boolean).map(function (x) { return host === r ? x : sec('slab', x); })); } [].forEach.call(page.querySelectorAll('.slab > .s[hidden]'), function (x) { x.parentNode.classList.add('empty'); }); }
  function end() { var two = document.createDocumentFragment(); two.append(sec('end', p('closing', L.closing), names('p')), h('div', { class: 'tail' }, h('a', { class: 'own', href: '/?f=card', target: '_blank', text: L.own }), O.id ? h('button', { class: 'report', type: 'button', text: L.report, on: { click: function (e) { var b = e.target; fetch('/api/report', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: O.id }) }).then(function () { b.textContent = L.reported; b.disabled = true; }); } } }) : null)); return two; }


  /* a slow carousel that turns by itself, and by touch */
  function reel(from) {
    var a = photos().slice(from || 0); if (a.length < 2) return gallery(from); var at = 0, els = a.map(function (u) { return img(u); }), n = h('p', { class: 'nth' }), box = h('div', { class: 'wheel' }, els), x0 = null;
    var set = function () { els.forEach(function (e, i) { var k = (i - at + a.length) % a.length; e.className = k === 0 ? 'c' : k === 1 ? 'r' : k === a.length - 1 ? 'l' : 'z'; }); n.textContent = at + 1 + ' / ' + a.length; }, go = function (k) { at = (at + k + a.length) % a.length; set(); }; set();
    box.addEventListener('pointerdown', function (e) { x0 = e.clientX; }); box.addEventListener('pointerup', function (e) { if (x0 === null) return; var m = e.clientX - x0; x0 = null; go(m > 25 ? -1 : 1); }); if (!still) timers.push(setInterval(function () { if (box.isConnected) go(1); }, 3200)); return sec('gallery reel', h('h2', { text: L.photos }), box, n);
  }
  function fx(kind, n) { if (still || !kind) return null; var f = h('div', { class: 'fx ' + kind, 'aria-hidden': 'true' }); for (var i = 0; i < (n || 11); i++) { var b = h('i', { css: 'left:' + (i * 37 % 100) + '%;--t:' + (9 + i * 5 % 9) + 's;--w:-' + (i * 3 % 13) + 's;--r:' + (i * 67 % 360) + 'deg;--s:' + (.55 + i % 4 * .22) + ';--y:' + (i * 53 % 100) + '%' }); if (kind === 'hys') b.append(hy()); f.append(b); } return f; }
  function shape(kind) { var P = photos(), a = P[0]; if (!a) return null; if (kind === 'env') return h('div', { class: 'fr env2' }, h('span', { class: 'bk' }), img(a, '', 1), h('span', { class: 'ft' }), h('span', { class: 'sl' }, h('b', { text: ini(D.n1) + ini(D.n2) }))); if (kind === 'duo') return h('div', { class: 'fr duo' }, img(a, '', 1), P[1] ? img(P[1], '', 1) : null); return h('div', { class: 'fr ' + kind }, h('span', {}, img(a, '', 1))); }
  function opening(kind, badge) { return function (go) {
    var seal = function () { return badge === 'hy' ? h('span', { class: 'badge' }, hy()) : h('span', { class: 'badge' }, h('b', { text: ini(D.n1) + ' ' + ini(D.n2) })); }, who = h('span', { class: 'who' }, h('em', { text: short(D.n1) }), h('i', { text: amp() }), h('em', { text: short(D.n2) })), to = O.guest ? h('span', { class: 'addr', text: L.dear + ' ' + O.guest }) : null, hint = h('span', { class: 'hint', text: L.tap }), kids;
    if (kind === 'halves') kids = [h('span', { class: 'hv l' }), h('span', { class: 'hv r' }), h('span', { class: 'mid' }, seal(), who, to, hint)];
    else if (kind === 'lids') kids = [h('span', { class: 'ld u' }), h('span', { class: 'ld d' }), h('span', { class: 'mid' }, who, to, hint)];
    else if (kind === 'zoom') kids = [h('span', { class: 'glow' }), h('span', { class: 'mid' }, who, to, hint)];
    else if (kind === 'drape') kids = [h('span', { class: 'glow' }), h('span', { class: 'mid' }, who, to, hint), h('span', { class: 'dr l' }), h('span', { class: 'dr r' })];
    else if (kind === 'iris') kids = [h('span', { class: 'ringa' }), h('span', { class: 'ringb' }), h('span', { class: 'mid' }, who, to, hint)];
    else if (kind === 'post') kids = [h('span', { class: 'ev' }, h('span', { class: 'bk' }), h('span', { class: 'ph' }, photos()[0] ? img(photos()[0], '', 1) : who), h('span', { class: 'ft' }), h('span', { class: 'fl' }), h('span', { class: 'sl' }, h('b', { text: ini(D.n1) + ini(D.n2) }))), to, hint];
    else kids = [h('span', { class: 'cardx' }, seal(), who, h('span', { class: 'dt', text: t().dots }), to, hint)];
    return h('button', { type: 'button', class: 'gate g-' + kind, on: { click: go } }, fx(this.fx, 9), kids); }; }
  function scene(o) {
    o.gate = opening(o.g, o.badge); o.body = function () { var w = t(), hero = o.art
      ? [sec('hero arty', p('lab', L.save), names(), p('hd', w.dots), p('lunar', w.lunar)), photos()[0] ? sec('one framed', shape(o.f)) : null]
      : [sec('hero h-' + o.f, o.badge === 'hy' ? hy() : p('lab', L.save), o.top ? names() : null, shape(o.f), o.top ? null : names(), p('hd', w.dots), p('lunar', w.lunar))];
      return [fx(o.fx)].concat(hero, [sec('slab', words(), families()), sec('slab', details()), count(), reel(photos().length > 2 ? 1 : 0), sec('slab', rsvp()), end()]); }; return o;
  }

  /* ---------- the forms ---------- */
  var T = {
    seal: { photo: 'garden,cafe', name: { en: 'Wax Seal', vi: 'Tem Sáp' }, tag: 'classic simple',
      gate: function (go) { var i1 = ini(D.n1), i2 = ini(D.n2); return h('button', { type: 'button', class: 'gate env', on: { click: go } }, O.guest ? h('span', { class: 'addr', text: L.dear + ' ' + O.guest }) : null, h('span', { class: 'e' }, h('span', { class: 'back' }), h('span', { class: 'letter' }, h('em', { text: short(D.n1) + ' ' + amp() + ' ' + short(D.n2) })), h('span', { class: 'front' }), h('span', { class: 'flap' }), h('span', { class: 'wax' }, h('b', { text: i1 + i2 }))), h('span', { class: 'hint', text: L.tap })); },
      body: function () { return [sec('hero', p('lab', L.save), names(), p('hd', t().dots)), words(), families(), photos()[0] ? sec('one', img(photos()[0])) : null, details(), count(), gallery(1), rsvp(), end()]; } },
    gate: { photo: 'aodai,hoian', name: { en: 'Red Doors', vi: 'Cửa Song Hỷ' }, tag: 'viet',
      gate: function (go) { var side = function (c) { return h('span', { class: 'door ' + c }, h('span', { class: 'panel' }), h('span', { class: 'half' }, hy()), h('span', { class: 'knob' })); }; return h('button', { type: 'button', class: 'gate doors', on: { click: go } }, side('l'), side('r'), O.guest ? h('span', { class: 'addr', text: L.dear + ' ' + O.guest }) : null, h('span', { class: 'hint', text: L.tap })); },
      body: function () { return [sec('hero', hy(), names(), p('hd', t().dots), p('lunar', t().lunar)), families(), words(), photos()[0] ? sec('one', img(photos()[0])) : null, details(), count(), gallery(1), rsvp(), end()]; } },
    mag: { photo: 'india,studio,cafe', name: { en: 'Magazine', vi: 'Tạp Chí' }, tag: 'simple', needs: 1,
      body: function () { var w = t(), P = photos(); return [
        h('section', { class: 's hero' }, img(P[0], 'bg', 1), h('div', { class: 'mast', text: D.lang === 'vi' ? 'Cưới' : 'Wed' }), h('div', { class: 'strip' }, h('span', { text: L.issue }), h('span', { text: w.dots })), h('div', { class: 'lines' }, names(), p('', L.married2), p('', [D.venue, w.time].filter(Boolean).join(', ')))),
        words(), P[1] ? sec('spread', img(P[1]), h('div', { class: 'big', text: w.d + '/' + w.m })) : null, details(), count(), families(), P[2] ? gallery(2) : null, rsvp(), end()]; } },
    pass: { photo: 'travel,beach', name: { en: 'Boarding Pass', vi: 'Vé Máy Bay' }, tag: 'fun',
      gate: function (go) { var w = t(), code = function (s) { return (s || '').normalize('NFD').replace(/đ/gi, 'D').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'YOU'; }, cell = function (a, b) { return h('span', { class: 'cell' }, h('small', { text: a }), h('b', { text: b })); };
        return h('button', { type: 'button', class: 'gate ticket', on: { click: go } }, h('span', { class: 'tk' }, h('span', { class: 'top' }, h('span', { text: 'JUST MARRIED AIR' }), svg('<svg viewBox="0 0 24 24" width="26" fill="currentColor" aria-hidden="true"><path d="M21 16v-2l-8-5V3.500a1.500 1.500 0 0 0-3 0V9l-8 5v2l8-2.500V19l-2 1.500V22l3.500-1 3.500 1v-1.500L13 19v-5.500z"/></svg>')), h('span', { class: 'route' }, h('span', {}, h('b', { text: code(short(D.n1)) }), h('small', { text: short(D.n1) })), h('i'), h('span', {}, h('b', { text: code(short(D.n2)) }), h('small', { text: short(D.n2) }))), h('span', { class: 'cells' + (O.guest ? '' : ' three') }, O.guest ? cell(L.guest, O.guest) : null, cell(L.date, w.d + '.' + w.m + '.' + w.y), cell(L.time, D.time || '--:--'), cell(L.seat, L.seatV))), h('span', { class: 'stub' }, h('span', { class: 'bars' }), h('span', { class: 'hint', text: L.tear }))); },
      body: function () { return [sec('hero', p('lab', L.married2), names(), p('hd', t().dots)), photos()[0] ? sec('one', img(photos()[0])) : null, words(), count(), details(), families(), gallery(1), rsvp(), end()]; } },
    booth: { photo: 'scooter,cafe,garden,travel', name: { en: 'Photo Booth', vi: 'Ảnh Lấy Liền' }, tag: 'fun', needs: 1,
      gate: function (go) { var P = photos(), s = h('span', { class: 'strip' }); for (var i = 0; i < 3; i++) s.append(img(P[i % P.length], '', 1)); s.append(h('em', { text: short(D.n1) + ' ' + amp() + ' ' + short(D.n2) })); return h('button', { type: 'button', class: 'gate booth', on: { click: go } }, h('span', { class: 'sign', text: L.married2 }), h('span', { class: 'slot' }), h('span', { class: 'mask' }, s), h('span', { class: 'hint', text: L.tap })); },
      body: function () { var P = photos(); return [sec('hero', h('div', { class: 'pola a' }, img(P[0], '', 1), p('', t().dots)), P[1] ? h('div', { class: 'pola b' }, img(P[1], '', 1), p('', L.photos)) : null, names()), words(), count(), details(), families(), gallery(2), rsvp(), end()]; } },
    sky: { photo: 'stars,beach', name: { en: 'Under the Stars', vi: 'Dưới Trời Sao' }, tag: 'classic',
      gate: function (go) { return h('button', { type: 'button', class: 'gate night', on: { click: go } }, svg('<svg viewBox="0 0 300 300" aria-hidden="true"><path class="ln" pathLength="1" d="M150 236 L78 162 L70 112 L104 84 L150 116 L196 84 L230 112 L222 162 Z"/><g class="st">' + [[150, 236], [78, 162], [70, 112], [104, 84], [150, 116], [196, 84], [230, 112], [222, 162]].map(function (a) { return '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="4"/>'; }).join('') + '</g></svg>'), h('span', { class: 'in', text: ini(D.n1) + '  ' + ini(D.n2) }), O.guest ? h('span', { class: 'addr', text: L.dear + ' ' + O.guest }) : null, h('span', { class: 'hint', text: L.tap })); },
      body: function () { return [sec('hero', p('lab', L.save), names(), p('hd', t().dots)), words(), count(), details(), families(), gallery(), rsvp(), end()]; } },
    bloom: { photo: 'garden,hoian', name: { en: 'Falling Petals', vi: 'Hoa Rơi' }, tag: 'classic',
      gate: function (go) { return h('button', { type: 'button', class: 'gate garden', on: { click: go } }, h('span', { class: 'ring' }, h('em', { text: short(D.n1) }), h('i', { text: amp() }), h('em', { text: short(D.n2) })), O.guest ? h('span', { class: 'addr', text: L.dear + ' ' + O.guest }) : null, h('span', { class: 'hint', text: L.tap })); },
      body: function () { var f = h('div', { class: 'petals', 'aria-hidden': 'true' }); if (!still) for (var i = 0; i < 14; i++) f.append(h('i', { css: 'left:' + (i * 37 % 100) + '%;animation-duration:' + (9 + i * 5 % 9) + 's;animation-delay:-' + (i * 3 % 13) + 's;--r:' + (i * 67 % 360) + 'deg;--s:' + (.6 + i % 4 * .2) })); return [f, sec('hero', p('lab', L.save), names(), p('hd', t().dots)), words(), photos()[0] ? sec('one', img(photos()[0])) : null, families(), details(), count(), gallery(1), rsvp(), end()]; } },
    chat: { photo: 'hoian,scooter', name: { en: 'We Have News', vi: 'Có Tin Vui' }, tag: 'fun',
      body: function () {
        var w = t(), P = photos(), me = O.guest || '', list = h('div', { class: 'msgs' }), at = 0, q = [];
        var them = function (x) { q.push({ e: h('div', { class: 'b in' }, x) }); }, you = function (s) { q.push({ e: h('div', { class: 'b out', text: s }), you: 1 }); };
        them((me ? me + '! ' : '') + L.newq); them(L.married2 + ' 💍'); if (P[0]) q.push({ e: h('div', { class: 'b in pic' }, img(P[0], '', 1)) }); you(L.wowq); if (D.msg) them(D.msg); you(L.whenq);
        them(w.wd + ', ' + (D.lang === 'vi' ? w.long.toLowerCase() : w.long) + (w.time ? ', ' + w.time : '')); if (w.lunar) them(w.lunar); you(L.whereq);
        if (D.e1time || D.e1place) them(L.ceremony + ': ' + [Words.time(D.lang, D.e1time), D.e1place].filter(Boolean).join(', '));
        q.push({ e: h('div', { class: 'b in place' }, h('strong', { text: D.venue }), h('span', { text: D.addr }), h('a', { class: 'btn', href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent([D.venue, D.addr].filter(Boolean).join(', ')), target: '_blank', rel: 'noopener', text: L.map })) });
        P.slice(1).forEach(function (u) { q.push({ e: h('div', { class: 'b in pic' }, img(u)) }); }); if (D.note) them(D.note); them(L.comeq);
        var after = h('div', { class: 'after', hidden: !O.skip }, rsvp(), count(), sec('details', calendar(), google()), families(), end());
        if (O.skip || still) { q.forEach(function (m) { list.append(m.e); }); after.hidden = false; }
        else { var dots = h('div', { class: 'b in dots' }, h('i'), h('i'), h('i')), next = function () { dots.remove(); if (!list.isConnected && at) return; if (at < q.length) { list.append(q[at].e); at++; if (at < q.length && !q[at].you) list.append(dots); if (at > 4) (list.lastChild).scrollIntoView({ block: 'end', behavior: 'smooth' }); timers.push(setTimeout(next, at < q.length && q[at].you ? 650 : 1000)); } else after.hidden = false; }; timers.push(setTimeout(next, 500)); }
        return [h('header', { class: 'bar' }, h('span', { class: 'av' }, P[0] ? img(P[0], '', 1) : h('b', { text: ini(D.n1) + ini(D.n2) })), h('span', {}, h('h1', { text: short(D.n1) + ' ' + amp() + ' ' + short(D.n2) }), h('small', { text: L.online }))), list, after];
      } }
    ,
    book: { photo: 'garden,hoian', name: { en: 'Storybook', vi: 'Truyện Cổ Tích' }, tag: 'classic fine',
      gate: function (go) { return h('button', { type: 'button', class: 'gate tale', on: { click: go } }, h('span', { class: 'bk' }, h('span', { class: 'pages' }, h('em', { text: L.married2 })), h('span', { class: 'cover' }, h('span', { class: 'plate' }, h('em', { text: short(D.n1) }), h('i', { text: amp() }), h('em', { text: short(D.n2) })))), O.guest ? h('span', { class: 'addr', text: L.dear + ' ' + O.guest }) : null, h('span', { class: 'hint', text: L.tap })); },
      body: function () { return [sec('hero', p('lab', L.married2), names(), p('hd', t().dots)), words(), photos()[0] ? sec('one', img(photos()[0])) : null, details(), families(), count(), gallery(1), rsvp(), end()]; } },
    river: { photo: 'hoian,beach', name: { en: 'River Lanterns', vi: 'Thả Đèn Hoa Đăng' }, tag: 'viet classic fine',
      gate: function (go) { var f = h('span', { class: 'float' }); for (var i = 0; i < 9; i++) f.append(h('span', { class: 'lamp', css: '--x:' + [50, 22, 76, 36, 64, 12, 88, 46, 58][i] + '%;--d:' + i * .11 + 's;--k:' + [1, .55, .6, .42, .46, .36, .34, .3, .28][i] })); return h('button', { type: 'button', class: 'gate water', on: { click: go } }, f, h('span', { class: 'in', text: short(D.n1) + ' ' + amp() + ' ' + short(D.n2) }), O.guest ? h('span', { class: 'addr', text: L.dear + ' ' + O.guest }) : null, h('span', { class: 'hint', text: L.release })); },
      body: function () { return [sec('hero', p('lab', L.save), names(), p('hd', t().dots), p('lunar', t().lunar)), words(), families(), count(), photos()[0] ? sec('one', img(photos()[0])) : null, details(), gallery(1), rsvp(), end()]; } },
    vinyl: { photo: 'scooter,city,cafe', name: { en: 'Our Song', vi: 'Đĩa Than' }, tag: 'fun',
      gate: function (go) { return h('button', { type: 'button', class: 'gate player', on: { click: go } }, h('span', { class: 'sleeve' }, h('span', { class: 'disc' }, h('b', { text: ini(D.n1) + '&' + ini(D.n2) })), h('span', { class: 'jacket' }, h('em', { text: short(D.n1) }), h('em', { text: short(D.n2) }))), O.guest ? h('span', { class: 'addr', text: L.dear + ' ' + O.guest }) : null, h('span', { class: 'hint', text: L.playit })); },
      body: function () { var P = photos(); return [sec('hero', h('div', { class: 'spin', 'aria-hidden': 'true' }, h('span', {}, P[0] ? img(P[0], '', 1) : h('b', { text: ini(D.n1) + '&' + ini(D.n2) }))), names(), p('hd', t().dots)), words(), count(), P[0] ? sec('one', img(P[0])) : null, details(), families(), gallery(1), rsvp(), end()]; } },
    film: { photo: 'cafe,city,studio', name: { en: 'Old Cinema', vi: 'Rạp Chiếu Phim' }, tag: 'fun simple', needs: 1,
      gate: function (go) { return h('button', { type: 'button', class: 'gate leader', on: { click: go } }, h('span', { class: 'reel' }, h('b', { text: '3' }), h('b', { text: '2' }), h('b', { text: '1' })), O.guest ? h('span', { class: 'addr', text: L.dear + ' ' + O.guest }) : null, h('span', { class: 'hint', text: L.tap })); },
      body: function () { var P = photos(), w = t(); return [h('section', { class: 's hero' }, img(P[0], '', 1), names(), p('hd', w.dots)), words(), h('section', { class: 's credits' }, [[L.bride, D.sw ? D.n2 : D.n1], [L.groom, D.sw ? D.n1 : D.n2], [L.date, w.long], [L.time, w.time], [L.where, D.venue]].map(function (r) { return r[1] ? h('div', {}, h('span', { text: r[0] }), h('b', { text: r[1] })) : null; }).filter(Boolean)), count(), details(), families(), gallery(1), rsvp(), end()]; } },
    plain: { photo: 'beach', name: { en: 'Only Words', vi: 'Giản Dị' }, tag: 'simple',
      body: function () { var w = t(); return [sec('hero', h('div', { class: 'thread', 'aria-hidden': 'true' }), names(), p('hd', w.wd), p('hd2', w.d + ' / ' + w.m + ' / ' + w.y)), words(), photos()[0] ? sec('one', img(photos()[0])) : null, details(), families(), count(), gallery(1), rsvp(), end()]; } },
    scratch: { photo: 'scooter,beach,cafe', name: { en: 'Scratch Card', vi: 'Thẻ Cào' }, tag: 'fun simple',
      gate: function (go) {
        var w = t(), cv = h('canvas', { width: 600, height: 380 }), card = h('div', { class: 'card' }, h('p', { text: w.wd }), h('strong', { text: w.d + '.' + w.m + '.' + w.y }), h('p', { text: w.time }), cv), done = false, x = cv.getContext('2d'), n = 0, last = null;
        var g1 = x.createLinearGradient(0, 0, 600, 380); ['#f2b8a0', '#fbe0d2', '#e79a80', '#f9d5c4', '#e79a80'].forEach(function (c, i) { g1.addColorStop(i / 4, c); }); x.fillStyle = g1; x.fillRect(0, 0, 600, 380); x.fillStyle = 'rgba(255,255,255,.55)'; for (var i = 0; i < 60; i++) { x.beginPath(); x.arc(i * 97 % 600, i * 61 % 380, 2 + i % 4, 0, 7); x.fill(); } x.globalCompositeOperation = 'destination-out'; x.lineWidth = 74; x.lineCap = x.lineJoin = 'round';
        var fin = function () { if (done) return; done = true; cv.style.opacity = 0; setTimeout(go, 1100); }, at = function (e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * 600 / r.width, (e.clientY - r.top) * 380 / r.height]; };
        cv.onpointerdown = function (e) { last = at(e); try { cv.setPointerCapture(e.pointerId); } catch (z) {} }; cv.onpointermove = function (e) { if (!last) return; var q = at(e); x.beginPath(); x.moveTo(last[0], last[1]); x.lineTo(q[0], q[1]); x.stroke(); last = q; if (++n % 9 === 0) { var a = x.getImageData(0, 0, 600, 380).data, c = 0, m = 0; for (var i = 3; i < a.length; i += 160) { m++; if (a[i] < 60) c++; } if (c / m > .42) fin(); } }; cv.onpointerup = cv.onpointercancel = function () { last = null; };
        return h('div', { class: 'gate foil' }, h('span', { class: 'in', text: short(D.n1) + ' ' + amp() + ' ' + short(D.n2) }), O.guest ? h('span', { class: 'addr', text: L.dear + ' ' + O.guest }) : null, h('span', { class: 'hint', text: L.scratch }), card, h('button', { type: 'button', class: 'btn', text: L.open, on: { click: fin } })); },
      body: function () { var P = photos(); return [sec('hero', p('lab', L.married2), names(), p('hd', t().dots)), P[0] ? sec('one', img(P[0])) : null, words(), count(), details(), families(), gallery(1), rsvp(), end()]; } },
    /* scenes: painted or framed, always moving */
    silk: scene({ photo: 'garden,cafe,studio,city', name: { en: 'Red Envelope', vi: 'Phong Thư Đỏ' }, tag: 'classic simple', g: 'post', f: 'env', fx: 'petal', badge: '', art: 0, top: 1 }),
    joy: scene({ photo: 'aodai,hoian,scooter,beach', name: { en: 'Red Happiness', vi: 'Song Hỷ Đỏ' }, tag: 'viet', g: 'cards', f: 'scal', fx: 'hys', badge: 'hy', art: 0, top: 1 }),
    jade: scene({ photo: 'hoian,aodai,travel,garden', name: { en: 'Jade Happiness', vi: 'Song Hỷ Ngọc' }, tag: 'viet simple', g: 'halves', f: 'arch', fx: 'gold', badge: 'hy', art: 0, top: 0 }),
    loan: scene({ photo: 'aodai,studio,hoian', name: { en: 'Phoenix Gate', vi: 'Cổng Long Phụng' }, tag: 'viet fine', g: 'halves', f: 'arch', fx: 'gold', badge: 'hy', art: 1, top: 0 }),
    sen: scene({ photo: 'hoian,aodai,travel', name: { en: 'Lotus Morning', vi: 'Sớm Đầm Sen' }, tag: 'viet fine', g: 'iris', f: 'oval', fx: 'petal', badge: '', art: 1, top: 0 }),
    men: scene({ photo: 'studio,aodai,beach', name: { en: 'Blue Vase', vi: 'Men Lam' }, tag: 'classic fine', g: 'halves', f: 'scal', fx: 'petal', badge: '', art: 1, top: 0 }),
    ngoc: scene({ photo: 'hoian,aodai,studio', name: { en: 'Moonlit Pearl', vi: 'Ánh Ngọc Trai' }, tag: 'viet fine', g: 'iris', f: 'oval', fx: 'bubble', badge: '', art: 1, top: 0 }),
    xuan: scene({ photo: 'aodai,hoian,scooter', name: { en: 'Spring Apricot', vi: 'Mai Vàng Ngày Xuân' }, tag: 'viet', g: 'drape', f: 'arch', fx: 'petal', badge: '', art: 1, top: 0 }),
    tim: scene({ photo: 'garden,travel', name: { en: 'Wisteria Walk', vi: 'Giàn Tử Đằng' }, tag: 'classic', g: 'drape', f: 'oval', fx: 'petal', badge: '', art: 1, top: 0 }),
    kinh: scene({ photo: 'city,garden,studio', name: { en: 'Window Light', vi: 'Ánh Kính Màu' }, tag: 'classic fine', g: 'halves', f: 'arch', fx: 'gold', badge: '', art: 1, top: 0 }),
    cung: scene({ photo: 'india,studio,travel', name: { en: 'Palace Doors', vi: 'Cung Điện' }, tag: 'classic fine', g: 'halves', f: 'mogul', fx: 'gold', badge: '', art: 1, top: 0 }),
    theu: scene({ photo: 'garden,travel,cafe', name: { en: 'Stitched Love', vi: 'Thêu Tay' }, tag: 'classic fine', g: 'cards', f: 'oval', fx: 'leaf', badge: '', art: 1, top: 0 }),
    ren: scene({ photo: 'beach,garden,travel', name: { en: 'Paper Lace', vi: 'Giấy Cắt Ren' }, tag: 'classic fine', g: 'iris', f: 'scal', fx: 'heart', badge: '', art: 1, top: 0 }),
    trang: scene({ photo: 'studio,city,cafe,beach', name: { en: 'White Room', vi: 'Căn Phòng Trắng' }, tag: 'classic simple', g: 'cards', f: 'duo', fx: 'bubble', badge: '', art: 0, top: 1 })
  };

  /* the painted collection */
  (function () { var css = MORE.map(function (m) {
    var c = m.c, a = m.at, q = a[3] < 72 ? 1 : 0; T[m.id] = scene({ photo: m.photo, name: m.name, tag: m.tag, g: m.g, f: m.f, fx: m.fx, badge: '', art: 1, top: 0 }); T[m.id].more = 1;
    return '.inv.t-' + m.id + '{--art:url(/img/art-' + m.id + '.jpg);--ink:' + c[0] + ';--acc:' + c[1] + ';--bg:' + c[2] + ';--out:' + c[3] + ';--gold:' + c[4] + ';--panel:' + c[5] + ';--pi:' + (c[6] || c[0]) + ";--gi:" + c[0] + ";--ci:" + (c[6] || c[0]) + ';--cb:' + c[5] + ";--head:'" + m.fonts[0] + "';--body:'" + m.fonts[1] + "';--f1:" + m.p[0] + ';--f2:' + (m.p[1] || m.p[0]) + ';--c1:' + c[1] + ';--c2:color-mix(in srgb,' + c[1] + ' 72%,#fff);--e1:' + c[1] + ';--e2:color-mix(in srgb,' + c[1] + ' 72%,#000);--e3:color-mix(in srgb,' + c[1] + ' 88%,#fff);--bd:' + c[1] + ';--gb:' + (m.x.gb ? 'linear-gradient(transparent 112vw,var(--bg) 136vw),' : '') + 'var(--art) 50% ' + (m.x.gb ? '0/100% auto no-repeat' : (q ? '100%' : '50%') + '/cover') + ' var(--bg);--l:' + a[0] + '%;--r:' + (100 - a[2]) + '%;--t:' + a[1] * 1.412 + '%;--b:' + (100 - a[3]) * 1.412 + '%;--mt:' + (m.x.gb || ((a[1] + a[3]) / 2 - 50) * .95) + 'vh;--nm:' + (c[7] || c[1]) + (m.x.big ? ';--big:' + m.x.big + 'px' : '') + (m.x.fs ? ';font-size:' + m.x.fs + 'px' : '') + (c[8] ? ';--on:' + c[8] : '') + '}';
  }).join('\n'), e = document.createElement('style'); e.textContent = css; document.head.append(e); })();

  /* long names: smaller letters first, a second line only when they are very long */
  function fit() { if (!root) return; [].forEach.call(root.querySelectorAll('.names, .ring, .plate, .jacket, .who, .e .letter em, .gate .strip em'), function (n) {
    n.style.fontSize = ''; var kids = n.matches('.ring, .plate, .jacket, .who') ? n.querySelectorAll('em') : n.children.length ? n.querySelectorAll('span') : [n], max = n.closest('.letter') ? n.closest('.letter').clientWidth - 24 : n.clientWidth || n.parentNode.clientWidth, k = 1; [].forEach.call(kids, function (x) { var d = x.style.display; x.style.whiteSpace = 'nowrap'; x.style.display = 'inline-block'; x.style.fontSize = ''; k = Math.min(k, max / x.offsetWidth); x.style.display = d; x.style.whiteSpace = ''; });
    if (k < 1) { k = Math.max(.5, k * .97); if (n.matches('.ring, .plate, .jacket, .who')) [].forEach.call(kids, function (x) { x.style.fontSize = parseFloat(getComputedStyle(x).fontSize) * k + 'px'; }); else n.style.fontSize = parseFloat(getComputedStyle(n).fontSize) * k + 'px'; } }); }
  addEventListener('resize', fit);
  var audio, btn;
  function music() {
    if (audio) { audio.pause(); audio = null; } if (btn) { btn.remove(); btn = null; } if (!D.music || !/^\d\d$/.test(D.music) || O.quiet) return;
    audio = new Audio('/music/' + D.music + '.m4a'); audio.loop = true; audio.volume = .55; btn = h('button', { type: 'button', class: 'sound', 'aria-label': L.music, 'aria-pressed': 'false', text: '♫', on: { click: function () { if (audio.paused) play(); else { audio.pause(); btn.setAttribute('aria-pressed', 'false'); } } } }); root.append(btn);
  }
  function play() { if (audio) audio.play().then(function () { btn && btn.setAttribute('aria-pressed', 'true'); }).catch(function () {}); }

  /* o: {id, guest, sample: [photo addresses], skip: already opened, quiet: no music, onopen} */
  function mount(el, d, o) {
    el.addWish = null;
    timers.forEach(function (x) { clearInterval(x); clearTimeout(x); }); timers = []; root = el; D = d; O = o || {}; L = Words.W[d.lang] || Words.W.en; var th = T[d.tpl] || T.seal;
    document.documentElement.lang = d.lang; root.className = 'inv t-' + (T[d.tpl] ? d.tpl : 'seal') + (th.more ? ' more' : ''); var page = h('main', { class: 'sheet' }, th.body().filter(Boolean)); extras(page); root.replaceChildren(page); music(); setTimeout(fit, 0); if (document.fonts) document.fonts.ready.then(fit);
    var show = function () { if (still || O.skip || !('IntersectionObserver' in window)) return; var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('wait'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' }); [].forEach.call(page.querySelectorAll('.s:not(.hero):not(.slab .s)'), function (s) { s.classList.add('wait'); io.observe(s); }); };
    if (th.gate && !O.skip) { root.classList.add('shut'); page.inert = true; var gt = th.gate(function () { if (gt.classList.contains('go')) return; gt.classList.add('go'); play(); setTimeout(function () { root.classList.remove('shut'); page.inert = false; scrollTo(0, 0); show(); O.onopen && O.onopen(); }, still ? 50 : 1300); setTimeout(function () { gt.remove(); }, still ? 60 : 2400); }); root.append(gt); } else { show(); if (!O.skip) document.addEventListener('pointerdown', play, { once: true }); }
  }
  g.Invite = { mount: mount, T: T, vietqr: vietqr };
})(window);
