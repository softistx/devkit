---
'@nxgt/playwright': minor
---

Make `withHydration` reach the contexts a spec opens itself. It adds a `newContext` fixture (`newContext(options?)`, with the project's `baseURL`, closed after the test) whose pages' `goto` wait for hydration, and `hydrateContext(context, options?)` (`/helpers`) wires a context created with `browser.newContext()` the same way, the open pages and the later ones. A multi-user journey no longer calls `hydrated(page)` by hand after each `goto`.
