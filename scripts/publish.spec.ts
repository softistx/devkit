import { afterEach, describe, expect, test } from 'bun:test';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
	appendChangesetsOutput,
	changesetsGitTagEvent,
	inDependencyOrder,
	isPublished,
	type Pkg,
	publishBunfig,
	TARGETS,
	type Target,
} from './publish';

describe('changesets/action@v2 output', () => {
	test('emits one NDJSON git-tag event per line', () => {
		const line = changesetsGitTagEvent('@nxgt/shared', '@nxgt/shared@1.2.3');
		expect(line.endsWith('\n')).toBe(true);
		expect(JSON.parse(line)).toEqual({
			type: 'git-tag',
			tag: '@nxgt/shared@1.2.3',
			packageName: '@nxgt/shared',
		});
	});

	test('appends events so a second publish does not clobber the first', async () => {
		const dir = await mkdtemp(join(tmpdir(), 'changesets-output-'));
		const path = join(dir, 'output.ndjson');
		await appendChangesetsOutput(path, '@nxgt/i18n', '@nxgt/i18n@1.0.3');
		await appendChangesetsOutput(path, '@nxgt/shared', '@nxgt/shared@1.0.4');
		const raw = await readFile(path, 'utf8');
		const events = raw
			.trim()
			.split('\n')
			.map((line) => JSON.parse(line));
		expect(events).toEqual([
			{
				type: 'git-tag',
				tag: '@nxgt/i18n@1.0.3',
				packageName: '@nxgt/i18n',
			},
			{
				type: 'git-tag',
				tag: '@nxgt/shared@1.0.4',
				packageName: '@nxgt/shared',
			},
		]);
	});
});

describe('inDependencyOrder', () => {
	const pkg = (name: string, deps: string[] = []): Pkg => ({
		name,
		version: '1.0.0',
		dir: `/packages/${name}`,
		deps: new Set(deps),
	});

	test('publishes a dependency before the package that needs it', () => {
		const order = inDependencyOrder([
			pkg('@nxgt/app', ['@nxgt/core']),
			pkg('@nxgt/core'),
			pkg('@nxgt/plugin', ['@nxgt/app']),
		]);
		expect(order.map((p) => p.name)).toEqual([
			'@nxgt/core',
			'@nxgt/app',
			'@nxgt/plugin',
		]);
	});

	test('a dependency outside the workspace waits for nothing', () => {
		const order = inDependencyOrder([pkg('@nxgt/one', ['@nxgt/elsewhere'])]);
		expect(order.map((p) => p.name)).toEqual(['@nxgt/one']);
	});

	test('names the packages in a cycle rather than looping', () => {
		expect(() =>
			inDependencyOrder([
				pkg('@nxgt/a', ['@nxgt/b']),
				pkg('@nxgt/b', ['@nxgt/a']),
			]),
		).toThrow('dependency cycle between: @nxgt/a, @nxgt/b');
	});
});

describe.each(TARGETS)('isPublished ($label)', (target) => {
	const env = target.tokenEnv;
	const saved = process.env[env];
	afterEach(() => {
		if (saved === undefined) delete process.env[env];
		else process.env[env] = saved;
	});
	const answer = (status: number, body?: unknown): typeof fetch =>
		(async () =>
			new Response(body === undefined ? null : JSON.stringify(body), {
				status,
			})) as unknown as typeof fetch;

	test('404 means never published', async () => {
		process.env[env] = 't';
		expect(await isPublished('@softistx/x', '1.0.0', target, answer(404))).toBe(
			false,
		);
	});

	test('a listed version is published, an unlisted one is not', async () => {
		process.env[env] = 't';
		const doc = answer(200, { versions: { '1.0.0': {} } });
		expect(await isPublished('@softistx/x', '1.0.0', target, doc)).toBe(true);
		expect(await isPublished('@softistx/x', '1.0.1', target, doc)).toBe(false);
	});

	test('401 and 403 throw instead of reading as not published', async () => {
		process.env[env] = 't';
		await expect(
			isPublished('@softistx/x', '1.0.0', target, answer(401)),
		).rejects.toThrow('answered 401');
		await expect(
			isPublished('@softistx/x', '1.0.0', target, answer(403)),
		).rejects.toThrow('answered 403');
	});

	test('an unset token throws', async () => {
		delete process.env[env];
		await expect(
			isPublished('@softistx/x', '1.0.0', target, answer(404)),
		).rejects.toThrow(`${env} is unset`);
	});
});

describe('publish targets', () => {
	test('npm.softistx.com is the primary, GitHub Packages the second', () => {
		expect(TARGETS.map((t) => t.registry)).toEqual([
			'https://npm.softistx.com',
			'https://npm.pkg.github.com',
		]);
		expect(TARGETS[0]?.tokenEnv).toBe('NPM_REGISTRY_PUBLISH_TOKEN');
	});

	test('the throwaway bunfig scopes @softistx to the target with its token', () => {
		expect(publishBunfig(TARGETS[0] as Target, 'tok')).toBe(
			'[install.scopes]\n"@softistx" = { url = "https://npm.softistx.com/", token = "tok" }\n',
		);
	});
});
