---
'@softistx/msw-graphql': minor
---

`createTestClient(execute, { url, headers })` is a typed client for unit tests: `call(document, variables, headers?)` runs a generated `TypedDocumentNode<Result, Variables>` against the executor, with no msw and no HTTP, and returns a `FormattedExecutionResult<Result>`; a string operation is typed by the schema's roots (`createTestClient<SchemaRoots<Query, Mutation>>`). An app no longer copies that helper.
