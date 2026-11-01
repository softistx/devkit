---
'@nxgt/playwright': minor
---

Stop `saveScreen` (so `checkScreen`) painting `position: fixed` elements over the middle of the full-page image. A floating dock or bottom bar is now shown where a user sees it at the end of the scroll: a fixed element becomes `absolute` at the same distance from the bottom of the document and a bottom-stuck `sticky` one goes back in the flow, for the capture only, with inline styles restored after (also when the capture throws). The new `fixed` option (`'end'`, the default, or `'keep'` for the browser's own painting) is also taken through `checkScreen`'s `save`. A page that fits the viewport is untouched. The `FixedElements` type is exported from `/screens`.
