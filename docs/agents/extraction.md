# Where the code came from

## Where the code came from

`@softistx/playwright` was extracted from what the application repositories had in
`playwright/`. At extraction, sixteen repositories carried a byte-identical
`pages/base.page.ts`, fourteen an identical `form.page.ts`, ten an identical
msw fixture in `config/playwright.setup.ts`, and a dozen the same
`playwright.config.ts` with a different port. Each export replaces one of
those files; the migration table is in
`packages/playwright/docs/guide/`.

**What was not extracted, on purpose**: concrete page objects (`SignInPage`,
…), test ids, credentials, msw handlers and mock data. They are the
application's. A helper that needs one of them takes it as an argument
(`authSetup`'s `signIn`, `createMswTest`'s `handlers`).

The 0.3.0 helpers came from one application's `playwright/support/` the same
way; left there on purpose: an off-canvas menu's `openMenu` / `followMenu`
and a date picker's `pickDay` (a component library's labels and markup), the
axe exclusions of a component library's known faults, and the app's own rules a screen's checks name (its axe wrapper, its scroller),
which `checkScreen` takes as options (`a11y`, `scroller`).
Framework specifics sit behind an adapter subpath (`./react-router`); the
generic contract is a marker (`html[data-hydrated]`).

The 0.4.0 `/pwa` helpers came from the same application's PWA specs; left
there: its cache names (`fillCaches` and `expectOnlyCaches` take them as
arguments), its caching rules (which paths are static, that React Router's
`.data` requests are never stored, the precache against the router's
manifest), its offline page's words and its manifest's fields.

Two things changed on the way in, and both are fixes, not style:

- `PATHS.screenhot` (sic, in every copy) became `BasePage`'s `screenshotDir`
  option; the file name logic is `screenshotName`, tested.
- `fillUntilEnabled` waits for the button to stay enabled `settle` ms after
  the fill. The hand-written version returned as soon as it was enabled — which
  it is *before* hydration resets the form — and `test/e2e/helpers.pw.ts`
  fails on that version.
