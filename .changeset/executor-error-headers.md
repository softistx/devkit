---
'@softistx/msw-graphql': minor
---

`createExecutor` now sets the response headers an error names under `extensions.http.headers`, as GraphQL Yoga does: a resolver error of a query or a mutation, and the error the `guard` returns. A mocked `429` can carry `retry-after` (`new GraphQLHttpError('rate-limited', 429, { http: { headers: { 'retry-after': '30' } } })`). A subscription refused before its stream already did.

`GraphQLHttpError` now merges an `http` given in its `extensions` into the default `{ status }` instead of replacing it, so headers need no second status. An explicit `http.status` there still sets the status of a resolver error; a `guard` refusal answers the constructor's status.
