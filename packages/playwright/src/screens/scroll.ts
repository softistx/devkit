import type { JSHandle, Page } from '@playwright/test';

/** The scroll offsets `scrollToTop` found, to put back with `restoreScroll`. */
export type SavedScroll = JSHandle<{
	page: [number, number];
	boxes: [Element, number, number][];
}>;

/**
 * Records the scroll of the document and of every element scrolled away from
 * its origin, then scrolls them all to the top (`behavior: 'instant'`) and waits
 * for the frames. Only the vertical offset is reset: a horizontal strip the
 * page scrolled on purpose (a tab bar revealing its active tab) keeps its
 * `scrollLeft`. A sticky element is laid out at the current scroll offset,
 * so a full-page capture taken from a scrolled page paints it mid-page.
 */
export async function scrollToTop(
	page: Page,
	frames: () => Promise<void>,
): Promise<SavedScroll> {
	const saved = await page.evaluateHandle(() => {
		const boxes: [Element, number, number][] = [];
		for (const el of document.querySelectorAll('*')) {
			if (el.scrollLeft || el.scrollTop) {
				boxes.push([el, el.scrollLeft, el.scrollTop]);
			}
		}
		const state = { page: [scrollX, scrollY] as [number, number], boxes };
		for (const [el] of boxes) {
			el.scrollTo({ left: el.scrollLeft, top: 0, behavior: 'instant' });
		}
		scrollTo({ left: scrollX, top: 0, behavior: 'instant' });
		return state;
	});
	try {
		await frames();
	} catch (error) {
		await restoreScroll(saved);
		throw error;
	}
	return saved;
}

/** Puts back what `scrollToTop` recorded; a page that navigated away is left alone. */
export async function restoreScroll(saved: SavedScroll): Promise<void> {
	await saved
		.evaluate(({ page: [x, y], boxes }) => {
			for (const [el, left, top] of boxes) {
				el.scrollTo({ left, top, behavior: 'instant' });
			}
			scrollTo({ left: x, top: y, behavior: 'instant' });
		})
		.catch(() => {});
	await saved.dispose().catch(() => {});
}
