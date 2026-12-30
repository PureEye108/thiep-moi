#!/usr/bin/env python3
"""Makes web/ (the drawing part of the app) from the website folder.  python3 make_web.py WEBSITE
Code goes into the repository. Pictures, fonts and music are only listed in assets.json; fetch_assets.py gets them."""
import sys, os, re, json, hashlib, shutil
S = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__)); D = H + '/web'; WEB = "'https://thiepmoi.pureeye.art'"
shutil.rmtree(D, ignore_errors=True); os.makedirs(D + '/js'); os.makedirs(D + '/css')
R = {  # file: [(old, new, how many)]
 'cards.js': [("VN && ui === 'vi' ? 'Thiệp Mời' : T('logo')", "'Thiệp Mời'", 1), ("location.origin + HOME", WEB + " + '/'", 1), ("location.origin + '/c/'", WEB + " + '/c/'", 1), ("row(location.href)", "row(" + WEB + " + '/' + location.hash)", 1), ("text: T('change'), onclick", "text: T('change'), id: 'chgbtn', onclick", 1),
              ("function save(b, n) { var a =", "function save(b, n) { if (window.Native) return Native.file(b, n); var a =", 1)],
 'app.js': [("location.origin + (CMK ? '/wedding' : '/')", WEB + " + '/wedding'", 1), ("location.origin + '/#/'", WEB + " + '/#/'", 1), ("location.origin + '/#/my/'", WEB + " + '/#/my/'", 1), ("location.origin + '/i/'", WEB + " + '/i/'", 1), ("href: '#/change'", "id: 'chgbtn', href: '#/change'", 1),
            ("function save(b, n) { var a =", "function save(b, n) { if (window.Native) return Native.file(b, n); var a =", 1)],
 'tools.js': [("var u = location.origin + '/countdown?' +", "var u = " + WEB + " + '/countdown?' +", 1), ("fr.src = u;", "fr.src = u.replace(" + WEB + ", '');", 1), ("window.print();", "window.Native ? Native.print() : window.print();", 1)],
}
for f in 'words card-words card-data songs card card-paper qr cards-text tools cards more print suite invite text app card-page invite-page countdown'.split():
    t = open(f'{S}/js/{f}.js', encoding='utf8').read()
    for a, b, n in R.get(f + '.js', []):
        assert t.count(a) == n, (f, a, t.count(a)); t = t.replace(a, b)
    open(f'{D}/js/{f}.js', 'w', encoding='utf8').write(t)
for f, a in {'cards-text': "done: ['Done. Look in your downloads.', 'Xong. Bạn xem trong mục tải về nhé.', 'C’est prêt, dans tes téléchargements.', 'Listo. Mira en tus descargas.', 'Fertig. Schau in deine Downloads.']", 'text': "done: ['Your file is ready. Look in your downloads.', 'Tệp đã sẵn sàng. Bạn xem trong mục tải về nhé.', 'Votre fichier est prêt, dans vos téléchargements.', 'Tu archivo está listo, en tus descargas.', 'Die Datei ist fertig und liegt in euren Downloads.']"}.items():
    t = open(f'{D}/js/{f}.js', encoding='utf8').read(); assert t.count(a) == 1, f
    open(f'{D}/js/{f}.js', 'w', encoding='utf8').write(t.replace(a, "done: ['Your file is ready.', 'Tệp đã sẵn sàng.', 'Votre fichier est prêt.', 'Tu archivo está listo.', 'Die Datei ist fertig.']"))
for f in ('cards-text', 'text'):
    t = open(f'{D}/js/{f}.js', encoding='utf8').read()
    for a, b in [("'This website is made by'", "'This app is made by'"), ("'Trang web này do'", "'Ứng dụng này do'"), ("'Site créé par'", "'Application créée par'"), ("'Web creada por'", "'App creada por'"), ("'Ce site est réalisé par'", "'Application créée par'"), ("'Este sitio web es obra de'", "'App creada por'"), ("'Diese Website ist von'", "'Diese App ist von'")]:
        pass
        t = t.replace(a, b)
    open(f'{D}/js/{f}.js', 'w', encoding='utf8').write(t)
for f in os.listdir(S + '/css'): shutil.copy(f'{S}/css/{f}', D + '/css/')
for f in 'cards wedding card invite countdown'.split():
    t = open(f'{S}/{f}.html', encoding='utf8').read()
    t = re.sub(r'<meta (name="description"|property|name="twitter)[^>]*>|<link rel="(alternate|canonical|icon)"[^>]*>', '', t)
    t = t.replace('initial-scale=1"', 'initial-scale=1, viewport-fit=cover"').replace('</head>', '<link rel="stylesheet" href="/css/in-app.css"><script src="/js/native.js"></script></head>')
    open(f'{D}/{f}.html', 'w', encoding='utf8').write(t)
open(D + '/css/in-app.css', 'w').write('''/* on iPhone the app has its own bars, lists and pages in the place of these */
.ios header, .ios #nav, .ios #foot, .ios .tell, .ios .switch, .ios .look .plain, .ios .edit a.plain, .ios .form > a.plain, .ios .tools > a.plain, .ios .turn { display: none !important; }
html { -webkit-text-size-adjust: 100%; } body { -webkit-tap-highlight-color: transparent; }
.ios .form, .ios .tools { padding-top: 10px; } .ios .look { min-height: 100vh; }
.apptoast { position: fixed; left: 50%; bottom: 90px; transform: translateX(-50%); max-width: 90vw; padding: 12px 18px; border-radius: 12px; background: #1d2550; color: #fff; font: 500 16px/1.4 'Be Vietnam Pro', sans-serif; z-index: 99; overflow-wrap: anywhere; }
.fromcontacts { display: block; width: 100%; margin-top: 10px; }
input, select, textarea { font-size: max(16px, 1em) !important; }
/* iPhone draws date and time boxes wider than their column */
.f, .two > *, .three > *, .four > * { min-width: 0; } input[type=date], input[type=time] { -webkit-appearance: none; appearance: none; display: block; width: 100%; min-width: 0; max-width: 100%; box-sizing: border-box; min-height: 48px; text-align: left; } input::-webkit-date-and-time-value { text-align: left; }
@media (max-width: 480px) { #nav a { padding: 8px 7px !important; font-size: 16px; } }
''')
shutil.copy(H + '/native.js', D + '/js/native.js')
L = {}
for d, _, fs in os.walk(S):
    for f in fs:
        p = os.path.relpath(os.path.join(d, f), S).replace(os.sep, '/')
        if p.split('/')[0] in ('img', 'fonts', 'music') and not re.match(r'img/(share|film-|cards-icon|icon)', p): L[p] = hashlib.sha256(open(os.path.join(d, f), 'rb').read()).hexdigest()
json.dump(L, open(H + '/assets.json', 'w'), indent=0, sort_keys=True); print(len(L), 'pictures, fonts and tunes', sum(os.path.getsize(f'{S}/{p}') for p in L) // 1000000, 'MB')
