#!/usr/bin/env bun
/**
 * Publishes every package whose current version is not on the registry yet,
 * in dependency order, with `bun publish`.
 *
 * This exists instead of `changeset publish` because Changesets shells out to
 * `npm publish`, and Bun is the package manager for this repository: the
 * lockfile is `bun.lock`, `bun pm pack` is what rewrites `workspace:*` into a
 * real version, and `verify:artifacts` reproduces a Bun install specifically.
 * Publishing with a different package manager than the one everything else is
 * verified against is how you ship an artifact nobody tested.
 *
 * `changeset version` still does the versioning and the changelogs — it is
 * pure bookkeeping and touches no registry. Only the publish step is ours.
 *
 * Output format: every published package prints `New tag: <name>@<version>`
 * (what `changesets/action@v1` parsed) and, when `$CHANGESETS_OUTPUT` is set,
 * appends one NDJSON `git-tag` event for `@v2`. Do not drop either without
 * checking the action version in `.github/workflows/release.yml`. The action
 * then pushes that tag, so it has to *exist*. `changeset publish` creates it;
 * announcing one without creating it fails the release after every package is
 * already on the registry, which is the worst place to fail.
 *
 * Dual publish until 2026-12-14 (owner, 2026-11-14, SteveGT96/nxgt-docker#58):
 * https://npm.softistx.com is the primary registry (`$NPM_REGISTRY_PUBLISH_TOKEN`)
 * and GitHub Packages still receives every version (`$GITHUB_TOKEN`). Each
 * registry is checked on its own, so a re-run after a half-failed release
 * publishes only what is missing. `bun publish --registry` is ignored when
 * `package.json` has `publishConfig.registry`, so `publishConfig.registry` is
 * rewritten to the target for the duration of each publish and restored after,
 * with a throwaway `--config` bunfig that holds that registry's token. Nothing is written to `~/.npmrc`.
 */

import { appendFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { $ } from 'bun';

/** One NDJSON event `changesets/action@v2` reads from `$CHANGESETS_OUTPUT`. */
export function changesetsGitTagEvent(
	packageName: string,
	tag: string,
): string {
	return `${JSON.stringify({ type: 'git-tag', tag, packageName })}\n`;
}

export async function appendChangesetsOutput(
	outputPath: string,
	packageName: string,
	tag: string,
): Promise<void> {
	await appendFile(outputPath, changesetsGitTagEvent(packageName, tag));
}

const ROOT = new URL('..', import.meta.url).pathname.replace(/\/$/, '');

export type Target = {
	label: string;
	registry: string;
	/** Name of the environment variable holding this registry's token. */
	tokenEnv: string;
};

/** npm.softistx.com first (the primary), GitHub Packages second (until 2026-12-14). */
export const TARGETS: Target[] = [
	{
		label: 'npm.softistx.com',
		registry: 'https://npm.softistx.com',
		tokenEnv: 'NPM_REGISTRY_PUBLISH_TOKEN',
	},
	{
		label: 'GitHub Packages',
		registry: 'https://npm.pkg.github.com',
		tokenEnv: 'GITHUB_TOKEN',
	},
];

export type Pkg = {
	name: string;
	version: string;
	dir: string;
	deps: Set<string>;
};

async function readPackages(): Promise<Pkg[]> {
	const pkgs: Pkg[] = [];
	for (const rel of [
		...new Bun.Glob('packages/*/package.json').scanSync(ROOT),
	].sort()) {
		const m = await Bun.file(join(ROOT, rel)).json();
		if (m.private) continue;
		const deps = new Set<string>();
		for (const field of ['dependencies', 'peerDependencies']) {
			for (const dep of Object.keys(m[field] ?? {})) {
				if (dep.startsWith('@softistx/')) deps.add(dep);
			}
		}
		pkgs.push({
			name: m.name,
			version: m.version,
			dir: join(ROOT, rel.replace(/\/package\.json$/, '')),
			deps,
		});
	}
	return pkgs;
}

/** Dependencies first, so a consumer is never on the registry before its dependency. */
export function inDependencyOrder(pkgs: Pkg[]): Pkg[] {
	const byName = new Map(pkgs.map((p) => [p.name, p]));
	const done = new Set<string>();
	const order: Pkg[] = [];
	while (order.length < pkgs.length) {
		const ready = pkgs.filter(
			(p) =>
				!done.has(p.name) &&
				[...p.deps].every((d) => !byName.has(d) || done.has(d)),
		);
		if (ready.length === 0) {
			const stuck = pkgs.filter((p) => !done.has(p.name)).map((p) => p.name);
			throw new Error(`dependency cycle between: ${stuck.join(', ')}`);
		}
		for (const p of ready) {
			order.push(p);
			done.add(p.name);
		}
	}
	return order;
}

/**
 * Already on the registry at this exact version? Then there is nothing to do.
 * A 404 means the package was never published (publish it); a 401 or 403 is a
 * token problem and throws rather than letting `bun publish` try a version
 * that may exist.
 */
export async function isPublished(
	name: string,
	version: string,
	target: Target,
	fetcher: typeof fetch = fetch,
): Promise<boolean> {
	const token = process.env[target.tokenEnv];
	if (!token) {
		throw new Error(
			`${target.tokenEnv} is unset: it authenticates the ${target.label} reads and publishes`,
		);
	}
	const res = await fetcher(`${target.registry}/${name.replace('/', '%2F')}`, {
		headers: { authorization: `Bearer ${token}` },
	});
	if (res.status === 404) return false;
	if (!res.ok) {
		throw new Error(
			`${name}: ${target.label} answered ${res.status} (a 401 or 403 means the token lacks packages access)`,
		);
	}
	const doc = (await res.json().catch(() => null)) as {
		versions?: Record<string, unknown>;
	} | null;
	return doc?.versions?.[version] !== undefined;
}

/** The throwaway bunfig that gives `bun publish` this registry's token. */
export function publishBunfig(target: Target, token: string): string {
	return `[install.scopes]\n"@softistx" = { url = "${target.registry}/", token = ${JSON.stringify(token)} }\n`;
}

function publishCommand(dir: string, config: string, registry: string) {
	return $`bun publish --config=${config} --registry=${registry}`
		.cwd(dir)
		.quiet()
		.nothrow();
}

async function publishTo(
	pkg: Pkg,
	target: Target,
): Promise<'published' | 'skipped' | { failed: string }> {
	if (await isPublished(pkg.name, pkg.version, target)) {
		console.log(
			`  skip      ${pkg.name}@${pkg.version} on ${target.label} (already published)`,
		);
		return 'skipped';
	}
	const dir = await mkdtemp(join(tmpdir(), 'publish-'));
	try {
		const config = join(dir, 'bunfig.toml');
		await writeFile(
			config,
			publishBunfig(target, process.env[target.tokenEnv] as string),
			{ mode: 0o600 },
		);
		const manifestPath = join(pkg.dir, 'package.json');
		const original = await Bun.file(manifestPath).text();
		const manifest = JSON.parse(original);
		manifest.publishConfig = {
			...manifest.publishConfig,
			registry: target.registry,
		};
		await writeFile(manifestPath, `${JSON.stringify(manifest, null, '\t')}\n`);
		let result: Awaited<ReturnType<typeof publishCommand>>;
		try {
			result = await publishCommand(pkg.dir, config, target.registry);
		} finally {
			await writeFile(manifestPath, original);
		}
		const output = `${result.stdout.toString()}${result.stderr.toString()}`;
		if (result.exitCode === 0) {
			console.log(`  published ${pkg.name}@${pkg.version} on ${target.label}`);
			return 'published';
		}
		return { failed: output };
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
}

async function main(): Promise<void> {
	const packages = inDependencyOrder(await readPackages());
	let published = 0;
	let failed = 0;
	const changesetsOutput = process.env.CHANGESETS_OUTPUT;

	for (const pkg of packages) {
		const results = [];
		for (const target of TARGETS) {
			results.push({ target, result: await publishTo(pkg, target) });
		}
		const failures = results.filter(
			(r): r is { target: Target; result: { failed: string } } =>
				typeof r.result === 'object',
		);
		for (const { target, result } of failures) {
			console.error(
				`  FAILED    ${pkg.name}@${pkg.version} on ${target.label}`,
			);
			console.error(
				result.failed
					.trim()
					.split('\n')
					.map((l) => `            ${l}`)
					.join('\n'),
			);
		}
		if (failures.length > 0) {
			failed++;
			continue;
		}
		if (results.every((r) => r.result === 'skipped')) continue;

		published++;
		{
			// `changesets/action` pushes this tag straight after, so create it
			// here the way `changeset publish` would. `--force` because a re-run
			// after a partial failure must not stop on a tag it already made.
			const tag = `${pkg.name}@${pkg.version}`;
			const tagged = await $`git tag --force ${tag}`
				.cwd(ROOT)
				.quiet()
				.nothrow();
			if (tagged.exitCode !== 0) {
				console.error(`  warning   could not tag ${tag}`);
				console.error(`            ${tagged.stderr.toString().trim()}`);
			}

			// v1 parsed this stdout line; keep it so a leftover runner still
			// creates GitHub releases. v2 reads `$CHANGESETS_OUTPUT` instead.
			console.log(`New tag: ${tag}`);
			if (changesetsOutput) {
				await appendChangesetsOutput(changesetsOutput, pkg.name, tag);
			}
		}
	}

	console.log(
		`\n${published} published, ${failed} failed, ` +
			`${packages.length - published - failed} already up to date.`,
	);

	if (failed > 0) {
		console.error(
			'\nA publish failed. A 401 or 403 means $NPM_REGISTRY_PUBLISH_TOKEN or $GITHUB_TOKEN\n' +
				'lacks publish rights (the release job needs `permissions: packages: write`). See AGENTS.md.',
		);
		process.exit(1);
	}
}

if (import.meta.main) {
	await main();
}
