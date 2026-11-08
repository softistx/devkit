---
"@softistx/playwright": minor
---

`expectAccessible` now waits for the page to be at rest before the axe scan: each tablist's sliding indicator under its selected tab, held for two frames (`tabsSettled`, new in `./helpers` with `DEFAULT_TAB_INDICATOR`, `[data-slot="tabs-indicator"]`), then the view transition and the animations that end (`settled`). A tab indicator still under the previous tab no longer fails `color-contrast` one run in a few. New options: `tabIndicator` (another selector, or `false`) and `settle: false` (scan the page as it is). `accessibilityScan` does not wait. Fixes #170.
