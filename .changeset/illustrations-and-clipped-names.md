---
'@softistx/playwright': minor
---

`settled`, and so `checkScreen`, `saveScreen` and `expectAccessible`, now wait until every shown `[data-slot="illustration"]` box holds its drawing, and throw when one is still empty after 5 s (`illustrations: { timeout }` changes it, `illustrations: false` skips the wait).

`expectNoTextOverflow` now accepts a clipped text whose closest focusable or labelled element has it in full in its accessible name, so a truncated label in a plain button or link passes.
