# VINORYX | GitHub/Copilot transfer checklist

> This November handoff records the source and checks available at the time. Restore the verified V49 and V150 applications and both native QA fixtures using the [current recovery guide](SOURCE_RECOVERY_V49.md).

- Existing GitHub private repo: https://github.com/vinoryx/VINORYX
- Existing owner Codespace root: `/workspaces/VINORYX` (verify current state).
- Last user-reported main: `c77b911`; research branch `improve/verification-and-research`: `87c654e`. These may have changed; fetch and inspect.
- Prior Copilot PR #1 installed AGENTS and specialists; do not replace those instructions blindly.
- This kit is **additive** to existing content, with a new autonomy instruction. No force push. No restoration of older main.
- Upload ZIP into Codespace Explorer, install in a development branch, inspect collisions and private source area, scan for secrets, run tests, commit only GITHUB_READY safe content.
- The source HTML in `.vinoryx-private-recovery/` is owner-only reference, not Git tracked. If a full native Site v49 export is obtained, preserve original bytes and verify before selecting it as active.
- Owner controls the production release, users, subscriptions and business data.
- Goal: ChatGPT remains a product/design partner; GitHub/Copilot becomes controlled source engineering home.
