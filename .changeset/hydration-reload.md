---
'@nxgt/playwright': minor
---

`withHydration` (and `hydrateContext`) now make `page.reload()`, `page.goBack()` and `page.goForward()` wait for hydration, as `page.goto()` already did, so a screenshot taken right after a reload no longer races the hydration. Fixes #148.
