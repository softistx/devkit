import type {
	BrowserContext,
	BrowserContextOptions,
	Fixtures,
	Page,
	PlaywrightTestArgs,
	PlaywrightWorkerArgs,
	Response,
	TestType,
} from '@playwright/test';
import { nextFrames } from './frames';

/**
 * What tells a page has hydrated: a CSS selector that matches once it has, or
 * a function run in the page that returns a truthy value once it has. The
 * function is serialised into the page, so it may use nothing from the
 * test's scope.
 */
export type HydrationMarker = string | (() => unknown);

/**
 * The default marker: `<html data-hydrated>`, which the app sets in an effect
 * of its root component, after hydration:
 *
 * ```tsx
 * useEffect(() => { document.documentElement.dataset.hydrated = ''; }, []);
 * ```
 */
export const DEFAULT_HYDRATION_MARKER = 'html[data-hydrated]';

export type HydrationOptions = {
	/** Default {@link DEFAULT_HYDRATION_MARKER}. */
	marker?: HydrationMarker;
	/** Give up after this long. Default `15_000`. */
	timeout?: number;
};

/**
 * Resolves once the page is hydrated — its marker holds — and two frames
 * later, so the effects of that first render have run.
 *
 * Before that, a server-rendered control is visible and clickable but inert:
 * Playwright clicks it, and the click is lost (a checkbox that never
 * toggles, a menu that never opens, a form posted natively). A slower
 * project — an emulated phone, a loaded CI runner — hydrates late enough to
 * lose them.
 */
export async function hydrated(
	page: Page,
	{
		marker = DEFAULT_HYDRATION_MARKER,
		timeout = 15_000,
	}: HydrationOptions = {},
): Promise<void> {
	const waiting =
		typeof marker === 'string'
			? page.waitForFunction(
					(selector) => document.querySelector(selector) !== null,
					marker,
					{ timeout },
				)
			: page.waitForFunction(marker, undefined, { timeout });
	await waiting.catch((error: Error) => {
		throw new Error(
			`${page.url()} was not hydrated after ${timeout}ms (marker: ${
				typeof marker === 'string' ? marker : 'a function'
			}). Look for a client error in the console, a module that failed to ` +
				'load, or an app that never sets the marker.\n' +
				error.message,
		);
	});
	await nextFrames(page);
}

/** Whether a navigation landed on a document, the only thing that hydrates. */
function isDocument(response: Response | null, url: string): boolean {
	// No response: a same-document navigation (the page is still the app's),
	// or `about:blank` and `data:` URLs, which never hydrate.
	if (!response) return /^https?:/.test(url);
	const type = response.headers()['content-type'] ?? '';
	return type.includes('text/html') || type.includes('xhtml');
}

const PATCHED = Symbol.for('@softistx/playwright/hydrated-goto');

/** The navigations that load a document: each waits for hydration. */
const NAVIGATIONS = ['goto', 'reload', 'goBack', 'goForward'] as const;

function patchNavigations(page: Page, options: HydrationOptions): void {
	const patched = page as Page & { [PATCHED]?: true };
	if (patched[PATCHED]) return;
	patched[PATCHED] = true;
	for (const name of NAVIGATIONS) {
		const navigate = (
			page[name] as (...args: unknown[]) => Promise<Response | null>
		).bind(page);
		// Assigned by name in a loop: the four methods share one wrapper.
		(page as unknown as Record<string, unknown>)[name] = async (
			...args: unknown[]
		) => {
			const response = await navigate(...args);
			if (isDocument(response, page.url())) await hydrated(page, options);
			return response;
		};
	}
}

/**
 * Makes `page.goto`, `reload`, `goBack` and `goForward` wait for hydration on every page of `context`, the ones
 * already open and the ones opened later. It is what {@link withHydration}
 * does for the test's own `context`; call it for a context you create
 * yourself (`browser.newContext()`), or use the `newContext` fixture.
 *
 * ```ts
 * const nurse = hydrateContext(await browser.newContext({ storageState }));
 * const page = await nurse.newPage();
 * await page.goto('/records'); // resolves once hydrated
 * ```
 */
