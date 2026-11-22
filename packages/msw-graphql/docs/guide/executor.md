# The executor

`createExecutor` turns a schema into a function from one GraphQL operation to
a `Response`, the way a GraphQL server answers an HTTP call. It is a plain
function, not an msw handler, so `graphqlEndpoint`, a hand-written handler and
a unit test all share it.

```ts
import { createExecutor, graphqlEndpoint } from '@softistx/msw-graphql';
import { buildMockSchema } from '@softistx/msw-graphql/schema';

const execute = createExecutor({
	schema: buildMockSchema({ typeDefs: 'type Query { hello: String! }' }),
});

export const handlers = [graphqlEndpoint('https://api.example.com/graphql', execute)];
```

```ts
type ExecutorInput = {
	query: string;
	variables?: Record<string, unknown> | null;
	operationName?: string | null;
	request: Request; // the context and the guard read its headers
};
type Executor = (input: ExecutorInput) => Promise<Response>;

function createExecutor<TContext = unknown>(options: ExecutorOptions<TContext>): Executor;
```

## Options

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| `schema` | `GraphQLSchema` | required | What operations run against: [buildMockSchema](schema.md) or any executable schema |
| `context` | `(request) => TContext \| Promise<TContext>` | none | The `contextValue` of each execution, read from the request (the token, a header). Resolvers receive it as their third argument |
| `guard` | `(request) => GraphQLHttpError \| null \| undefined` (or a promise) | none | Refuses a request before it is parsed |
| `state` | `MockState` | `mockState` | Where `failing` is read. The default is the process-global state `createMockControl` also defaults to, so the two meet without wiring |

## The order

Each call goes through these steps, and the first that answers ends it:

