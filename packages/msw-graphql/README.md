# @softistx/msw-graphql

Mock a GraphQL API with [msw](https://mswjs.io) by executing the real
operations against your schema: the operation is parsed, validated and run
against resolvers plus generated values, so a mocked answer has the shape the
real API gives, errors and HTTP statuses included. One executor serves the
browser worker and the Node server, and a control channel lets an e2e test
reset, fail or reseed the mocks.

## Install

`@softistx/msw-graphql` moved from
`@nxgt/msw-graphql` (npm), which gets no new version: replace the name in your imports
and `package.json`.

Private on npmjs: the `@softistx` scope is read with a token. Map the scope
in the consumer's `bunfig.toml`, with a read token for the scope in the
environment (without it the install fails with a 404 on `@softistx/…`):

```toml
[install.scopes]
"@softistx" = { url = "https://registry.npmjs.org", token = "$NPM_SOFTISTX_READ_TOKEN" }
```

```bash
bun add -d @softistx/msw-graphql msw graphql
bun add -d @graphql-tools/schema @graphql-tools/mock   # only for /schema
```

Three peers are required:

| Peer | Range |
| --- | --- |
| `typescript` | `^6.0.3 \|\| ^7.0.0` |
| `msw` | `^2.12.10 \|\| ^3.0.0` |
| `graphql` | `^16.0.0 \|\| ^17.0.0` |

### Optional peers: install when you use <subpath>

Optional peers are not declared, so installing the package never pulls `@graphql-tools/schema` or `@graphql-tools/mock` when you do not use `/schema`. Add the ones your subpaths need to your own `devDependencies`, in
these ranges. A subpath whose package is missing fails with
`@softistx/msw-graphql/<subpath> needs <package> (<range>), an optional peer that is not installed`.

| Subpath | Package | Range | Fails |
| --- | --- | --- | --- |
| `/schema` (`buildMockSchema`) | `@graphql-tools/schema` | `^10.0.0 \|\| ^11.0.0` | when `/schema` is imported |
| `/schema` (`buildMockSchema`) | `@graphql-tools/mock` | `^9.1.0 \|\| ^10.0.0` | when `/schema` is imported |

Every other subpath needs neither.

msw 3 needs Node >= 22.12. `startMockServer` also runs under Bun, on msw 2 or
3 (on msw 3 it patches `fetch` only, and `server.events` and
`server.boundary()` throw): see [Traps](#traps) and
[docs/guide/runtimes.md](docs/guide/runtimes.md).

The package is ESM only and its declarations use extensionless relative
imports, so `tsconfig.json` needs `"moduleResolution": "bundler"`.

## Setup

An SPA's browser worker needs msw's service worker script in `public/`:

```bash
bunx msw init public/ --save
```

An SSR/BFF app needs nothing: `createMockFetch` is a plain function, and the
Node server patches the process.

## Subpaths

| Subpath | Exports | Needs |
| --- | --- | --- |
| `@softistx/msw-graphql` | `createExecutor`, `graphqlEndpoint`, `GraphQLHttpError`, `bearerToken`, `createMockState`, `mockState`, `failure`, `closeStreams`, `scopeOf`, `withScope`, `currentScope`, `SCOPE_HEADER`, `scoped`, `scopedValue`, `scopedCounter`, `clearScopedState`, `createTestClient`; types `Executor`, `ExecutorInput`, `ExecutorOptions`, `MockState`, `TestClient`, `TestClientOptions`, `TestHeaders`, `SchemaRoots`, `TypedDocument` | `msw`, `graphql` |
| `@softistx/msw-graphql/schema` | `buildMockSchema` | + `@graphql-tools/schema`, `@graphql-tools/mock` |
| `@softistx/msw-graphql/sdl` | `loadSdl` | nothing |
| `@softistx/msw-graphql/browser` | `enableMocking` (msw worker, handlers imported on demand) | `msw`, a browser |
| `@softistx/msw-graphql/node` | `startMockServer` (msw server for SSR/BFF loaders) | `msw` |
| `@softistx/msw-graphql/fetch` | `createMockFetch` (a `fetch` answered by the handlers, no global patch; `{ fetch, control, server }`); type `CreateMockFetchOptions` | `msw` |
| `@softistx/msw-graphql/control` | `createMockControl` (`reset`, `fail`, `scenario`, `override`, `scope(id)`, `handle`), `UnknownScenarioError`; types `Override`, `Scenarios`, `ScopeContext`, `MockControl`, `MockControlMethods` | `msw`, `graphql` |
| `@softistx/msw-graphql/response` | `ok`, `created`, `noContent`, `badRequest`, `unauthorized`, `forbidden`, `notFound`, `graphqlErrors` | `msw` |

## Usage

### Schema and handlers

```ts
// mocks/handlers.ts
import { bearerToken, createExecutor, graphqlEndpoint, GraphQLHttpError } from '@softistx/msw-graphql';
import { buildMockSchema } from '@softistx/msw-graphql/schema';
import { loadSdl } from '@softistx/msw-graphql/sdl';

const typeDefs = await loadSdl({
	vite: () => import('~/graphql/schema.graphql?raw'),
	file: new URL('../graphql/schema.graphql', import.meta.url),
});

const execute = createExecutor({
	schema: buildMockSchema({
		typeDefs,
		mocks: { Date: () => '2020-01-01' }, // one value per custom scalar
		resolvers: { Query: { student: (_root, { id }: { id: string }) => {
			if (id === '404') throw new GraphQLHttpError('students.not-found', 404);
			return { id, name: 'Ada' };
		} } },
	}),
	context: (request) => ({ token: bearerToken(request) }),
});

export const handlers = [graphqlEndpoint('https://api.example.com/graphql', execute)];
```

Every field without a resolver is generated from its type. An error's
`extensions.http.status` sets the HTTP status, and its `extensions.http.headers`
are set on the response:

```ts
throw new GraphQLHttpError('rate-limited', 429, {
	http: { headers: { 'retry-after': '30' } },
}); // 429 with `retry-after: 30`, from a resolver or returned by the `guard`
```

An override's error sets them the same way (see [the control channel](docs/guide/control.md)).

Details:
[executor](docs/guide/executor.md), [schema](docs/guide/schema.md).

### Setup A: an SPA (browser worker)

```ts
// src/main.tsx
// import.meta.env.DEV is `false` in a production build: Vite removes the
// branch and its imports, so no msw or handlers chunk is emitted.
if (import.meta.env.DEV && import.meta.env.VITE_MOCKS === 'true') {
	const { enableMocking } = await import('@softistx/msw-graphql/browser');
	await enableMocking({
		enabled: true,
		handlers: () => import('../mocks/handlers'),
	});
}

const { render } = await import('./render'); // your app's entry
render();
```

With the flag off, neither `msw` nor the handlers are loaded. Start with
`VITE_MOCKS=true bun dev`.

### Setup B: an SSR/BFF app (Node server, control, Playwright)

The server runs the mocks in its own process, because its loaders call the API
from the server. The control is mounted so a spec can reset and steer them.

First choice, when your API client takes a `fetch`: `createMockFetch` answers
through the handlers with no global patch, on Node or Bun, msw 2 or 3, and it
covers any client that can be given a `fetch`.

```ts
// server.ts: run by Node >= 22.12 or by Bun, msw 2 or 3
import { Hono } from 'hono';

const app = new Hono();
let apiFetch: typeof fetch = fetch; // hand this to your API client

if (process.env.MOCKS === 'true') {
	const { handlers } = await import('./mocks/handlers');
	const { createMockFetch } = await import('@softistx/msw-graphql/fetch');

	const mock = createMockFetch(handlers, {
		reset: () => resetMocks(), // your reseed
		scenarios: {
			empty: () => emptyMocks(),
			remove: ({ id }: { id: string }) => removeRecord(id),
		},
	});
	apiFetch = mock.fetch;
	const { control } = mock;
	app.all('/__mocks/*', async ({ req }) => (await control.handle(req.raw)) ?? new Response(null, { status: 404 }));
}
```

Alternative, for a client that cannot take a `fetch`: `startMockServer` patches
the process instead (Node, or Bun, msw 2 or 3; under Bun with msw 3 it patches
`globalThis.fetch` only). Same options, same `control`.
It is idempotent per process: a second call returns the first call's
`{ server, control }` and ignores its arguments.

```ts
const { startMockServer } = await import('@softistx/msw-graphql/node');
const { control } = startMockServer(handlers, { reset: () => resetMocks() });
```

```ts
// playwright/fixtures.ts
import { test as base } from '@playwright/test';
import { createMockServerTest } from '@softistx/playwright/mock-server';

export const test = createMockServerTest(base);
```

```ts
// playwright/e2e/students.spec.ts
import { test } from '../fixtures';

test('the list shows an error page while the API is down', async ({ page, mockServer }) => {
	await mockServer.fail(503);
	await page.goto('/students');
	// ...
});

test.use({
	serverMocks: [{ operationName: 'GetStudents', status: 403, errors: [{ message: 'forbidden', extensions: { http: { status: 403 } } }] }],
});
```

The mocks are reset before and after every test. Server mocks are
process-global: run these projects with `workers: 1`, or scope the mocks per
worker (below). Details: [control](docs/guide/control.md).

#### Mock scopes: parallel workers

With `createMockServerTest(base, { scope: true })` from `@softistx/playwright`,
each worker's calls carry `x-mock-scope: <workerIndex>`. The control keeps a
forced failure, overrides and event streams per scope, and the app forwards the
scope from its incoming request to its server-side API calls:

```ts
import { scopeOf, withScope } from '@softistx/msw-graphql';
import { createMockControl } from '@softistx/msw-graphql/control';
import { setupServer } from 'msw/node';
import { app } from './app'; // yours: the app's request handler
import { handlers } from './mocks/handlers';
import { remove, reseed } from './mocks/data'; // yours: they take a scope

const server = setupServer(...handlers);

// the app's callbacks learn the scope, to reseed that scope only
const control = createMockControl({
	server,
	reset: (context) => reseed(context?.scope),
	scenarios: { remove: (args, context) => remove(args, context?.scope) },
});

// the app's server entry
export const serve = async (request: Request): Promise<Response> => {
	const controlled = await control.handle(request); // reads x-mock-scope
	if (controlled) return controlled;
	return withScope(scopeOf(request), () => app.fetch(request));
};
```

Your own mock data needs the same split. `scoped`, `scopedValue` and
`scopedCounter` hold it once per scope, read through `currentScope()`:

```ts
import {
	clearScopedState,
	scoped,
	scopedCounter,
	scopedValue,
} from '@softistx/msw-graphql';

const students = scoped(() => new Map<string, Student>()); // used as the Map
const nextId = scopedCounter();                            // next(), reset()
const open = scopedValue(() => false);                     // get(), set(v)

clearScopedState('1'); // drop one scope's state; clearScopedState() drops all
```

Without the header nothing changes. See [control](docs/guide/control.md#mock-scopes).

### Subscriptions over SSE

A subscription sent with `Accept: text/event-stream` is served as a graphql-sse
stream (`next` events, then `complete`). Script it with an async generator in
the schema's resolvers; `subscribe` throwing a `GraphQLHttpError` refuses it
before the stream with a real status, an iterator that throws sends an error
payload, and `control.reset()` ends live streams.

```ts
const schema = buildMockSchema({
	typeDefs,
	resolvers: {
		Subscription: {
			events: {
				subscribe: async function* () {
					yield { events: { type: 'delta', text: 'hi' } };
				},
			},
		},
	},
});
```

See [docs/guide/executor.md](docs/guide/executor.md#subscriptions-over-sse).

### Unit tests without HTTP

`createTestClient` calls the executor directly, with no msw and no HTTP. A
generated document types the answer by its own selection and checks the
variables; a string is typed by the schema's roots. The document and the
root types come from your app's own codegen.

```ts
import { createTestClient, type SchemaRoots } from '@softistx/msw-graphql';
import { StudentDocument } from '~/generated/graphql';
import type { Mutation, Query } from '~/generated/resolvers';
import { execute } from './mocks/executor';

const client = createTestClient<SchemaRoots<Query, Mutation>>(execute, {
	headers: { 'x-client': 'my-app' }, // sent with every call
});

const answer = await client.call(StudentDocument, { id: '7' });
answer.data?.student?.name; // typed by the document
answer.errors?.[0]?.extensions; // a refusal's code and status

// An ad hoc probe, typed by `Query` and `Mutation`; a call's headers win.
const probe = await client.call('{ whoami }', {}, { authorization: 'Bearer t' });
```

See [docs/guide/executor.md](docs/guide/executor.md#a-typed-client-for-unit-tests).

The control works without HTTP too:

```ts
import { createMockControl } from '@softistx/msw-graphql/control';
import { setupServer } from 'msw/node';
import { handlers } from './mocks/handlers';

const server = setupServer(...handlers);
const control = createMockControl({ server });

control.fail(503);
await control.reset();
```

## Traps

- **A plain msw 3 `setupServer` does not intercept Bun's `fetch`**
  ([mswjs/msw#2811](https://github.com/mswjs/msw/issues/2811)).
  `startMockServer` works around it (0.3.0): under Bun with msw 3 it patches
  `globalThis.fetch` and answers with msw's public `getResponse` (not an
  experimental API, which may change in a minor). It mocks `fetch` but not
  `node:http` clients, and its `server.events` and `server.boundary()` throw
  there. Your own `setupServer` calls under Bun need `createMockFetch`; see
  [docs/guide/runtimes.md](docs/guide/runtimes.md).
- **`typescript-msw` handlers do not work on msw 3.** `graphql.query` is gone
  from `msw`; generate them with
  [`@nxgt/graphql-codegen-msw`](https://www.npmjs.com/package/@nxgt/graphql-codegen-msw), or use
  `graphqlEndpoint(url, execute)`.
- **The control and `/node` throw under `NODE_ENV=production`.** Import them
  behind the mocks flag. A dynamic `import()` alone still emits a Vite chunk
  unless the condition is statically false (`import.meta.env.DEV`); the guard
  also covers Vite builds and fails open when `NODE_ENV` is unset (Bun). See
  the Production section of [docs/guide/control.md](docs/guide/control.md).
- **The `?raw` import must stay a literal** in `loadSdl({ vite })`: Vite can only
  inline what it sees.
- **Mocks are process-global** unless scoped: one server, one `mockState`.
  Parallel specs against one app server trample each other, except through
  [mock scopes](docs/guide/control.md#mock-scopes).

## Documentation

- [docs/README.md](docs/README.md): the guide index.
- [docs/troubleshooting.md](docs/troubleshooting.md): an error message, its cause and fix.
- [docs/roadmap.md](docs/roadmap.md): what is coming, and what is not planned.
