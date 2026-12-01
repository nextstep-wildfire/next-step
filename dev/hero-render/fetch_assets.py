#!/usr/bin/env python3
"""Download exactly the Poly Haven (CC0) files the scene uses, listed in assets.json. Resumable; every file is checked.
usage: python3 fetch_assets.py [folder, default assets] [--only text]"""
import hashlib, json, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
args = [a for a in sys.argv[1:]]
only = args[args.index('--only')+1] if '--only' in args else ''
if '--only' in args: i = args.index('--only'); del args[i:i+2]
root = os.path.realpath(args[0] if args else os.path.join(HERE,'assets'))
def md5(p): return hashlib.md5(open(p,'rb').read()).hexdigest()
def get(item):
    rel,url,want = item; p = os.path.realpath(os.path.join(root,rel))
    if not p.startswith(root+os.sep) or not url.startswith('https://dl.polyhaven.org/'): return 'refused '+rel
    if os.path.exists(p) and md5(p) == want: return None
    os.makedirs(os.path.dirname(p),exist_ok=True)
    for n in range(4):
        try:
            b = urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'asset-fetch'}),timeout=180).read()
            if hashlib.md5(b).hexdigest() != want: raise ValueError('checksum')
            open(p+'.part','wb').write(b); os.replace(p+'.part',p); return None
        except Exception as e: err = e; time.sleep(3*(n+1))
    return f'FAILED {rel}: {err}'
items = [i for i in json.load(open(os.path.join(HERE,'assets.json'))) if only in i[0]]
with ThreadPoolExecutor(6) as ex: bad = [r for r in ex.map(get,items) if r]
print(len(items)-len(bad),'of',len(items),'files ready in',root); [print(b) for b in bad]; sys.exit(1 if bad else 0)
