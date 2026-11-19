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
			missingPeer(
				new Error(
					"Cannot find package '@graphql-tools/mock' imported from /a.js",
				),
				['@graphql-tools/mock', '@graphql-tools/schema'],
			),
		).toBe('@graphql-tools/mock');
		expect(
			missingPeer(
				new Error(
					"Cannot find module '@graphql-tools/schema/cjs/index.js' from '/a.js'",
				),
				['@graphql-tools/mock', '@graphql-tools/schema'],
			),
		).toBe('@graphql-tools/schema');
	});

	test('a package whose name starts like a peer is not that peer', () => {
		expect(
			missingPeer(
				new Error(
					"Cannot find package '@graphql-tools/mock-extra' imported from /a.js",
				),
				['@graphql-tools/mock'],
			),
		).toBeUndefined();
	});
});

describe('importPeer', () => {
	test('names the missing peer, its range and the install command', async () => {
		const missing = () =>
			Promise.reject(
				new Error(
					"Cannot find package '@graphql-tools/schema' imported from /a.js",
				),
			);
		await expect(
			importPeer('schema', ['@graphql-tools/schema'], missing, () => true),
		).rejects.toThrow(missingPeerMessage('schema', '@graphql-tools/schema'));
		expect(missingPeerMessage('schema', '@graphql-tools/schema')).toBe(
			"@softistx/msw-graphql/schema needs @graphql-tools/schema (^10.0.0 || ^11.0.0), an optional peer that is not installed. Install it: bun add -d @graphql-tools/schema@'^10.0.0 || ^11.0.0'",
		);
	});

	test('a peer that is installed is not blamed', async () => {
		const broken = () =>
			Promise.reject(
				new Error(
					"Cannot find package '@graphql-tools/schema' imported from /app/node_modules/@graphql-tools/mock/esm/index.js",
				),
			);
		await expect(
			importPeer('schema', ['@graphql-tools/schema'], broken),
		).rejects.toThrow(
			"Cannot find package '@graphql-tools/schema' imported from",
		);
	});

	test('any other error is rethrown as is', async () => {
		await expect(
			importPeer('schema', ['@graphql-tools/mock'], () =>
				Promise.reject(new Error('boom')),
			),
		).rejects.toThrow('boom');
	});
});
