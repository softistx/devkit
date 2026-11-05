import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { PlaywrightTestConfig } from '@playwright/test';
import {
	IDENTITY_METADATA_KEY,
	type ServerIdentity,
} from '../server-identity/server-identity';

/** The `identity` option, as the config's metadata and global setup. */
export function identityConfig(
	identity: ServerIdentity | undefined,
): Pick<PlaywrightTestConfig, 'metadata' | 'globalSetup'> {
	if (!identity) return {};
	const extension = import.meta.url.endsWith('.ts') ? 'ts' : 'js';
	const path = fileURLToPath(
		new URL(`../server-identity/setup.${extension}`, import.meta.url),
	);
	if (!existsSync(path)) {
		throw new Error(
			`defineAppConfig: the identity check's global setup is missing at ${path}. ` +
				'Reinstall @softistx/playwright.',
		);
	}
	return {
		metadata: { [IDENTITY_METADATA_KEY]: identity },
		globalSetup: path,
	};
}
