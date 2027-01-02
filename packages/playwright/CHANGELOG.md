# @softistx/playwright

## 0.23.2

### Patch Changes

- [#229](https://github.com/softistx/devkit/pull/229) [`92fa588`](https://github.com/softistx/devkit/commit/92fa588f24cefaddce4643908efada05db93bab8) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectTapTargets` and `tapTargetVerdict` no longer report a target as `small` when its 44px `::before` / `::after` has rounded corners that show the control behind, as a slider handle's does.

## 0.23.1

### Patch Changes

- [#226](https://github.com/softistx/devkit/pull/226) [`afef859`](https://github.com/softistx/devkit/commit/afef859e49d8fe87043588b9e42733b547245c6e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectAccessible` with `unstick`, and `withOverlaysInFlow`, let the page measure itself again once the sticky bars are restored: a `scroll` event on `document`, then two animation frames. A widget that placed itself on scroll while a bar was in flow no longer keeps that stale position.

## 0.23.0

### Minor Changes

- [#221](https://github.com/softistx/devkit/pull/221) [`4c406f0`](https://github.com/softistx/devkit/commit/4c406f0c058b077f6d4a6beb93e3ce97bf4b7412) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `settled`, and so `checkScreen`, `saveScreen` and `expectAccessible`, now wait until every shown `[data-slot="illustration"]` box holds its drawing, and throw when one is still empty after 5 s (`illustrations: { timeout }` changes it, `illustrations: false` skips the wait).
  
  `expectNoTextOverflow` now accepts a clipped text whose closest focusable or labelled element has it in full in its accessible name, so a truncated label in a plain button or link passes.

## 0.22.4

### Patch Changes

- [#214](https://github.com/softistx/devkit/pull/214) [`a724408`](https://github.com/softistx/devkit/commit/a7244080937dd53370f51eb2470d2b360ccbe586) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Publish on npmjs with public access: no token or scope mapping is needed to install.

## 0.22.3

### Patch Changes

- [#207](https://github.com/softistx/nxgt-devkit/pull/207) [`2c4fe53`](https://github.com/softistx/nxgt-devkit/commit/2c4fe5364d6ddbf2f54f27b8ad8310981e4ccdf3) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The README's install section says the package is private on npmjs and shows the `bunfig.toml` scope entry that reads it with a token; the troubleshooting page pins `vitest` and `@vitest/browser-playwright` to 4.1.12 and gains an entry for an install that fails with a 404 (no read token). The mock-server guide says an override's error sets its `extensions.http.headers` on the response when the app's control is `@softistx/msw-graphql` 0.10.1 or later.

## 0.22.2

### Patch Changes

- [#191](https://github.com/softistx/nxgt-devkit/pull/191) [`e6ed4dc`](https://github.com/softistx/nxgt-devkit/commit/e6ed4dc7e134eb1e92fbab2856a5cf8f0afba970) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `withOverlaysInFlow` (so `expectAccessible` / `checkScreen` with `unstick`) puts overlays back in the flow through a constructed stylesheet in `document.adoptedStyleSheets` instead of an injected `<style>` element, so a nonce-based `style-src-elem` CSP no longer refuses it and `cspTest` no longer fails the scan.

## 0.22.1

### Patch Changes

- [#186](https://github.com/softistx/nxgt-devkit/pull/186) [`84ef76b`](https://github.com/softistx/nxgt-devkit/commit/84ef76b088eb70c99708f63d58d09ce2d3bf60d8) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The package is now public on npmjs: install it with a plain `bun add`, with no registry mapping, `bunfig.toml` or token. A registry that proxies npmjs keeps working.

- [#184](https://github.com/softistx/nxgt-devkit/pull/184) [`5c9a443`](https://github.com/softistx/nxgt-devkit/commit/5c9a4430391ec2188833f211c4cd7309733daf86) Thanks [@SteveGT96](https://github.com/SteveGT96)! - fix(a11y): `unstick` puts overlays back in the flow through an injected `<style data-softistx-unstick>` rule, removed afterwards, instead of writing the element's `style` attribute, so a scan before hydration no longer causes a React hydration mismatch ([#183](https://github.com/softistx/nxgt-devkit/issues/183)).

## 0.22.0

### Minor Changes

- [#174](https://github.com/softistx/nxgt-devkit/pull/174) [`86cd266`](https://github.com/softistx/nxgt-devkit/commit/86cd2668143d8f36cb4c71730ab766ccbd597e42) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The optional peers are no longer declared in `peerDependencies`: GitHub Packages drops `peerDependenciesMeta`, so every consumer installed all of them (vitest, Storybook, msw…). Add the ones your subpaths use to your own `devDependencies`:
  
  - `/a11y`, `/screens` (and the root's `checkScreen` when it scans): `@axe-core/playwright` (`>=4.10.0 <5`)
  - `/msw`: `msw` (`^2.12.10 || ^3.0.0`) and `@msw/playwright` (`>=0.6.7 <0.8`)
  - `/storybook`: `vitest` (`^4.0.0`), `@vitest/browser-playwright` (`^4.0.0`) and `@storybook/addon-vitest` (`>=10.3.0 <11`), with `storybook` and `playwright` beside them
  
  A subpath whose package is missing now fails with `@softistx/playwright/<subpath> needs <package> (<range>), an optional peer that is not installed`, and the install command. `@playwright/test` (`^1.61.0`) is now a required peer, beside `typescript`.

## 0.21.0

### Minor Changes

- [#171](https://github.com/softistx/nxgt-devkit/pull/171) [`7015d73`](https://github.com/softistx/nxgt-devkit/commit/7015d73f685aa05169271ea908828c29afaf590e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectAccessible` now waits for the page to be at rest before the axe scan: each tablist's sliding indicator under its selected tab, held for two frames (`tabsSettled`, new in `./helpers` with `DEFAULT_TAB_INDICATOR`, `[data-slot="tabs-indicator"]`), then the view transition and the animations that end (`settled`). A tab indicator still under the previous tab no longer fails `color-contrast` one run in a few. New options: `tabIndicator` (another selector, or `false`) and `settle: false` (scan the page as it is). `accessibilityScan` does not wait. Fixes [#170](https://github.com/softistx/nxgt-devkit/issues/170).

## 0.20.2

### Patch Changes

- [#168](https://github.com/softistx/nxgt-devkit/pull/168) [`fbdff67`](https://github.com/softistx/nxgt-devkit/commit/fbdff67bf389d5e1381e9976e53d0721acf3496b) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `saveScreen` (fixed and sticky elements) and `expectTapTargets` (layers probed with `pointer-events: none`) restore inline styles through the CSSOM (`el.style.cssText`) instead of `setAttribute('style', ...)`, which a `style-src-attr 'none'` policy refuses.

## 0.20.1

### Patch Changes

- [#165](https://github.com/softistx/nxgt-devkit/pull/165) [`ff13172`](https://github.com/softistx/nxgt-devkit/commit/ff131724b8d6d652c8837f5b390d6870b31221b3) Thanks [@SteveGT96](https://github.com/SteveGT96)! - expectTapTargets no longer counts a focusable tab panel (`role="tabpanel"`, `tabindex=0`) as a tap target; the controls inside it are still measured.

## 0.20.0

### Minor Changes

- [`7b8729c`](https://github.com/softistx/nxgt-devkit/commit/7b8729c8f7bf915a334ebdc342d4d9ff25ec775f) - The packages moved from `@nxgt/msw-graphql` and `@nxgt/playwright` (npm) to `@softistx/msw-graphql` and `@softistx/playwright`. Nothing in the API changed: replace the `@nxgt/` names with `@softistx/` in your imports and `package.json`. The `@nxgt/` names get no new version. (Then published on GitHub Packages; public on npmjs since 0.22.1.)

## 0.19.1

### Patch Changes

- [#157](https://github.com/softistx/nxgt-devkit/pull/157) [`b599831`](https://github.com/softistx/nxgt-devkit/commit/b59983106d540b5c367e0ef75f0d13fae43862a2) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectTapTargets`, `checkScreen({ tapTargets })` and `tapTargetVerdict`: a stretched link (a title whose `::after { position: absolute; inset: 0 }` makes the whole card the press surface) is no longer reported as undersized. When the `size` square centred on the box is not all hit, any `size` square holding the box's centre is tried; the target is reported only when no such square of its effective surface hits it. Fixes [#156](https://github.com/softistx/nxgt-devkit/issues/156).

## 0.19.0

### Minor Changes

- [#152](https://github.com/softistx/nxgt-devkit/pull/152) [`10052c5`](https://github.com/softistx/nxgt-devkit/commit/10052c52a6174d452520a236178d2f7171cac775) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `defineAppConfig` takes an `identity` option (`{ path?, header?, body? }`): once the web server is up, started or reused, a global setup checks that it answers with the marker and stops the run with a message naming the mismatch when it does not, so a dev server of another application on the same port is no longer reused silently. `expectServerIdentity` is exported. No check by default. Fixes [#151](https://github.com/softistx/nxgt-devkit/issues/151).

## 0.18.0

### Minor Changes

- [#149](https://github.com/softistx/nxgt-devkit/pull/149) [`66e73ed`](https://github.com/softistx/nxgt-devkit/commit/66e73ed923cae6e6602726e2d557e970b47ee33a) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `withHydration` (and `hydrateContext`) now make `page.reload()`, `page.goBack()` and `page.goForward()` wait for hydration, as `page.goto()` already did, so a screenshot taken right after a reload no longer races the hydration. Fixes [#148](https://github.com/softistx/nxgt-devkit/issues/148).

## 0.17.3

### Patch Changes

- [#146](https://github.com/softistx/nxgt-devkit/pull/146) [`332e855`](https://github.com/softistx/nxgt-devkit/commit/332e855872fdb217670a819693562e55a1721b38) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `withHydration`'s `newContext` carries the test's `extraHTTPHeaders` into the contexts it opens (merged with the caller's), so `createMockServerTest(base, { scope: true })` keeps its `x-mock-scope` header there. Fixes [#145](https://github.com/softistx/nxgt-devkit/issues/145).

## 0.17.2

### Patch Changes

- [#142](https://github.com/softistx/nxgt-devkit/pull/142) [`39a6b1a`](https://github.com/softistx/nxgt-devkit/commit/39a6b1aa45ab71b19b487dcf19b96b955548e69d) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `saveScreen` and `checkScreen` keep the horizontal scroll of the page and of inner scrollers in full-page captures: only the vertical scroll is reset to the top, so a tab strip that scrolled to reveal its active tab is no longer captured at `scrollLeft` 0.

## 0.17.1

### Patch Changes

- [#139](https://github.com/softistx/nxgt-devkit/pull/139) [`aa9de37`](https://github.com/softistx/nxgt-devkit/commit/aa9de377b96fea2910eeba430395fd2b7bbf007c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectNoTextOverflow` (so `checkScreen`) no longer reports a box whose only overflow is an absolutely positioned pseudo-element, such as the `::after` that extends a button's tap area on a coarse pointer. The vertical check now compares the text's own rectangles with the box, not `scrollHeight` alone; a text really cut by its box is still reported. A false report on a tap-area `::after` goes away after upgrading to this patch.

## 0.17.0

### Minor Changes

- [#134](https://github.com/softistx/nxgt-devkit/pull/134) [`9a8d93a`](https://github.com/softistx/nxgt-devkit/commit/9a8d93a3597205715a8583da63ec2856e6655741) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Stop `saveScreen` (so `checkScreen`) painting short bottom-anchored `position: fixed` elements over the middle of the full-page image. A floating dock or bottom bar is now shown where a user sees it at the end of the scroll: it becomes `absolute` at the same distance from the bottom of the document, and a bottom-stuck `sticky` one goes back in the flow, for the capture only, with inline styles restored after (also when the capture throws). Tall fixed elements (sidebars, overlays) and top-anchored headers are left alone. The new `fixed` option (`'end'`, the default, or `'keep'`) is also taken through `checkScreen`'s `save`. A page that fits the viewport is untouched.
  
  **Existing full-page screens with a bottom-fixed or bottom-sticky element will differ** from their previous output (the element moves to the end of the image). Pass `fixed: 'keep'` to get the old output back, or re-record the screens.

## 0.16.1

### Patch Changes

- [#135](https://github.com/softistx/nxgt-devkit/pull/135) [`47c2bc3`](https://github.com/softistx/nxgt-devkit/commit/47c2bc3758872a9eb95a33425f81621f0d2261c2) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `saveScreen` scrolls the page and its scrolled boxes to the top before the full-page capture and restores them afterwards, so a sticky header is painted at the top of the page, not mid-page after a `focus()` has scrolled the page.

## 0.16.0

### Minor Changes

- [#131](https://github.com/softistx/nxgt-devkit/pull/131) [`6a36fe7`](https://github.com/softistx/nxgt-devkit/commit/6a36fe7a5f2df093d2e462b3a92f6db0a528fe48) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Make `withHydration` reach the contexts a spec opens itself. It adds a `newContext` fixture (`newContext(options?)`, with the project's `baseURL`, closed after the test) whose pages' `goto` wait for hydration, and `hydrateContext(context, options?)` (`/helpers`) wires a context created with `browser.newContext()` the same way, the open pages and the later ones. A multi-user journey no longer calls `hydrated(page)` by hand after each `goto`.

## 0.15.1

### Patch Changes

- [#128](https://github.com/softistx/nxgt-devkit/pull/128) [`45a0b86`](https://github.com/softistx/nxgt-devkit/commit/45a0b864f869a5ac13469f5e86eb9c634d711ef6) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Fix `checkScreen` with `pointer: 'coarse'` judging tap targets with a fine pointer when the run saves screens (`SCREENS=1`) and the page is taller than the viewport: the full-page screenshot of `saveScreen` turned Chromium's touch emulation off, so `(pointer: coarse)` was false at tap-target time. `saveScreen` now puts the coarse pointer back after the screenshot.

## 0.15.0

### Minor Changes

- [#125](https://github.com/softistx/nxgt-devkit/pull/125) [`c195aa3`](https://github.com/softistx/nxgt-devkit/commit/c195aa39516d29d8ec64d5ad47e7257a16ded416) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add a `pointer` option to `checkScreen` (`@nxgt/playwright/screens`): `pointer: 'coarse'` judges the screen with a finger from a desktop Chromium project, so `@media (pointer: coarse)` matches and a component library that enlarges its tap targets there is measured at the size a phone gets (`checkScreen(page, testInfo, 'home', { viewport: PHONE, tapTargets: true, pointer: 'coarse' })`). It applies CDP `Emulation.setTouchEmulationEnabled` for the call and disables and detaches it afterwards, also when a check throws. On headless Chromium without a pointing device (Linux CI) the page then reports `hover: none` and `pointer: none` (a new page does not), so make it the page's last check or carry on in a new page. On Firefox and WebKit it throws before anything runs. `withPointer(page, pointer, run)` is exported for the same around code of your own.

## 0.14.0

### Minor Changes

- [#116](https://github.com/softistx/nxgt-devkit/pull/116) [`9da5da8`](https://github.com/softistx/nxgt-devkit/commit/9da5da836152a9596147c0f1646cf6cd48ea7d96) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add a dev-server warm-up: `defineAppConfig({ warmUp: { path: '/sign-in' } })` opens the path in Chromium once before the specs and reloads it until it hydrates (`reloadEvery`, default 15 s; `timeout`, default 3 min; `marker`, the one `withHydration` takes), then fails naming the URL. A cold Vite server answers 504 "Outdated Optimize Dep" to the first page and that page never hydrates. The `warmUp(baseURL, options)` helper does the same from a `globalSetup` of your own. The warm-up chains after the screens' global setup.

- [#119](https://github.com/softistx/nxgt-devkit/pull/119) [`e419da8`](https://github.com/softistx/nxgt-devkit/commit/e419da8e18c3723add078c5a8afc045c028fbdcc) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add a `viewport` option to `saveScreen` and `checkScreen` (`@nxgt/playwright/screens`): `saveScreen(page, testInfo, 'items-phone', { viewport: { width: 390, height: 844 } })` resizes the page, saves the screen, then restores the previous viewport, also when the save throws. On `checkScreen` the whole call runs at that size, so the sideways-scroll, axe, text-overflow and tap-target checks judge the phone layout. `withViewport(page, viewport, run)` is exported for the same resize-and-restore around code of your own.

## 0.13.0

### Minor Changes

- [#112](https://github.com/softistx/nxgt-devkit/pull/112) [`9f10094`](https://github.com/softistx/nxgt-devkit/commit/9f1009490b5534793d9a218c782f94ab5cc27df0) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Export `withOverlaysInFlow(page, selectors, run)` from `@nxgt/playwright/a11y`: it puts sticky or fixed bars (for example `DEFAULT_UNSTICK`) back in the flow while `run` executes, then restores their inline `position`. Use it around a full-page screenshot of a page with a sticky form-actions bar. It was already used by the accessibility scan but not exported.

## 0.12.0

### Minor Changes

- [#109](https://github.com/softistx/nxgt-devkit/pull/109) [`29fa4ff`](https://github.com/softistx/nxgt-devkit/commit/29fa4ffb7ade042267bdf1c87423c4fdcbcf4f70) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Export `tapTargetVerdict(el, options?)` from the new `@nxgt/playwright/tap-targets` subpath: the 44px tap-target verdict of `expectTapTargets` and `checkScreen`, for one element, in the browser (a Storybook play, a Vitest browser test), with no Node import. `expectTapTargets` now runs this very function in the page for its hit-area probe, so there is one source of the logic. `probeHitAreas` is now the source of an in-page function (internal) and `measure` no longer returns `probe`.

## 0.11.0

### Minor Changes

- [#103](https://github.com/softistx/nxgt-devkit/pull/103) [`5b3fef1`](https://github.com/softistx/nxgt-devkit/commit/5b3fef1d1d0f9bf7502967247322470053bc5114) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `createMockServerTest(base, { scope: true })` scopes the server mocks to the worker. The `mockServer` control calls (`reset`, `fail`, `scenario`, `override`) and the `page` and `request` traffic (through `extraHTTPHeaders`) carry `x-mock-scope: <workerIndex>`, so specs that use `mockServer` or `serverMocks` can run with `workers > 1` against an app whose control keeps a state per scope (`@nxgt/msw-graphql` 0.5). Off by default: without the option nothing is sent and the fixture is unchanged.

## 0.10.0

### Minor Changes

- [#100](https://github.com/softistx/nxgt-devkit/pull/100) [`e62ec6a`](https://github.com/softistx/nxgt-devkit/commit/e62ec6aa851d1c743ce6cde4cf2e7d133397ddc8) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add `@nxgt/playwright/mailpit`: `mailpit({ url })` reads mail from a local Mailpit in e2e tests. `waitForLink({ to, match, timeout, interval })` polls the newest message to an address until a link matching the pattern appears and returns it absolute (`&amp;` decoded), `latest({ to })` returns the newest message and its links, `clear()` empties the inbox. The URL defaults to `E2E_MAILPIT_URL`, then `http://localhost:8025`. It uses `fetch` only: no new dependency and no peer.

## 0.9.7

### Patch Changes

- [#88](https://github.com/softistx/nxgt-devkit/pull/88) [`382b6bc`](https://github.com/softistx/nxgt-devkit/commit/382b6bcacdb9c9e59d010d6ce1d68779a2ed453e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `settled(page)` waits for the active view transition (`document.activeViewTransition`, where the browser exposes it) before the document's animations: a transition started by React's `<ViewTransition>` or `document.startViewTransition` creates its `::view-transition-*` animations only once the new state is rendered, so `settled` used to resolve before them, and a screenshot showed the old and new content on top of each other. A transition that starts while it waits is awaited too, up to ten in a row; one whose update never resolves is awaited only until the browser aborts it.

## 0.9.6

### Patch Changes

- [#85](https://github.com/softistx/nxgt-devkit/pull/85) [`79345b2`](https://github.com/softistx/nxgt-devkit/commit/79345b2e730c871cf9c0d9b1b8cc65659757638f) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectTapTargets` measures through the positioned wrapper of a floating layer (a popper's content wrapper, `fixed` or `absolute`, holding only a menu, listbox, dialog or the like down a chain of single children) as it does through the layer itself, so a non-modal menu over the top of a link's hit area no longer fails the link at its box size. A positioned element that holds other content beside a layer, or only a layer that is not shown (a closed menu, an empty live region), is still a neighbour.

## 0.9.5

### Patch Changes

- [#82](https://github.com/softistx/nxgt-devkit/pull/82) [`918f7a0`](https://github.com/softistx/nxgt-devkit/commit/918f7a0c238f9f7982625b16acfd663ded30f4a7) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectTapTargets`: a target scrolled into view for the hit-area probe whose probe misses is probed once more two frames later, once the page's scroll listeners have moved their layers (a menu in a `fixed` popper that follows its anchor), and the page settles again after the scroll is put back. The last rows of a long page no longer fail against where an open menu was before the scroll. Only a miss under a layer a scroll listener can move (`fixed`, `sticky`, or `absolute` against the document) waits, a layer seen not to move is not waited for again, five waits in a row with nothing moving end the waits, and a retry never turns a reached target into a covered one.

## 0.9.4

### Patch Changes

- [#79](https://github.com/softistx/nxgt-devkit/pull/79) [`fff556a`](https://github.com/softistx/nxgt-devkit/commit/fff556a6ae92dae05cb3dc69e828602477d45c40) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectTapTargets`: a floating layer over part of a hit area (an element with a `role` of `menu`, `listbox`, `dialog`, `alertdialog`, `tooltip`, `status` or `alert`, an open popover or `<dialog>`, positioned `fixed` / `absolute` or in the top layer, that does not hold the target) is measured through: what it put under the probe is made transparent to the pointer for the probe and put back, so a checkbox beside an open non-modal menu is judged on its real hit area. A neighbour without such a role, or in the flow (an inline `role="alert"` error), over part of the square still fails it; a target a layer hides whole stays covered and not judged.

## 0.9.3

### Patch Changes

- [#75](https://github.com/softistx/nxgt-devkit/pull/75) [`31aa17a`](https://github.com/softistx/nxgt-devkit/commit/31aa17a6d1eb6f03f9df2aba37283c38d4ee8eae) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectTapTargets`: while a modal layer is open (a modal `<dialog>`, a shown `aria-modal="true"` element, or a body with `pointer-events: none`, as a modal Radix DropdownMenu leaves it), a control under `aria-hidden="true"` is out of reach and not measured, even where the layer does not cover it. The layer's own controls are still judged; `aria-hidden` with no modal layer open hides nothing from the check.

- [#77](https://github.com/softistx/nxgt-devkit/pull/77) [`83fff78`](https://github.com/softistx/nxgt-devkit/commit/83fff78121f86724de1a31d8e96413c1e8c81a63) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Docs: `expectAccessible`'s `unstick` covers a sticky header too. The README, the a11y guide and the `target-size` troubleshooting entry name the header beside the bottom bar, and the entry gives axe's node message ("partially obscured") as the raw `accessibilityScan` result shows it.

## 0.9.2

### Patch Changes

- [#71](https://github.com/softistx/nxgt-devkit/pull/71) [`85deca3`](https://github.com/softistx/nxgt-devkit/commit/85deca35384105a74b8d4d7a4b909bec11bb2f94) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectTapTargets`: an undersized control that another element still covers once scrolled to the middle, at the centre of each of its boxes and labels (a row checkbox under a toast or behind a modal menu's layer, the buttons of a toast stacked behind the front one, anything under a full-page sheet) is out of reach in that state and no longer judged, instead of being reported at its drawn size. A neighbour over part of a hit area still fails it; `hitArea: false` keeps the visible-box check.

## 0.9.1

### Patch Changes

- [#68](https://github.com/softistx/nxgt-devkit/pull/68) [`790e2f5`](https://github.com/softistx/nxgt-devkit/commit/790e2f50c66ebcd375452a7064658231b7405743) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectTapTargets`: a control covered where it sits (under a form's sticky actions bar) is scrolled to the middle and probed again instead of failing at its own size; only a control still covered there fails.

## 0.9.0

### Minor Changes

- [#65](https://github.com/softistx/nxgt-devkit/pull/65) [`acdfec6`](https://github.com/softistx/nxgt-devkit/commit/acdfec61756b4b6915f1edc22b816babed5968be) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectTapTargets` (and `checkScreen`'s `tapTargets`) now measure the real hit area, not only the visible box. A checkbox, switch, radio or close button drawn at 20px with an invisible 44px `::before` / `::after` (often under `@media (pointer: coarse)`) passes, as long as the pseudo-element is hit-testable: every point of a 5x5 grid over the `size` square (44px by default) centred on the control's box (with its labels, for a checkbox or radio) must hit the control, its descendants or its labels. A full `size` square of hit area must be on screen: at the viewport's edge the square is moved inside the viewport, not cut. A control off screen, or whose square sticks out of the viewport, is scrolled into view for the probe and the scroll positions (the window, every scrolled ancestor, through slots and shadow roots) are put back; the page's scroll listeners fire during the check. `hitArea: false` restores the previous behaviour, the visible box only. The failure message is unchanged.

## 0.8.1

### Patch Changes

- [#59](https://github.com/softistx/nxgt-devkit/pull/59) [`b89a2d5`](https://github.com/softistx/nxgt-devkit/commit/b89a2d5e918cb33180b8578b2dd0f948bd2505c8) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `storybookProject({ capture, browsers })` with `webkit` now throws at config time, and the capture throws if a browser answers with a non-WebP image. WebKit cannot encode WebP: it silently returned PNG data, which was written under a `.webp` name. Capture with `chromium` or `firefox`.
  
  The capture also names an empty or oversized canvas (`toDataURL` answers `"data:,"`) with its width and height, instead of blaming the browser.

## 0.8.0

### Minor Changes

- [#47](https://github.com/softistx/nxgt-devkit/pull/47) [`1bb81b2`](https://github.com/softistx/nxgt-devkit/commit/1bb81b24cc2ad063008c6ac3a79ba1e23adf3539) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `storybookProject({ browsers })` runs the stories in Chromium, Firefox and/or WebKit, one Vitest browser instance each (default `['chromium']`, so nothing changes). `executablePath` applies to the `chromium` instance only and throws when `browsers` has no `chromium`. New type `StorybookBrowser`. `capture` with more than one browser throws (they would write the same preview file). The returned project's `test.browser.provider` is now a bare `playwright()`: the Chromium `executablePath` moved to the `chromium` instance's own `provider` (the launched browser is the same), so code that reads `provider.launchOptions` on the project reads the instance instead.

- [#48](https://github.com/softistx/nxgt-devkit/pull/48) [`f99fe2b`](https://github.com/softistx/nxgt-devkit/commit/f99fe2bcdb81b5636836f42220e6429dc4efdeec) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectTapTargets`, `formatTapTargets(found, viewport, { size, max })` and `DEFAULT_TAP_TARGETS` in `/helpers` (and the root), with the types `TapTargetOptions` and `SmallTapTarget`: links, buttons and controls of at least 44x44 CSS pixels, and `checkScreen`'s `tapTargets` option (off by default; `true`, an options object, or a function of the test for phone-only). WCAG 2.5.8's 24px stays axe's `target-size`, which `expectAccessible` already runs. An empty `targets`, or an `include` matching no element, throws a named error. The size is the element's border box: grow it with padding or `min-width` / `min-height`.

- [#46](https://github.com/softistx/nxgt-devkit/pull/46) [`90797a6`](https://github.com/softistx/nxgt-devkit/commit/90797a6d23588c909a18356cdc4e7e4eb03061f3) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectNoTextOverflow` and `formatTextOverflow(found, viewport, { max })` in `/helpers` (and the root), with the types `TextOverflowOptions` and `OverflowingText`, and `checkScreen`'s `textOverflow` option (off by default; `true`, an options object, or a function of the test for phone-only). An `include` matching no element throws instead of passing.

## 0.7.0

### Minor Changes

- [#38](https://github.com/softistx/nxgt-devkit/pull/38) [`2ed2849`](https://github.com/softistx/nxgt-devkit/commit/2ed2849ab6f6434c701a43776f6024a72252cb78) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `@nxgt/playwright/a11y`: `expectFocusAboveActions` and `expectFieldsAboveActions` check WCAG 2.4.11 (Focus Not Obscured), which axe does not: the focused control, and its field's error, end above the sticky form actions, and Tab through the form up to the submit keeps each control clear of the bar. Options `actions`, `field`, `until` and `limit`; the `a11y` fixture carries both as `focusAboveActions` and `fieldsAboveActions`.

- [#42](https://github.com/softistx/nxgt-devkit/pull/42) [`e80dd7d`](https://github.com/softistx/nxgt-devkit/commit/e80dd7d9bda9b98b226d7023742ae25a0d5bce5c) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add `checkScreen` to `@nxgt/playwright/screens`: one call per screen that waits for web fonts and motion, saves the screen when the run saves them (before the checks, so a failing one still leaves the image), then runs the accessibility scan and the no-sideways-scroll check. `a11y` takes `expectAccessible`'s options, a function that replaces the scan, or `false`; `scroller` is a selector or a function of the test (a phone project can name another one); `@axe-core/playwright` is loaded only when the default scan runs.

- [#37](https://github.com/softistx/nxgt-devkit/pull/37) [`663eac5`](https://github.com/softistx/nxgt-devkit/commit/663eac5ea7ed1c5eb23b40fffb044609d22c21c3) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add `@nxgt/playwright/csp`: `watchCsp` and `withCspGuard` / `cspTest` fail a test whose pages meet a Content-Security-Policy refusal, and `expectNoncedPage` checks that a page's `script-src` names a fresh nonce that every script and module preload carries.

- [#39](https://github.com/softistx/nxgt-devkit/pull/39) [`cb27263`](https://github.com/softistx/nxgt-devkit/commit/cb272631d80353ba26bda73d21711a4d97d53759) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@playwright/test` peer range moves from `^1.55.0` to `^1.61.0`. Below 1.61, `context.setOffline(true)` does not reach a service worker's own fetches, so after `goOffline(page)` (`@nxgt/playwright/pwa`) a fetch of an uncached URL still answers `200`. Upgrade `@playwright/test` to 1.61 or newer.

## 0.6.0

### Minor Changes

- [#35](https://github.com/softistx/nxgt-devkit/pull/35) [`af7fb47`](https://github.com/softistx/nxgt-devkit/commit/af7fb47a4f96ee623e8f6ebd6d82dd1ea5bc0181) Thanks [@SteveGT96](https://github.com/SteveGT96)! - `expectAccessible` and `accessibilityScan` put sticky form actions (`[data-slot="form-actions"]`) back in the flow while axe runs, then restore them, so `target-size` no longer reports a control half covered by the bar wherever the page stops scrolling. Add your own bars with the new `unstick` option (`[...DEFAULT_UNSTICK, '.app-bottom-bar']`); `unstick: []` turns it off.

## 0.5.1

### Patch Changes

- [#21](https://github.com/softistx/nxgt-devkit/pull/21) [`6c13c0c`](https://github.com/softistx/nxgt-devkit/commit/6c13c0cc978a34a987860f54e6aee4fc5cb6fd7d) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `typescript` peer accepts TypeScript 7 (`^6.0.3 || ^7.0.0`); the package builds and typechecks under 7.0.2.

## 0.5.0

### Minor Changes

- [#13](https://github.com/softistx/nxgt-devkit/pull/13) [`a1173f7`](https://github.com/softistx/nxgt-devkit/commit/a1173f75e182a798bfecc7cc74fbee1789237644) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Add `@nxgt/playwright/mock-server`: `createMockServerTest(base, { path })` gives a
  `mockServer` fixture (`reset`, `fail`, `scenario(name, args)`, `use(...overrides)`)
  and a `serverMocks` option that drive the mocks living in an SSR/BFF app's
  server over HTTP, with an automatic reset before and after each test. It needs
  only `@playwright/test`. The `/msw` peers widen to `msw ^2.12.10 || ^3.0.0` and
  `@msw/playwright >=0.6.7 <0.8`, measured against msw 2.15 with 0.6.7 and msw
  3.0.3 with 0.7.0.

## 0.4.0

### Minor Changes

- [#8](https://github.com/softistx/nxgt-devkit/pull/8) [`6cb4bd4`](https://github.com/softistx/nxgt-devkit/commit/6cb4bd4bc207345b85ff7fdb4a084c74eb6082d5) Thanks [@SteveGT96](https://github.com/SteveGT96)! - PWA end-to-end helpers in `@nxgt/playwright/pwa`: a production-build run, offline, a new worker version and what the caches keep.
  
  - **`pwaProject(options)`**: the `defineAppConfig` options of a run that is the PWA project alone — `bun run build && bun run start` (both configurable) on a port of its own with `PORT` set and no mocks, awaited on `readyPath`, and one `pwa` project in Chromium with service workers allowed, its specs in `./playwright/pwa`. **`isPwaRun()`**: `--project pwa` (the same answer in the workers) or `PWA=1`.
  - **`goOffline(page, options?)`** and **`goOnline(page)`**: `context.setOffline`, once a service worker controls the page (`{ worker: false }` for an app without one).
  - **`nextWorkerVersion(page, { file })`**: a new version of the worker, as a deploy would make one — the script on disk edited, `registration.update()`, the file restored — resolving once the new worker has installed, and saying why when no new worker appears or it fails to install.
  - **`fillCaches(page, names)`** puts one entry in each named cache; **`expectOnlyCaches(page, keep)`** fails unless only the caches `keep` names (exact names, patterns or predicates) are left, naming the extra and the missing ones. `cacheProblems` and `filledCacheUrl` are the pure parts.
  - `cachedUrls` (and so `expectNotCached`) now says when the page has no Cache Storage (`about:blank`, a non-secure origin) instead of failing on `caches`.
  
  Nothing changes for an existing suite: every addition is opt-in.

## 0.3.0

### Minor Changes

- [#6](https://github.com/softistx/nxgt-devkit/pull/6) [`ebe44f2`](https://github.com/softistx/nxgt-devkit/commit/ebe44f2ddb7e0eb52281daf1bcf49beeaaaffdd8) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Helpers for app suites that check every screen: hydration-aware navigation, a page at rest, full-page screens and PWA caches.
  
  - **`withHydration(test, options?)`** (`/helpers`): `page.goto` on every page of the context resolves once the page is hydrated — its marker holds, `<html data-hydrated>` by default, or any selector or in-page function — and two frames later. A response that is not a document is returned at once; `test.use({ hydration: false })` turns it off for a block. `hydrated(page, options?)` waits on a page already open; `hydrationWarnings(page)` collects the console's hydration-mismatch warnings.
  - **`@nxgt/playwright/react-router`** (new subpath, no new peer): `reactRouterHydrated`, a marker that needs nothing from a React Router app, and `elementHydrated(locator)` for an element React hydrates later.
  - **`settled(page)`** and **`nextFrames(page, count?)`**: wait for every finite animation and transition to end, and for a render's effects to run. **`toastsGone(page, text, { selector? })`**: the toast shows, the pointer moves off it, then no toast is left (sonner's by default). **`isMobileProject(testInfo)`**.
  - **`expectNoHorizontalScroll(page, { scroller })`**: also checks an inner scroll container — an app shell whose `main` scrolls — naming it and its widest elements.
  - **`@nxgt/playwright/screens`** (new subpath): `saveScreen(page, testInfo, name, options?)` saves `<dir>/<project>/<name>.png` full page, stretching the viewport so an inner-scrolling shell is captured whole; `savingScreens(testInfo)`. **`defineAppConfig({ screens })`** turns saving on when `SCREENS=1` and empties the folder first through a packaged global setup.
  - **`selectedProjects()`** (`/config`): the `--project` names of the command line, the same in the runner and in its workers, which load the config without it (`PW_PROJECTS`).
  - **`@nxgt/playwright/pwa`** (new subpath): `serviceWorkerControlled(page)`, `cachedUrls(page)` and `expectNotCached(page, url)`.
  
  Nothing changes for an existing suite: every addition is opt-in, and `expectNoHorizontalScroll` without `scroller` checks what it did.

## 0.2.0

### Minor Changes

- [#4](https://github.com/softistx/nxgt-devkit/pull/4) [`faee0ee`](https://github.com/softistx/nxgt-devkit/commit/faee0ee8ad0f27fa7d188fc414b3c2259976305e) Thanks [@SteveGT96](https://github.com/SteveGT96)! - Accessibility checks and phone projects.
  
  - **`@nxgt/playwright/a11y`** (new subpath; install the new optional peer
    `@axe-core/playwright`): `expectAccessible(page, options?)` runs axe with the
    WCAG 2.2 A/AA tags and fails with each violated rule, its impact, help link
    and first nodes, attaching the full report to the test as
    `accessibility-scan.json`. Options: `include`, `exclude`, `tags`, and
    `disableRules`, where each rule is given with a reason
    (`{ rule: 'color-contrast', reason: '…' }`, enforced by the types).
    `accessibilityScan` returns the results without asserting, `withA11y(test)`
    adds an `a11y` fixture, and `formatViolations` builds the message.
  - **`defineAppConfig({ mobile })`**: `true` adds a Pixel 7 project on Chromium
    named `mobile-chromium`; an array takes any of Playwright's devices
    (`['Pixel 7', 'iPhone 14']` → `mobile-chromium`, `mobile-webkit`). Mobile
    projects come after the desktop `browsers` and depend on the `setup` project
    like them.
  - **`expectNoHorizontalScroll(page)`** in `/helpers`: fails when the page
    scrolls sideways, naming the widest elements past the right edge.
  
  Nothing changes for an existing config: `mobile` is off by default, and the
  root `@nxgt/playwright` does not re-export `/a11y`.

### Patch Changes

- [#4](https://github.com/softistx/nxgt-devkit/pull/4) [`ae59177`](https://github.com/softistx/nxgt-devkit/commit/ae591776c357a0f1dd3a2d38c32ce7138416e364) Thanks [@SteveGT96](https://github.com/SteveGT96)! - The `@msw/playwright` peer range is now `>=0.6.7 <0.7`. `@msw/playwright`
  0.7.0 requires msw 3, so an install that resolved it beside msw 2 failed to
  load `@nxgt/playwright/msw` with `Cannot find package 'msw'`.

## 0.1.0

### Minor Changes

- [`936759f`](https://github.com/softistx/nxgt-devkit/commit/936759f2dcf1b27c3eefb8deabce2759ec11c750) Thanks [@SteveGT96](https://github.com/SteveGT96)! - First release: `defineAppConfig`, `BasePage` / `FormPage`, `authSetup` / `authFile` / `withLoginFixture`, `fillSettled` / `fillUntilEnabled`, `createMswTest`, and `storybookProject` with WebP preview capture for Storybook stories in Vitest browser mode.
  
  A `preview` story can set `parameters.previewCapture.width` to be laid out, and captured, at that width instead of the full viewport.
