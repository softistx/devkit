import { expect, test } from 'bun:test';
import { execute, graphql, parse } from 'graphql';
import { buildMockSchema } from './index';

const typeDefs = `
	scalar Date
	type Query { a: String, d: Date, n: Int }
`;

test('resolvers win and everything else is generated', async () => {
	const schema = buildMockSchema({
		typeDefs,
		mocks: { Date: () => '1999-12-31' },
		resolvers: { Query: { a: () => 'mine' } },
	});
	const { data } = await graphql({ schema, source: '{ a d n }' });
	expect(data?.a).toBe('mine');
	expect(data?.d).toBe('1999-12-31');
	expect(typeof data?.n).toBe('number');
});

test('a schema declaring @defer and @stream is built and executed in one piece', async () => {
	const schema = buildMockSchema({
		typeDefs: `
			directive @defer(if: Boolean! = true, label: String) on FRAGMENT_SPREAD | INLINE_FRAGMENT
			directive @stream(if: Boolean! = true, initialCount: Int = 0, label: String) on FIELD
			directive @keep on FIELD
			type Query { item: String, list: [Int] }
		`,
		resolvers: { Query: { item: () => 'mine' } },
	});
	expect(schema.getDirective('defer')).toBeUndefined();
	expect(schema.getDirective('stream')).toBeUndefined();
	expect(schema.getDirective('keep')).toBeDefined();
	const result = await execute({
		schema,
		document: parse('{ item list }'),
	});
	expect(result).not.toHaveProperty('initialResult');
	expect((result as { data?: { item?: string } }).data?.item).toBe('mine');
});
