import type { GraphQLError } from 'graphql';

type HttpExtension = { status?: unknown; headers?: unknown };

const httpOf = (error: GraphQLError): HttpExtension | undefined =>
	error.extensions?.http as HttpExtension | undefined;

/** The first error that carries an `extensions.http.status`, else 200. */
export function statusOf(
	errors: ReadonlyArray<GraphQLError> | undefined,
): number {
	for (const error of errors ?? []) {
		const status = httpOf(error)?.status;
		if (typeof status === 'number') return status;
	}
	return 200;
}

/**
 * The response headers the errors name with `extensions.http.headers` (a
 * `retry-after` on a 429), as GraphQL Yoga sends them. When several errors
 * name the same header, the last one wins.
 */
export function headersOf(
	errors: ReadonlyArray<GraphQLError> | undefined,
): Headers {
	const headers = new Headers();
	for (const error of errors ?? []) {
		const named = httpOf(error)?.headers;
		if (typeof named !== 'object' || named === null) continue;
		for (const [key, value] of Object.entries(named))
			headers.set(key, String(value));
	}
	return headers;
}
