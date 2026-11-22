/**
 * A package that is not private on npmjs: every `@softistx/*` package is
 * published there with `restricted` access (softistx/plugins#233), and
 * nowhere else. No `public` access, no other registry, no `private: true`
 * (which would stop the publish altogether).
 */
export function accessProblems(manifest: Record<string, unknown>): string[] {
	const name = manifest.name as string;
	const config = manifest.publishConfig as Record<string, unknown> | undefined;
	const problems: string[] = [];
	if (
		config?.registry !== 'https://registry.npmjs.org' ||
		config.access !== 'restricted'
	) {
		problems.push(
			`${name}: publishConfig must be { registry: "https://registry.npmjs.org", access: "restricted" }; ` +
				'every package is private on npmjs',
		);
	}
	if (manifest.private === true) {
		problems.push(`${name}: is private: true but is published to npmjs`);
	}
	return problems;
}
