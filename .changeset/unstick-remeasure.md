---
'@softistx/playwright': patch
---

`expectAccessible` with `unstick`, and `withOverlaysInFlow`, let the page measure itself again once the sticky bars are restored: a `scroll` event on `document`, then two animation frames. A widget that placed itself on scroll while a bar was in flow no longer keeps that stale position.
