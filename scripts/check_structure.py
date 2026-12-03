#!/usr/bin/env python3
"""Validate required human-readable handoff files without requiring application source."""
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[1]
required=[
    'recovery/native/manifest.json', 'scripts/restore_native.py',
    'AGENTS.md', '.gitattributes', '.gitignore', '.github/copilot-instructions.md',
    *[f'.github/agents/vinoryx-{name}.agent.md' for name in ('design','engineer','qa','recovery')],
    *[f'.github/instructions/{name}.instructions.md' for name in ('finance','ocr','queue')],
    *[f'.github/prompts/{name}.prompt.md' for name in (
        '01-start-handoff','02-recover-v49','03-queue-alert','04-ocr-import',
        '05-design','06-review-release','07-continuation')],
    '.github/workflows/verify-handoff.yml',
    *[f'docs/{name}' for name in (
        'BACKUPS_AND_PORTABILITY.md','COST_CONTROLS.md','FEATURES_AND_TESTS.md',
        'GITHUB_WORKFLOW.md','OWNER_BILLING_SCREENSHOT.md','RECOVERY_EVIDENCE.md',
        'ROADMAP.md','SETUP_CODESPACES.md','SOURCE_RECOVERY_V49.md',
        'VERSION_LEDGER.csv','WORK_LOG.md')],
    'prompts/FIRST_MESSAGE_COPILOT_PRO.md',
    *[f'scripts/{name}.py' for name in ('backup_git_bundle','check_structure','preflight','verify_import')],
]
missing=[p for p in required if not (ROOT/p).is_file()]
for p in required: print(('MISSING' if p in missing else 'OK     '),p)
if missing: sys.exit(1)
print('PASS: handoff structure and native recovery entry points are present.')
