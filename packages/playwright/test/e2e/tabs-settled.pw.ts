import { test as base, expect } from '@playwright/test';
import { expectAccessible } from '../../src/a11y';
import { DEFAULT_TAB_INDICATOR, tabsSettled } from '../../src/helpers';

// A tablist whose indicator is a dark pill behind the selected tab. Selected
// labels are white, the others a grey that passes on the white page but not on
// the pill: a scan while the pill is still under the previous tab fails
// colour-contrast twice over. Like a design system's indicator, it starts its
// slide `delay` frames after the tab changed (it measures the new tab in an
// effect), then slides for `ms` milliseconds.
const tabsPage = ({
	vertical = false,
	delay = 2,
	ms = 400,
	inset = 0,
	indicator = 'data-slot="tabs-indicator"',
} = {}) => `<!doctype html><html lang="en"><head><title>Tabs</title><style>
body{margin:0;background:#fff;font:16px sans-serif}
[role=tablist]{position:relative;display:flex;flex-direction:${vertical ? 'column' : 'row'};width:max-content;gap:8px;padding:8px}
[role=tab]{position:relative;z-index:1;border:0;background:transparent;color:#767676;padding:8px 16px;font:inherit}
[role=tab][aria-selected=true]{color:#fff}
.pill{position:absolute;z-index:0;left:0;top:0;background:#222;border-radius:8px;transition:left ${ms}ms linear,top ${ms}ms linear,width ${ms}ms linear,height ${ms}ms linear}
</style></head><body><main><h1>Tabs</h1>
<div role="tablist" aria-label="Sections"${vertical ? ' aria-orientation="vertical"' : ''}>
<span class="pill" ${indicator} aria-hidden="true"></span>
<button role="tab" id="t1" aria-selected="true" aria-controls="p1">First</button>
<button role="tab" id="t2" aria-selected="false" aria-controls="p2" tabindex="-1">Second panel</button>
</div>
<div role="tabpanel" id="p1" aria-labelledby="t1">One</div>
<div role="tabpanel" id="p2" aria-labelledby="t2" hidden>Two</div>
</main><script>
const list = document.querySelector('[role=tablist]');
const pill = list.querySelector('.pill');
const inset = ${inset};
const place = (tab) => {
  pill.style.left = tab.offsetLeft + inset + 'px';
  pill.style.top = tab.offsetTop + 'px';
  pill.style.width = tab.offsetWidth - 2 * inset + 'px';
  pill.style.height = tab.offsetHeight + 'px';
};
place(document.getElementById('t1'));
for (const tab of list.querySelectorAll('[role=tab]')) {
  tab.addEventListener('click', () => {
    for (const other of list.querySelectorAll('[role=tab]')) {
      const on = other === tab;
      other.setAttribute('aria-selected', String(on));
      other.tabIndex = on ? 0 : -1;
      document.getElementById(other.getAttribute('aria-controls')).hidden = !on;
    }
    let left = ${delay};
    const step = () => (left-- <= 0 ? place(tab) : requestAnimationFrame(step));
    requestAnimationFrame(step);
  });
}
</script></body></html>`;

const pillUnder = (page: import('@playwright/test').Page, id: string) =>
	page.evaluate((id) => {
		const pill = document.querySelector('.pill') as HTMLElement;
		const tab = document.getElementById(id) as HTMLElement;
		const at = pill.getBoundingClientRect();
		const to = tab.getBoundingClientRect();
		return (
			Math.abs(at.left - to.left) <= 1 &&
			Math.abs(at.top - to.top) <= 1 &&
			Math.abs(at.width - to.width) <= 1
		);
	}, id);

base('the default indicator is a data-slot selector', () => {
	expect(DEFAULT_TAB_INDICATOR).toBe('[data-slot="tabs-indicator"]');
});

base(
	'expectAccessible waits for the indicator to reach the selected tab',
	async ({ page }) => {
		await page.setContent(tabsPage());
		await page.getByRole('tab', { name: 'Second panel' }).click();
		// Mid-slide, the page fails colour-contrast; at rest it passes.
		await expectAccessible(page);
		expect(await pillUnder(page, 't2')).toBe(true);
	},
);

base(
	'without the wait, the same page fails mid-slide (the probe is real)',
	async ({ page }) => {
		// A slow slide: the pill is still mid-way, whatever the machine load.
		await page.setContent(tabsPage({ ms: 5000 }));
		await page.getByRole('tab', { name: 'Second panel' }).click();
		await expect(expectAccessible(page, { settle: false })).rejects.toThrow(
			'color-contrast',
		);
	},
);

base('a vertical tablist is measured on top and height', async ({ page }) => {
	await page.setContent(tabsPage({ vertical: true }));
	await page.getByRole('tab', { name: 'Second panel' }).click();
	await tabsSettled(page);
	expect(await pillUnder(page, 't2')).toBe(true);
});

base('a custom indicator selector is followed', async ({ page }) => {
	await page.setContent(tabsPage({ indicator: 'data-indicator' }));
	await page.getByRole('tab', { name: 'Second panel' }).click();
	await expectAccessible(page, { tabIndicator: '[data-indicator]' });
	expect(await pillUnder(page, 't2')).toBe(true);
});

base(
	'a page without an indicator, or a tablist without a selected tab, resolves at once',
	async ({ page }) => {
		await page.setContent(tabsPage({ indicator: 'data-other' }));
		await tabsSettled(page, { timeout: 200 });
		await page.setContent(
			'<div role="tablist"><span data-slot="tabs-indicator"></span><button role="tab" aria-selected="false">A</button></div>',
		);
		await tabsSettled(page, { timeout: 200 });
	},
);

base(
	'an indicator that never lines up fails with what was measured',
	async ({ page }) => {
		await page.setContent(tabsPage({ inset: 12, ms: 0 }));
		const error = await tabsSettled(page, { timeout: 300 }).catch(
			(e: Error) => e,
		);
		expect(error).toBeInstanceOf(Error);
		const message = (error as Error).message;
		expect(message).toContain(
			'tabsSettled: the tab indicator [data-slot="tabs-indicator"] is not under the selected tab "First" after 300ms',
		);
		expect(message).toMatch(
			/indicator left \d+, width \d+; tab left \d+, width \d+/,
		);
		expect(message).toContain('tabIndicator: false');
		// The option turns the wait off.
		await expectAccessible(page, { tabIndicator: false });
	},
);
