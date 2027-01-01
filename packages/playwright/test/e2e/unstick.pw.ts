import { expect, type Page, test } from '@playwright/test';
import { DEFAULT_UNSTICK, withOverlaysInFlow } from '../../src/a11y';

const html = `<!doctype html><html lang="en"><head><title>Probe</title><style>
body { margin: 0; }
main { height: 1200px; }
[data-slot="form-actions"] { position: sticky; bottom: 0; height: 60px; }
</style></head><body><main>Content</main><div data-slot="form-actions" style="position: sticky">Save</div></body></html>`;

const position = (page: Page) =>
	page
		.locator('[data-slot="form-actions"]')
		.evaluate((el) => getComputedStyle(el).position);

test('withOverlaysInFlow puts the bar in flow, then restores it', async ({
	page,
}) => {
	await page.setContent(html);
	await page.setViewportSize({ width: 400, height: 400 });
	expect(await position(page)).toBe('sticky');
	const inside = await withOverlaysInFlow(page, DEFAULT_UNSTICK, () =>
		position(page),
	);
	expect(inside).toBe('static');
	expect(await position(page)).toBe('sticky');
	expect(
		await page
			.locator('[data-slot="form-actions"]')
			.evaluate((el) => (el as HTMLElement).style.position),
	).toBe('sticky');
});

test('withOverlaysInFlow restores the bar when the step throws', async ({
	page,
}) => {
	await page.setContent(html);
	await expect(
		withOverlaysInFlow(page, DEFAULT_UNSTICK, async () => {
			throw new Error('boom');
		}),
	).rejects.toThrow('boom');
	expect(await position(page)).toBe('sticky');
});

// A strip that places a cue from its offset parent on scroll, in a narrow
// sticky bar: in flow, that parent is the body, and the cue is placed too far.
const strip = `<!doctype html><html lang="en"><head><title>Probe</title><style>
body { margin: 0; }
main { height: 1200px; }
#bar { position: sticky; bottom: 0; width: 150px; margin-left: 200px; }
#cue { position: absolute; top: 0; left: 0; width: 20px; }
</style></head><body><main>Content</main><div id="bar">Strip<span id="cue">+</span></div>
<script>
const cue = document.getElementById('cue');
const place = () => {
	cue.style.left = cue.offsetParent.clientWidth - cue.offsetWidth + 'px';
};
document.addEventListener('scroll', place);
place();
</script></body></html>`;

const widths = (page: Page) =>
	page.evaluate(() => ({
		scroll: document.documentElement.scrollWidth,
		cue: document.getElementById('cue')?.style.left,
	}));

/** What axe does to a page: it scrolls while the bar is in flow. */
const scroll = (page: Page) =>
	page.evaluate(() => {
		document.dispatchEvent(new Event('scroll'));
	});

for (const fails of [false, true]) {
	test(`a widget that measures on scroll measures again once restored${
		fails ? ', when the step throws' : ''
	}`, async ({ page }) => {
		await page.setViewportSize({ width: 400, height: 400 });
		await page.setContent(strip);
		const before = await widths(page);
		let during: Awaited<ReturnType<typeof widths>> | undefined;
		const run = withOverlaysInFlow(page, ['#bar'], async () => {
			await scroll(page);
			during = await widths(page);
			if (fails) throw new Error('boom');
		});
		if (fails) await expect(run).rejects.toThrow('boom');
		else await run;
		expect(during).not.toEqual(before);
		expect(await widths(page)).toEqual(before);
	});
}

test('withOverlaysInFlow returns on a page whose clock is paused', async ({
	page,
}) => {
	await page.clock.install({ time: 0 });
	await page.setContent(html);
	await page.clock.pauseAt(1000);
	await withOverlaysInFlow(page, DEFAULT_UNSTICK, async () => {});
	expect(await position(page)).toBe('sticky');
});
