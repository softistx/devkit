import { expect, test } from 'bun:test';
import { optionalPeers } from './optional-peers';

test('optional peers come from peerDependenciesMeta and nxgt.optionalPeers', () => {
	expect(
		optionalPeers({
			peerDependencies: { a: '^1', b: '^2' },
			peerDependenciesMeta: { b: { optional: true } },
			nxgt: { optionalPeers: { c: '^3' } },
		}),
	).toEqual({ b: '^2', c: '^3' });
	expect(optionalPeers({})).toEqual({});
});
