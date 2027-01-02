import { expect, test } from '@playwright/test';
import { tapTargetVerdict } from '../../src/tap-targets';

test.use({ viewport: { width: 412, height: 800 } });

// The function runs in the page as a story's play would call it: its own
// source, evaluated there.
const verdictOf = (
	page: import('@playwright/test').Page,
	selector: string,
	options = '{}',
) =>
	page.evaluate<{
		verdict: string;
		ok: boolean;
		width: number;
		height: number;
	}>(
		`(${tapTargetVerdict})(document.querySelector(${JSON.stringify(selector)}), ${options})`,
	);

const hit =
	'<style>body{margin:24px}.hit{position:relative}.hit::before{content:"";position:absolute;left:50%;top:50%;width:44px;height:44px;transform:translate(-50%,-50%)}</style>';

test('a 44px box is large; a 40px box is small, with its size', async ({
	page,
}) => {
	await page.setContent(
		'<button id="a" style="width:44px;height:44px"></button><button id="b" style="width:40px;height:40px"></button>',
	);
	expect(await verdictOf(page, '#a')).toEqual({
		verdict: 'large',
		ok: true,
		width: 44,
		height: 44,
	});
	expect(await verdictOf(page, '#b')).toMatchObject({
		verdict: 'small',
		ok: false,
		width: 40,
		height: 40,
	});
});

test('an invisible 44px ::before enlarges a 20px control; hitArea: false does not', async ({
	page,
}) => {
	await page.setContent(
		`${hit}<button id="a" class="hit" style="width:20px;height:20px"></button>`,
	);
	expect(await verdictOf(page, '#a')).toMatchObject({
		verdict: 'enlarged',
		ok: true,
	});
	expect(await verdictOf(page, '#a', '{ hitArea: false }')).toMatchObject({
		verdict: 'small',
		ok: false,
	});
});

test('size moves the bar', async ({ page }) => {
	await page.setContent(
		'<button id="a" style="width:40px;height:40px"></button>',
	);
	expect((await verdictOf(page, '#a', '{ size: 40 }')).ok).toBe(true);
	expect((await verdictOf(page, '#a', '{ size: 48 }')).ok).toBe(false);
});

test('a neighbour over the clamped square makes the control small', async ({
	page,
}) => {
	// Centre 20px from the edge: the centred square would stick out, so it is
	// probed at x 0..44, where a neighbour covers its last column.
	await page.setContent(
		`${hit}<button id="a" class="hit" style="position:absolute;left:10px;top:100px;width:20px;height:20px"></button><div style="position:absolute;left:0;top:90px;width:44px;height:44px;z-index:-1"></div><div id="n" style="position:absolute;left:43px;top:90px;width:20px;height:44px;background:#ccc;z-index:5"></div>`,
	);
	expect(await verdictOf(page, '#a')).toMatchObject({
		verdict: 'small',
		ok: false,
	});
});

test('a square near the screen edge is moved inside the viewport: only the clamped square passes', async ({
	page,
}) => {
	// Centre 20px from the edge; the hit area spans x 0..44 exactly, so the
	// centred square (-2..42) sticks out and only the clamped one is all hit.
	await page.setContent(
		'<style>body{margin:0}.edge{position:absolute;left:10px;top:100px;width:20px;height:20px;padding:0;border:0}.edge::before{content:"";position:absolute;left:-10px;top:-12px;width:44px;height:44px}</style><button id="a" class="edge"></button>',
	);
	expect(await verdictOf(page, '#a')).toMatchObject({
		verdict: 'enlarged',
		ok: true,
	});
});

