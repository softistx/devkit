---
'@softistx/playwright': patch
---

fix(a11y): `unstick` puts overlays back in the flow through an injected `<style data-softistx-unstick>` rule, removed afterwards, instead of writing the element's `style` attribute, so a scan before hydration no longer causes a React hydration mismatch (#183).
