import { expect, test } from '@playwright/test';
import { settled } from '../../src/helpers';
import { checkScreen } from '../../src/screens';

const BOX =
	'<div id="art" data-slot="illustration"></div><h2>No item yet.</h2>';

// Draws the illustration after `ms`, as a lazy chunk that resolves would.
const drawLater = (ms: number) =>
	`<script>setTimeout(() => { document.getElementById('art').innerHTML = '<svg width="10" height="10"></svg>'; }, ${ms});</script>`;

const drawings = () => document.querySelectorAll('#art svg').length;

const failure = async (run: Promise<unknown>) => {
	const error = await run.then(
		() => undefined,
		(e: Error) => e,
	);
	expect(error).toBeInstanceOf(Error);
	return (error as Error).message;
};

test('settled waits for a late illustration', async ({ page }) => {
	await page.setContent(`${BOX}${drawLater(400)}`);
	await settled(page);
	expect(await page.evaluate(drawings)).toBe(1);
});

test('a hidden illustration box is not waited for', async ({ page }) => {
	await page.setContent(
		`<div data-slot="illustration" style="display:none"></div><div data-slot="illustration" style="visibility:hidden"></div><div style="display:none">${BOX}</div>`,
	);
	await settled(page, { illustrations: { timeout: 200 } });
});

test('a box that stays empty fails after the timeout', async ({ page }) => {
	await page.setContent(BOX);
	const message = await failure(
		settled(page, { illustrations: { timeout: 200 } }),
	);
	expect(message).toContain(
		'settled: 1 illustration box is still empty after 200ms',
	);
	await settled(page, { illustrations: false });
});

test('checkScreen waits for the illustration before it checks', async ({
	page,
}, testInfo) => {
	await page.setContent(`${BOX}${drawLater(400)}`);
	await checkScreen(page, testInfo, 'late-art', { a11y: false });
	expect(await page.evaluate(drawings)).toBe(1);
});

test('checkScreen takes the illustrations option', async ({
	page,
}, testInfo) => {
	await page.setContent(BOX);
	const message = await failure(
		checkScreen(page, testInfo, 'no-art', {
			a11y: false,
			illustrations: { timeout: 200 },
		}),
	);
	expect(message).toContain('still empty after 200ms');
	await checkScreen(page, testInfo, 'no-art', {
		a11y: false,
		illustrations: false,
	});
});
