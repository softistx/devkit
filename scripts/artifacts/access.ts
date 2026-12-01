/**
 * Every `@softistx/*` package is public on npmjs (owner, 2026-12-01) and
 * published nowhere else: `access: "public"` on the npmjs registry, no other
 * registry, no `private: true` (which would stop the publish altogether).
 */
export function accessProblems(manifest: Record<string, unknown>): string[] {
	const name = manifest.name as string;
	const config = manifest.publishConfig as Record<string, unknown> | undefined;
	const problems: string[] = [];
	if (
		config?.registry !== 'https://registry.npmjs.org' ||
		config.access !== 'public'
	) {
		problems.push(
			`${name}: publishConfig must be { registry: "https://registry.npmjs.org", access: "public" }; ` +
				'every package is public on npmjs',
		);
	}
	if (manifest.private === true) {
		problems.push(`${name}: is private: true but is published to npmjs`);
	}
	return problems;
}
