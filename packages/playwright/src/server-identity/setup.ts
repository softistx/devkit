import type { FullConfig } from '@playwright/test';
import { configBaseURL } from '../warm-up/warm-up';
import {
	expectServerIdentity,
	IDENTITY_METADATA_KEY,
	type ServerIdentity,
} from './server-identity';

/**
 * The global setup `defineAppConfig({ identity })` registers. It runs once
 * the web server is up, whether Playwright started it or reused one.
 */
export default async function serverIdentitySetup(
	config: FullConfig,
): Promise<void> {
	const identity = config.metadata?.[IDENTITY_METADATA_KEY] as
		| ServerIdentity
		| undefined;
	const baseURL = configBaseURL(config);
	if (!identity || !baseURL) return;
	await expectServerIdentity(baseURL, identity, process.env.PW_PORT);
}
