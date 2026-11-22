type HttpExtension = { status?: unknown; headers?: unknown };

/**
 * An error's `extensions.http`. The entries are read as unknown JSON: a
 * `GraphQLError` of an execution and an error an override carries over HTTP
 * are answered by the same rules.
 */
const httpOf = (error: unknown): HttpExtension | undefined =>
	(error as { extensions?: { http?: HttpExtension } } | null | undefined)
		?.extensions?.http ?? undefined;

/** The status of the first error that carries a numeric `extensions.http.status`. */
export function namedStatusOf(
	errors: ReadonlyArray<unknown> | undefined,
): number | undefined {
	for (const error of errors ?? []) {
		const status = httpOf(error)?.status;
		if (typeof status === 'number') return status;
	}
	return undefined;
}

/** The first error that carries an `extensions.http.status`, else 200. */
export const statusOf = (errors: ReadonlyArray<unknown> | undefined): number =>
	namedStatusOf(errors) ?? 200;

/**
 * The response headers the errors name with `extensions.http.headers` (a
 * `retry-after` on a 429), as GraphQL Yoga sends them. When several errors
 * name the same header, the last one wins. A name or a value the platform
 * refuses throws a `TypeError`.
 */
export function headersOf(errors: ReadonlyArray<unknown> | undefined): Headers {
	const headers = new Headers();
	for (const error of errors ?? []) {
		const named = httpOf(error)?.headers;
		if (typeof named !== 'object' || named === null) continue;
		for (const [key, value] of Object.entries(named))
			headers.set(key, String(value));
	}
	return headers;
}
