---
'@softistx/playwright': patch
---

`saveScreen` (fixed and sticky elements) and `expectTapTargets` (layers probed with `pointer-events: none`) restore inline styles through the CSSOM (`el.style.cssText`) instead of `setAttribute('style', ...)`, which a `style-src-attr 'none'` policy refuses.
