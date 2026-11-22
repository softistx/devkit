import { describe, expect, test } from 'bun:test';
import { post, schema } from '../test/schema';
import { bearerToken } from './bearer';
import { GraphQLHttpError } from './errors';
import { createExecutor } from './executor';
import { createMockState } from './state';

function setup(state = createMockState()) {
	const execute = createExecutor<{ token: string | null }>({
		schema,
		state,
		context: (request) => ({ token: bearerToken(request) }),
		guard: (request) => {
			const client = request.headers.get('x-client');
			if (client === 'bad') return new GraphQLHttpError('client-refused', 403);
			if (client === 'slow')
				return new GraphQLHttpError('rate-limited', 429, {
					http: { headers: { 'retry-after': '60' } },
				});
			if (client === 'inner')
				return new GraphQLHttpError('teapot', 500, { http: { status: 418 } });
			if (client === 'odd')
				return new GraphQLHttpError('odd', 503, {
					http: { status: 'soon' as unknown as number },
				});
			return null;
		},
	});
	const run = async (
		query: string,
		extra: {
			variables?: Record<string, unknown>;
			operationName?: string;
			headers?: Record<string, string>;
		} = {},
	) => {
		const request = post({ query }, extra.headers);
		const response = await execute({
			query,
			variables: extra.variables,
			operationName: extra.operationName,
			request,
		});
		return {
			status: response.status,
			headers: response.headers,
			body: response.status === 503 ? null : await response.json(),
		};
	};
	return { run, state };
}

describe('createExecutor', () => {
	test('executes a query: resolvers win, the rest is generated', async () => {
		const { run } = setup();
		const { status, body } = await run(
			'query ($id: ID!) { student(id: $id) { id name born grade } }',
			{ variables: { id: '7' } },
		);
		expect(status).toBe(200);
		expect(body.data.student).toMatchObject({
			id: '7',
			name: 'Ada',
			born: '2020-01-01',
		});
		expect(typeof body.data.student.grade).toBe('number');
	});

	test('the context is built from the request', async () => {
		const { run } = setup();
		const { body } = await run('{ whoami }', {
			headers: { authorization: 'Bearer abc' },
		});
		expect(body.data.whoami).toBe('abc');
	});

	test('a syntax error is a 400 with the error', async () => {
		const { run } = setup();
		const { status, body } = await run('{ students ');
		expect(status).toBe(400);
		expect(body.errors[0].message).toContain('Syntax Error');
		expect(body.data).toBeUndefined();
	});

	test('a validation error is a 400', async () => {
		const { run } = setup();
		const { status, body } = await run('{ nope }');
		expect(status).toBe(400);
		expect(body.errors[0].message).toContain('nope');
	});

	test('the status comes from the first error that names one', async () => {
		const { run } = setup();
		const missing = await run('{ student(id: "404") { id } }');
		expect(missing.status).toBe(404);
		expect(missing.body.errors[0].extensions).toEqual({
			code: 'not-found',
			http: { status: 404 },
		});
		const teapot = await run('{ boom }');
		expect(teapot.status).toBe(418);
		expect(teapot.body.errors[0].extensions.hint).toBe('tea');
	});

	test('an error without a status stays a 200', async () => {
		const { run } = setup();
		const { status, body } = await run('{ plain }');
		expect(body.errors.length).toBe(1);
		expect(status).toBe(200);
	});

	test('the guard answers before the operation is parsed', async () => {
		const { run } = setup();
		const { status, body } = await run('{ students ', {
			headers: { 'x-client': 'bad' },
		});
		expect(status).toBe(403);
		expect(body.errors[0].extensions.code).toBe('client-refused');
	});

	test('an execution error sets the headers it names', async () => {
		const { run } = setup();
		const { status, headers, body } = await run('{ limited }');
		expect(status).toBe(429);
		expect(headers.get('retry-after')).toBe('30');
		expect(headers.get('content-type')).toContain('application/json');
		expect(body.errors[0].extensions.code).toBe('rate-limited');
	});

	test('a guard refusal sets the headers it names', async () => {
		const { run } = setup();
		const { status, headers, body } = await run('{ whoami }', {
			headers: { 'x-client': 'slow' },
		});
		expect(status).toBe(429);
		expect(headers.get('retry-after')).toBe('60');
		expect(headers.get('content-type')).toContain('application/json');
		expect(body.errors[0].extensions.code).toBe('rate-limited');
	});

	test('a guard refusal honours an explicit inner http.status, as a resolver error does', async () => {
		const { run } = setup();
		const { status, body } = await run('{ whoami }', {
			headers: { 'x-client': 'inner' },
		});
		expect(status).toBe(418);
		expect(body.errors[0].extensions.http.status).toBe(418);
	});

	test("a guard's refusal whose inner status is not a number keeps its own", async () => {
		const { run } = setup();
		const { status } = await run('{ me { id } }', {
			headers: { 'x-client': 'odd' },
		});
		expect(status).toBe(503);
	});

	test('the last error to name a header wins, and may name the content type', async () => {
		const { run } = setup();
		const { status, headers } = await run('{ limited problem }');
		expect(status).toBe(429);
		expect(headers.get('retry-after')).toBe('5');
		expect(headers.get('content-type')).toBe('application/problem+json');
	});

	test('an error that names no header adds none', async () => {
		const { run } = setup();
		const { headers } = await run('{ student(id: "404") { id } }');
		expect([...headers.keys()]).toEqual(['content-type']);
	});

	test('failing comes before the guard: 503 has no body, others an error', async () => {
		const { run, state } = setup();
		state.failing = 503;
		expect(
			(await run('{ whoami }', { headers: { 'x-client': 'bad' } })).status,
		).toBe(503);
		state.failing = 500;
		const failed = await run('{ whoami }');
		expect(failed.status).toBe(500);
		expect(failed.body.errors[0].extensions.code).toBe('INTERNAL_SERVER_ERROR');
		state.failing = null;
		expect((await run('{ whoami }')).status).toBe(200);
	});

	test('operationName picks the operation of a document', async () => {
		const { run } = setup();
		const { body } = await run(
			'query A { whoami } query B { students { id } }',
			{ operationName: 'B' },
		);
		expect(Array.isArray(body.data.students)).toBe(true);
	});
});

describe('bearerToken', () => {
	test('reads the token, else null', () => {
		expect(bearerToken(post({}, { authorization: 'Bearer t0k' }))).toBe('t0k');
		expect(bearerToken(post({}, { authorization: 'Basic x' }))).toBeNull();
		expect(bearerToken(post({}))).toBeNull();
	});
});

describe('GraphQLHttpError', () => {
	test('carries code, status and extra extensions', () => {
		const error = new GraphQLHttpError('x', 409, { fields: [] });
		expect(error.status).toBe(409);
		expect(error.toJSON().extensions).toEqual({
			code: 'x',
			http: { status: 409 },
			fields: [],
		});
	});

	test('merges a given http into the status', () => {
		const headers = { 'retry-after': '30' };
		const error = new GraphQLHttpError('x', 429, { http: { headers } });
		expect(error.extensions.http).toEqual({ status: 429, headers });
		const explicit = new GraphQLHttpError('x', 429, { http: { status: 503 } });
		expect(explicit.extensions.http).toEqual({ status: 503 });
	});
});
