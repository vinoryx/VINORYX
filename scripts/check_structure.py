#!/usr/bin/env python3
"""Validate required human-readable handoff files without requiring application source."""
from pathlib import Path
import sys
ROOT=Path(__file__).resolve().parents[1]
required=['AGENTS.md','.github/copilot-instructions.md','docs/SOURCE_RECOVERY_V49.md','docs/WORK_LOG.md','docs/VERSION_LEDGER.csv','docs/FEATURES_AND_TESTS.md','docs/COST_CONTROLS.md','prompts/FIRST_MESSAGE_COPILOT_PRO.md']
missing=[p for p in required if not (ROOT/p).is_file()]
for p in required: print(('MISSING' if p in missing else 'OK     '),p)
if missing: sys.exit(1)
print('PASS: handoff structure valid. Application source and Site v49 NOT asserted.')
