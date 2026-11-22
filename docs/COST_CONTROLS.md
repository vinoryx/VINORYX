# GitHub Pro + Copilot Pro usage without surprise charges

**The owner's 2026-11-22 screenshot**: GitHub Pro $4/mo, Copilot Pro $10/mo (before possible tax); metered usage $0 at that moment only. Plans are separate and cancelable; ownership of committed Git source is not tied to Copilot.

**Current GitHub public documentation (2026-11-22)**:
- GitHub Pro Codespaces allowance: **180 core-hours/month** and **20 GB storage/month**. Compute is machine-core-hours, not 180 wall-clock hours on every machine. A 2-core Codespace uses 2 core-hours per active hour. A stopped Codespace can still use storage.
- GitHub Pro GitHub Actions includes **$18 USD of eligible compute usage/month**, subject to rules and account usage; not an unlimited free service.
- Copilot Pro monthly plan: **1,500 GitHub AI credits/month total (1,000 base + 500 flex)** under the 2026 usage-based system, not the old annual-plan 300-premium-requests scheme. 1 credit = $0.01 of priced usage; using advanced models/large contexts consumes more. Monthly credits reset and do not roll over.
- Paid Copilot plans include unlimited standard code completions. Model selection matters; choose Auto/smaller models for routine tasks, deeper models for hard OCR/debug tasks. Current available models can change.
- Codespaces defaults to 30-minute idle timeout and maximum single-session lifetime 12 hours. Closing the browser tab does **not** necessarily stop compute: explicitly stop the Codespace after saving/committing.

**Immediately configure**: GitHub Settings → Billing and licensing → Budgets and alerts. Set hard budget stops for additional Codespaces, Actions, GitHub AI credits/agent usage at $0 incremental (where supported) and opt into threshold alerts. Settings labels may vary; verify actual controls and saved state. This controls overages, not existing $14 subscription.

**Budget-smart workflow**:
- Use existing Codespace rather than creating duplicates. Favor small machine and shorter idle timeout.
- Do routine doc edits in `github.dev` (free/no terminal) or local Windows VS Code, Codespaces when terminal/build/tests are needed.
- Keep prompts short and scoped; use saved agent instructions rather than pasting the whole giant spec each time.
- Avoid running heavy cloud agents, auto-reviewing every trivial PR, or repeatedly restarting massive tasks.
- GitHub repository Git history and a Windows clone remain even if Copilot credits are exhausted; do not leave work only in uncommitted cloud workspace files.

Docs:
- https://docs.github.com/en/billing/reference/product-usage-included
- https://docs.github.com/en/copilot/concepts/billing-and-usage/individuals/billing
- https://docs.github.com/en/billing/how-tos/set-up-budgets
- https://docs.github.com/en/codespaces/about-codespaces/understanding-the-codespace-lifecycle
