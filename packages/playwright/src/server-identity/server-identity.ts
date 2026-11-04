/** The metadata key `defineAppConfig({ identity })` stores the option under. */
export const IDENTITY_METADATA_KEY = 'nxgt:server-identity';

/**
 * What marks the server on the base URL as this application's. At least one
 * of `header` and `body` is required; both must match when both are given.
 */
export type ServerIdentity = {
	/** The page to fetch. Default `/`. */
	path?: string;
	/** A response header; with `value`, it must equal it, else it must exist. */
	header?: { name: string; value?: string };
	/** A text the response body must contain. */
	body?: string;
};

/**
 * Fetches the base URL and throws when the answer does not carry the marker:
 * the server that answers is another application's, reused because it listens
 * on the same port.
 */
export async function expectServerIdentity(
	baseURL: string,
	identity: ServerIdentity,
	port?: string,
): Promise<void> {
	if (!identity.header && identity.body === undefined) {
		throw new Error(
			'defineAppConfig: `identity` needs a `header` or a `body` to look for.',
		);
	}
	const url = new URL(identity.path ?? '/', baseURL).toString();
	const fail = (why: string): never => {
		throw new Error(
			`defineAppConfig: the server on ${url} is not this application's (${why}). ` +
				'Another application, or a stale server, is listening on that port and Playwright reused it. ' +
				`Stop it, or run with ${port ? `PW_PORT other than ${port}` : 'PW_PORT set to a free port'}.`,
		);
	};
	let response: Response;
	try {
		response = await fetch(url);
	} catch (error) {
		return fail(`it did not answer: ${(error as Error).message}`);
	}
	const { header, body } = identity;
	if (header) {
		const actual = response.headers.get(header.name);
		if (actual === null) fail(`no \`${header.name}\` header`);
		else if (header.value !== undefined && actual !== header.value) {
			fail(`\`${header.name}\` is "${actual}", expected "${header.value}"`);
		}
	}
	if (body !== undefined && !(await response.text()).includes(body)) {
		fail(`its body does not contain "${body}"`);
	}
}
