---
'@softistx/playwright': patch
---

The README's install section says the package is private on npmjs and shows the `bunfig.toml` scope entry that reads it with a token; the troubleshooting page pins `vitest` and `@vitest/browser-playwright` to 4.1.12 and gains an entry for an install that fails with a 404 (no read token). The mock-server guide says an override's error sets its `extensions.http.headers` on the response when the app's control is `@softistx/msw-graphql` 0.10.1 or later.
