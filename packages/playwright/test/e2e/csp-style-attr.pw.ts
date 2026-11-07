import { expect, type Page, test } from '@playwright/test';
import { watchCsp } from '../../src/csp';
import { saveScreen } from '../../src/screens';

// `style-src-attr 'none'` refuses `el.setAttribute('style', ...)` and a
// `style="..."` in the markup; the CSSOM (`el.style.cssText`,
// `el.style.setProperty`) stays allowed. The helpers that hide and restore
// inline styles must work through the CSSOM only.
const POLICY = "style-src-attr 'none'";

const PAGE = `<meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{margin:0;background:#fff}main{height:1200px}
#dock{position:fixed;left:0;bottom:0;width:100px;height:100px;background:#f00}</style>
<main>Content</main><div id="dock">Dock</div>
<script>document.getElementById('dock').style.color = 'blue';</script>`;

async function open(page: Page) {
	await page.route('**/csp-style-attr', (route) =>
		route.fulfill({
			contentType: 'text/html',
			headers: { 'content-security-policy': POLICY },
			body: PAGE,
		}),
	);
	await page.goto('/csp-style-attr');
}

test("saveScreen hides and restores a fixed element under style-src-attr 'none'", async ({
	context,
	page,
}, testInfo) => {
	const violations = await watchCsp(context);
	await page.setViewportSize({ width: 400, height: 400 });
	await open(page);
	await saveScreen(page, testInfo, 'csp-style', {
		dir: testInfo.outputPath('screens'),
	});
	expect(violations).toEqual([]);
	expect(
		await page.locator('#dock').evaluate((el) => ({
			position: getComputedStyle(el).position,
			color: (el as HTMLElement).style.color,
		})),
	).toEqual({ position: 'fixed', color: 'blue' });
});
