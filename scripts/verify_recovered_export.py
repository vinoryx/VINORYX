#!/usr/bin/env python3
"""Static owner-export verification; never uploads source or prints matched secrets."""
from pathlib import Path
import hashlib, zipfile, re, argparse, json
PARSER=argparse.ArgumentParser();PARSER.add_argument('export',type=Path);args=PARSER.parse_args()
p=args.export
if not p.exists(): raise SystemExit('NOT FOUND: '+str(p))
if p.suffix=='.zip':
    with zipfile.ZipFile(p) as z:
        htmls=[n for n in z.namelist() if n.lower().endswith('.html')]
        print('ZIP OK; HTML files:',len(htmls),'members:',len(z.namelist()))
        for n in htmls[:8]:
            b=z.read(n);print(n, 'bytes',len(b), 'sha256',hashlib.sha256(b).hexdigest())
else:
    b=p.read_bytes();s=b.decode('utf8','replace');print('HTML bytes',len(b),'sha256',hashlib.sha256(b).hexdigest())
    print('External script refs:',re.findall(r'<script\b[^>]*\bsrc=[\'\"]([^\'\"]+)',s,re.I)[:20])
    print('External style refs:',[x for x in re.findall(r'<link\b[^>]*\bhref=[\'\"]([^\'\"]+)',s,re.I) if not x.startswith('data:')][:20])
    print('NOTE: static checks are NOT browser, security or v49 provenance verification.')
