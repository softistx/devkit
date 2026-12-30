import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Page, PageScreenshotOptions, TestInfo } from '@playwright/test';
import { nextFrames, settled } from '../helpers/frames';
import type { IllustrationWait } from '../helpers/illustrations';
import { screensDir, screensMetadata } from './dir';
import { type FixedElements, withFixedElements } from './fixed-elements';
import { restoreScroll, type SavedScroll, scrollToTop } from './scroll';
import { reapplyPointer } from './with-pointer';
import { type ScreenViewport, withViewport } from './with-viewport';

export type SaveScreenOptions = {
	/**
	 * The screens folder, relative to the config file. Default the one
	 * `defineAppConfig`'s `screens` set, else `./playwright/screenshots`.
	 */
	dir?: string;
	/**
	 * How many times the viewport may grow to show nested scrolling content.
	 * Default `5`.
	 */
	maxGrowth?: number;
	/**
	 * What the full-page image does with `position: fixed` elements (a bottom
	 * dock) and bottom-stuck `sticky` ones: `'end'` shows them where a user
	 * sees them at the end of the scroll, `'keep'` leaves them where the
	 * browser paints them (over the middle of a long page). Styles are put
	 * back after the capture. Default `'end'`.
	 */
	fixed?: FixedElements;
	/** Passed to `page.screenshot`, over the defaults. */
	screenshot?: Omit<PageScreenshotOptions, 'path'>;
	/**
	 * Resizes the page to this viewport (a phone: `{ width: 390, height: 844 }`)
	 * for the save, then restores the previous one, also when the save throws.
	 * Default: the page's own viewport.
	 */
	viewport?: ScreenViewport;
	/** `settled`'s `illustrations`, before the capture. */
	illustrations?: IllustrationWait;
};

/** Whether this run saves screens: `defineAppConfig`'s `screens` variable is `1`. */
export function savingScreens(testInfo: TestInfo): boolean {
	return screensMetadata(testInfo.config)?.enabled === true;
}

/**
 * How much taller than it shows the tallest inner scroll container's content
 * is. Only a box at least 200px tall counts: a short one (a list in a card)
 * is part of the design, not the page's scroll.
 */
function hiddenHeight(page: Page): Promise<number> {
	return page.evaluate(() => {
		let hidden = 0;
		for (const element of document.querySelectorAll<HTMLElement>('body *')) {
			if (element.clientHeight < 200) continue;
			if (!/auto|scroll/.test(getComputedStyle(element).overflowY)) continue;
			hidden = Math.max(hidden, element.scrollHeight - element.clientHeight);
		}
		return hidden;
	});
}

/**
 * Saves the whole page as `<dir>/<project name>/<name>.png` (a project
 * without a name: `default`; `name` may hold folders) and returns the file's
 * path. An app shell as tall as the viewport, whose content scrolls
 * inside it, stops a plain full-page screenshot at the fold: the viewport is
 * stretched until no inner scroll container hides anything, the shot taken,
 * then the viewport put back and the page left to settle. The page and every
 * scrolled box are scrolled to the top for the shot (a sticky header is laid
 * out at the current offset; their horizontal scroll is kept) and their scroll
 * is restored afterwards.
 *
 * Animations are finished and disabled and the caret hidden; the rest (data,
 * clock, motion) is as deterministic as the spec makes it.
 */
export function saveScreen(
	page: Page,
	testInfo: TestInfo,
	name: string,
	options: SaveScreenOptions = {},
): Promise<string> {
	return withViewport(page, options.viewport, () =>
		saveCurrentScreen(page, testInfo, name, options),
	);
}

async function saveCurrentScreen(
	page: Page,
	testInfo: TestInfo,
	name: string,
	{
		dir,
		fixed = 'end',
		maxGrowth = 5,
		screenshot,
		illustrations,
	}: SaveScreenOptions,
): Promise<string> {
	const path = join(
		screensDir(testInfo.config, dir),
		testInfo.project.name || 'default',
		`${name}.png`,
	);
	// A `name` may hold folders of its own: `auth/sign-in`.
	mkdirSync(dirname(path), { recursive: true });
	const viewport = page.viewportSize();
	await settled(page, { illustrations });
	let scroll: SavedScroll | undefined;
	try {
		// Sticky elements are laid out at the current scroll offset: from the
		// top, the capture paints them where the page rests.
		scroll = await scrollToTop(page, () => nextFrames(page));
		for (let i = 0, size = viewport; size && i < maxGrowth; i++) {
			const hidden = await hiddenHeight(page);
			if (hidden <= 1) break;
			size = { ...size, height: size.height + hidden };
			await page.setViewportSize(size);
			// Measured again once laid out at the new size: earlier, the same
			// hidden height would be added twice.
			await nextFrames(page);
		}
		await withFixedElements(page, fixed, () =>
			page.screenshot({
				fullPage: true,
				animations: 'disabled',
				caret: 'hide',
				...screenshot,
				path,
			}),
		);
	} finally {
		try {
			if (viewport) {
				await page.setViewportSize(viewport);
				// What reacts to a resize (a menu placed against its trigger)
				// settles before the spec reads the page again.
				await nextFrames(page);
				// The capture is taken: nothing left to wait a drawing for, and a
				// throw here would hide the capture's own failure.
				await settled(page, { illustrations: false });
			}
		} finally {
			// Always runs, so the handle is disposed and the scroll put back.
			if (scroll) await restoreScroll(scroll);
		}
	}
	// A page taller than the viewport is captured beyond it, which turns the
	// coarse pointer of `checkScreen` off: put it back, after the restore.
	await reapplyPointer(page);
	return path;
}
