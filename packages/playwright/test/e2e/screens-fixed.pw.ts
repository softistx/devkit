import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { saveScreen } from '../../src/screens';

// A 1200px page with a red 100px dock fixed to the bottom-left corner of a
// 400px viewport: a full-page capture used to paint it at y = 300..400.
/** Without it a mobile project lays the page out 980px wide, zoomed out. */
const META = '<meta name="viewport" content="width=device-width">';
const PAGE = `${META}<style>body{margin:0;background:#fff}main{height:1200px}
#dock{position:fixed;left:0;bottom:0;width:100px;height:100px;background:#f00}</style>
<main>Content</main><div id="dock">Dock</div>`;

/** The PNG's pixel at (x, y), in CSS pixels, read back through a canvas. */
async function pixel(
	page: Page,
	path: string,
	x: number,
	y: number,
): Promise<number[]> {
	const base64 = readFileSync(path).toString('base64');
	return page.evaluate(
		async ([src, px, py]) => {
			const image = new Image();
			image.src = `data:image/png;base64,${src}`;
			await image.decode();
			const scale = image.width / window.innerWidth;
			const canvas = document.createElement('canvas');
			canvas.width = image.width;
			canvas.height = image.height;
			const context = canvas.getContext('2d') as CanvasRenderingContext2D;
			context.drawImage(image, 0, 0);
			return Array.from(
				context.getImageData(
					Math.round(Number(px) * scale),
					Math.round(Number(py) * scale),
					1,
					1,
				).data,
			);
		},
		[base64, x, y] as const,
	);
}

const RED = [255, 0, 0, 255];
const WHITE = [255, 255, 255, 255];

test('a fixed dock is painted at the end of a full-page capture, not over the middle', async ({
	page,
}, testInfo) => {
	await page.setViewportSize({ width: 400, height: 400 });
	await page.setContent(PAGE);
	const path = await saveScreen(page, testInfo, 'dock', {
		dir: testInfo.outputPath('screens'),
	});
	expect(await pixel(page, path, 50, 350)).toEqual(WHITE);
	expect(await pixel(page, path, 50, 1150)).toEqual(RED);
	// Put back after the capture.
	expect(
		await page.locator('#dock').evaluate((el) => ({
			position: getComputedStyle(el).position,
			inline: el.getAttribute('style') ?? '',
		})),
	).toEqual({ position: 'fixed', inline: '' });
});

test("fixed: 'keep' paints the dock where the viewport has it", async ({
	page,
}, testInfo) => {
	await page.setViewportSize({ width: 400, height: 400 });
	await page.setContent(PAGE);
	const path = await saveScreen(page, testInfo, 'dock-keep', {
		dir: testInfo.outputPath('screens'),
		fixed: 'keep',
	});
	expect(await pixel(page, path, 50, 350)).toEqual(RED);
	expect(await pixel(page, path, 50, 1150)).toEqual(WHITE);
});

test('a fixed element under a positioned ancestor lands at the end of the document, and its style is restored', async ({
	page,
}, testInfo) => {
	await page.setViewportSize({ width: 400, height: 400 });
	await page.setContent(
		`${META}<style>body{margin:0}#wrap{position:relative;margin-top:50px;height:1200px}
#dock{position:fixed;left:0;bottom:0;width:100px;height:100px;background:#f00}</style>
<div id="wrap"><div id="dock" style="color:blue"></div></div>`,
	);
	const scrollHeight = await page.evaluate(
		() => document.documentElement.scrollHeight,
	);
	expect(scrollHeight).toBe(1250);
	const path = await saveScreen(page, testInfo, 'dock-nested', {
		dir: testInfo.outputPath('screens'),
	});
	expect(await pixel(page, path, 50, 350)).toEqual(WHITE);
	expect(await pixel(page, path, 50, 1170)).toEqual(RED);
	const scale = testInfo.project.use.deviceScaleFactor ?? 1;
	expect(readFileSync(path).readUInt32BE(20) / scale).toBeCloseTo(
		scrollHeight,
		0,
	);
	// Restored through the CSSOM, so the attribute is the browser's serialisation.
	expect(await page.locator('#dock').getAttribute('style')).toBe(
		'color: blue;',
	);
});

test('a fixed header stays at the top of the image', async ({
	page,
}, testInfo) => {
	await page.setViewportSize({ width: 400, height: 400 });
	await page.setContent(
		`${META}<style>body{margin:0}main{height:1200px}
#bar{position:fixed;top:0;left:0;width:100px;height:40px;background:#f00}</style>
<main>Content</main><div id="bar"></div>`,
	);
	const scrollHeight = await page.evaluate(
		() => document.documentElement.scrollHeight,
	);
	const path = await saveScreen(page, testInfo, 'header', {
		dir: testInfo.outputPath('screens'),
	});
	expect(await pixel(page, path, 50, 10)).toEqual(RED);
	expect(await pixel(page, path, 50, scrollHeight - 400 + 10)).not.toEqual(RED);
});

test('a hidden fixed element and a failing capture leave the page as it was', async ({
	page,
}, testInfo) => {
	await page.setViewportSize({ width: 400, height: 400 });
	await page.setContent(
		`${PAGE}<div id="gone" style="position:fixed;bottom:0;display:none"></div>`,
	);
	await expect(
		saveScreen(page, testInfo, 'bad', {
			dir: testInfo.outputPath('screens'),
			screenshot: { type: 'nope' as 'png' },
		}),
	).rejects.toThrow();
	expect(await page.locator('#dock').getAttribute('style')).toBeFalsy();
	expect(await page.locator('#gone').getAttribute('style')).toBe(
		'position:fixed;bottom:0;display:none',
	);
});

test('a tall fixed element stays where the browser paints it', async ({
	page,
}, testInfo) => {
	await page.setViewportSize({ width: 400, height: 400 });
	await page.setContent(
		`${META}<style>body{margin:0}main{height:1200px}
#side{position:fixed;top:40px;left:0;width:100px;height:360px;background:#f00}</style>
<main>Content</main><div id="side"></div>`,
	);
	const path = await saveScreen(page, testInfo, 'sidebar', {
		dir: testInfo.outputPath('screens'),
	});
	expect(await pixel(page, path, 50, 100)).toEqual(RED);
	expect(await pixel(page, path, 50, 900)).not.toEqual(RED);
});
