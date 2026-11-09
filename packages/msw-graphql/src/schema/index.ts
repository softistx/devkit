import type { IMocks } from '@graphql-tools/mock';
import type { IExecutableSchemaDefinition } from '@graphql-tools/schema';
import type { GraphQLSchema } from 'graphql';
import { importPeer, type OptionalPeer } from '../peers';

// Optional peers, loaded here rather than by static imports so that a missing
// one is named with its range. `buildMockSchema` is synchronous, so they are
// awaited once, when this subpath is imported.
const SCHEMA_PEERS: readonly OptionalPeer[] = [
	'@graphql-tools/mock',
	'@graphql-tools/schema',
];
const [{ addMocksToSchema }, { makeExecutableSchema }] = await Promise.all([
	importPeer('schema', SCHEMA_PEERS, () => import('@graphql-tools/mock')),
	importPeer('schema', SCHEMA_PEERS, () => import('@graphql-tools/schema')),
]);

export type MockSchemaOptions<TContext = unknown> = {
	/** The SDL, from `loadSdl()` or a string. */
	typeDefs: IExecutableSchemaDefinition<TContext>['typeDefs'];
	/** Hand-written resolvers: what they return wins over a generated mock. */
	resolvers?: IExecutableSchemaDefinition<TContext>['resolvers'];
	/** Generated values by type name, typically one per custom scalar. */
	mocks?: IMocks;
};

/**
 * An executable schema whose resolvers answer where they exist and whose
 * every other field is generated from its type: `makeExecutableSchema`, then
 * `addMocksToSchema` with `preserveResolvers`.
 */
export function buildMockSchema<TContext = unknown>(
	options: MockSchemaOptions<TContext>,
): GraphQLSchema {
	const { typeDefs, resolvers, mocks } = options;
	return addMocksToSchema({
		schema: makeExecutableSchema<TContext>({ typeDefs, resolvers }),
		mocks,
		preserveResolvers: true,
	});
}
