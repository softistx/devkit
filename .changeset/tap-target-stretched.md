---
"@nxgt/playwright": patch
---

`expectTapTargets`, `checkScreen({ tapTargets })` and `tapTargetVerdict`: a stretched link (a title whose `::after { position: absolute; inset: 0 }` makes the whole card the press surface) is no longer reported as undersized. When the `size` square centred on the box is not all hit, any `size` square holding the box's centre is tried; the target is reported only when no such square of its effective surface hits it. Fixes #156.
