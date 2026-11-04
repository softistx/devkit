import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { defineAppConfig } from '../config/define-app-config';
import { expectServerIdentity } from './server-identity';
import serverIdentitySetup from './setup';

let server: ReturnType<typeof Bun.serve>;
let base: string;
beforeAll(() => {
	server = Bun.serve({
		port: 0,
		fetch: () =>
			new Response('<title>Other app</title>', {
				headers: { 'x-app': 'other' },
			}),
	});
	base = `http://localhost:${server.port}`;
});
afterAll(() => server.stop(true));

describe('expectServerIdentity', () => {
	test('passes when the header and the body match', async () => {
		await expectServerIdentity(base, {
			header: { name: 'x-app', value: 'other' },
			body: 'Other app',
		});
		await expectServerIdentity(base, { header: { name: 'x-app' } });
	});

	test('fails naming the url and the header of a foreign server', async () => {
		await expect(
			expectServerIdentity(base, { header: { name: 'x-app', value: 'mine' } }),
		).rejects.toThrow(/is not this application's.*"other", expected "mine"/s);
	});

	test('fails on a missing header or body text', async () => {
		await expect(
			expectServerIdentity(base, { header: { name: 'x-nope' } }),
		).rejects.toThrow(/no `x-nope` header/);
		await expect(expectServerIdentity(base, { body: 'Mine' })).rejects.toThrow(
			/does not contain "Mine"/,
		);
	});

	test('fails when nothing answers, and when no marker is given', async () => {
		await expect(
			expectServerIdentity('http://localhost:1', { body: 'x' }),
		).rejects.toThrow(/did not answer/);
		await expect(expectServerIdentity(base, {})).rejects.toThrow(
			/needs a `header` or a `body`/,
		);
	});
});

describe('defineAppConfig({ identity })', () => {
	test('registers a global setup that rejects a reused foreign server', async () => {
		const config = defineAppConfig({
			port: 1,
			baseURL: base,
			identity: { header: { name: 'x-app', value: 'mine' } },
		});
		expect(String(config.globalSetup)).toContain('server-identity/setup');
		await expect(
			serverIdentitySetup({
				metadata: config.metadata,
				projects: [{ use: { baseURL: base } }],
			} as never),
		).rejects.toThrow(/is not this application's/);
	});

	test('no identity, no extra setup', () => {
		expect(defineAppConfig({ port: 1 }).globalSetup).toBeUndefined();
	});
});
