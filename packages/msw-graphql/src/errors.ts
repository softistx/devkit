import { GraphQLError } from 'graphql';

/**
 * An error shaped the way a GraphQL API sends one: a stable `extensions.code`
 * and the HTTP status to answer with under `extensions.http.status`, which the
 * executor reads to set the response status.
 *
 * ```ts
 * throw new GraphQLHttpError('students.errors.not-found', 404);
 * ```
 *
 * An `http` given in `extensions` is merged into `{ status }`, so response
 * headers need no second status:
 *
 * ```ts
 * throw new GraphQLHttpError('rate-limited', 429, {
 * 	http: { headers: { 'retry-after': '30' } },
 * });
 * ```
 */
export class GraphQLHttpError extends GraphQLError {
	readonly status: number;

	constructor(
		code: string,
		status: number,
		extensions: Record<string, unknown> = {},
	) {
		const { http, ...rest } = extensions;
		const named = typeof http === 'object' && http !== null ? http : {};
		super(code, {
			extensions: { code, http: { status, ...named }, ...rest },
		});
		this.name = 'GraphQLHttpError';
		this.status = status;
	}
}
