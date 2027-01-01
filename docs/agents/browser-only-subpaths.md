# Browser-only subpaths

## Browser-only subpaths

`./storybook/capture` and `./storybook/setup` import `vitest/browser`, which
throws outside a Vitest browser run. They are declared under
`nxgt.browserOnly` in the package's `package.json`, and
`scripts/verify-artifacts.ts` packs and checks them but does not import them —
it prints a `skip … browser only` line for each rather than passing silently.
**This is the one divergence of `verify-artifacts.ts` from nxgt-data's copy.**
A subpath added there must be one whose own specs load it in a browser.

`storybookProject` points Vitest at `dist/storybook/setup.js` through
`new URL('./setup.js', import.meta.url)`, which is why `setup` is an entry
point and an export rather than an internal module: the file must exist beside
the built `index.js`.

The same holds for `screens/clear`: `defineAppConfig({ screens })` registers
it as Playwright's `globalSetup` by path, `new URL('../screens/clear.js',
import.meta.url)`. It is an entry point (under `nxgt.entrypoints`, not in
`exports`: nothing imports it) so the file exists; the relative URL holds from
`dist/config/` and from `dist/chunks/`, the two places the bundler may put
`clearScreensSetup` (`src/config/screens.ts`), both one folder below `dist/`. From the sources (the
specs) it resolves to `src/screens/clear.ts`. A spec asserts the file exists.
