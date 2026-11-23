#!/usr/bin/env python3
"""Offline secret-pattern preflight. Prints paths/types only, NEVER matched values.

Run `python3 scripts/preflight.py --staged` before a commit or
`python3 scripts/preflight.py --repo` in CI. Optional `--path /private/src`
performs local quarantine scanning, no network or data upload.
Findings are heuristic; a pass does not prove absence of all secrets/PII.
"""
from pathlib import Path
import argparse,re,subprocess,sys
ROOT=Path(__file__).resolve().parents[1]
PATTERNS={
  'Possible Google API key':re.compile(rb'AIza[0-9A-Za-z_-]{35}'),
  'Possible AWS access key':re.compile(rb'(?<![A-Z0-9])(?:AKIA|ASIA)[A-Z0-9]{16}(?![A-Z0-9])'),
  'Possible GitHub personal access token':re.compile(rb'(?:ghp_|gho_|ghu_|ghs_|ghr_)[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}'),
  'Possible private key PEM':re.compile(rb'-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----'),
  'Possible live Stripe secret':re.compile(rb'sk_live_[0-9A-Za-z]{16,}'),
  'Possible password assignment':re.compile(rb'(?im)^\s*(?:PASSWORD|SECRET_KEY|API_TOKEN|PRIVATE_TOKEN)\s*[:=]\s*[^\s#]{12,}'),
}
SENSITIVE_EXT={'.pfx','.p12','.pem','.key','.sqlite','.sqlite3','.db'}
MAX_BYTES=6*1024*1024
MAX_PRIVATE_SCAN_BYTES=64*1024*1024
BINARY_EXT={'.zip','.tar','.7z','.gz','.png','.jpg','.jpeg','.webp','.gif','.mp4','.pdf','.exe','.dll'}

def git_files(mode):
    cmd=['git','diff','--cached','--name-only','-z','--diff-filter=ACMRT'] if mode=='staged' else ['git','ls-files','-z']
    res=subprocess.run(cmd,cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    if res.returncode: raise RuntimeError('Git is not available or current workspace is not a repository')
    return [ROOT / p.decode('utf-8','surrogateescape') for p in res.stdout.split(b'\0') if p]

def paths_under(p):
    if not p.exists():
        raise ValueError(f'Path does not exist: {p}')
    if p.is_file(): return [p]
    if not p.is_dir():
        raise ValueError(f'Path is not a regular file or directory: {p}')
    return [x for x in p.rglob('*') if x.is_file()]

p=argparse.ArgumentParser(); group=p.add_mutually_exclusive_group(required=True)
group.add_argument('--staged',action='store_true');group.add_argument('--repo',action='store_true');group.add_argument('--path')
a=p.parse_args()
try:
    candidates=paths_under(Path(a.path)) if a.path else git_files('staged' if a.staged else 'repo')
except (RuntimeError, ValueError, OSError) as e:
    print('BLOCKED:',e);sys.exit(2)
issues=[]
for f in candidates:
    if not a.staged and not f.is_file():continue
    rel=str(f.relative_to(ROOT)) if f.is_relative_to(ROOT) else str(f)
    # Never print content or suspected credential material.
    if f.suffix.lower() in SENSITIVE_EXT: issues.append((rel,'sensitive file extension; owner review'));continue
    if a.staged:
        blob=':' + rel
        result=subprocess.run(['git','cat-file','-s',blob],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
        if result.returncode:
            print('BLOCKED: cannot read staged file:',rel);sys.exit(2)
        size=int(result.stdout)
    else:
        size=f.stat().st_size
    if size>MAX_BYTES:
        issues.append((rel,f'large file > {MAX_BYTES} bytes; owner review'))
    if f.suffix.lower() in BINARY_EXT:
        issues.append((rel,'binary/archive file not scanned; manual review required'))
        continue
    if size>MAX_BYTES and not a.path:
        continue
    if size>MAX_PRIVATE_SCAN_BYTES:
        issues.append((rel,f'file > {MAX_PRIVATE_SCAN_BYTES} bytes not scanned; manual review required'))
        continue
    if a.staged:
        result=subprocess.run(['git','cat-file','blob',blob],cwd=ROOT,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
        if result.returncode:
            print('BLOCKED: cannot read staged file:',rel);sys.exit(2)
        data=result.stdout
    else:
        data=f.read_bytes()
    for label,pattern in PATTERNS.items():
        if pattern.search(data):issues.append((rel,label))
if issues:
    print(f'REVIEW REQUIRED: {len(issues)} potential issues; no values printed')
    for file,label in issues:print('  ',file,'=>',label)
    sys.exit(1)
print(f'PASS: inspected {len(candidates)} file(s), no configured patterns matched. Not a comprehensive secret/PII audit.')
