---
'@nxgt/playwright': patch
---

`saveScreen` and `checkScreen` keep the horizontal scroll of the page and of inner scrollers in full-page captures: only the vertical scroll is reset to the top, so a tab strip that scrolled to reveal its active tab is no longer captured at `scrollLeft` 0.