test('an element off screen is scrolled to and the scroll is put back', async ({
	page,
}) => {
	await page.setContent(
		`${hit}<div style="height:2000px"></div><button id="a" class="hit" style="width:20px;height:20px"></button>`,
	);
	expect(await verdictOf(page, '#a')).toMatchObject({ verdict: 'enlarged' });
	expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('a covered element is reported covered, not small', async ({ page }) => {
	await page.setContent(
		'<button id="a" style="position:absolute;left:50px;top:50px;width:20px;height:20px"></button><div style="position:fixed;inset:0;background:#fff"></div>',
	);
	expect(await verdictOf(page, '#a')).toMatchObject({
		verdict: 'covered',
		ok: false,
	});
});

const stretched =
	'<style>body{margin:24px}.card{position:relative;width:320px;height:120px;padding:0 16px;box-sizing:border-box;background:#eee}.card a{display:inline-block;width:59px;height:22px;margin-top:8px}.card a::after{content:"";position:absolute;inset:0}</style>';

test('a stretched link (::after inset 0) near the card edge is enlarged by the card', async ({
	page,
}) => {
	await page.setContent(
		`${stretched}<div class="card"><a id="a" href="#x">Title</a><p>Body text</p></div>`,
	);
	expect(await verdictOf(page, '#a')).toMatchObject({
		verdict: 'enlarged',
		ok: true,
		width: 59,
		height: 22,
	});
	expect(await verdictOf(page, '#a', '{ hitArea: false }')).toMatchObject({
		verdict: 'small',
	});
});

test('a stretched link on a card under 44px tall stays small', async ({
	page,
}) => {
	await page.setContent(
		`${stretched}<div class="card" style="height:30px"><a id="a" href="#x">Title</a></div>`,
	);
	expect(await verdictOf(page, '#a')).toMatchObject({
		verdict: 'small',
		ok: false,
	});
});

test('a stretched link covered by a card button elsewhere still passes on the free part', async ({
	page,
}) => {
	await page.setContent(
		`${stretched}<div class="card"><a id="a" href="#x">Title</a><button style="position:relative;float:right;margin-top:60px">Menu</button></div>`,
	);
	expect(await verdictOf(page, '#a')).toMatchObject({ ok: true });
});

test('a stretched link on a card narrower than 44px stays small', async ({
	page,
}) => {
	await page.setContent(
		`${stretched}<div class="card" style="width:30px"><a id="a" href="#x" style="width:20px">T</a></div>`,
	);
	expect(await verdictOf(page, '#a')).toMatchObject({ ok: false });
});

test('a small link beside a large unrelated block stays small', async ({
	page,
}) => {
	await page.setContent(
		'<style>body{margin:24px}a::after{content:""}</style><a id="a" href="#x" style="display:inline-block;width:59px;height:22px">Title</a><div style="height:120px;background:#eee">Other</div>',
	);
	expect(await verdictOf(page, '#a')).toMatchObject({ ok: false });
});

// A slider handle: a thin bar whose `::before` is 44x44 with rounded corners.
// Rounded corners are cut out of hit testing, so outer points of the grid
// land on what is behind, the control that holds the handle.
const handle = (before: string) =>
	`<style>body{margin:24px}#track{position:relative;width:200px;height:44px}#a{position:absolute;left:50px;top:2px;width:4px;height:40px}#a::before{content:"";position:absolute;${before}}</style><div id="track"><span id="a" role="slider" tabindex="0"></span></div>`;

test('rounded corners of a 44px ::before that show the control behind are not a miss', async ({
	page,
}) => {
	await page.setContent(handle('inset:-2px -20px;border-radius:22px / 4px'));
	expect(await verdictOf(page, '#a')).toEqual({
		verdict: 'enlarged',
		ok: true,
		width: 4,
		height: 40,
	});
});

test('a wider rounding (a 28px bar) is not a miss either', async ({ page }) => {
	await page.setContent(
		handle('inset:-8px -20px;border-radius:22px / 10px').replace(
			'top:2px;width:4px;height:40px',
			'top:8px;width:4px;height:28px',
		),
	);
	expect((await verdictOf(page, '#a')).verdict).toBe('enlarged');
});

test('a rounded ::before narrower than 44px stays small', async ({ page }) => {
	await page.setContent(handle('inset:-2px -18px;border-radius:20px / 4px'));
	expect((await verdictOf(page, '#a')).verdict).toBe('small');
});

test('a neighbour on a rounded corner of the hit area makes it small', async ({
	page,
}) => {
	await page.setContent(
		`${handle('inset:-2px -20px;border-radius:22px / 4px')}<div style="position:absolute;left:54px;top:24px;width:2px;height:2px;z-index:5"></div>`,
	);
	expect((await verdictOf(page, '#a')).verdict).toBe('small');
});