1. **Failing**: while `state.failing` is set (by `control.fail(status)`), every call answers that status. `503` has an empty body; any other status answers `{ errors: [{ message: 'INTERNAL_SERVER_ERROR', extensions: { code: 'INTERNAL_SERVER_ERROR', http: { status } } }] }`.
2. **Guard**: if it returns an error, the answer is `{ errors: [error] }` with the error's `extensions.http.status` as HTTP status (the constructor's status unless an explicit `http.status` was given) and the error's `extensions.http.headers` as response headers.
3. **Parse**: a syntax error answers `400` with `{ errors }`.
4. **Validate**: validation errors against the schema answer `400`.
5. **Execute**, with the `context`.
6. **Subscription**: a subscription asked with `Accept: text/event-stream` is served as a stream instead (see [Subscriptions over SSE](#subscriptions-over-sse)).
7. **Status and headers**: the first error with an `extensions.http.status` number sets the HTTP status; otherwise `200`, even with `errors` (as GraphQL servers do). Every error's `extensions.http.headers` are set on the response (see [Response headers](#response-headers)).
8. The result is round-tripped through JSON, so the client reads exactly what was serialised.

`graphqlEndpoint` sits in front: a body that is not JSON, or has no `query`
string, answers `400` before the executor runs.

## The guard

Refuse a request the real API would, for instance a client header it demands:

```ts
import { createExecutor, GraphQLHttpError } from '@softistx/msw-graphql';
import { schema } from './mocks/schema';

const execute = createExecutor({
	schema,
	guard: (request) =>
		request.headers.get('x-client') ? null : new GraphQLHttpError('client.missing', 400),
});
```

A refusal is answered by the rules of a resolver error (see
[Errors and statuses](#errors-and-statuses-graphqlhttperror)): the HTTP status
is the error's `extensions.http.status`, and its `extensions.http.headers` are
set on the response.

An override set through the control (`/__mocks/override`) answers before the
executor, so it skips the guard too: it is a static answer, not a request the
API would judge (see [the control](./control.md)).

## The context

```ts
import { bearerToken, createExecutor } from '@softistx/msw-graphql';
import { schema } from './mocks/schema';

const execute = createExecutor<{ token: string | null }>({
	schema,
	context: (request) => ({ token: bearerToken(request) }),
});
```

`bearerToken(request)` returns the token of `Authorization: Bearer <token>`,
else `null`. No JWT helpers ship: they would carry each app's issuer, secret
and audience.

## Errors and statuses: `GraphQLHttpError`

```ts
class GraphQLHttpError extends GraphQLError {
	readonly status: number;
	constructor(code: string, status: number, extensions?: Record<string, unknown>);
}
```

The message is the `code`; `extensions` is `{ code, http: { status }, ...extensions }`, an `http` given there being merged into `{ status }`.
Throw it from a resolver to answer a status:

```ts
import { GraphQLHttpError } from '@softistx/msw-graphql';

const resolvers = {
	Query: {
		student: (_root: unknown, { id }: { id: string }) => {
			if (id === '404') throw new GraphQLHttpError('students.not-found', 404);
			throw new GraphQLHttpError('teapot', 418, { hint: 'tea' });
		},
	},
};
```

A plain `Error` thrown in a resolver is an ordinary GraphQL error: `200` with
`errors`, since it names no status.

### Response headers

An error can also name response headers under `extensions.http.headers`, as
GraphQL Yoga reads them: a `retry-after` on a `429`, a `www-authenticate` on a
`401`. The executor sets them on the response, for an error a resolver throws
(query, mutation, or a subscription refused before its stream) and for the
error the `guard` returns:

```ts
import { createExecutor, GraphQLHttpError } from '@softistx/msw-graphql';
import { buildMockSchema } from '@softistx/msw-graphql/schema';

const rateLimited = () =>
	new GraphQLHttpError('rate-limited', 429, {
		http: { headers: { 'retry-after': '30' } },
	});

const schema = buildMockSchema({
	typeDefs: 'type Query { search: String }',
	resolvers: {
		Query: {
			search: () => {
				throw rateLimited();
			},
		},
	},
});

const execute = createExecutor({
	schema,
	guard: (request) => (request.headers.get('x-client') === 'slow' ? rateLimited() : null),
});

const request = new Request('https://api.example.com/graphql', { method: 'POST' });
const response = await execute({ query: '{ search }', request });
response.status;                     // 429
response.headers.get('retry-after'); // '30'
```

- An `http` given in the `extensions` argument is merged into the default
  `http: { status }`, so the status is written once (0.10.0; before that it
  replaced it and the status had to be repeated).
- An explicit `http.status` given there wins over the constructor's status,
  for a resolver error and for a `guard` refusal alike (0.10.1; before that a
  `guard` refusal answered the constructor's status). The error's `status`
  property stays the constructor's.
- A header name the platform refuses (a space in it) throws a `TypeError`;
  give the headers as a plain object, not a `Headers` instance.
- Values are sent as strings (`30` becomes `'30'`). When several errors name
  the same header, the last one wins.
- The body still carries `extensions.http`, and `content-type` stays
  `application/json` unless an error names another.
- A plain `GraphQLError` with the same `extensions` works too:
  `GraphQLHttpError` is only a shorthand.

## Subscriptions over SSE

A subscription sent with `Accept: text/event-stream` is executed with
graphql-js `subscribe` and answered in the graphql-sse "distinct connections"
format, the one GraphQL Yoga serves (what `@nxgt/graphql-client`'s
`useSubscription` and `@alxia/react-router`'s `createSubscriptionProxy` read):

```
event: next
data: {"data":{"events":{"type":"delta","text":"hi"}}}

event: complete
data:
```

A test scripts the stream with the schema's resolvers, an async generator (or
any async iterable) per subscription field. Without `resolve`, the yielded
object is keyed by the field name, as graphql-js defaults:

```ts
import { GraphQLHttpError } from '@softistx/msw-graphql';
import { buildMockSchema } from '@softistx/msw-graphql/schema';

const schema = buildMockSchema({
	typeDefs: `
		type Event { type: String!, text: String }
		type Query { ping: String }
		type Subscription { events: Event! }
	`,
	resolvers: {
		Subscription: {
			events: {
				subscribe: async function* () {
					yield { events: { type: 'delta', text: 'hi' } };
					yield { events: { type: 'delta', text: ' there' } };
					// Falling off the end sends `complete`.
				},
			},
		},
	},
});
```

| Script | Answer |
| --- | --- |
| Yield values, then return | One `next` event each, then `complete` |
| `subscribe` throws before the stream (`throw new GraphQLHttpError('rate-limited', 429, { http: { headers: { 'retry-after': '30' } } })`) | No stream: a JSON `{ errors }` with that real HTTP status, and the headers named in `extensions.http.headers` |
| The iterator throws mid-stream | A last `next` event `{ errors: [...] }`, then `complete` |
| A resolver error on one event | That event's `next` carries `{ data, errors }`; the stream goes on |
| The client aborts, or `control.reset()` / `closeStreams(state)` runs | The iterator is returned (`finally` blocks run) and the stream ends cleanly |

The guard, `failing` and the context apply as for any operation, and an
invalid subscription is still a `400`. Streams are tracked in
`state.streams`; `control.reset()` ends every live one, so a test starts clean.
`closeStreams(state?)` does it alone (`import { closeStreams, mockState }`).
A generator parked on a never-settling `await` cannot return until it
settles: make waits abortable, or script them with `setTimeout`.

A subscription sent without the event-stream `Accept` is not streamed.

## Calling it without msw

```ts
import { expect, test } from 'bun:test';
import { execute } from './mocks/executor';

test('a missing student is a 404', async () => {
	const response = await execute({
		query: 'query ($id: ID!) { student(id: $id) { name } }',
		variables: { id: '404' },
		request: new Request('http://api.test/graphql', { method: 'POST' }),
	});
	expect(response.status).toBe(404);
});
```

`failure(status)` is the executor's down-API answer, exported to build the
same `Response` by hand. `createMockState()` makes a private `MockState` for a
test that must not share the process-global one:

```ts
import { createExecutor, createMockState } from '@softistx/msw-graphql';
import { createMockControl } from '@softistx/msw-graphql/control';
import { setupServer } from 'msw/node';
import { schema } from './mocks/schema';

const state = createMockState();
const execute = createExecutor({ schema, state });
const control = createMockControl({ server: setupServer(), state });
```

## A typed client for unit tests

`createTestClient(execute, options?)` wraps that call for a resolver's unit
tests: it builds the `Request`, prints the document and reads the JSON answer,
typed. `StudentDocument`, `Query` and `Mutation` below are your app's own
codegen outputs.

```ts
import { expect, test } from 'bun:test';
import { createTestClient, type SchemaRoots } from '@softistx/msw-graphql';
import { StudentDocument } from '~/generated/graphql';
import type { Mutation, Query } from '~/generated/resolvers';
import { execute } from './mocks/executor';

const client = createTestClient<SchemaRoots<Query, Mutation>>(execute, {
	url: 'http://localhost:3000/graphql',
	headers: { 'x-client': 'my-app' },
});

test('a student is read by id', async () => {
	const answer = await client.call(StudentDocument, { id: '7' });
	expect(answer.data?.student?.name).toBe('Ada');
});

test('a missing student is refused', async () => {
	const answer = await client.call(StudentDocument, { id: '404' });
	expect(answer.errors?.[0]?.extensions?.code).toBe('not-found');
});
```

```ts
function createTestClient<Roots = Record<string, unknown>>(
	executor: Executor,
	options?: { url?: string; headers?: Record<string, string> },
): TestClient<Roots>;

type TestClient<Roots> = {
	call: {
		// A typed document: `data` is its result, the variables are checked.
		<Result, Variables>(
			document: TypedDocument<Result, Variables>,
			variables: Variables, // optional when the document needs none
			headers?: TestHeaders | Promise<TestHeaders>,
		): Promise<FormattedExecutionResult<Result>>;
		// A string: `data` is `Roots`.
		(
			query: string,
			variables?: Record<string, unknown>,
			headers?: TestHeaders | Promise<TestHeaders>,
		): Promise<FormattedExecutionResult<Roots>>;
	};
};
```

- **A typed document** is what GraphQL codegen generates: a
  `TypedDocumentNode<Result, Variables>` of
  `@graphql-typed-document-node/core` (the `client` preset in its default
  `documentMode`, or `typed-document-node`; not the `TypedDocumentString` of
  `documentMode: 'string'`). `TypedDocument` is the same shape, declared in this
  package, so nothing more is installed. `data` is typed by the document's
  own selection, and variables of another shape do not compile. A document
  whose variables are all optional is called without any:
  `client.call(ViewerDocument)`.
- **A string** is for an operation the app does not have, an ad hoc probe of
  the schema. Its `data` is typed by `Roots`: give the generated root types,
  `SchemaRoots<Query, Mutation>` (every root field, without `__typename`;
  `SchemaRoots<Query>` for a schema without mutations). The type holds every
  root field, whatever the string selects: read the ones it asked for.
  Without `Roots`, `data` is a `Record<string, unknown>`.
- **Headers.** `options.headers` go with every call (a client header the
  guard demands, say); a call's third argument adds to them and wins, whatever the case of the
  name (`authorization` replaces `Authorization`). It may
  be a promise, for a helper that opens a session first:
  `client.call(document, variables, sessionOf('ada@example.com'))`.
  `content-type: application/json` is set unless a header replaces it.
- **The request** is a `POST` to `options.url` (default
  `http://localhost/graphql`) that carries the headers and no body: the
  executor's guard and context read headers.
- **The answer** is the response's JSON, a `FormattedExecutionResult`: `data`,
  `errors` with their `extensions`. The HTTP status is not kept, but a
  `GraphQLHttpError` leaves it in `errors[0].extensions.http.status`. Parse
  and validation errors come back the same way, in `errors` without `data`.
  This is the one place where the type is asserted rather than checked: the
  executor answered a document the schema validated, so the body is that
  document's result, as long as the generated types match the schema.
- An answer without a body (the API made to fail with 503) throws
  `The mock API answered 503 without a JSON body`: test a down API through
  the executor itself and read `response.status`, as in
  [Calling it without msw](#calling-it-without-msw).
- **Queries and mutations only.** A subscription is not streamed through
  `call`; script its stream as in
  [Subscriptions over SSE](#subscriptions-over-sse).

It tests the resolvers' rules. A test of the msw handlers themselves (the
variables check, the URL) goes through `createMockFetch`'s
[`fetch`](fetch.md).
