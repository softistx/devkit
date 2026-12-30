/**
 * Runs in the page: the reader of accessible names that `measure` asks. A
 * text its box clips is still given in full when the closest focusable or
 * labelled element around it (itself included) has it in its name, computed
 * from `aria-labelledby`, `aria-label`, the content (for the roles that are
 * named by it) and `title`, in that order.
 *
 * Self-contained: Playwright serialises it, so it takes nothing from outside.
 */
export function accessibleNames() {
	const collapse = (s: string) => s.replace(/\s+/g, ' ').trim();

	const FOCUSABLE =
		'a[href], area[href], button:not(:disabled), input, select, textarea, summary, [tabindex], [contenteditable]';
	// Elements with a role of their own, which `aria-label` can name.
	const NAMEABLE =
		'a[href], article, aside, button, details, dialog, fieldset, figure, form, h1, h2, h3, h4, h5, h6, iframe, img, li, main, nav, ol, option, section, summary, table, td, th, tr, ul';
	const UNNAMEABLE_ROLES = new Set([
		'caption',
		'code',
		'deletion',
		'emphasis',
		'generic',
		'insertion',
		'none',
		'paragraph',
		'presentation',
		'strong',
		'subscript',
		'superscript',
	]);
	const NAMED_BY_CONTENT = new Set([
		'button',
		'cell',
		'checkbox',
		'columnheader',
		'gridcell',
		'heading',
		'link',
		'menuitem',
		'menuitemcheckbox',
		'menuitemradio',
		'option',
		'radio',
		'row',
		'rowheader',
		'switch',
		'tab',
		'tooltip',
		'treeitem',
	]);

	const role = (el: Element): string => {
		const explicit = collapse(el.getAttribute('role') ?? '').split(' ')[0];
		if (explicit) return explicit;
		if (el.matches('button, summary')) return 'button';
		if (el.matches('a[href], area[href]')) return 'link';
		if (el.matches('h1, h2, h3, h4, h5, h6')) return 'heading';
		if (el.matches('td')) return 'cell';
		if (el.matches('th')) return 'columnheader';
		if (el.matches('tr')) return 'row';
		return el.matches('option') ? 'option' : '';
	};

	const nameable = (el: Element) => {
		const explicit = collapse(el.getAttribute('role') ?? '').split(' ')[0];
		if (explicit && !UNNAMEABLE_ROLES.has(explicit)) return true;
		return el.matches(FOCUSABLE) || (!explicit && el.matches(NAMEABLE));
	};

	// `named` reads what a name is made of: without what is `aria-hidden`,
	// with `aria-label` and `alt`. Without it, the text as it is laid out.
	const content = (el: Element, named: boolean): string => {
		let out = '';
		for (const node of el.childNodes) {
			if (node instanceof Text) {
				if (getComputedStyle(el).visibility !== 'hidden') out += node.data;
				continue;
			}
			if (!(node instanceof Element)) continue;
			const style = getComputedStyle(node);
			if (style.display === 'none') continue;
			if (named && node.getAttribute('aria-hidden') === 'true') continue;
			const label =
				named && nameable(node)
					? collapse(node.getAttribute('aria-label') ?? '')
					: '';
			let part = label;
			if (!part && node.matches('br')) part = ' ';
			else if (!part && node.matches('img'))
				part = named ? (node.getAttribute('alt') ?? '') : '';
			else if (!part) part = content(node, named);
			const inline =
				style.display.startsWith('inline') || style.display === 'contents';
			out += inline ? part : ` ${part} `;
		}
		return out;
	};

	const referenced = (el: Element): string => {
		const root = el.getRootNode() as Document | ShadowRoot;
		return collapse(el.getAttribute('aria-labelledby') ?? '')
			.split(' ')
			.map((id) => (id ? root.getElementById(id) : null))
			.map((target) => {
				if (!target) return '';
				// A label kept out of sight still names what points at it.
				if (getComputedStyle(target).display === 'none')
					return target.textContent ?? '';
				return target.getAttribute('aria-label') || content(target, true);
			})
			.join(' ');
	};

	const label = (el: Element): string => {
		if (!nameable(el)) return '';
		return (
			collapse(referenced(el)) || collapse(el.getAttribute('aria-label') ?? '')
		);
	};

	const name = (el: Element): string =>
		label(el) ||
		(NAMED_BY_CONTENT.has(role(el)) ? collapse(content(el, true)) : '') ||
		collapse(el.getAttribute('title') ?? '');

	return {
		holds: (box: Element): boolean => {
			const full = collapse(content(box, false));
			if (!full) return false;
			for (let el: Element | null = box; el; el = el.parentElement) {
				// The closest one decides: a name further out is not the box's.
				if (el.matches(FOCUSABLE) || label(el)) return name(el).includes(full);
			}
			return false;
		},
	};
}
