#!/usr/bin/env python3
"""One-time byte integrity check of downloaded handoff vs supplied SHA256 manifest.
After editing files, expected hashes naturally differ; use check_structure.py instead.
"""
from pathlib import Path
import hashlib,json,sys
root=Path(__file__).resolve().parents[1]
manifest=root/'BUNDLE_MANIFEST.json'
if not manifest.exists():print('BLOCKED: BUNDLE_MANIFEST.json missing');sys.exit(2)
data=json.loads(manifest.read_text('utf-8'))
failed=[]
for item in data['files']:
    target=root/item['path']
    if not target.exists() or hashlib.sha256(target.read_bytes()).hexdigest()!=item['sha256']:
        failed.append(item['path'])
print('Files in immutable original handoff:',len(data['files']))
if failed:
    print('CHANGED/MISSING files:',', '.join(failed));sys.exit(1)
print('PASS: downloaded handoff contents match release manifest. This does NOT verify Site v49 source.')
