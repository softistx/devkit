/**
 * The packages a subpath needs that `@softistx/playwright` does not declare.
 *
 * They are not in `peerDependencies`, so installing the package never pulls
 * vitest, Storybook or msw for a subpath a consumer does not use (since #173,
 * when the packages were on GitHub Packages, which drops `peerDependenciesMeta`).
 * A consumer adds the ones
 * its subpaths need to its own dependencies, and the subpath loads each one
 * through `importPeer`, which names the package and its range when it is
 * missing. The same ranges are in `package.json` under `nxgt.optionalPeers`
 * (the scripts read them there) and in the README; a spec keeps them equal.
 */
export const OPTIONAL_PEERS = {
	'@axe-core/playwright': '>=4.10.0 <5',
	'@msw/playwright': '>=0.6.7 <0.8',
	'@storybook/addon-vitest': '>=10.3.0 <11',
	'@vitest/browser-playwright': '^4.0.0',
	msw: '^2.12.10 || ^3.0.0',
	vitest: '^4.0.0',
} as const;

export type OptionalPeer = keyof typeof OPTIONAL_PEERS;

/** What a subpath says when `peer` is not installed. */
export function missingPeerMessage(
	subpath: string,
	peer: OptionalPeer,
): string {
	const range = OPTIONAL_PEERS[peer];
	return (
		`@softistx/playwright/${subpath} needs ${peer} (${range}), an optional peer ` +
		`that is not installed. Install it: bun add -d ${peer}@'${range}'`
	);
}

/**
 * The peer among `peers` that `error` says is missing: the package itself,
 * not something it imports ("Cannot find package 'axe-core' imported from
 * …/@axe-core/playwright/…" is another fault). Node says "Cannot find
 * package", Bun and `require` "Cannot find module", with a deep import's
 * path after the name.
 */
export function missingPeer(
	error: unknown,
	peers: readonly OptionalPeer[],
): OptionalPeer | undefined {
	const message = String((error as Error)?.message ?? error);
	return peers.find((peer) =>
		new RegExp(
			`Cannot find (package|module) '${peer.replace(/[/.]/g, '\\$&')}(/[^']*)?'`,
		).test(message),
	);
}

/**
 * Whether `peer` itself is absent: resolving it from here fails with "Cannot
 * find" for that name. `@msw/playwright` 0.7 beside msw 2 throws "Cannot find
 * package 'msw'" although msw is installed; that error is left as it is.
 */
function absent(peer: OptionalPeer): boolean {
	try {
		import.meta.resolve(peer);
		return false;
	} catch (error) {
		return missingPeer(error, [peer]) === peer;
	}
}

/**
 * Imports a peer of `subpath`, turning "Cannot find package" for any of
 * `peers` (the one imported, or a peer of its own the consumer must add too)
 * into an error that names the package, its range and the install command,
 * when that package is indeed not installed. Any other error is rethrown as
 * is.
 */
export async function importPeer<T>(
	subpath: string,
	peers: readonly OptionalPeer[],
	importer: () => Promise<T>,
	isAbsent: (peer: OptionalPeer) => boolean = absent,
): Promise<T> {
	try {
		return await importer();
	} catch (error) {
		const peer = missingPeer(error, peers);
		if (peer && isAbsent(peer)) {
			throw new Error(missingPeerMessage(subpath, peer), { cause: error });
		}
		throw error;
	}
}
