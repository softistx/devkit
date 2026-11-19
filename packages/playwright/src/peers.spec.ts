import { describe, expect, test } from 'bun:test';
import pkg from '../package.json';
import {
	importPeer,
	missingPeer,
	missingPeerMessage,
	OPTIONAL_PEERS,
} from './peers';

describe('OPTIONAL_PEERS', () => {
	test('matches nxgt.optionalPeers in package.json', () => {
		expect({ ...OPTIONAL_PEERS } as Record<string, string>).toEqual(
			pkg.nxgt.optionalPeers,
		);
	});

	test('none is declared in peerDependencies (so no optional peer is installed by every consumer)', () => {
		const declared = Object.keys(pkg.peerDependencies);
		for (const peer of Object.keys(OPTIONAL_PEERS)) {
			expect(declared).not.toContain(peer);
		}
		expect(pkg).not.toHaveProperty('peerDependenciesMeta');
	});
});

describe('missingPeer', () => {
	test('reads Node, Bun and require messages, with a deep path', () => {
		expect(
			missingPeer(new Error("Cannot find package 'msw' imported from /a.js"), [
				'@msw/playwright',
				'msw',
			]),
		).toBe('msw');
		expect(
			missingPeer(
				new Error(
					"Cannot find module '@storybook/addon-vitest/vitest-plugin' from '/a.js'",
				),
				['@storybook/addon-vitest', 'vitest'],
			),
		).toBe('@storybook/addon-vitest');
	});

	test('a package whose name starts like a peer is not that peer', () => {
		expect(
			missingPeer(
				new Error("Cannot find package 'msw-extra' imported from /a.js"),
				['msw'],
			),
		).toBeUndefined();
	});
});

describe('importPeer', () => {
	test('names the missing peer, its range and the install command', async () => {
		const missing = () =>
			Promise.reject(
				new Error("Cannot find package 'vitest' imported from /a.js"),
			);
		await expect(
			importPeer('storybook', ['vitest'], missing, () => true),
		).rejects.toThrow(missingPeerMessage('storybook', 'vitest'));
		expect(missingPeerMessage('storybook', 'vitest')).toBe(
			"@softistx/playwright/storybook needs vitest (^4.0.0), an optional peer that is not installed. Install it: bun add -d vitest@'^4.0.0'",
		);
	});

	test('a peer that is installed is not blamed (@msw/playwright 0.7 beside msw 2)', async () => {
		const mismatch = () =>
			Promise.reject(
				new Error(
					"Cannot find package 'msw' imported from /app/node_modules/@msw/playwright/build/index.js",
				),
			);
		await expect(
			importPeer('msw', ['@msw/playwright', 'msw'], mismatch),
		).rejects.toThrow("Cannot find package 'msw' imported from");
	});

	test('any other error is rethrown as is', async () => {
		await expect(
			importPeer('msw', ['msw'], () => Promise.reject(new Error('boom'))),
		).rejects.toThrow('boom');
	});
});
