import type { Page } from '@playwright/test';

/**
 * The tab indicator `tabsSettled` follows by default: an element marked
 * `data-slot="tabs-indicator"`, as `@softistx/material`'s tabs render it.
 */
export const DEFAULT_TAB_INDICATOR = '[data-slot="tabs-indicator"]';

export type TabsSettledOptions = {
	/**
	 * The CSS selector of a tablist's sliding indicator, looked for inside each
	 * `[role="tablist"]`. Default: `DEFAULT_TAB_INDICATOR`.
	 */
	indicator?: string;
	/** How far, in CSS pixels, the indicator may sit from the tab. Default `1`. */
	tolerance?: number;
	/** How long to wait, in milliseconds, before failing. Default `5000`. */
	timeout?: number;
};

type Misplaced = {
	tab: string;
	vertical: boolean;
	at: { start: number; size: number };
	to: { start: number; size: number };
};

/**
 * Resolves once every tablist's indicator sits under its own selected tab
 * (left and width, or top and height for an `aria-orientation="vertical"`
 * tablist, within `tolerance`) and has stayed there for two more animation
 * frames. A tablist without an indicator, without a selected tab, or not
 * rendered is skipped, so a page without tabs resolves at once.
 *
 * An indicator usually starts its slide a frame or two after the tab changed
 * (it measures the new tab in an effect): `settled` alone may run before that
 * slide exists, and an axe scan then reads the previous tab's muted label over
 * the indicator's background.
 *
 * Throws, with what was measured, when an indicator is still elsewhere after
 * `timeout`: an indicator drawn narrower than its tab never lines up — pass
 * another `indicator` selector, or leave this wait out.
 */
export async function tabsSettled(
	page: Page,
	{
		indicator = DEFAULT_TAB_INDICATOR,
		tolerance = 1,
		timeout = 5000,
	}: TabsSettledOptions = {},
): Promise<void> {
	const misplaced = await page.evaluate(
		({ indicator, tolerance, timeout }) =>
			new Promise<Misplaced | null>((resolve) => {
				const rendered = (element: Element | null | undefined) =>
					!!element && element.getClientRects().length > 0;
				// The first indicator or selected tab that belongs to this list,
				// not to a tablist nested inside it.
				const own = (list: Element, selector: string) =>
					Array.from(list.querySelectorAll(selector)).find(
						(element) => element.closest('[role="tablist"]') === list,
					);
				const measure = (): Misplaced | null => {
					for (const list of document.querySelectorAll('[role="tablist"]')) {
						if (!rendered(list)) continue;
						const tab = own(list, '[role="tab"][aria-selected="true"]');
						const bar = own(list, indicator);
						if (!rendered(tab) || !rendered(bar)) continue;
						const vertical =
							list.getAttribute('aria-orientation') === 'vertical';
						const a = (bar as Element).getBoundingClientRect();
						const b = (tab as Element).getBoundingClientRect();
						const at = vertical
							? { start: a.top, size: a.height }
							: { start: a.left, size: a.width };
						const to = vertical
							? { start: b.top, size: b.height }
							: { start: b.left, size: b.width };
						if (
							Math.abs(at.start - to.start) > tolerance ||
							Math.abs(at.size - to.size) > tolerance
						) {
							const name =
								(tab as HTMLElement).innerText?.trim() ||
								(tab as Element).getAttribute('aria-label') ||
								'';
							return { tab: name, vertical, at, to };
						}
					}
					return null;
				};
				const deadline = performance.now() + timeout;
				// Aligned on this frame and on the two that follow.
				let held = 0;
				const frame = () => {
					const off = measure();
					held = off ? 0 : held + 1;
					if (held >= 3) return resolve(null);
					if (off && performance.now() >= deadline) return resolve(off);
					requestAnimationFrame(frame);
				};
				frame();
			}),
		{ indicator, tolerance, timeout },
	);
	if (!misplaced) return;
	const [start, size] = misplaced.vertical
		? ['top', 'height']
		: ['left', 'width'];
	const round = Math.round;
	throw new Error(
		`tabsSettled: the tab indicator ${indicator} is not under the selected tab ` +
			`"${misplaced.tab}" after ${timeout}ms ` +
			`(indicator ${start} ${round(misplaced.at.start)}, ${size} ${round(misplaced.at.size)}; ` +
			`tab ${start} ${round(misplaced.to.start)}, ${size} ${round(misplaced.to.size)}). ` +
			'An indicator drawn narrower than its tab never lines up: pass another ' +
			'`indicator` selector, or `tabIndicator: false` to expectAccessible.',
	);
}
