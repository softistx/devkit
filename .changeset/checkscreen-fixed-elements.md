---
'@nxgt/playwright': minor
---

Stop `saveScreen` (so `checkScreen`) painting short bottom-anchored `position: fixed` elements over the middle of the full-page image. A floating dock or bottom bar is now shown where a user sees it at the end of the scroll: it becomes `absolute` at the same distance from the bottom of the document, and a bottom-stuck `sticky` one goes back in the flow, for the capture only, with inline styles restored after (also when the capture throws). Tall fixed elements (sidebars, overlays) and top-anchored headers are left alone. The new `fixed` option (`'end'`, the default, or `'keep'`) is also taken through `checkScreen`'s `save`. A page that fits the viewport is untouched.

**Existing full-page screens with a bottom-fixed or bottom-sticky element will differ** from their previous output (the element moves to the end of the image). Pass `fixed: 'keep'` to get the old output back, or re-record the screens.
