---
'@nxgt/playwright': patch
---

`expectNoTextOverflow` (so `checkScreen`) no longer reports a box whose only overflow is an absolutely positioned pseudo-element, such as the `::after` that extends a button's tap area on a coarse pointer. The vertical check now compares the text's own rectangles with the box, not `scrollHeight` alone; a text really cut by its box is still reported. A false report on a tap-area `::after` goes away after upgrading to this patch.
