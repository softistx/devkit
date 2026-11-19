---
'@softistx/playwright': patch
---

`withOverlaysInFlow` (so `expectAccessible` / `checkScreen` with `unstick`) puts overlays back in the flow through a constructed stylesheet in `document.adoptedStyleSheets` instead of an injected `<style>` element, so a nonce-based `style-src-elem` CSP no longer refuses it and `cspTest` no longer fails the scan.
