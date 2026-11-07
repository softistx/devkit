---
'@softistx/playwright': patch
---

expectTapTargets no longer counts a focusable tab panel (`role="tabpanel"`, `tabindex=0`) as a tap target; the controls inside it are still measured.
