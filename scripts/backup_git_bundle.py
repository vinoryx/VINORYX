#!/usr/bin/env python3
"""Create a portable Git history .bundle + checksum, verify by git bundle verify.
The destination MUST be owner-controlled and off-device to count as independent.
"""
from pathlib import Path
from datetime import datetime,timezone
import argparse,hashlib,subprocess,sys
root=Path(__file__).resolve().parents[1]
p=argparse.ArgumentParser();p.add_argument('--dest',required=True,help='Existing owner-controlled backup directory, preferably external or encrypted off-device');a=p.parse_args()
dest=Path(a.dest).expanduser().resolve()
if not dest.is_dir():p.error('Destination must already exist (do not create an accidental same-drive backup)')
stamp=datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
output=dest/f'VINORYX_git_history_{stamp}.bundle'
subprocess.run(['git','bundle','create',str(output),'--all'],cwd=root,check=True)
subprocess.run(['git','bundle','verify',str(output)],cwd=root,check=True)
sha=hashlib.sha256(output.read_bytes()).hexdigest()
(output.with_suffix(output.suffix+'.sha256')).write_text(f'{sha}  {output.name}\n')
print('PASS: portable history backup written and git bundle verified:')
print(output)
print('SHA-256:',sha)
print('Reminder: this covers Git commits/refs only, not uncommitted work or live databases.')
