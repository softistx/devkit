import type { Page } from '@playwright/test';

/** How long to wait for the illustrations; `false` does not wait. */
export type IllustrationWait = false | { timeout?: number };

const SELECTOR = '[data-slot="illustration"]';
const TIMEOUT = 5000;

/**
 * Resolves once every `[data-slot="illustration"]` box that is shown holds its
 * drawing: a component that loads it lazily renders the box first. A page
 * without one, or whose boxes are hidden (`display: none`,
 * `visibility: hidden`), waits for nothing. A box still empty after `timeout`
 * throws: a screenshot or a scan would otherwise pass over a blank gap.
 */
export async function illustrationsDrawn(
	page: Page,
	wait: IllustrationWait = {},
): Promise<void> {
	if (wait === false) return;
	const timeout = wait.timeout ?? TIMEOUT;
	const empty = await page.evaluate(
		async ({ selector, timeout }) => {
			const count = () =>
				[...document.querySelectorAll(selector)].filter(
					(box) =>
						box.checkVisibility({ visibilityProperty: true }) &&
						!box.querySelector('svg, img, canvas, video'),
				).length;
			const end = performance.now() + timeout;
			let left = count();
			while (left > 0 && performance.now() < end) {
				await new Promise((resolve) => setTimeout(resolve, 50));
				left = count();
			}
			return left;
		},
		{ selector: SELECTOR, timeout },
	);
	if (empty > 0) {
		throw new Error(
			`settled: ${empty} illustration ${empty === 1 ? 'box is' : 'boxes are'} still empty after ${timeout}ms (${SELECTOR}). Wait for its content first, hide the box, or pass \`illustrations: false\`.`,
		);
	}
}
