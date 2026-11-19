import { expect, test } from '@playwright/test';
import { DEFAULT_UNSTICK, withOverlaysInFlow } from '../../src/a11y';
import { watchCsp } from '../../src/csp';

// A nonce-based `style-src-elem` refuses a `<style>` element the page did not
// nonce, so the unstick rule must not be one.
const PAGE = `<!doctype html><html lang="en"><head><title>Probe</title>
<style nonce="x">body{margin:0}main{height:1200px}</style></head>
<body><main>Content</main><div data-slot="form-actions" style="position:sticky;bottom:0">Save</div></body></html>`;

test('withOverlaysInFlow raises no CSP refusal under a nonce style-src-elem', async ({
	context,
	page,
}) => {
	const violations = await watchCsp(context);
	await page.route('**/csp-unstick', (route) =>
		route.fulfill({
			contentType: 'text/html',
			headers: {
				'content-security-policy': "style-src-elem 'self' 'nonce-x'",
			},
			body: PAGE,
		}),
	);
	await page.goto('/csp-unstick');
	const position = () =>
		page
			.locator('[data-slot="form-actions"]')
			.evaluate((el) => getComputedStyle(el).position);
	expect(await position()).toBe('sticky');
	const inside = await withOverlaysInFlow(page, DEFAULT_UNSTICK, position);
	expect(inside).toBe('static');
	expect(await position()).toBe('sticky');
	expect(await page.locator('style[data-softistx-unstick]').count()).toBe(0);
	expect(violations).toEqual([]);
});
