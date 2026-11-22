---
applyTo: "**/*finance*,**/*payment*,**/*tax*,**/*product*,**/*warranty*"
---
# VINORYX financial integrity
Preserve captured quotes and provenance separately from recalculated estimates. $0, missing, and no product are different states. Preserve all source amounts, taxes, SPP, VSC identity, deductibles, coverage limits and package selections. Use fictional data in tests; no real deal data in Git. Known acceptance fixture: base 620.71, total 701.93, product total 2427.61 from 927.61 + 1500.00. Printed product monthlies 31.03 + 50.18 = 81.21 whereas quoted difference is 81.22; keep both and flag the penny discrepancy, do not silently adjust.
