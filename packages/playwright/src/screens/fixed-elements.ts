import type { Page } from '@playwright/test';

/**
 * What a full-page capture does with bottom-anchored `position: fixed` and
 * `sticky` elements. A full-page image is taller than the viewport, and a
 * fixed element is painted at its viewport position on it: a bottom dock lands
 * over the middle of the page, an overlap no user sees.
 *
 * - `'end'` (default): shown where a user sees them at the end of the scroll.
 *   A bottom-anchored fixed element becomes `absolute` at the bottom of the
 *   document, a bottom-stuck sticky one goes back to its place in the flow.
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
	await page.evaluate(moveFixedElements, KEY);
	let result: T;
	try {
		result = await step();
	} catch (error) {
		// A failed restore must not hide the step's own error.
		await page.evaluate(restoreFixedElements, KEY).catch(() => undefined);
		throw error;
	}
	await page.evaluate(restoreFixedElements, KEY);
	return result;
}

/** Runs in the page. Self-contained: it is serialised. */
function moveFixedElements(key: string): void {
	const root = document.documentElement;
	const viewportHeight = window.innerHeight;
	if (root.scrollHeight <= viewportHeight + 1) return;
	const shift = root.scrollHeight - viewportHeight;
	const saved: Saved[] = [];
	const moved: HTMLElement[] = [];
	// An ancestor with one of these is the containing block of its fixed
	// descendants: they are not placed against the viewport.
	const containsFixed = (style: CSSStyleDeclaration) =>
		style.transform !== 'none' ||
		style.filter !== 'none' ||
		style.perspective !== 'none' ||
		/paint|layout|strict|content/.test(style.contain) ||
		style.backdropFilter !== 'none' ||
		/transform|filter|perspective/.test(style.willChange);
	const insideContainingBlock = (el: HTMLElement) => {
		for (let a = el.parentElement; a; a = a.parentElement)
			if (containsFixed(getComputedStyle(a))) return true;
		return false;
	};
	for (const el of document.querySelectorAll<HTMLElement>('body *')) {
		const style = getComputedStyle(el);
		if (style.display === 'none') continue;
		if (moved.some((m) => m.contains(el))) continue;
		if (style.position === 'sticky' && style.bottom !== 'auto') {
			saved.push({ el, style: el.getAttribute('style') });
			el.style.setProperty('position', 'static', 'important');
			continue;
		}
		if (style.position !== 'fixed' || insideContainingBlock(el)) continue;
		const box = el.getBoundingClientRect();
		// Computed top and bottom are used values, never `auto`: a short
		// element (under half the viewport) whose centre is in the lower
		// half is a dock, a bar or a button anchored to the bottom. A
		// header, a sidebar, a drawer or an overlay stays.
		if (box.height >= viewportHeight / 2) continue;
		if (box.top + box.height / 2 <= viewportHeight / 2) continue;
		saved.push({ el, style: el.getAttribute('style') });
		moved.push(el);
		const set = (name: string, value: string) =>
			el.style.setProperty(name, value, 'important');
		const targetTop = box.top + shift;
		const targetLeft = box.left + window.scrollX;
		set('position', 'absolute');
		set('box-sizing', 'border-box');
		set('margin', '0');
		set('width', `${box.width}px`);
		set('height', `${box.height}px`);
		set('right', 'auto');
		set('bottom', 'auto');
		set('transform', 'none');
		set('left', `${targetLeft}px`);
		set('top', `${targetTop}px`);
		// The containing block may not be the page's origin (a positioned
		// ancestor): read where it landed and correct by the difference.
		const placed = el.getBoundingClientRect();
		set('left', `${targetLeft + (box.left - placed.left)}px`);
		set('top', `${targetTop + (targetTop - (placed.top + window.scrollY))}px`);
	}
	(window as unknown as Record<string, Saved[]>)[key] = saved;
}

/** Runs in the page. */
function restoreFixedElements(key: string): void {
	const w = window as unknown as Record<string, Saved[] | undefined>;
	for (const { el, style } of w[key] ?? []) {
		if (style === null) el.removeAttribute('style');
		else el.style.cssText = style; // CSSOM: `style-src-attr 'none'` refuses setAttribute
	}
	delete w[key];
}
