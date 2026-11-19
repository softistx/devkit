import type { Page } from '@playwright/test';

type Saved = {
	/** Scans in progress on this page: the last one out removes the rule. */
	depth: number;
	style: HTMLStyleElement;
	/** Selectors the rule already holds. */
	selectors: string[];
};

// Both functions run in the page, so they cannot share a constant with the
// module: each spells the key and the attribute out.

/**
 * Puts every matching element back in the flow with an injected `<style>`
 * rule, never by writing an element's `style` attribute: a scan that runs
 * before React hydrates would otherwise leave the server and client
 * attributes different and trigger a hydration warning. Returns whether the
 * page was touched, so a scan that matched nothing leaves no trace. An
 * overlapping scan on the same page shares the one `<style>` and adds the
 * selectors it does not hold yet.
 */
function putInFlow(selectors: string[]): boolean {
	const key = Symbol.for('@softistx/playwright/a11y/unstick');
	const w = window as unknown as Record<symbol, Saved | undefined>;
	const saved = w[key];
	if (!saved) {
		// Throws on an invalid selector, before anything is injected.
		if (document.querySelectorAll(selectors.join(',')).length === 0) {
			return false;
		}
	}
	const known = saved?.selectors ?? [];
	const added = selectors.filter((selector) => !known.includes(selector));
	const css = added
		.map((selector) => `${selector} { position: static !important; }`)
		.join('\n');
	if (saved) {
		if (css) saved.style.textContent += `\n${css}`;
		saved.selectors.push(...added);
		saved.depth++;
		return true;
	}
	const style = document.createElement('style');
	style.setAttribute('data-softistx-unstick', '');
	style.textContent = css;
	(document.head ?? document.documentElement).appendChild(style);
	w[key] = { depth: 1, style, selectors: [...added] };
	return true;
}

/** Removes the injected rule once the last scan is done. */
function restore(): void {
	const key = Symbol.for('@softistx/playwright/a11y/unstick');
	const w = window as unknown as Record<symbol, Saved | undefined>;
	const saved = w[key];
	if (!saved || --saved.depth > 0) return;
	saved.style.remove();
	delete w[key];
}

/**
 * Runs `run` with the sticky or fixed overlays matching `selectors` put back
 * in the flow (`position: static`), then removes the injected rule, even
 * when `run` throws. No element's `style` attribute is written. Top document only: a bar inside an iframe or a
 * shadow root is not reached. The page is not touched when nothing matches.
 */
export async function withOverlaysInFlow<T>(
	page: Page,
	selectors: readonly string[],
	run: () => Promise<T>,
): Promise<T> {
	const valid = selectors.filter((selector) => selector.trim() !== '');
	if (valid.length === 0) return run();
	const touched = await page.evaluate(putInFlow, valid);
	try {
		return await run();
	} finally {
		// A page closed mid-scan has nothing left to restore, and its error
		// must not replace axe's.
		if (touched) await page.evaluate(restore).catch(() => {});
	}
}
