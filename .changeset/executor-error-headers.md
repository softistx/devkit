---
'@softistx/msw-graphql': minor
---

`createExecutor` now sets the response headers an error names under `extensions.http.headers`, as GraphQL Yoga does: a resolver error of a query or a mutation, and the error the `guard` returns. A mocked `429` can carry `retry-after` (`new GraphQLHttpError('rate-limited', 429, { http: { status: 429, headers: { 'retry-after': '30' } } })`). A subscription refused before its stream already did.
