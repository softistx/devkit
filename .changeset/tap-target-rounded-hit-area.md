---
"@softistx/playwright": patch
---

`expectTapTargets` and `tapTargetVerdict` no longer report a target as `small`
when its 44px `::before` / `::after` has rounded corners that show the control
behind, as a slider handle's does.
