import type { Page } from '@playwright/test';

/**
 * What a full-page capture does with `position: fixed` (and bottom-stuck
 * `sticky`) elements. A full-page image is taller than the viewport, and a
 * fixed element is painted at its viewport position on it: a bottom dock lands
 * over the middle of the page, an overlap no user sees.
 *
 * - `'end'` (default): shown where a user sees them at the end of the scroll.
 *   A fixed element becomes `absolute` at the bottom of the document, a
 *   bottom-stuck sticky one goes back to its place in the flow.
 * - `'keep'`: left as the browser paints them.
 */
export type FixedElements = 'end' | 'keep';

type Saved = { el: HTMLElement; style: string | null };

const KEY = '__nxgtFixedElements';

/**
 * Applies `mode` to the page, runs `step`, and restores the inline styles it
 * changed, also when `step` throws. A page that fits the viewport is left
 * untouched, so its screenshot is the same as before.
 */
export async function withFixedElements<T>(
	page: Page,
	mode: FixedElements,
	step: () => Promise<T>,
): Promise<T> {
	if (mode === 'keep') return step();
	await page.evaluate((key) => {
		const root = document.documentElement;
		const viewportHeight = window.innerHeight;
		if (root.scrollHeight <= viewportHeight + 1) return;
		const shift = root.scrollHeight - viewportHeight - window.scrollY;
		const saved: Saved[] = [];
		const edits: Array<() => void> = [];
		for (const el of document.querySelectorAll<HTMLElement>('body *')) {
			const style = getComputedStyle(el);
			if (style.position === 'sticky' && style.bottom !== 'auto') {
				edits.push(() =>
					el.style.setProperty('position', 'static', 'important'),
				);
				saved.push({ el, style: el.getAttribute('style') });
				continue;
			}
			if (style.position !== 'fixed') continue;
			const box = el.getBoundingClientRect();
			// The positioned ancestor the absolute box will resolve against.
			const parent = el.offsetParent;
			const origin = parent
				? (() => {
						const rect = parent.getBoundingClientRect();
						return {
							x: rect.left + window.scrollX + parent.clientLeft,
							y: rect.top + window.scrollY + parent.clientTop,
						};
					})()
				: { x: 0, y: 0 };
			saved.push({ el, style: el.getAttribute('style') });
			edits.push(() => {
				const set = (name: string, value: string) =>
					el.style.setProperty(name, value, 'important');
				set('position', 'absolute');
				set('box-sizing', 'border-box');
				set('margin', '0');
				set('width', `${box.width}px`);
				set('height', `${box.height}px`);
				set('left', `${box.left + window.scrollX - origin.x}px`);
				set('top', `${box.top + window.scrollY + shift - origin.y}px`);
				set('right', 'auto');
				set('bottom', 'auto');
				set('transform', 'none');
			});
		}
		// Measured above, written below: a write must not move the next read.
		for (const edit of edits) edit();
		(window as unknown as Record<string, Saved[]>)[key] = saved;
	}, KEY);
	try {
		return await step();
	} finally {
		await page.evaluate((key) => {
			const w = window as unknown as Record<string, Saved[] | undefined>;
			for (const { el, style } of w[key] ?? []) {
				if (style === null) el.removeAttribute('style');
				else el.setAttribute('style', style);
			}
			delete w[key];
		}, KEY);
	}
}
