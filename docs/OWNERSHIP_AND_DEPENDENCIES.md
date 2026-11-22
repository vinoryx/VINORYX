# Ownership and Deployment Inventory (fill only with verified facts)

| System | Verified account/owner | Free/paid/dependency | Recovery/backup status | Notes |
|---|---|---|---|---|
| Personal PC local workspace | User | Local | Source snapshots and handoff preserved; full application source unverified; same-disk snapshot restore tested; off-device backup incomplete | `%USERPROFILE%\\Documents\\VINORYX`; original folders unchanged |
| Private GitHub repository | Authenticated account `vinoryx`; personal account ownership/2FA recovery not independently verified | Private GitHub repository | Private `main` remains the generic initial README; reviewed recovery branch `recovery/r5.10.30-rc.7` is pushed at `54b721c221ca353779456851f6572e340ec60582` | `vinoryx/VINORYX`; branch push verified against remote SHA |
| Current website/host | UNKNOWN | Provider and plan unknown | No deployment or data backup performed | Documented live and owner-preview URLs returned HTTP 401; no bypass attempted |
| Live source repo | UNKNOWN | Check version history | NOT verified; no Git history found in examined local folders | Read-only inventory of `F&I VFI Presentation` found only note and ZIP exports |
| Auth/user invitations | UNKNOWN | Check provider | Separate backup required | Never reset sign-ins |
| Live deal/customer data store | UNKNOWN | Check provider | Separate encrypted backups required | Never commit in Git |
| OEM images/licensing | UNKNOWN | May have restrictions/cost | Audit provenance | Do not publish unauthorized images |
| Phone alert transport | UNKNOWN | Existing service only | Verify separately | Don't create a replacement |
| Future `vinoryx.com` domain | Not confirmed | Domain may cost | N/A | Prior handoff says unreserved/planned; current registration/DNS/HTTPS not checked |

**Security:** Store recovery credentials, 2FA backup codes and API keys in a password manager, never Markdown, GitHub, chat or demo data. Private GitHub is source control, not a credential vault or a replacement for live data backups.
