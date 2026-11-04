import { test as base, expect } from '@playwright/test';
import {
	hydrateContext,
	hydrated,
	hydrationWarnings,
	withHydration,
} from '../../src/helpers';

const test = withHydration(base);
const marker = (page: import('@playwright/test').Page) =>
	page.evaluate(() => document.documentElement.dataset.hydrated);

test('goto resolves once the page is hydrated: the first click counts', async ({
	page,
}) => {
	await page.goto('/hydrating');
	expect(await marker(page)).toBe('');
	await page.getByTestId('go').click();
	await expect(page.getByTestId('out')).toHaveText('clicked');
});

test('reload resolves once the page is hydrated again', async ({ page }) => {
	await page.goto('/hydrating');
	await page.reload();
	expect(await marker(page)).toBe('');
	await page.getByTestId('go').click();
	await expect(page.getByTestId('out')).toHaveText('clicked');
});

test('goBack and goForward resolve once the page is hydrated', async ({
	page,
}) => {
	await page.goto('/hydrating');
	await page.goto('/data.json');
	await page.goBack();
	expect(await marker(page)).toBe('');
	await page.goto('/hydrating?second');
	await page.goBack();
	await page.goForward();
	expect(await marker(page)).toBe('');
});

test.describe('reload with hydration: false', () => {
	test.use({ hydration: false });

	test('is the plain one', async ({ page }) => {
		await page.goto('/hydrating');
		await page.reload();
		expect(await marker(page)).toBeUndefined();
	});
});

test('so does the goto of a page opened later in the context', async ({
	context,
}) => {
	const page = await context.newPage();
	await page.goto('/hydrating');
	expect(await marker(page)).toBe('');
});

test('a context from the newContext fixture hydrates its pages too', async ({
	newContext,
}) => {
	const other = await newContext();
	const page = await other.newPage();
	await page.goto('/hydrating');
	expect(await marker(page)).toBe('');
	await page.getByTestId('go').click();
	await expect(page.getByTestId('out')).toHaveText('clicked');
});

test('hydrateContext wires a context opened by hand, pages already open included', async ({
	browser,
}) => {
	const context = await browser.newContext();
	const early = await context.newPage();
	hydrateContext(context);
	const late = await context.newPage();
	await early.goto('/hydrating');
	await late.goto('/hydrating');
	expect(await marker(early)).toBe('');
	expect(await marker(late)).toBe('');
	await context.close();
});

test.describe('newContext with hydration: false', () => {
	test.use({ hydration: false });

	test('opens a plain context', async ({ newContext }) => {
		const page = await (await newContext()).newPage();
		await page.goto('/hydrating');
		expect(await marker(page)).toBeUndefined();
	});
});

test('a response that is not a document is returned without waiting', async ({
	page,
}) => {
	const response = await page.goto('/data.json');
	expect(await response?.json()).toEqual({ ok: true });
});

test.describe('with hydration: false', () => {
	test.use({ hydration: false });

	test('goto is the plain one', async ({ page }) => {
		await page.goto('/hydrating');
		expect(await marker(page)).toBeUndefined();
	});
});

test.describe('hydrated', () => {
	test.use({ hydration: false });

	test('takes a function marker', async ({ page }) => {
		await page.goto('/hydrating');
		await hydrated(page, {
			marker: () => document.documentElement.hasAttribute('data-hydrated'),
		});
		expect(await marker(page)).toBe('');
	});

	test('names the page and the marker when it never hydrates', async ({
		page,
	}) => {
		await page.goto('/never');
		const error = await hydrated(page, { timeout: 300 }).catch((e: Error) => e);
		expect(error).toBeInstanceOf(Error);
		expect((error as Error).message).toContain(
			'/never was not hydrated after 300ms (marker: html[data-hydrated])',
		);
	});
});

base('hydrationWarnings collects mismatch warnings only', async ({ page }) => {
	const warnings = hydrationWarnings(page);
	await page.goto('/mismatch');
	await expect.poll(() => warnings.length).toBe(2);
	expect(warnings[0]).toContain('did not match');
	expect(warnings[1]).toContain('Hydration failed');
});

test('about:blank and a data: URL are returned without waiting', async ({
	page,
}) => {
	await page.goto('about:blank');
	await page.goto('data:text/html,<p>static</p>');
	await expect(page.locator('p')).toHaveText('static');
});
