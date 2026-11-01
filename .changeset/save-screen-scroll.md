---
'@nxgt/playwright': patch
---

`saveScreen` scrolls the page and its scrolled boxes to the top before the full-page capture and restores them afterwards, so a sticky header is painted at the top of the page, not mid-page after a `focus()` has scrolled the page.
