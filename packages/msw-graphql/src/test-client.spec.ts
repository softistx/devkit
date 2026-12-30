import { describe, expect, test } from 'bun:test';
import type { TypedDocumentNode } from '@graphql-typed-document-node/core';
import { parse } from 'graphql';
import { schema } from '../test/schema';
import { bearerToken } from './bearer';
import { GraphQLHttpError } from './errors';
import { createExecutor } from './executor';
import { createMockState } from './state';
import { createTestClient, type SchemaRoots } from './test-client';

type Student = { id: string; name: string };
type Query = {
	__typename?: 'Query';
	student: Student | null;
	whoami: string | null;
};
type Mutation = { __typename?: 'Mutation'; removeStudent: boolean };

/** As a generated `StudentDocument`: its result and variables in the type. */
const STUDENT_QUERY: TypedDocumentNode<
	{ student: Student | null },
	{ id: string }
> = parse('query Student($id: ID!) { student(id: $id) { id name } }');

const WHOAMI_QUERY: TypedDocumentNode<
	{ whoami: string | null },
	{ [key: string]: never }
> = parse('query Whoami { whoami }');

const OPTIONAL_QUERY: TypedDocumentNode<
	{ student: Student | null },
	{ id?: string | null }
> = parse('query Optional($id: ID = "7") { student(id: $id) { id name } }');

function setup(options: Parameters<typeof createTestClient>[1] = {}) {
	const seen: Request[] = [];
	const state = createMockState();
	const execute = createExecutor<{ token: string | null }>({
		schema,
		state,
		context: (request) => ({ token: bearerToken(request) }),
		guard: (request) => {
			seen.push(request);
			return request.headers.get('x-client') === 'bad'
				? new GraphQLHttpError('client-refused', 403)
				: null;
		},
	});
	const client = createTestClient<SchemaRoots<Query, Mutation>>(
		execute,
		options,
	);
	return { client, seen, state };
}

describe('createTestClient', () => {
	test('a typed document: the answer is typed by its selection', async () => {
		const { client } = setup();
		const answer = await client.call(STUDENT_QUERY, { id: '7' });
		const name: string | undefined = answer.data?.student?.name;
		expect(name).toBe('Ada');
		expect(answer.errors).toBeUndefined();
		// @ts-expect-error the selection has no such field: `data` is not `any`
		expect(answer.data?.student?.grade).toBeUndefined();
	});

	test('a typed document refuses variables of another shape', () => {
		const { client } = setup();
		// Never run: only the types are checked.
		const wrong = () => [
			// @ts-expect-error `id` is a string
			client.call(STUDENT_QUERY, { id: 7 }),
			// @ts-expect-error the variables are required
			client.call(STUDENT_QUERY),
		];
		expect(wrong).toBeFunction();
	});

	test('a document without variables is called without any', async () => {
		const { client } = setup();
		const answer = await client.call(WHOAMI_QUERY);
		const who: string | null | undefined = answer.data?.whoami;
		expect(who).toBeNull();
		const optional = await client.call(OPTIONAL_QUERY);
		expect(optional.data?.student?.id).toBe('7');
	});

	test('a string is typed by the schema roots', async () => {
		const { client } = setup();
		const answer = await client.call(
			'mutation ($id: ID!) { removeStudent(id: $id) }',
			{ id: '7' },
		);
		const removed: boolean | undefined = answer.data?.removeStudent;
		expect(typeof removed).toBe('boolean');
		const probe = await client.call('{ student(id: "7") { name } }');
		expect(probe.data?.student?.name).toBe('Ada');
		// @ts-expect-error the roots have no such field: `data` is not `any`
		expect(probe.data?.students).toBeUndefined();
	});

	test('errors come back formatted, with their extensions', async () => {
		const { client } = setup();
		const answer = await client.call(STUDENT_QUERY, { id: '404' });
		expect(answer.data?.student).toBeNull();
		expect(answer.errors?.[0]?.extensions).toMatchObject({
			http: { status: 404 },
		});
	});

	test('an invalid operation answers its errors, without data', async () => {
		const { client } = setup();
		const answer = await client.call('{ nope }');
		expect(answer.data).toBeUndefined();
		expect(answer.errors?.[0]?.message).toContain('nope');
	});

	test('the request is a JSON POST to the url, with the headers', async () => {
		const { client, seen } = setup({
			url: 'http://api.test/console/graphql',
			headers: { 'x-client': 'app', authorization: 'Bearer default' },
		});
		const answer = await client.call(
			WHOAMI_QUERY,
			{},
			{
				authorization: 'Bearer abc',
			},
		);
		expect(answer.data?.whoami).toBe('abc');
		const request = seen[0];
		expect(request?.method).toBe('POST');
		expect(request?.url).toBe('http://api.test/console/graphql');
		expect(request?.headers.get('content-type')).toBe('application/json');
		expect(request?.headers.get('x-client')).toBe('app');
	});

	test('the headers of a call may be a promise', async () => {
		const { client } = setup({ headers: { authorization: 'Bearer default' } });
		const session = Promise.resolve({ authorization: 'Bearer later' });
		const answer = await client.call('{ whoami }', {}, session);
		expect(answer.data?.whoami).toBe('later');
		const byDefault = await client.call('{ whoami }');
		expect(byDefault.data?.whoami).toBe('default');
	});

	test('a header replaces the same name in another case', async () => {
		const { client, seen } = setup({
			headers: {
				Authorization: 'Bearer default',
				'Content-Type': 'text/plain',
			},
		});
		const answer = await client.call(
			'{ whoami }',
			{},
			{
				authorization: 'Bearer call',
			},
		);
		expect(answer.data?.whoami).toBe('call');
		expect(seen[0]?.headers.get('content-type')).toBe('text/plain');
	});

	test('the guard refuses through the same headers', async () => {
		const { client } = setup({ headers: { 'x-client': 'bad' } });
		const answer = await client.call(WHOAMI_QUERY);
		expect(answer.errors?.[0]?.message).toBe('client-refused');
	});

	test('a failing API with a body answers through errors', async () => {
		const { client, state } = setup();
		state.failing = 500;
		const answer = await client.call(WHOAMI_QUERY);
		expect(answer.errors?.[0]?.extensions).toMatchObject({
			http: { status: 500 },
		});
	});

	test('an answer without a body (a 503) throws, naming the status', async () => {
		const { client, state } = setup();
		state.failing = 503;
		await expect(client.call(WHOAMI_QUERY)).rejects.toThrow(
			'503 without a JSON body',
		);
	});
});
