import type { AxeBuilder } from '@axe-core/playwright';
import { type Page, type TestInfo, test } from '@playwright/test';
import { settled } from '../helpers/frames';
import { toList } from '../helpers/list';
import { DEFAULT_TAB_INDICATOR, tabsSettled } from '../helpers/tabs';
import { formatViolations } from './format';
import {
	type A11yOptions,
	assertDisabledRules,
	DEFAULT_TAGS,
	DEFAULT_UNSTICK,
} from './options';
import { withOverlaysInFlow } from './unstick';

/** What axe returns: `violations`, `passes`, `incomplete`, `inapplicable`, … */
export type AccessibilityResults = Awaited<ReturnType<AxeBuilder['analyze']>>;

export type ExpectAccessibleOptions = A11yOptions & {
	/**
	 * Where the JSON report is attached on failure. Default: the running
	 * test's, when there is one.
	 */
	testInfo?: TestInfo;
	/**
	 * Wait for the page to be at rest before the scan: each tablist's
	 * indicator under its selected tab (`tabsSettled`), then the view
	 * transition and the animations that end (`settled`). Default `true`;
	 * `false` scans the page as it is, like `accessibilityScan`.
	 */
	settle?: boolean;
	/**
	 * The tab indicator `tabsSettled` follows while settling. Default:
	 * `DEFAULT_TAB_INDICATOR`; `false` skips that wait (`settled` still runs).
	 */
	tabIndicator?: string | false;
};

export const MISSING_AXE =
	'@softistx/playwright/a11y needs @axe-core/playwright, an optional peer that is ' +
	'not installed. Install it: bun add -d @axe-core/playwright';

type AxeModule = { AxeBuilder: typeof AxeBuilder };

/**
 * Loads `@axe-core/playwright` on first use, so that a missing peer is
 * reported by name, with the command that installs it.
 */
export async function loadAxe(
	importer: () => Promise<AxeModule> = () => import('@axe-core/playwright'),
): Promise<AxeModule> {
	try {
		return await importer();
	} catch (error) {
		// The package itself, not something it imports: "Cannot find package
		// 'axe-core' imported from …/@axe-core/playwright/…" is another fault.
		if (
			/Cannot find (package|module) '@axe-core\/playwright'/.test(
				String((error as Error)?.message),
			)
		) {
			throw new Error(MISSING_AXE, { cause: error });
		}
		throw error;
	}
}

/**
 * Runs axe on the page as it is now and returns its results, without
 * asserting anything. The options are `expectAccessible`'s.
 */
export async function accessibilityScan(
	page: Page,
	options: A11yOptions = {},
): Promise<AccessibilityResults> {
	assertDisabledRules(options.disableRules);
	const { AxeBuilder } = await loadAxe();
	let builder = new AxeBuilder({ page }).withTags([
		...(options.tags ?? DEFAULT_TAGS),
	]);
	for (const selector of toList(options.include))
		builder = builder.include(selector);
	for (const selector of toList(options.exclude))
		builder = builder.exclude(selector);
	const disabled = (options.disableRules ?? []).map(({ rule }) => rule);
	if (disabled.length > 0) builder = builder.disableRules(disabled);
	return withOverlaysInFlow(
		page,
		options.unstick === undefined ? DEFAULT_UNSTICK : toList(options.unstick),
		() => builder.analyze(),
	);
}

function currentTestInfo(): TestInfo | undefined {
	try {
		return test.info();
	} catch {
		return undefined;
	}
}

/**
 * Waits for the page to be at rest (`settle`), then fails when axe finds a
 * WCAG 2.2 A/AA violation on the page: the message
 * lists each rule with its impact, help and first nodes, and the full report
 * is attached to the test as `accessibility-scan.json`.
 *
 * ```ts
 * await expectAccessible(page, {
 *   exclude: '#third-party-widget',
 *   disableRules: [{ rule: 'color-contrast', reason: 'brand palette, tracked in #123' }],
 * });
 * ```
 */
export async function expectAccessible(
	page: Page,
	{
		testInfo,
		settle = true,
		tabIndicator = DEFAULT_TAB_INDICATOR,
		...options
	}: ExpectAccessibleOptions = {},
): Promise<AccessibilityResults> {
	// A scan half-way through a slide or a fade reads colours never shown at
	// rest: a tab indicator still under the previous tab fails colour-contrast.
	if (settle) {
		if (tabIndicator !== false)
			await tabsSettled(page, { indicator: tabIndicator });
		await settled(page);
	}
	const results = await accessibilityScan(page, options);
	if (results.violations.length === 0) return results;
	await (testInfo ?? currentTestInfo())?.attach('accessibility-scan.json', {
		body: JSON.stringify(results, null, 2),
		contentType: 'application/json',
	});
	throw new Error(
		formatViolations(results.violations, {
			url: results.url,
			tags: options.tags ?? DEFAULT_TAGS,
		}),
	);
}
