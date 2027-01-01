import type { Page } from '@playwright/test';
import { nextFrames } from '../helpers/frames';

type Saved = {
	/** Scans in progress on this page: the last one out removes the rule. */
	depth: number;
	sheet: CSSStyleSheet;
	/** Selectors the rule already holds. */
	selectors: string[];
};

// Both functions run in the page, so they cannot share a constant with the
// module: each spells the key and the attribute out.

/**
 * Puts every matching element back in the flow with a constructed
 * stylesheet added to `document.adoptedStyleSheets` (no `<style>` element, so
 * a nonce-based `style-src-elem` has nothing to refuse), never by writing an element's `style` attribute: a scan that runs
 * before React hydrates would otherwise leave the server and client
 * attributes different and trigger a hydration warning. Returns whether the
 * page was touched, so a scan that matched nothing leaves no trace. An
 * overlapping scan on the same page shares the one sheet and adds the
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
	const rules = (list: string[]) =>
		list
			.map((selector) => `${selector} { position: static !important; }`)
			.join('\n');
	if (saved) {
		saved.selectors.push(...added);
		saved.sheet.replaceSync(rules(saved.selectors));
		saved.depth++;
		return true;
	}
	const sheet = new CSSStyleSheet();
	sheet.replaceSync(rules(added));
	document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
	w[key] = { depth: 1, sheet, selectors: [...added] };
	return true;
}

/**
 * Removes the injected rule once the last scan is done, then fires `scroll` on
 * `document`: restoring fires no scroll nor resize, so a widget that measured
 * itself with the bar in flow would keep that position. Returns whether the
 * rule was removed.
 */
function restore(): boolean {
	const key = Symbol.for('@softistx/playwright/a11y/unstick');
	const w = window as unknown as Record<symbol, Saved | undefined>;
	const saved = w[key];
	if (!saved || --saved.depth > 0) return false;
	document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
		(sheet) => sheet !== saved.sheet,
	);
	delete w[key];
	// Bubbles, as the browser's own document scroll does.
	document.dispatchEvent(new Event('scroll', { bubbles: true }));
	return true;
}

/** Under a paused `page.clock` no animation frame comes: give up after this. */
const FRAMES_TIMEOUT = 500;

/** Two animation frames, for the listeners of that `scroll` to have rendered. */
async function remeasured(page: Page): Promise<void> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	await Promise.race([
		// Rejects later when the page closes on a frame that never came.
		nextFrames(page).catch(() => {}),
		new Promise<void>((resolve) => {
			timer = setTimeout(resolve, FRAMES_TIMEOUT);
		}),
	]);
	clearTimeout(timer);
}

/**
 * Runs `run` with the sticky or fixed overlays matching `selectors` put back
 * in the flow (`position: static`), then removes the injected sheet, even
 * when `run` throws, and lets the page measure itself again: a `scroll` on
 * `document`, then two animation frames. No element's `style` attribute is written. Top document only: a bar inside an iframe or a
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
		if (touched && (await page.evaluate(restore).catch(() => false))) {
			await remeasured(page);
		}
	}
}
