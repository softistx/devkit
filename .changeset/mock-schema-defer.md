---
'@softistx/msw-graphql': patch
---

`buildMockSchema` drops the `@defer` and `@stream` directive definitions a server schema declares, so the mock executor no longer fails on such a schema: the mocks answer in one piece.
