---
'@softistx/msw-graphql': patch
---

An override sets the headers its errors name, and a guard's refusal honours an explicit status.

- `control.override({ operationName, errors })` (and the control's `/override` route, which `mockServer.use(...)` of `@softistx/playwright/mock-server` posts to) copies each error's `extensions.http.headers` onto the response, as the executor has done for a resolver error since 0.10.0: `errors: [{ message: 'slow down', extensions: { http: { status: 429, headers: { 'retry-after': '30' } } } }]` answers 429 with `retry-after: 30`. A header name or value that is not valid is refused (a `TypeError` in the process, a 400 over the control).
- A `guard` that returns a `GraphQLHttpError` whose extensions name `http.status` answers that status, like a resolver error does; the error's own `status` stays the default.
- The guides' snippets declare the `schema`, `execute` and `server` they use.
- The README's install section says the package is private on npmjs and shows the `bunfig.toml` scope entry that reads it with a token.
