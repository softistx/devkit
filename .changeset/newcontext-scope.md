---
'@nxgt/playwright': patch
---

`withHydration`'s `newContext` carries the test's `extraHTTPHeaders` into the contexts it opens (merged with the caller's), so `createMockServerTest(base, { scope: true })` keeps its `x-mock-scope` header there. Fixes #145.