export function hydrateContext(
	context: BrowserContext,
	options: HydrationOptions = {},
): BrowserContext {
	for (const page of context.pages()) patchNavigations(page, options);
	context.on('page', (page) => patchNavigations(page, options));
	return context;
}

/**
 * The fixtures {@link withHydration} adds: `hydration` (`false` turns the wait
 * off) and `newContext`, which opens an extra, hydration-aware context.
 */
export type HydrationFixture = {
	hydration: HydrationOptions | false;
	newContext: (options?: BrowserContextOptions) => Promise<BrowserContext>;
};

/**
 * Extends a `test` so that `page.goto`, `page.reload`, `page.goBack` and
 * `page.goForward` on every page of the context — the
 * `page` fixture, `context.newPage()`, a page object's `goto()` — resolve
 * once the page they loaded is {@link hydrated}. A response that is not a
 * document (`/manifest.webmanifest`, an image), `about:blank` and a `data:`
 * URL are returned without waiting.
 *
 * A context a spec opens itself (two users in one journey) is not the test's
 * `context`: take it from the `newContext` fixture, which is hydration-aware
 * and closed after the test (the project's `baseURL` and `extraHTTPHeaders`, such
 * as a mock scope, are carried over),
 * or pass it to {@link hydrateContext}.
 *
 * ```ts
 * export const test = withHydration(base);
 * test.use({ hydration: false }); // a block against a page that never hydrates
 * ```
 */
export function withHydration<T extends PlaywrightTestArgs, W extends object>(
	test: TestType<T, W>,
	options: HydrationOptions = {},
) {
	// Written out and cast once: TypeScript cannot resolve `Fixtures<…>`'s
	// mapped type while `T` is still generic.
	const fixtures = {
		hydration: [options, { option: true }],
		context: async (
			{
				context,
				hydration,
			}: { context: PlaywrightTestArgs['context'] } & HydrationFixture,
			use: (context: PlaywrightTestArgs['context']) => Promise<void>,
		) => {
			if (hydration) hydrateContext(context, hydration);
			await use(context);
		},
		newContext: async (
			{
				browser,
				baseURL,
				extraHTTPHeaders,
				hydration,
			}: {
				browser: PlaywrightWorkerArgs['browser'];
				baseURL: string | undefined;
				extraHTTPHeaders: Record<string, string> | undefined;
			} & Pick<HydrationFixture, 'hydration'>,
			use: (open: HydrationFixture['newContext']) => Promise<void>,
		) => {
			const opened: BrowserContext[] = [];
			await use(async (contextOptions) => {
				const created = await browser.newContext({
					baseURL,
					...contextOptions,
					// The test's headers (the mock scope of `createMockServerTest`)
					// carry over; the caller's win on a clash.
					extraHTTPHeaders: {
						...extraHTTPHeaders,
						...contextOptions?.extraHTTPHeaders,
					},
				});
				opened.push(created);
				return hydration ? hydrateContext(created, hydration) : created;
			});
			await Promise.all(opened.map((created) => created.close()));
		},
	};
	return test.extend<HydrationFixture>(
		fixtures as unknown as Fixtures<HydrationFixture, object, T, W>,
	);
}

/**
 * Collects, from now on, what the page reports about a hydration that did not
 * match the server's HTML: console errors and warnings, and uncaught errors,
 * that mention hydration or a mismatch. Call it before `goto`, read the array
 * after. A text rendered from the clock or the locale is the usual cause.
 *
 * ```ts
 * const warnings = hydrationWarnings(page);
 * await page.goto('/projects');
 * expect(warnings).toEqual([]);
 * ```
 */
export function hydrationWarnings(page: Page): string[] {
	const warnings: string[] = [];
	const about = /hydrat|did(n't| not) match|mismatch/i;
	page.on('console', (message) => {
		// Errors and warnings only: Firefox also reports `console.timeStamp`
		// marks such as "Hydrated".
		if (message.type() !== 'error' && message.type() !== 'warning') return;
		if (about.test(message.text())) warnings.push(message.text());
	});
	page.on('pageerror', (error) => {
		if (about.test(error.message)) warnings.push(error.message);
	});
	return warnings;
}
