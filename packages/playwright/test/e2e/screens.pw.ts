import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from '@playwright/test';
import { saveScreen, savingScreens } from '../../src/screens';

/** A PNG's size, from its IHDR chunk. */
const pngSize = (path: string) => {
	const png = readFileSync(path);
	return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
};

// An app shell as tall as the viewport whose `main` holds 2000px of content:
// a plain full-page screenshot stops at the fold.
const SHELL = `<style>body{margin:0;overflow:hidden}</style>
<div style="height:100vh;display:flex;flex-direction:column">
	<header style="height:48px">Header</header>
	<main style="flex:1;overflow:auto"><div style="height:2000px">Tall</div></main>
</div>`;

test('saves the whole of an inner-scrolling shell, then puts the viewport back', async ({
	page,
}, testInfo) => {
	await page.setContent(SHELL);
	const viewport = page.viewportSize();
	const dir = testInfo.outputPath('screens');
	const path = await saveScreen(page, testInfo, 'shell', { dir });
	expect(path).toBe(join(dir, testInfo.project.name, 'shell.png'));
	const { height } = pngSize(path);
	const scale = testInfo.project.use.deviceScaleFactor ?? 1;
	expect(height / scale).toBeGreaterThanOrEqual(2048);
	expect(page.viewportSize()).toEqual(viewport);
});

test("defaults to the config's folder, saving only when its variable is 1", async ({
	page,
}, testInfo) => {
	expect(savingScreens(testInfo)).toBe(process.env.SCREENS === '1');
	await page.setContent('<p>Short</p>');
	const path = await saveScreen(page, testInfo, 'short');
	// `screens: { dir: '../.probe-screens' }`, from test/playwright.config.ts.
	expect(path).toBe(
		join(
			import.meta.dirname,
			'..',
			'..',
			'.probe-screens',
			testInfo.project.name,
			'short.png',
		),
	);
});

test('captures a sticky header at its resting place, then restores the scroll', async ({
	page,
}, testInfo) => {
	await page.setContent(`<meta name="viewport" content="width=device-width">
<style>body{margin:0}
header{position:sticky;top:8px;height:40px;background:#f00}
main{height:3000px}</style>
<header>Header</header><main><input id="last"></main>`);
	// What a spec's `focus()` on the last input does: the page scrolls.
	await page.evaluate(() => scrollTo(0, 1500));
	// The page as it is when the screenshot is taken.
	let atCapture: { scrollY: number; headerTop: number } | undefined;
	const screenshot = page.screenshot.bind(page);
	page.screenshot = async (options) => {
		atCapture = await page.evaluate(() => ({
			scrollY,
			headerTop:
				document.querySelector('header')?.getBoundingClientRect().top ?? -1,
		}));
		return screenshot(options);
	};
	await saveScreen(page, testInfo, 'sticky', {
		dir: testInfo.outputPath('screens'),
	});
	expect(atCapture).toEqual({ scrollY: 0, headerTop: 8 });
	expect(await page.evaluate(() => scrollY)).toBe(1500);
});

test('keeps a horizontal strip scrolled, resets only the vertical scroll', async ({
	page,
}, testInfo) => {
	await page.setContent(`<meta name="viewport" content="width=device-width">
<style>body{margin:0}
#tabs{width:200px;overflow-x:auto;white-space:nowrap}
#tabs div{width:5000px;height:30px}
#list{height:100px;overflow:auto}
#list div{height:1000px;width:5000px}</style>
<div id="tabs"><div>Tabs</div></div><div id="list"><div>List</div></div>`);
	// A tab strip that revealed its active tab, and a list scrolled both ways.
	await page.evaluate(() => {
		(document.querySelector('#tabs') as HTMLElement).scrollLeft = 300;
		const list = document.querySelector('#list') as HTMLElement;
		list.scrollTop = 400;
		list.scrollLeft = 50;
	});
	let atCapture: Record<string, number> | undefined;
	const screenshot = page.screenshot.bind(page);
	page.screenshot = async (options) => {
		atCapture = await page.evaluate(() => {
			const tabs = document.querySelector('#tabs') as HTMLElement;
			const list = document.querySelector('#list') as HTMLElement;
			return {
				tabsLeft: tabs.scrollLeft,
				listTop: list.scrollTop,
				listLeft: list.scrollLeft,
			};
		});
		return screenshot(options);
	};
	await saveScreen(page, testInfo, 'strip', {
		dir: testInfo.outputPath('screens'),
	});
	expect(atCapture).toEqual({ tabsLeft: 300, listTop: 0, listLeft: 50 });
	expect(
		await page.evaluate(() => {
			const list = document.querySelector('#list') as HTMLElement;
			return [list.scrollTop, list.scrollLeft];
		}),
	).toEqual([400, 50]);
});
