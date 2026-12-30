#!/usr/bin/env python3
"""Gets the pictures, fonts and tunes listed in assets.json from the live website into web/ and checks every one."""
import json, os, hashlib, urllib.request, concurrent.futures as cf, sys, time
H = os.path.dirname(os.path.abspath(__file__)); L = json.load(open(H + '/assets.json'))
def get(p):
    f = f'{H}/web/{p}'
    if os.path.exists(f) and hashlib.sha256(open(f, 'rb').read()).hexdigest() == L[p]: return None
    for i in range(5):
        try:
            b = urllib.request.urlopen(urllib.request.Request('https://thiepmoi.pureeye.art/' + p, headers={'User-Agent': 'ThiepMoi-app-build'}), timeout=60).read()
            if hashlib.sha256(b).hexdigest() == L[p]: os.makedirs(os.path.dirname(f), exist_ok=True); open(f, 'wb').write(b); return None
            why = 'other content'
        except Exception as e: why = str(e)
        time.sleep(1 + 2 * i)
    return p + ': ' + why
with cf.ThreadPoolExecutor(12) as x: bad = [r for r in x.map(get, L) if r]
print('\n'.join(bad[:20])); print(len(L) - len(bad), 'of', len(L), 'ready'); sys.exit(1 if bad else 0)
