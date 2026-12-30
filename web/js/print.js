/* Twelve printed invitations, drawn on a canvas. Unit = 0.1 mm. Cards print at 105 x 147 mm with 3 mm bleed; this file draws the cover, suite.js the other sides. */
(function (g) {
  'use strict';
  var W = 1270, H = 1778, B = 37, c, D, IM;

  /* ---------- text ---------- */
  function font(o, s) { return (o.i ? 'italic ' : '') + (o.w || 400) + ' ' + s + 'px "' + o.f + '", "Be Vietnam Pro", sans-serif'; }
  function width(t, o, s) { c.font = font(o, s); var n = c.measureText(t).width; return o.t ? n + o.t * s * (Array.from(t).length - 1) : n; }
  function put(t, x, y, o, s) {
    if (D && D.bare) return 0;
    c.font = font(o, s); c.fillStyle = o.c || '#000'; c.textBaseline = 'alphabetic';
    var w = width(t, o, s), a = o.a || 'c', X = a === 'c' ? x - w / 2 : a === 'r' ? x - w : x;
    c.font = font(o, s); c.textAlign = 'left';
    if (!o.t) { c.fillText(t, X, y); return w; }
    Array.from(t).forEach(function (ch) { c.fillText(ch, X, y); X += c.measureText(ch).width + o.t * s; }); return w;
  }
  function one(t, x, y, o) { t = (o.up ? up(t) : t).normalize('NFC'); var s = o.s, w = width(t, o, s); if (o.max && w > o.max) s *= o.max / w; put(t, x, y, o, s); return s; }
  function up(t) { return t.toLocaleUpperCase(D.lang === 'vi' ? 'vi' : D.lang); }
  function wrap(t, o, s, max) {
    var out = []; t.split('\n').forEach(function (p) {
      var ws = p.split(/\s+/).filter(Boolean); if (!ws.length) return;
      var go = function (m) { var L = [], l = ''; ws.forEach(function (w) { var n = l ? l + ' ' + w : w; if (l && width(n, o, s) > m) { L.push(l); l = w; } else l = n; }); L.push(l); return L; };
      var best = go(max), n = best.length; if (n > 1) for (var m = max * .95; m > max * .4; m *= .95) { var q = go(m); if (q.length > n || q.some(function (x) { return width(x, o, s) > max; })) break; best = q; }
      out = out.concat(best);
    }); return out;
  }
  /* A column of text blocks. If the words are long, the whole column gets smaller, so nothing ever runs off the card. */
  function stack(items, x, y, w, h, al, dry, grow) {
    if (D && D.bare) return { top: y, bottom: y, k: 1 };
    items = items.filter(function (i) { return i && (i.draw || (i.text && i.text.trim())); });
    var k = grow || (D && D.cover ? 1.62 : 1.28), m, tot;
    for (var n = 0; n < 60; n++) {
      tot = 0; m = items.map(function (it, i) {
        var gap = i ? (it.g === undefined ? 34 : D && D.cover && it.text === D.cd ? Math.max(30, it.g) : it.g) * k : 0; if (it.draw) { tot += gap + it.h * k; return { gap: gap }; }
        var s = it.s * k, t = (it.up ? up(it.text) : it.text).normalize('NFC'), L;
        if (it.fit) { L = [t]; var ww = width(t, it, s), M = (it.max || 1) * w; if (ww > M) s *= M / ww; } else L = wrap(t, it, s, (it.max || 1) * w);
        var big = Math.max.apply(null, L.map(function (l) { return width(l, it, s); })); if (big > w) s *= w / big;
        var lh = s * (it.lh || 1.4); tot += gap + lh * L.length; return { gap: gap, s: s, L: L, lh: lh };
      }); if (tot <= h * (k > 1 ? .9 : 1)) break; k *= .97;
    }
    var Y = al === 't' ? y : al === 'b' ? y + h - tot : y + (h - tot) / 2; if (dry) return Y;
    items.forEach(function (it, i) { var q = m[i]; Y += q.gap; if (it.draw) { c.save(); it.draw(x, Y, w, it.h * k, k); c.restore(); Y += it.h * k; return; }
      q.L.forEach(function (l) { put(l, it.a === 'l' ? x : it.a === 'r' ? x + w : x + w / 2, Y + q.lh / 2 + q.s * .34, it, q.s); Y += q.lh; }); });
    return { top: al === 't' ? y : Y - tot, bottom: Y, k: k };
  }

  /* ---------- drawing ---------- */
  function fill(col) { c.fillStyle = col; c.fillRect(-B, -B, W + 2 * B, H + 2 * B); }
  function cover(im, x, y, w, h, fy, fx) { if (!im) return; var s = Math.max(w / im.width, h / im.height), sw = w / s, sh = h / s; c.imageSmoothingQuality = 'high'; c.drawImage(im, (im.width - sw) * (fx === undefined ? .5 : fx), (im.height - sh) * (fy === undefined ? .5 : fy), sw, sh, x, y, w, h); }
  function line(a, b, x, y, col, lw) { c.strokeStyle = col; c.lineWidth = lw || 2; c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); }
  function rect(x, y, w, h, col, lw) { c.strokeStyle = col; c.lineWidth = lw || 2; c.strokeRect(x, y, w, h); }
  function rule(col, len, lw, h) { return { h: h || 4, draw: function (x, y, w) { line(x + w / 2 - len / 2, y, x + w / 2 + len / 2, y, col, lw || 2); } }; }
  /* double happiness, cut like paper */
  function hy(x, y, s, col) { c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.fillStyle = col; c.beginPath();
    var R = function (a, b, w, h) { c.rect(a, b, w, h); };
    [-1, 1].forEach(function (d) { var X = function (a, w) { return d < 0 ? -a - w : a; };
      R(X(2, 44), -46, 44, 6.5); R(X(21, 6.5), -50, 6.5, 17); R(X(8, 32), -35, 32, 6);
      R(X(9, 30), -25, 30, 6); R(X(9, 6), -25, 6, 18); R(X(33, 6), -25, 6, 18); R(X(9, 30), -11, 30, 6);
      R(X(13, 6), -3, 6, 9); R(X(29, 6), -3, 6, 9);
      R(X(8, 32), 18, 32, 6); R(X(8, 6), 18, 6, 27); R(X(34, 6), 18, 6, 27); R(X(8, 32), 40, 32, 6.5); });
    R(-48, 7, 96, 6.5); c.fill(); c.restore(); }
  function clip(fn, draw) { c.save(); c.beginPath(); fn(); c.clip(); draw(); c.restore(); }
  function arch(x, y, w, h) { c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
  function bow(x, y, s, col, sh) { c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round';
    var P = function (d, f) { var p = new Path2D(d); c.fillStyle = f; c.fill(p); };
    [1, -1].forEach(function (m) { c.save(); c.scale(m, 1);
      P('M2 4 C18 26 26 60 20 92 L36 82 L44 98 C48 62 34 24 8 0Z', col); P('M6 6 C20 30 28 58 26 84 L30 82 C32 54 24 26 10 4Z', sh);
      P('M0 0 C24 -34 70 -44 84 -24 C96 -4 78 26 50 24 C28 22 12 12 0 0Z', col); P('M8 0 C30 -18 58 -24 68 -14 C74 -4 60 12 44 12 C28 12 18 8 8 0Z', sh); P('M4 -1 C28 -12 48 -14 60 -10 C44 -8 24 -4 6 3Z', col); c.restore(); });
    P('M-9 -9 C-4 -12 4 -12 9 -9 C12 -3 12 5 9 10 C4 13 -4 13 -9 10 C-12 5 -12 -3 -9 -9Z', col); P('M-3 -9 C-5 -2 -5 4 -3 10 L0 10 C-2 4 -2 -2 0 -9Z', sh); c.restore(); }

  /* ---------- words shared by all cards ---------- */
  function say(d) {
    var L = Words.W[d.lang], L2 = d.lang2 && d.lang2 !== d.lang ? Words.W[d.lang2] : null, t = Words.when(d.lang, d.date, d.time), vi = d.lang === 'vi';
    var o = { L: L, of: d.sw ? L.of2 : L.of, of2: d.sw ? L.of : L.of2, vi: vi, n1: d.n1 || '', n2: d.n2 || '', t: t, and: vi ? '&' : L.and };
    o.pa = [d.p1a, d.p1b].filter(Boolean).join('\n'); o.pb = [d.p2a, d.p2b].filter(Boolean).join('\n');
    o.announce = d.guest && !vi ? '' : L.announce; o.invite = d.guest ? (vi ? L.guestline : '') : L.invite;
    o.guest = d.guest ? (vi ? L.inviteG + '\n' : L.inviteG + '\n') + d.guest : '';
    if (d.msg) o.invite = d.msg + (d.guest && vi ? '' : '');
    o.second = L2 ? (d.guest ? '' : L2.announce + ' ' + L2.invite.replace(/\n/g, ' ')) : '';
    o.clock = t.time ? (vi ? 'Vào lúc ' + t.time + ', ' + t.wd : t.wd + (d.lang === 'en' ? ' at ' : d.lang === 'fr' ? ' à ' : d.lang === 'es' ? ' a las ' : ' um ') + t.time) : t.wd;
    o.date = t.long; o.second2 = L2 ? (function () { var q = Words.when(d.lang2, d.date, d.time); return q.wd + ', ' + q.long + (q.time ? ', ' + q.time : ''); })() : '';
    o.venue = d.venue || ''; o.addr = d.addr || ''; o.note = d.note || '';
    o.first = d.e1time || d.e1place ? L.ceremony + ': ' + [Words.time(d.lang, d.e1time), d.e1place].filter(Boolean).join(', ') : '';
    if (d.cover) { d.cd = o.date; o.announce = L.wed; o.invite = o.guest = o.second = o.first = o.clock = o.second2 = o.venue = o.addr = o.note = o.pa = o.pb = ''; t = o.t = Object.assign({}, t, { lunar: '', time: '', wd: '' }); }
    if (d.bare) o.n1 = o.n2 = '';
    return o;
  }
  function S(text, f, s, col, x) { var o = { text: text, f: f, s: s, c: col }; for (var k in x || {}) o[k] = x[k]; return o; }
  /* two families side by side */
  function families(o, f, col, s, w) { if (!o.pa && !o.pb) return null; var n = Math.max(o.pa.split('\n').length, o.pb.split('\n').length, 1), hh = (s * 1.35) * (n + 1);
    return { h: hh, g: 0, draw: function (x, y, W_, h, k) { [[o.pa, o.of, .24], [o.pb, o.of2, .76]].forEach(function (p) { if (!p[0]) return; var X = x + W_ * p[2], q = s * k;
      one(p[1], X, y + q, { f: f, s: q * .86, c: col, w: w || 400, i: true, max: W_ * .46 }); p[0].split('\n').forEach(function (l, i) { one(l, X, y + q * (2.35 + i * 1.35), { f: f, s: q, c: col, w: w || 400, max: W_ * .47 }); }); }); } }; }
  /* day in the middle, month and year at the sides */
  function bigdate(o, f, col, s, x) { x = x || {}; return { h: s * 1.02, g: x.g, draw: function (X, y, w, h, k) { var q = s * k, m = X + w / 2, b = y + q * .84, L = x.l || f, z = q * (x.r || .36);
    var dw = width(o.t.d, { f: f, w: x.w }, q); one(o.t.d, m, b, { f: f, s: q, c: col, w: x.w }); var gap = dw / 2 + q * .34, side = Math.min(w / 2 - gap, q * 2.5);
    one(o.vi ? 'Tháng ' + o.t.m : o.t.mon, m - gap - side / 2 + q * .05, b - q * .24, { f: L, s: z, c: col, w: x.lw, t: x.t, up: x.up, max: side * .86 }); one(o.t.y, m + gap + side / 2 - q * .05, b - q * .24, { f: L, s: z, c: col, w: x.lw, t: x.t, max: side * .86 });
    line(m - gap + q * .08, b - q * .68, m - gap + q * .08, b + q * .02, col, 2.5 * k); line(m + gap - q * .08, b - q * .68, m + gap - q * .08, b + q * .02, col, 2.5 * k); } }; }

  var T = [];
  function add(id, tag, photo, name, fonts, draw) { T.push({ id: id, tag: tag, photo: photo, name: name, fonts: fonts, draw: draw }); }

  /* 1 ---- red and gold, phoenix and dragon */
  add('phoenix', 'viet fine', 0, { en: 'Phoenix and Dragon', vi: 'Long Phụng' }, ['Playfair Display', 'Great Vibes', 'Lora'], function (d) {
    var o = say(d), G = '#f3cf86'; fill('#8f0f17'); cover(IM.phoenix, 305, 92, 660, 660);
    rect(52, 52, W - 104, H - 104, G, 5); rect(68, 68, W - 136, H - 136, G, 1.8);
    [[52, 52, 1, 1], [W - 52, 52, -1, 1], [52, H - 52, 1, -1], [W - 52, H - 52, -1, -1]].forEach(function (p) { c.save(); c.translate(p[0], p[1]); c.scale(p[2], p[3]); c.strokeStyle = G; c.lineWidth = 5; c.beginPath(); c.moveTo(0, 96); c.lineTo(96, 96); c.lineTo(96, 0); c.moveTo(34, 0); c.lineTo(34, 62); c.lineTo(62, 62); c.lineTo(62, 34); c.lineTo(0, 34); c.stroke(); c.restore(); });
    stack([families(o, 'Lora', G, 35), S(o.announce, 'Lora', 38, G, { i: true, g: 26 }), S(o.n1, 'Playfair Display', 104, '#ffe6ae', { w: 600, fit: true, lh: 1.16, g: 14 }), { h: 62, g: 0, draw: function (x, y, w, h) { hy(x + w / 2, y + h / 2, h * 1.05, G); line(x + w * .2, y + h / 2, x + w / 2 - h, y + h / 2, G, 2); line(x + w / 2 + h, y + h / 2, x + w * .8, y + h / 2, G, 2); } }, S(o.n2, 'Playfair Display', 104, '#ffe6ae', { w: 600, fit: true, lh: 1.16, g: 0 }), S(o.guest, 'Lora', 38, '#ffe6ae', { g: 18 }), S(o.invite, 'Lora', 36, G, { g: 18, i: true }), S(o.second, 'Lora', 28, G, { g: 8 }), S(o.first, 'Lora', 34, G, { g: 18 }), S(o.clock, 'Lora', 36, G, { g: 18 }), bigdate(o, 'Playfair Display', '#ffe6ae', 108, { g: 12, l: 'Lora', w: 600 }), S(o.t.lunar, 'Lora', 32, G, { i: true, g: 10 }), S(o.second2, 'Lora', 28, G, { g: 6 }), S(o.venue, 'Playfair Display', 44, '#ffe6ae', { w: 600, g: 18, lh: 1.25 }), S(o.addr, 'Lora', 34, G, { g: 4 }), S(o.note, 'Lora', 31, G, { i: true, g: 12 })], 130, 762, W - 260, H - 762 - 100);
  });
  /* 2 ---- lotus on silk */
  add('lotus', 'viet floral', 0, { en: 'Lotus on Silk', vi: 'Sen Lụa' }, ['Cormorant Garamond', 'Charm', 'Alegreya'], function (d) {
    var o = say(d), K = '#3f4a35', P = '#a8405a'; fill('#f3ecd9'); cover(IM.lotus, -B, -B, W + 2 * B, H + 2 * B, 1);
    stack([families(o, 'Alegreya', K, 38), S(o.announce, 'Alegreya', 42, K, { i: true, g: 34 }), S(o.n1, 'Charm', 118, P, { fit: true, lh: 1.25, g: 14 }), S('&', 'Cormorant Garamond', 70, K, { i: true, lh: .9, g: 0 }), S(o.n2, 'Charm', 118, P, { fit: true, lh: 1.25, g: 0 }), S(o.guest, 'Alegreya', 42, K, { g: 26 }), S(o.invite, 'Alegreya', 41, K, { g: 24 }), S(o.second, 'Alegreya', 32, K, { i: true, g: 8 }), S(o.first, 'Alegreya', 38, K, { g: 20 }), S(o.clock, 'Alegreya', 41, K, { g: 22 }), S(o.date, 'Alegreya', 52, P, { w: 500, g: 2, lh: 1.25 }), S(o.t.lunar, 'Alegreya', 35, K, { i: true, g: 2 }), S(o.second2, 'Alegreya', 32, K, { i: true, g: 2 }), S(o.venue, 'Alegreya', 48, K, { w: 600, g: 24, lh: 1.2 }), S(o.addr, 'Alegreya', 38, K, { g: 4 }), S(o.note, 'Alegreya', 34, K, { i: true, g: 14 })], 130, 110, W - 260, 960, 't');
  });
  /* 3 ---- folk woodblock */
  add('folk', 'viet', 0, { en: 'Folk Woodblock', vi: 'Tranh Dân Gian' }, ['Phudu', 'Alegreya'], function (d) {
    var o = say(d), R = '#c2331f', K = '#22303f'; fill('#f1e3c4');
    c.fillStyle = 'rgba(150,110,60,.09)'; for (var i = 0, s = 9; i < 900; i++) { s = (s * 16807) % 2147483647; var X = s / 2147483647 * (W + 60) - 30; s = (s * 16807) % 2147483647; var Y = s / 2147483647 * (H + 60) - 30; c.fillRect(X, Y, 3 + i % 26, 2); }
    c.save(); c.globalCompositeOperation = 'multiply'; cover(IM.folk, 270, 98, 730, 760); c.restore();
    [58, 78].forEach(function (p, i) { rect(p, p, W - 2 * p, H - 2 * p, i ? K : R, i ? 3 : 11); });
    stack([S(o.announce, 'Alegreya', 40, K, { w: 500 }), S(o.n1, 'Phudu', 96, R, { w: 700, up: true, fit: true, lh: 1.1, g: 10 }), S('&', 'Phudu', 52, K, { w: 500, lh: .95, g: 0 }), S(o.n2, 'Phudu', 96, R, { w: 700, up: true, fit: true, lh: 1.1, g: 0 }), families(o, 'Alegreya', K, 35, 500), S(o.guest, 'Alegreya', 40, K, { w: 600, g: 16 }), S(o.invite, 'Alegreya', 38, K, { w: 500, g: 16 }), S(o.second, 'Alegreya', 31, K, { i: true, g: 6 }), S(o.first, 'Alegreya', 36, K, { w: 500, g: 14 }), S(o.clock, 'Alegreya', 39, K, { w: 600, g: 16 }), S(o.t.dots, 'Phudu', 74, R, { w: 700, g: 0, lh: 1.15 }), S(o.t.lunar, 'Alegreya', 34, K, { i: true, w: 500, g: 0 }), S(o.second2, 'Alegreya', 31, K, { i: true, g: 0 }), S(o.venue, 'Phudu', 46, K, { w: 600, g: 14, lh: 1.15 }), S(o.addr, 'Alegreya', 37, K, { w: 500, g: 4 }), S(o.note, 'Alegreya', 33, K, { i: true, g: 10 })], 130, 850, W - 260, H - 850 - 110);
  });
  /* 4 ---- green leaves */
  add('leaves', 'floral', 0, { en: 'Olive and Fern', vi: 'Lá Xanh' }, ['Imperial Script', 'Cormorant Garamond', 'Josefin Sans'], function (d) {
    var o = say(d), K = '#3a463a'; fill('#fff'); cover(IM.greenery, -B, -B, W + 2 * B, H + 2 * B, 0);
    var u = { up: true, t: .12, w: 400, lh: 1.6 };
    stack([families(o, 'Cormorant Garamond', K, 38, 500), S(o.announce, 'Josefin Sans', 27, K, { up: true, t: .12, lh: 1.6, g: 26 }), S(o.n1, 'Imperial Script', 172, K, { fit: true, lh: .98, g: 18 }), S(o.vi ? '&' : o.L.and, 'Cormorant Garamond', 48, K, { i: true, lh: 1, g: 4 }), S(o.n2, 'Imperial Script', 172, K, { fit: true, lh: .98, g: 0 }), S(o.guest, 'Cormorant Garamond', 44, K, { w: 500, g: 24 }), S(o.invite, 'Josefin Sans', 27, K, { up: true, t: .12, lh: 1.6, g: 24 }), S(o.second, 'Cormorant Garamond', 34, K, { i: true, w: 500, g: 8 }), S(o.first, 'Cormorant Garamond', 40, K, { w: 500, g: 18 }), S(o.clock, 'Cormorant Garamond', 44, K, { w: 500, g: 24 }), S(o.date, 'Cormorant Garamond', 58, K, { w: 500, g: 0, lh: 1.2 }), S(o.t.lunar, 'Cormorant Garamond', 37, K, { i: true, w: 500, g: 0 }), S(o.second2, 'Cormorant Garamond', 34, K, { i: true, w: 500, g: 0 }), S(o.venue, 'Josefin Sans', 32, K, { up: true, t: .1, g: 24, lh: 1.4 }), S(o.addr, 'Cormorant Garamond', 40, K, { w: 500, g: 4 }), S(o.note, 'Cormorant Garamond', 36, K, { i: true, w: 500, g: 12 })], 235, 610, W - 470, 830);
  });
  /* 5 ---- letterpress, one blue ink */
  add('press', 'simple', 0, { en: 'Blue Letterpress', vi: 'Chữ In Xanh' }, ['Cormorant Infant', 'Montserrat'], function (d) {
    var o = say(d), K = '#20449c', f = 'Cormorant Infant'; fill('#fbfbf7');
    c.save(); c.globalAlpha = .075; one('&', W / 2 + 40, 1330, { f: f, s: 1500, c: K, i: true, w: 300 }); c.restore();
    var w = W - 220, s1 = Math.min(210, 210 * w * .86 / Math.max(1, width(o.n1, { f: f, w: 300 }, 210)), 210 * w * .86 / Math.max(1, width(o.n2, { f: f, w: 300 }, 210)));
    put(o.n1.normalize('NFC'), 110, 330, { f: f, c: K, w: 300, a: 'l' }, s1); put(o.n2.normalize('NFC'), W - 110, 330 + s1 * 1.12, { f: f, c: K, w: 300, a: 'r' }, s1);
    var y = 330 + s1 * 1.12 + 90, m = { w: 500, a: 'l', g: 26, lh: 1.55 };
    line(110, y, W - 110, y, K, 2.5);
    var A = function (x) { var q = { w: 500, a: 'l', g: 26, lh: 1.5 }; for (var k in x) q[k] = x[k]; return q; };
    stack([S(o.t.wd, 'Montserrat', 29, K, A({})), S(o.t.d + '/' + o.t.m, f, 190, K, { w: 300, a: 'l', lh: .95, g: 6 }), S(o.t.y, f, 92, K, { w: 300, a: 'l', lh: 1.05, g: 0 }), S(o.t.time, 'Montserrat', 34, K, A({ w: 600 })), S(o.t.lunar, 'Montserrat', 25, K, A({ g: 12 }))], 110, y + 70, 450, H - y - 190, 't');
    stack([S(o.guest, 'Montserrat', 30, K, A({ w: 600 })), S(o.announce, 'Montserrat', 28, K, A({})), S(o.invite, 'Montserrat', 28, K, A({ g: 8 })), S(o.second, 'Montserrat', 23, K, A({ g: 10 })), S(o.first, 'Montserrat', 27, K, A({})), S(o.venue, f, 60, K, A({ w: 500, g: 40, lh: 1.1 })), S(o.addr, 'Montserrat', 27, K, A({ g: 10 })), S(o.second2, 'Montserrat', 23, K, A({ g: 12 })), S(o.pa ? o.of + '\n' + o.pa : '', 'Montserrat', 24, K, A({ g: 34 })), S(o.pb ? o.of2 + '\n' + o.pb : '', 'Montserrat', 24, K, A({ g: 14 })), S(o.note, 'Montserrat', 25, K, A({ i: true }))], 620, y + 70, W - 620 - 110, H - y - 190, 't');
  });
  /* 6 ---- art deco */
  add('deco', 'fine', 0, { en: 'Gold Deco', vi: 'Hoàng Kim' }, ['Josefin Sans', 'Yeseva One'], function (d) {
    var o = say(d), G = '#d9b36c'; fill('#0e2a2a');
    var fan = function (x, y, r, a, b, n) { c.save(); c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, a, b); c.closePath(); c.clip(); for (var i = 0; i <= n; i++) { var t = a + (b - a) * i / n; line(x, y, x + Math.cos(t) * r, y + Math.sin(t) * r, G, i % 2 ? 1.8 : 4.5); } c.restore(); [r, r - 16, r * .5, r * .5 - 10].forEach(function (q, i) { c.strokeStyle = G; c.lineWidth = i % 2 ? 1.8 : 5; c.beginPath(); c.arc(x, y, q, a, b); c.stroke(); }); c.fillStyle = '#0e2a2a'; c.beginPath(); c.arc(x, y, r * .5 - 14, 0, 7); c.fill(); c.strokeStyle = G; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * .26, a, b); c.stroke(); };
    clip(function () { c.rect(70, 70, W - 140, H - 140); }, function () { fan(W / 2, 70, 300, 0, Math.PI, 28); fan(W / 2, H - 70, 230, Math.PI, 2 * Math.PI, 24); [[70, 70, 0], [W - 70, 70, .5], [W - 70, H - 70, 1], [70, H - 70, 1.5]].forEach(function (p) { fan(p[0], p[1], 210, p[2] * Math.PI, (p[2] + .5) * Math.PI, 12); }); });
    rect(52, 52, W - 104, H - 104, G, 6); rect(70, 70, W - 140, H - 140, G, 2);
    var u = function (g) { return { up: true, t: .1, lh: 1.6, g: g, w: 400 }; };
    stack([S(o.pa || o.pb ? [o.pa.replace('\n', ' & '), o.pb.replace('\n', ' & ')].filter(Boolean).join('\n') : '', 'Josefin Sans', 31, G, { lh: 1.5 }), S(o.announce, 'Josefin Sans', 29, G, u(18)), S(o.n1, 'Yeseva One', 112, '#f2dba8', { up: true, fit: true, lh: 1.14, g: 20 }), { h: 40, g: 6, draw: function (x, y, w, h) { var m = x + w / 2, k = y + h / 2; line(x + w * .16, k, m - 40, k, G, 2.5); line(m + 40, k, x + w * .84, k, G, 2.5); c.fillStyle = G; c.beginPath(); c.moveTo(m, y); c.lineTo(m + 20, k); c.lineTo(m, y + h); c.lineTo(m - 20, k); c.fill(); } }, S(o.n2, 'Yeseva One', 112, '#f2dba8', { up: true, fit: true, lh: 1.14, g: 6 }), S(o.guest, 'Josefin Sans', 38, '#f2dba8', { g: 22 }), S(o.invite, 'Josefin Sans', 29, G, u(20)), S(o.second, 'Josefin Sans', 26, G, { g: 8, i: true }), S(o.first, 'Josefin Sans', 32, G, { g: 18 }), S(o.clock, 'Josefin Sans', 32, G, u(20)), bigdate(o, 'Yeseva One', '#f2dba8', 104, { g: 8, l: 'Josefin Sans', up: true, r: .33, t: .06 }), S(o.t.lunar, 'Josefin Sans', 30, G, { g: 12 }), S(o.second2, 'Josefin Sans', 26, G, { i: true, g: 8 }), S(o.venue, 'Yeseva One', 46, '#f2dba8', { g: 20, lh: 1.25 }), S(o.addr, 'Josefin Sans', 33, G, { g: 4 }), S(o.note, 'Josefin Sans', 30, G, { i: true, g: 12 })], 165, 410, W - 330, H - 410 - 335);
  });
  /* 7 ---- lemons */
  add('lemon', 'floral', 0, { en: 'Lemon Garden', vi: 'Vườn Chanh' }, ['Yeseva One', 'Be Vietnam Pro'], function (d) {
    var o = say(d), K = '#1d4e9e', f = 'Be Vietnam Pro'; fill('#fdfaf0'); cover(IM.lemon, -B, -B, W + 2 * B, H + 2 * B);
    stack([families(o, f, K, 31), S(o.announce, f, 34, K, { g: 26 }), S(o.n1, 'Yeseva One', 122, K, { fit: true, lh: 1.08, g: 16 }), S('&', 'Yeseva One', 62, '#d99a00', { lh: 1, g: 0 }), S(o.n2, 'Yeseva One', 122, K, { fit: true, lh: 1.08, g: 0 }), S(o.guest, f, 36, K, { w: 500, g: 24 }), S(o.invite, f, 34, K, { g: 22 }), S(o.second, f, 26, K, { i: true, g: 8 }), S(o.first, f, 31, K, { g: 18 }), S(o.clock, f, 35, K, { g: 22 }), S(o.date, 'Yeseva One', 52, K, { g: 4, lh: 1.25 }), S(o.t.lunar, f, 29, K, { i: true, g: 4 }), S(o.second2, f, 26, K, { i: true, g: 4 }), S(o.venue, 'Yeseva One', 44, K, { g: 24, lh: 1.25 }), S(o.addr, f, 32, K, { g: 4 }), S(o.note, f, 28, K, { i: true, g: 12 })], 285, 345, W - 570, H - 345 - 330);
  });
  /* 8 ---- photo in an arch */
  add('arch', 'photo simple', 'garden', { en: 'Sunlit Arch', vi: 'Vòm Nắng' }, ['Style Script', 'Spectral'], function (d) {
    var o = say(d), K = '#5a2f22'; fill('#e8b48f');
    c.fillStyle = '#f6e6d4'; c.beginPath(); arch(95, 95, W - 190, H); c.fill(); c.fillStyle = '#c96f4a'; c.beginPath(); c.arc(1010, 330, 150, 0, 7); c.fill();
    clip(function () { arch(225, 185, W - 450, 860); }, function () { cover(IM.photo, 225, 185, W - 450, 860, d.photo && d.fy !== '' ? d.fy / 100 : .25); }); c.strokeStyle = '#c96f4a'; c.lineWidth = 4; c.beginPath(); arch(200, 160, W - 400, 910); c.stroke();
    stack([S(o.n1 + ' & ' + o.n2, 'Style Script', 128, K, { fit: true, lh: 1.15 }), S(o.pa || o.pb ? [o.pa.replace('\n', ', '), o.pb.replace('\n', ', ')].filter(Boolean).join('\n') : '', 'Spectral', 29, K, { g: 6 }), S(o.guest, 'Spectral', 36, K, { w: 500, g: 12 }), S(o.announce === o.L.announce && o.vi ? o.invite : [o.announce, o.invite].filter(Boolean).join('\n'), 'Spectral', 33, K, { g: 10 }), S(o.second, 'Spectral', 27, K, { i: true, g: 4 }), S(o.first, 'Spectral', 30, K, { g: 12 }), S(o.clock, 'Spectral', 33, K, { g: 16 }), S(o.date, 'Spectral', 44, '#a94f2e', { w: 500, g: 0, lh: 1.3 }), S(o.t.lunar, 'Spectral', 28, K, { i: true, g: 0 }), S(o.second2, 'Spectral', 27, K, { i: true, g: 0 }), S(o.venue, 'Spectral', 38, K, { w: 600, g: 14, lh: 1.25 }), S(o.addr, 'Spectral', 31, K, { g: 0 }), S(o.note, 'Spectral', 27, K, { i: true, g: 8 })], 165, 1090, W - 330, H - 1090 - 62);
  });
  /* 9 ---- full photo, magazine */
  add('cover', 'photo simple', 'studio', { en: 'Cover Story', vi: 'Trang Bìa' }, ['Playfair Display', 'Montserrat'], function (d) {
    var o = say(d), f = 'Playfair Display', M = 'Montserrat', k = '#fff'; fill('#333'); cover(IM.photo, -B, -B, W + 2 * B, H + 2 * B, d.photo && d.fy !== '' ? d.fy / 100 : .3);
    var gr, gr0 = function (y) { gr = c.createLinearGradient(0, y - 260, 0, H + B); gr.addColorStop(0, 'rgba(20,14,12,0)'); gr.addColorStop(.3, 'rgba(20,14,12,.5)'); gr.addColorStop(1, 'rgba(20,14,12,.88)'); c.fillStyle = gr; c.fillRect(-B, y - 260, W + 2 * B, H + B - y + 260); };
    gr = c.createLinearGradient(0, 0, 0, 560); gr.addColorStop(0, 'rgba(20,14,12,.5)'); gr.addColorStop(1, 'rgba(20,14,12,0)'); c.fillStyle = gr; c.fillRect(-B, -B, W + 2 * B, 600);
    one(o.t.dots, 85, 125, { f: M, s: 32, c: k, w: 600, a: 'l' }); one(o.t.time, W - 85, 125, { f: M, s: 32, c: k, w: 600, a: 'r' });
    var w = W - 170, s = Math.min(215, 215 * w / Math.max(1, width(o.n1, { f: f, w: 500 }, 215)), 215 * w * .9 / Math.max(1, width('& ' + o.n2, { f: f, w: 500 }, 215)));
    var it = [S(o.n1, f, s, k, { w: 500, a: 'l', lh: 1.05 }), S('& ' + o.n2, f, s, k, { w: 500, a: 'l', lh: 1.05, g: 0 }), S(o.guest, M, 34, k, { a: 'l', w: 600, g: 34 }), S(o.vi ? o.invite : [o.announce, o.invite].filter(Boolean).join(' '), M, 32, k, { a: 'l', g: 26, max: .86, w: 500 }), S(o.second, M, 25, k, { a: 'l', g: 6, w: 500 }), S(o.first, M, 29, k, { a: 'l', g: 18, w: 500 }), S(o.clock ? o.clock + ', ' + (o.vi ? o.date.toLowerCase() : o.date) : o.date, M, 32, k, { a: 'l', w: 600, g: 24 }), S(o.t.lunar, M, 27, k, { a: 'l', g: 2, w: 500 }), S(o.second2, M, 25, k, { a: 'l', g: 2, w: 500 }), S(o.venue, f, 54, k, { a: 'l', w: 500, g: 20, lh: 1.2 }), S(o.addr, M, 29, k, { a: 'l', w: 500, g: 4 }), S([o.pa.replace('\n', ', '), o.pb.replace('\n', ', ')].filter(Boolean).join('\n'), M, 25, k, { a: 'l', w: 500, g: 18 }), S(o.note, M, 26, k, { a: 'l', i: true, w: 500, g: 12 })]; gr0(stack(it, 85, H * .46, w, H * .54 - 85, 'b', 1, 1)); stack(it, 85, H * .46, w, H * .54 - 85, 'b', 0, 1);
  });
  /* 10 ---- ribbon */
  add('ribbon', 'simple', 0, { en: 'Pink Ribbon', vi: 'Nơ Hồng' }, ['Pinyon Script', 'Lora'], function (d) {
    var o = say(d), K = '#7c1733'; fill('#fbd9e0'); c.fillStyle = '#f3a9ba'; for (var x = -B; x < W + B; x += 90) c.fillRect(x + 20, -B, 45, H + 2 * B);
    var X = 130, Y = 215, w = W - 260, h = H - 345, n = 13, r = w / n / 2, nv = Math.round(h / (2 * r)), rv = h / nv / 2; c.fillStyle = '#fffaf8'; c.beginPath(); c.rect(X, Y, w, h); c.fill(); for (var i = 0; i < n; i++) [Y, Y + h].forEach(function (y) { c.beginPath(); c.arc(X + r + i * 2 * r, y, r, 0, 7); c.fill(); }); for (i = 0; i < nv; i++) [X, X + w].forEach(function (q) { c.beginPath(); c.ellipse(q, Y + rv + i * 2 * rv, r, rv, 0, 0, 7); c.fill(); });
    c.strokeStyle = K; c.lineWidth = 2; c.strokeRect(X + 22, Y + 22, w - 44, h - 44); bow(W / 2, 208, 2.9, '#b3203f', '#7f1230');
    stack([families(o, 'Lora', K, 32), S(o.announce, 'Lora', 35, K, { i: true, g: 22 }), S(o.n1, 'Pinyon Script', 138, K, { fit: true, lh: 1.08, g: 14 }), S('&', 'Pinyon Script', 72, K, { lh: .95, g: 0 }), S(o.n2, 'Pinyon Script', 138, K, { fit: true, lh: 1.08, g: 0 }), S(o.guest, 'Lora', 37, K, { w: 500, g: 22 }), S(o.invite, 'Lora', 35, K, { g: 20 }), S(o.second, 'Lora', 28, K, { i: true, g: 8 }), S(o.first, 'Lora', 32, K, { g: 18 }), S(o.clock, 'Lora', 35, K, { g: 20 }), S(o.date, 'Lora', 47, K, { w: 500, g: 0, lh: 1.3 }), S(o.t.lunar, 'Lora', 30, K, { i: true, g: 0 }), S(o.second2, 'Lora', 28, K, { i: true, g: 0 }), S(o.venue, 'Lora', 41, K, { w: 600, g: 22, lh: 1.25 }), S(o.addr, 'Lora', 33, K, { g: 4 }), S(o.note, 'Lora', 29, K, { i: true, g: 12 })], 200, 500, W - 400, H - 500 - 190);
  });
  /* 11 ---- night tapestry */
  add('tapestry', 'floral fine', 0, { en: 'Night Garden', vi: 'Vườn Đêm' }, ['Cormorant Garamond', 'Alegreya'], function (d) {
    var o = say(d), K = '#f3e3c3', f = 'Cormorant Garamond'; fill('#0f2420'); cover(IM.tapestry, -B, -B, W + 2 * B, H + 2 * B);
    stack([families(o, 'Alegreya', K, 33), S(o.announce, 'Alegreya', 36, K, { i: true, g: 22 }), S(o.n1, f, 118, '#ffd9a0', { w: 600, i: true, fit: true, lh: 1.02, g: 12 }), S('&', f, 60, K, { i: true, lh: 1, g: 0 }), S(o.n2, f, 118, '#ffd9a0', { w: 600, i: true, fit: true, lh: 1.02, g: 0 }), S(o.guest, 'Alegreya', 38, K, { w: 500, g: 20 }), S(o.invite, 'Alegreya', 36, K, { g: 18 }), S(o.second, 'Alegreya', 29, K, { i: true, g: 6 }), S(o.first, 'Alegreya', 33, K, { g: 16 }), S(o.clock, 'Alegreya', 36, K, { g: 18 }), S(o.date, f, 52, '#ffd9a0', { w: 600, g: 0, lh: 1.2 }), S(o.t.lunar, 'Alegreya', 31, K, { i: true, g: 0 }), S(o.second2, 'Alegreya', 29, K, { i: true, g: 0 }), S(o.venue, f, 47, '#ffd9a0', { w: 600, g: 18, lh: 1.2 }), S(o.addr, 'Alegreya', 34, K, { g: 2 }), S(o.note, 'Alegreya', 30, K, { i: true, g: 10 })], 320, 330, W - 640, H - 330 - 470);
  });
  /* 12 ---- line drawing */
  add('sketch', 'simple', 0, { en: 'First Dance', vi: 'Điệu Nhảy Đầu' }, ['WindSong', 'Patrick Hand'], function (d) {
    var o = say(d), K = '#1e1e1e', f = 'Patrick Hand'; fill('#fff'); c.save(); c.globalCompositeOperation = 'multiply'; cover(IM.lineart, 270, 95, 730, 757); c.restore();
    stack([S(o.n1 + ' & ' + o.n2, 'WindSong', 118, K, { w: 500, fit: true, lh: 1.7 }), S(o.pa || o.pb ? [o.pa.replace('\n', ', '), o.pb.replace('\n', ', ')].filter(Boolean).join('\n') : '', f, 36, K, { g: 0, lh: 1.25 }), S(o.guest, f, 45, K, { g: 16, lh: 1.25 }), S([o.announce, o.invite].filter(Boolean).join('\n'), f, 41, K, { g: 14, lh: 1.28 }), S(o.second, f, 33, K, { g: 6, lh: 1.25 }), S(o.first, f, 38, K, { g: 16 }), S(o.clock, f, 43, K, { g: 22 }), S(o.date, f, 60, K, { g: 0, lh: 1.15 }), S(o.t.lunar, f, 37, K, { g: 0 }), S(o.second2, f, 33, K, { g: 0 }), S(o.venue, f, 52, K, { g: 20, lh: 1.15 }), S(o.addr, f, 40, K, { g: 0, lh: 1.25 }), S(o.note, f, 35, K, { g: 12 })], 130, 850, W - 260, H - 850 - 95);
  });


  /* ================= second collection ================= */
  function frame(o, f, n, K, A, x) { x = x || {}; var s = x.s || 36, nf = x.nf || {}; nf.fit = true; nf.lh = nf.lh || 1.12; nf.g = 14; var n2 = {}; for (var k in nf) n2[k] = nf[k]; n2.g = 0;
    return [families(o, f, K, s * .92, x.w), S(o.announce, f, s, K, { i: x.i !== false, w: x.w, g: 24 }), S(o.n1, n, x.n || 112, A, nf), S(o.n2 ? '&' : '', n, (x.n || 112) * .5, x.c || K, { lh: 1, g: 0, w: nf.w }), S(o.n2, n, x.n || 112, A, n2), S(o.guest, f, s * 1.06, K, { g: 20, w: 500 }), S(o.invite, f, s, K, { g: 20, w: x.w }), S(o.second, f, s * .8, K, { i: x.i !== false, g: 6 }), S(o.first, f, s * .92, K, { g: 16, w: x.w }), S(o.clock, f, s, K, { g: 20, w: x.w }), S(o.date, x.df || f, x.ds || s * 1.4, A, { g: 0, lh: 1.25, w: x.dw || 500 }), S(o.t.lunar, f, s * .84, K, { i: x.i !== false, g: 0 }), S(o.second2, f, s * .8, K, { i: x.i !== false, g: 0 }), S(o.venue, x.vf || f, x.vs || s * 1.18, x.vc || K, { w: x.vw || 600, g: 20, lh: 1.24 }), S(o.addr, f, s * .94, K, { g: 4, w: x.w }), S(o.note, f, s * .84, K, { i: x.i !== false, g: 10 })]; }
  function full(im, col, fy) { fill(col); cover(im, -B, -B, W + 2 * B, H + 2 * B, fy); }

  add('porcelain', 'floral fine', 0, { en: 'Blue Porcelain', vi: 'Gốm Men Lam' }, ['Cormorant Garamond', 'Pinyon Script', 'Lora'], function (d) { full(IM.porcelain, '#fff'); stack(frame(say(d), 'Lora', 'Pinyon Script', '#1c3b86', '#1c3b86', { n: 132, s: 33 }), 305, 360, W - 610, H - 720); });
  add('pearl', 'viet fine', 0, { en: 'Mother of Pearl', vi: 'Khảm Trai' }, ['Playfair Display', 'Lora'], function (d) { full(IM.pearl, '#0c0a0b'); stack(frame(say(d), 'Lora', 'Playfair Display', '#e9e2ea', '#ffe3ea', { n: 96, s: 32, nf: { w: 500 }, vf: 'Playfair Display', vw: 500 }), 310, 380, W - 620, H - 760); });
  add('papercut', 'floral fine', 0, { en: 'Paper Lace', vi: 'Giấy Cắt Ren' }, ['Imperial Script', 'Spectral'], function (d) { full(IM.papercut, '#fffaf6'); stack(frame(say(d), 'Spectral', 'Imperial Script', '#6d2f33', '#a8434a', { n: 142, s: 32, nf: { lh: 1 } }), 320, 390, W - 640, H - 780); });
  add('glass', 'floral fine', 0, { en: 'Stained Glass', vi: 'Kính Màu' }, ['Yeseva One', 'Alegreya'], function (d) { full(IM.glass, '#f5ecd2'); stack(frame(say(d), 'Alegreya', 'Yeseva One', '#23372f', '#7a1f3d', { n: 86, s: 34, vf: 'Yeseva One', vw: 400 }), 290, 340, W - 580, H - 680); });
  add('mughal', 'floral fine', 0, { en: 'Palace Arch', vi: 'Vòm Cung Điện' }, ['Playfair Display', 'Alegreya'], function (d) { full(IM.mughal, '#f7efdc'); stack(frame(say(d), 'Alegreya', 'Playfair Display', '#1d4a4c', '#a8402a', { n: 88, s: 34, nf: { w: 600, i: true } }), 300, 440, W - 600, H - 890); });
  add('embroid', 'floral fine', 0, { en: 'Stitched Meadow', vi: 'Vải Thêu' }, ['Style Script', 'Alegreya'], function (d) { full(IM.embroid, '#efe7d6'); stack(frame(say(d), 'Alegreya', 'Style Script', '#5a4636', '#9b3b4b', { n: 126, s: 35 }), 300, 370, W - 600, H - 740); });
  add('mai', 'viet floral', 0, { en: 'Golden Apricot', vi: 'Hoa Mai' }, ['Charm', 'Alegreya'], function (d) { full(IM.mai, '#a5231c'); stack(frame(say(d), 'Alegreya', 'Charm', '#fdeec8', '#ffd569', { n: 116, s: 36, nf: { lh: 1.25 } }), 100, 420, 750, H - 780); });
  add('wisteria', 'floral', 0, { en: 'Wisteria', vi: 'Tử Đằng' }, ['Great Vibes', 'Lora'], function (d) { full(IM.wisteria, '#fff', 0); stack(frame(say(d), 'Lora', 'Great Vibes', '#4b4266', '#6a4fa0', { n: 142, s: 35 }), 170, 740, W - 340, H - 740 - 90); });

  add('tile', 'viet fine', 0, { en: 'Cement Tiles', vi: 'Gạch Bông' }, ['Phudu', 'Alegreya'], function (d) {
    var u = 127, C = ['#f3ead6', '#1f6f78', '#e0a030', '#b8432f'], tile = function (x, y) { c.save(); c.translate(x + u / 2, y + u / 2); var h = u / 2; c.fillStyle = C[0]; c.fillRect(-h - .5, -h - .5, u + 1, u + 1); c.fillStyle = C[1];
      for (var i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2); c.fillStyle = C[1]; c.beginPath(); c.moveTo(-h, -h); c.lineTo(-h + 46, -h); c.arc(-h, -h, 46, 0, Math.PI / 2); c.closePath(); c.fill(); c.fillStyle = C[2]; c.beginPath(); c.moveTo(-h, -h); c.arc(-h, -h, 25, 0, Math.PI / 2); c.closePath(); c.fill(); c.fillStyle = C[0]; c.beginPath(); c.moveTo(-h, -h); c.arc(-h, -h, 10, 0, Math.PI / 2); c.closePath(); c.fill();
        c.fillStyle = C[3]; c.beginPath(); c.moveTo(0, -6); c.bezierCurveTo(-17, -20, -15, -42, 0, -58); c.bezierCurveTo(15, -42, 17, -20, 0, -6); c.fill(); c.fillStyle = C[0]; c.beginPath(); c.ellipse(0, -34, 3.6, 12, 0, 0, 7); c.fill(); c.rotate(Math.PI / 4); c.fillStyle = C[1]; c.beginPath(); c.moveTo(0, -8); c.bezierCurveTo(-9, -18, -8, -30, 0, -40); c.bezierCurveTo(8, -30, 9, -18, 0, -8); c.fill(); c.restore(); }
      c.fillStyle = C[2]; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.fillStyle = C[0]; c.beginPath(); c.arc(0, 0, 4.5, 0, 7); c.fill(); c.restore(); };
    fill(C[0]); for (var a = -1; a < 11; a++) for (var b = -1; b < 15; b++) tile(a * u, b * u); c.fillStyle = '#fbf5e6'; c.fillRect(u, u * 3, W - 2 * u, H - 4 * u); rect(u, u * 3, W - 2 * u, H - 4 * u, C[1], 9); rect(u + 20, u * 3 + 20, W - 2 * u - 40, H - 4 * u - 40, C[3], 2.5);
    stack(frame(say(d), 'Alegreya', 'Phudu', '#1b4a50', '#b8432f', { n: 92, s: 38, nf: { w: 700, up: true }, vf: 'Phudu', df: 'Phudu', c: '#e0a030', vw: 600, dw: 600 }), 205, 440, W - 410, H - 440 - 185);
  });
  add('check', 'simple', 0, { en: 'Garden Picnic', vi: 'Dã Ngoại' }, ['Playpen Sans', 'Be Vietnam Pro'], function (d) {
    fill('#fff'); var q = 63.5; c.fillStyle = 'rgba(38,120,74,.42)'; for (var i = -1; i < 22; i += 2) c.fillRect(i * q, -B, q, H + 2 * B); for (i = -1; i < 30; i += 2) c.fillRect(-B, i * q, W + 2 * B, q);
    c.fillStyle = '#fffdf6'; c.beginPath(); c.roundRect ? c.roundRect(150, 190, W - 300, H - 380, 90) : c.rect(150, 190, W - 300, H - 380); c.fill(); c.strokeStyle = '#26784a'; c.lineWidth = 7; c.stroke();
    c.fillStyle = '#d9362c'; c.beginPath(); c.moveTo(W / 2, 384); c.bezierCurveTo(W / 2 - 110, 318, W / 2 - 62, 240, W / 2, 292); c.bezierCurveTo(W / 2 + 62, 240, W / 2 + 110, 318, W / 2, 384); c.fill();
    stack(frame(say(d), 'Be Vietnam Pro', 'Playpen Sans', '#1f5f3b', '#d9362c', { n: 100, s: 34, i: false, nf: { w: 600 }, vf: 'Playpen Sans', df: 'Playpen Sans', dw: 600, c: '#1f5f3b' }), 215, 405, W - 430, H - 405 - 235);
  });
  add('circle', 'simple', 0, { en: 'One Circle', vi: 'Vòng Tròn' }, ['Cormorant Infant', 'Josefin Sans'], function (d) {
    var o = say(d), K = '#1f1f1f', f = 'Josefin Sans'; fill('#fff'); c.strokeStyle = K; c.lineWidth = 3; c.beginPath(); c.arc(W / 2, 610, 440, 0, 7); c.stroke();
    stack([S(o.n1, 'Cormorant Infant', 128, K, { w: 300, fit: true, lh: 1.05 }), S('&', 'Cormorant Infant', 66, K, { w: 300, i: true, lh: 1, g: 6 }), S(o.n2, 'Cormorant Infant', 128, K, { w: 300, fit: true, lh: 1.05, g: 6 }), S(o.t.dots, f, 34, K, { t: .12, g: 30 })], W / 2 - 340, 330, 680, 560);
    stack([S(o.guest, f, 37, K, { g: 0 }), S(o.guest ? o.invite : [o.announce, o.invite].filter(Boolean).join('\n'), f, 32, K, { lh: 1.55, g: 16 }), S(o.second, f, 26, K, { i: true, g: 8 }), S(o.first, f, 30, K, { g: 18 }), S(o.clock, f, 33, K, { g: 22 }), S(o.t.lunar, f, 28, K, { g: 2 }), S(o.second2, f, 26, K, { i: true, g: 2 }), S(o.venue, 'Cormorant Infant', 56, K, { w: 500, g: 22, lh: 1.15 }), S(o.addr, f, 31, K, { g: 4 }), S([o.pa.replace('\n', ', '), o.pb.replace('\n', ', ')].filter(Boolean).join('\n'), f, 27, K, { g: 22 }), S(o.note, f, 27, K, { i: true, g: 12 })], 150, 1105, W - 300, H - 1105 - 90);
  });
  add('suns', 'simple', 0, { en: 'Sun and Sea', vi: 'Nắng và Biển' }, ['Yeseva One', 'Be Vietnam Pro'], function (d) {
    fill('#fbeedd'); c.fillStyle = '#f0714f'; c.beginPath(); c.arc(470, 440, 335, Math.PI, 0); c.fill(); c.fillStyle = '#1f5f8b'; c.beginPath(); c.arc(805, 440, 335, 0, Math.PI); c.fill(); c.strokeStyle = '#fbeedd'; c.lineWidth = 9; for (var i = 1; i < 6; i++) { c.beginPath(); for (var t = 0; t <= 700; t += 8) c.lineTo(455 + t, 440 + i * 52 + Math.sin(t / 30 + i) * 9); c.stroke(); }
    stack(frame(say(d), 'Be Vietnam Pro', 'Yeseva One', '#4a1f2b', '#4a1f2b', { n: 108, s: 33, i: false, vf: 'Yeseva One', df: 'Yeseva One', dw: 400, vw: 400, c: '#f0714f' }), 130, 830, W - 260, H - 830 - 90);
  });
  add('letters', 'simple', 0, { en: 'Big Letters', vi: 'Chữ Lớn' }, ['Phudu', 'Montserrat'], function (d) {
    var o = say(d), R = '#d42a1e', M = 'Montserrat', ini = function (s) { var a = s.trim().split(/\s+/); return up((d.lang === 'vi' ? a[a.length - 1] : a[0] || '').charAt(0)); }; fill('#f7bccb');
    var a = ini(o.n1), b = ini(o.n2), z = 900, F = { f: 'Phudu', w: 700, c: R }, wa = width(a, F, z), wb = width(b, F, z), k = Math.min(1, (W - 180) / (wa + wb + 40)); put(a, 90, 760, { f: 'Phudu', w: 700, c: R, a: 'l' }, z * k); put(b, W - 90, 760, { f: 'Phudu', w: 700, c: R, a: 'r' }, z * k); one('&', W / 2, 760 - z * k * .16, { f: 'Phudu', w: 700, c: '#fff', s: 300 });
    stack([S(o.n1 + ' & ' + o.n2, 'Phudu', 92, R, { w: 700, up: true, fit: true, lh: 1.1, a: 'l' }), S(o.guest, M, 34, R, { w: 600, a: 'l', g: 26 }), S([o.vi && !o.guest ? '' : o.announce, o.invite].filter(Boolean).join(' '), M, 32, R, { w: 500, a: 'l', g: 22, max: .85 }), S(o.second, M, 25, R, { w: 500, a: 'l', g: 6 }), S(o.first, M, 29, R, { w: 500, a: 'l', g: 18 }), S(o.clock, M, 33, R, { w: 600, a: 'l', g: 24 }), S(o.date, 'Phudu', 62, R, { w: 600, a: 'l', g: 0, lh: 1.2 }), S(o.t.lunar, M, 27, R, { w: 500, a: 'l', g: 0 }), S(o.second2, M, 25, R, { w: 500, a: 'l', g: 0 }), S(o.venue, 'Phudu', 48, R, { w: 600, a: 'l', g: 20, lh: 1.15 }), S(o.addr, M, 30, R, { w: 500, a: 'l', g: 4 }), S([o.pa.replace('\n', ', '), o.pb.replace('\n', ', ')].filter(Boolean).join('\n'), M, 26, R, { w: 500, a: 'l', g: 18 }), S(o.note, M, 27, R, { w: 500, i: true, a: 'l', g: 12 })], 95, 850, W - 190, H - 850 - 90, 't');
  });
  add('stamp', 'photo simple', 'beach', { en: 'Postcard', vi: 'Bưu Thiếp' }, ['Oswald', 'Space Mono', 'Be Vietnam Pro'], function (d) {
    var o = say(d), K = '#24304f', f = 'Be Vietnam Pro'; fill('#f8f1e1'); c.save(); c.beginPath(); c.rect(-B, -B, W + 2 * B, H + 2 * B); c.rect(48, 48, W - 96, H - 96); c.clip('evenodd'); c.lineWidth = 46; for (var i = -40; i < 70; i++) { c.strokeStyle = ['#c8372d', '#f8f1e1', '#2a4f8f', '#f8f1e1'][((i % 4) + 4) % 4]; c.beginPath(); c.moveTo(i * 46, H + 60); c.lineTo(i * 46 + 900, -900 + H); c.lineTo(i * 46 + H + 60, 0 - 0); c.stroke(); } c.restore();
    var x = 330, y = 130, w = 610, h = 780, r = 13; c.save(); c.shadowColor = 'rgba(40,30,10,.3)'; c.shadowBlur = 16; c.shadowOffsetY = 6; c.fillStyle = '#fff'; c.beginPath(); c.rect(x, y, w, h); c.fill(); c.restore(); c.fillStyle = '#f8f1e1'; for (i = 0; i <= 17; i++) [y, y + h].forEach(function (Y) { c.beginPath(); c.arc(x + w * i / 17, Y, r, 0, 7); c.fill(); }); for (i = 0; i <= 22; i++) [x, x + w].forEach(function (X) { c.beginPath(); c.arc(X, y + h * i / 22, r, 0, 7); c.fill(); });
    cover(IM.photo, x + 44, y + 44, w - 88, h - 88, d.photo && d.fy !== '' ? d.fy / 100 : .35); one(o.t.y, x + w - 66, y + 104, { f: 'Oswald', s: 58, c: '#fff', w: 500, a: 'r' });
    c.save(); c.translate(925, 860); c.rotate(-.22); c.strokeStyle = K; c.globalAlpha = .82; c.lineWidth = 5; [122, 88].forEach(function (q) { c.beginPath(); c.arc(0, 0, q, 0, 7); c.stroke(); }); for (i = 0; i < 4; i++) { c.beginPath(); for (var t = 0; t < 230; t += 6) c.lineTo(122 + t - 6, -42 + i * 28 + Math.sin(t / 19) * 8); c.stroke(); } one(o.t.d + '.' + o.t.m, 0, 6, { f: 'Space Mono', s: 48, c: K, w: 700 }); one(o.t.y, 0, 48, { f: 'Space Mono', s: 34, c: K, w: 700 }); c.restore();
    stack([S(o.n1 + ' & ' + o.n2, 'Oswald', 100, K, { w: 500, fit: true, lh: 1.15, up: true }), S(o.pa || o.pb ? [o.pa.replace('\n', ', '), o.pb.replace('\n', ', ')].filter(Boolean).join('\n') : '', f, 28, K, { g: 6 }), S(o.guest, f, 35, K, { w: 600, g: 14 }), S(o.vi ? o.invite : [o.announce, o.invite].filter(Boolean).join('\n'), f, 32, K, { g: 14 }), S(o.second, f, 26, K, { i: true, g: 4 }), S(o.first, f, 29, K, { g: 14 }), S(o.clock, f, 33, K, { g: 18 }), S(o.date, 'Oswald', 50, '#c8372d', { w: 500, g: 0, lh: 1.25 }), S(o.t.lunar, f, 28, K, { i: true, g: 0 }), S(o.second2, f, 26, K, { i: true, g: 0 }), S(o.venue, 'Oswald', 42, K, { w: 500, g: 16, lh: 1.2 }), S(o.addr, f, 30, K, { g: 2 }), S(o.note, f, 27, K, { i: true, g: 8 })], 130, 1000, W - 260, H - 1000 - 95);
  });

  /* ================= the painted collection ================= */
  var BIG = { 'Great Vibes': 142, 'Pinyon Script': 134, 'Imperial Script': 146, 'Style Script': 128, 'WindSong': 104, 'Charm': 114, 'Playfair Display': 92, 'Yeseva One': 90, 'Cormorant Garamond': 122, 'Cormorant Infant': 126, 'Playpen Sans': 92, 'Phudu': 98, 'Patrick Hand': 118, 'Oswald': 92, 'Josefin Sans': 92 };
  MORE.forEach(function (m) { add(m.id, m.tag, 0, m.name, m.fonts, function (d) {
    var a = m.at, x = W * a[0] / 100, y = H * a[1] / 100, w = W * (a[2] - a[0]) / 100, h = H * (a[3] - a[1]) / 100, k = Math.min(1, w / 760), thin = /Playfair|Yeseva|Phudu|Oswald|Josefin|Playpen/.test(m.fonts[0]);
    full(IM[m.id], m.c[2], m.x.fy); if (m.x.veil) { c.save(); c.globalAlpha = m.x.veil; c.fillStyle = m.c[2]; c.filter = 'none'; var g0 = c.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, Math.max(w, h) * .62); g0.addColorStop(.55, m.c[2]); g0.addColorStop(1, 'transparent'); c.fillStyle = g0; c.fillRect(-B, -B, W + 2 * B, H + 2 * B); c.restore(); }
    var o = say(d); if (a[3] - a[1] < 58) { var fl = function (t) { return (t || '').replace(/\n/g, ' '); }; o.invite = fl(o.invite); o.announce = fl(o.announce); o.n1 = o.n1 + ' & ' + o.n2; o.n2 = ''; k = Math.max(k, .96); }
    stack(frame(o, m.fonts[1], m.fonts[0], m.c[0], m.c[7] || m.c[1], { n: (BIG[m.fonts[0]] || 110) * k, s: (m.x.s || 37) * k, i: m.x.i, w: m.x.w, nf: { w: m.x.nw || 400, up: m.x.up, lh: m.fonts[0] === 'Charm' ? 1.25 : 1.1 }, vf: thin ? m.fonts[0] : 0, vw: thin ? m.x.nw || 400 : 600 }), x, y, w, h);
  }); });

  /* ---------- loading and output ---------- */
  var cache = {}, ART = { phoenix: 1, lotus: 1, folk: 1, greenery: 1, lemon: 1, tapestry: 1, lineart: 1, porcelain: 1, pearl: 1, papercut: 1, glass: 1, mughal: 1, embroid: 1, mai: 1, wisteria: 1 }, MAP = { leaves: 'greenery', sketch: 'lineart' };
  MORE.forEach(function (m) { ART[m.id] = 1; });
  function image(u) { return cache[u] || (cache[u] = new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { delete cache[u]; ok(null); }; i.src = u; })); }
  function fonts(t, d) { var s = JSON.stringify(d) + 'ĂÂĐÊÔƠƯăâđêôơưếạảỗ0123456789&' + Words.W[d.lang].announce, q = []; t.fonts.concat('Be Vietnam Pro').forEach(function (f) { ['400', '500', '600', 'italic 400', 'italic 500', '300', '700', 'italic 600', 'italic 300'].forEach(function (w) { q.push(document.fonts.load(w + ' 40px "' + f + '"', s).catch(function () {})); }); }); return Promise.all(q); }
  /* opt: {w: pixels for the trim width, bleed: true} */
  function render(id, d, cv, opt) {
    var t = T.filter(function (x) { return x.id === id; })[0], art = MAP[id] || id; opt = opt || {};
    return Promise.all([ART[art] ? image('/img/art-' + art + '.jpg') : null, t.photo ? image(d.photo || '/img/' + t.photo + '.jpg') : null, fonts(t, d)]).then(function (r) {
      var k = (opt.w || 500) / W, b = opt.bleed ? B : 0; cv.width = Math.round((W + 2 * b) * k); cv.height = Math.round((H + 2 * b) * k);
      c = cv.getContext('2d'); D = d; IM = { photo: r[1] }; IM[art] = r[0]; c.setTransform(k, 0, 0, k, b * k, b * k); t.draw(d); return cv;
    });
  }
  g.PK = { say: say, S: S, stack: stack, one: one, put: put, width: width, families: families, bigdate: bigdate, hy: hy, arch: arch, cover: cover, line: line, rule: rule, clip: clip, image: image, fonts: fonts, on: function (x, d) { c = x; D = d; } };
  g.Print = { list: T, render: render, W: W, H: H, B: B };
})(window);
