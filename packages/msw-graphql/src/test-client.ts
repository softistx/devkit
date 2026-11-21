import {
	type DocumentNode,
	type FormattedExecutionResult,
	print,
} from 'graphql';
import type { Executor } from './executor';

/**
 * A document that carries its result and variables in its type, as GraphQL
 * codegen generates them: `TypedDocumentNode<Result, Variables>` of
 * `@graphql-typed-document-node/core` is one. Declared here by its shape, so
 * the package needs no dependency for it.
 */
export type TypedDocument<Result, Variables> = DocumentNode & {
	__apiType?: (variables: Variables) => Result;
};

/**
 * The `data` of a string operation: every field of the schema's root types,
 * from the generated `Query` and `Mutation` types.
 */
export type SchemaRoots<Query, Mutation = unknown> = Omit<
	Query & Mutation,
	'__typename'
>;

/** Headers of a test call; a promise when a session has to be opened first. */
export type TestHeaders = Record<string, string>;

export type TestClientOptions = {
	/** The URL of each request. Defaults to `http://localhost/graphql`. */
	url?: string;
	/** Headers of every call, a client header say; a call's own headers win. */
	headers?: TestHeaders;
};

/**
 * The arguments after the document: the variables are optional when the
 * document takes none (or only optional ones).
 */
type CallArguments<Variables> =
	Record<string, never> extends Variables
		? [variables?: Variables, headers?: TestHeaders | Promise<TestHeaders>]
		: [variables: Variables, headers?: TestHeaders | Promise<TestHeaders>];

export type TestClient<Roots = Record<string, unknown>> = {
	/**
	 * Runs one operation against the executor and returns its JSON answer. A
	 * typed document types `data` by its own selection and checks the
	 * variables; a string (an ad hoc probe of the schema) types `data` by
	 * `Roots`.
	 */
	call: {
		<Result, Variables>(
			document: TypedDocument<Result, Variables>,
			...rest: CallArguments<Variables>
		): Promise<FormattedExecutionResult<Result>>;
		(
			query: string,
			variables?: Record<string, unknown>,
			headers?: TestHeaders | Promise<TestHeaders>,
		): Promise<FormattedExecutionResult<Roots>>;
	};
};

/**
 * A client for unit tests: it calls `executor` directly, with no msw and no
 * HTTP, as a generated handler does once the variables pass. Each call is a
 * POST `Request` to `url` that carries the headers (the executor's guard and
 * context read them) and no body. Queries and mutations only: a subscription
 * is not streamed.
 *
 * `Roots` types the answer of a string operation: give it the generated root
 * types, `createTestClient<SchemaRoots<Query, Mutation>>(execute)`.
 */
export function createTestClient<Roots = Record<string, unknown>>(
	executor: Executor,
	options: TestClientOptions = {},
): TestClient<Roots> {
	const { url = 'http://localhost/graphql', headers: defaults = {} } = options;

	const call: TestClient<Roots>['call'] = async (
		document: string | DocumentNode,
		variables: Record<string, unknown> = {},
		headers: TestHeaders | Promise<TestHeaders> = {},
	) => {
		// Set one by one: `Headers` ignores the case of a name, so a call's
		// `authorization` replaces a default `Authorization` instead of
		// joining it.
		const merged = new Headers({ 'content-type': 'application/json' });
		for (const source of [defaults, await headers]) {
			for (const [name, value] of Object.entries(source)) {
				merged.set(name, value);
			}
		}
		const response = await executor({
			query: typeof document === 'string' ? document : print(document),
			variables: { ...variables },
			request: new Request(url, { method: 'POST', headers: merged }),
		});
		if (response.body === null) {
			throw new Error(
				`The mock API answered ${response.status} without a JSON body`,
			);
		}
		// The one untyped boundary: `json()` is `any`. The executor answered a
		// document the schema validated, so the body is that document's
		// result (`data` by its selection, or the roots' fields for a string)
		// or its `errors`; the overloads above say which.
		return response.json();
	};

	return { call };
}
