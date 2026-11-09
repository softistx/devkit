/**
 * The optional peers of a package manifest, by name and range: those marked
 * `optional` in `peerDependenciesMeta`, and those under `nxgt.optionalPeers`.
 * A package published to GitHub Packages keeps its optional peers out of
 * `peerDependencies` and lists them under `nxgt.optionalPeers`, because that
 * registry drops `peerDependenciesMeta` and every optional peer then became
 * required for its consumers.
 */
export type PeerManifest = {
	peerDependencies?: Record<string, string>;
	peerDependenciesMeta?: Record<string, { optional?: boolean }>;
	nxgt?: { optionalPeers?: Record<string, string> };
};

export function optionalPeers(manifest: PeerManifest): Record<string, string> {
	const meta = manifest.peerDependenciesMeta ?? {};
	return {
		...Object.fromEntries(
			Object.entries(manifest.peerDependencies ?? {}).filter(
				([peer]) => meta[peer]?.optional,
			),
		),
		...manifest.nxgt?.optionalPeers,
	};
}
