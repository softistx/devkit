# AGENTS.md

Instructions for any coding agent working in `nxgt-devkit`.

## What this repository is

The `@softistx/*` packages for **testing and CI** — the boilerplate every
application repository used to copy by hand, written once and published,
private (`access: restricted`), to npmjs. They were `@nxgt/playwright` and
`@nxgt/msw-graphql` on public npm; on 2026-11-04 the owner approved the move
to `@softistx`, and the old npm names are deprecated and get no new release.

| package | what it is |
| --- | --- |
| `@softistx/playwright` | Playwright and Vitest browser-mode tooling: `defineAppConfig` (the `playwright.config.ts` every app spelled out), `BasePage` / `FormPage`, `authSetup` / `authFile` / `withLoginFixture` for storage states, `fillSettled` / `fillUntilEnabled` for inputs a hydration resets, `withHydration` / `hydrated` (a `goto`, `reload`, `goBack` and `goForward` that wait for a hydration marker; the React Router marker in the `./react-router` adapter), `settled` / `nextFrames` / `toastsGone`, `expectAccessible` (axe), `expectFocusAboveActions` / `expectFieldsAboveActions` (WCAG 2.4.11, `/a11y`), `/csp` (`cspTest`, `expectNoncedPage`: no CSP refusal, nonces on every script), `checkScreen` (a screen's a11y and overflow checks, plus opt-in `textOverflow` / `tapTargets`), `expectNoHorizontalScroll` (with an inner `scroller`), `expectNoTextOverflow` and `expectTapTargets` (44px on a phone), phone projects through `defineAppConfig`'s `mobile`, `saveScreen` and `defineAppConfig`'s `screens` (full-page screens, a folder emptied by a packaged global setup), `selectedProjects` (`--project` seen by the workers), `/pwa`'s production-build project (`pwaProject`, `isPwaRun`), offline (`goOffline` / `goOnline`), a new worker version (`nextWorkerVersion`) and cache checks (`cachedUrls`, `expectNotCached`, `fillCaches`, `expectOnlyCaches`), `createMswTest` for msw through `@msw/playwright`, `createMockServerTest` (`/mock-server`: a `mockServer` fixture that resets, fails, runs scenarios and overrides operations of an app server's mocks over HTTP, for `@softistx/msw-graphql`'s control), `mailpit` (`/mailpit`: `waitForLink` / `latest` / `clear` over a local Mailpit's HTTP API, `fetch` only, no peer), and `storybookProject` — Storybook stories as Vitest browser tests (Chromium, Firefox, WebKit through `browsers`), with WebP preview capture for component-library docs |
| `@softistx/msw-graphql` | Mock a GraphQL API with msw by executing the real operations against a schema: `createExecutor` (parse, validate, execute, status from `extensions.http.status`, response headers from `extensions.http.headers`), `createTestClient` (a typed client over the executor for unit tests: a typed document's answer by its selection, a string's by the schema roots), `graphqlEndpoint`, `GraphQLHttpError`, `bearerToken`; `/schema` (`buildMockSchema`), `/sdl` (`loadSdl`, Vite `?raw` or a file read), `/browser` (`enableMocking`), `/node` (`startMockServer`), `/fetch` (`createMockFetch`, a fetch answered by the handlers, with no global patch), `/control` (`createMockControl`), `/response` |

`ROADMAP.md` lists what is planned next — `@nxgt/jenkins` among it. Nothing
there is started until it has an entry in the work queue.

It was started on 2026-09-27 on the skeleton of `softistx/nxgt-data`
(`lay-out-a-library-monorepo` in the `nxgt-monorepo` plugin): the same build,
artifact check and conventions. When one of them changes there for a reason
that applies here, change it here too. The publish script
(`scripts/publish.ts`, `scripts/publish/*`) and the release workflows
(`publish.yml`, and the shape of `release.yml`) come from nxgt-core, not from
nxgt-data: see "Releasing".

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

## Layering and peers

Two peers are declared, both required: `@playwright/test` (every subpath but
`./mailpit`, `./tap-targets` and `./storybook` needs it, the root included) and
`typescript`. The packages a single subpath needs are **not declared at all**
(#173, owner 2026-11-08): so installing a package never pulls vitest, Storybook or msw for a subpath a
consumer does not use (the packages were then on GitHub Packages, which drops
`peerDependenciesMeta` from the packument). Their ranges live
in `packages/playwright/package.json` under `nxgt.optionalPeers` (read by
`scripts/verify-artifacts.ts` and `scripts/newest-peers.ts` through
`scripts/optional-peers.ts`) and in `src/peers.ts` (`OPTIONAL_PEERS`, a spec keeps
the two equal), and in the README's "Optional peers" table. A subpath loads each
one through `importPeer` (dynamic `import()`), which names the missing package
and its range; a static value import of one is a bug, except in the
browser-only `./storybook/capture` and `./storybook/setup`, which run only inside
Vitest. Each subpath needs only its
own:

| subpath | needs |
| --- | --- |
| `.`, `./config`, `./pages`, `./auth`, `./helpers`, `./pwa`, `./csp`, `./react-router` | `@playwright/test` |
| `./a11y` | + `@axe-core/playwright`, loaded on the first scan so a missing peer is named |
| `./screens` | `@playwright/test`; `checkScreen` needs `@axe-core/playwright` when the scan runs (the default, or an options object), reached through `a11y/scan`'s lazy `loadAxe` (never imported statically, never loaded with `a11y: false` or a function); the root re-exports it, so the same holds from `.` |
| `./msw` | + `msw` (2.12.10+ or 3), `@msw/playwright` (0.6.7 to 0.7; 0.7 needs msw 3), loaded when a test starts |
| `./mock-server` | `@playwright/test`; no msw import, it talks HTTP |
| `./tap-targets` | nothing: `tapTargetVerdict` runs in a browser (a story's play) and is a plain import in Node |
| `./mailpit` | nothing; `fetch` only, not re-exported by the root barrel |
| `./storybook` | `vitest`, `@vitest/browser-playwright`, `@storybook/addon-vitest`, loaded by a top-level `await` when the Vitest config imports it |
| `./storybook/capture`, `./storybook/setup` | the same, **in the browser** |

`./mock-server` copies the wire types of `@softistx/msw-graphql/control` (`ServerOverride`) on purpose, so it imports neither msw nor that package; `test/e2e/mock-server.pw.ts` imports both (`@softistx/msw-graphql` is a devDependency) and fails to typecheck if the two types drift, and `test/server.ts` mounts the real control it drives. That spec runs in its own config (`test/playwright.mock-server.config.ts`, one worker): server mocks are process-global unless the fixture is scoped. `createMockServerTest(…, { scope: true })` is driven by `test/e2e/mock-scope.pw.ts` in `test/playwright.mock-scope.config.ts` (two workers), against `test/server.ts`'s `/__scope`; the header name is copied in `src/mock-server/create-mock-server-test.ts` for the same reason as the wire types.

`src/tap-targets/verdict.ts` (`tapTargetVerdict`) is the single source of the hit-area probe and verdict: `probeHitAreas` (`helpers/tap-targets/hit-area.ts`) is built from its `toString()`, so `expectTapTargets` and a story's play run the same code. It must stay self-contained (no import, no outer helper). `measure` keeps its own `boxOf`, a copy of the verdict's `rectOf`: a change to one is made in both.

The in-page `measure` functions (`src/helpers/text-overflow/measure.ts`, `src/helpers/tap-targets/measure.ts`, and `measure` in `src/helpers/no-horizontal-scroll.ts`) each carry their own `collapse` / `brief` / `describe` because Playwright serialises them; a change to one is made in all three.
`src/helpers/tap-targets/hit-area.ts` (`probeHitAreas`) does not re-select:
`expectTapTargets` runs `measure` with `page.evaluateHandle`, so the selected elements
stay in the page, and the probe is run on that handle with `handle.evaluate(probeHitAreas,
…)` (select once). `probeHitAreas` is only a wrapper that loops over the undersized
elements; the probe itself, with its own `labelsOf` / `rectOf` (a copy of `measure`'s label
join, `boxOf`: which inputs join their labels, and the union of their rects, re-read after
scrolling; a change to one is made in both), lives in `tapTargetVerdict`. Both in-page
functions, `measure` and `tapTargetVerdict`, are long on purpose (Playwright serialises
them, so every helper is a closure inside): an accepted exception to the function-length
rule.

The root barrel (`packages/playwright/src/index.ts`) re-exports `./auth`,
`./config`, `./helpers`, `./pages`, `./pwa` and `./screens`; `./csp` and
`./react-router` are not re-exported, nor are the rows with other peers. Adding an export that reaches
msw or Vitest to it would make every consumer install them.

`@softistx/msw-graphql` has the same shape for its own peers: `.` needs `msw` and
`graphql`, `./schema` also `@graphql-tools/schema` and `@graphql-tools/mock`, `./sdl`
nothing. The two `@graphql-tools/*` are **not declared** (#176, as #173): their
ranges live in `packages/msw-graphql/package.json` under `nxgt.optionalPeers` and
in `src/peers.ts` (`OPTIONAL_PEERS`, a spec keeps the two equal) and in the
README's "Optional peers" table; `src/schema/index.ts` loads them through
`importPeer` with a top-level `await` (`buildMockSchema` stays synchronous), so a
missing one is named with its range. A static value import of one is a bug.

**msw 3 and Bun.** msw 3's Node interceptors patch `node:net`, which Bun's
native `fetch` does not go through, so under Bun a plain `setupServer` intercepts
nothing (msw 2.15 does; mswjs/msw#2811, closed as expected). `startMockServer`
therefore patches `globalThis.fetch` itself under Bun with msw 3
(`src/node/bun-server.ts`), resolving each request with msw's public
`getResponse` through `src/handlers.ts`, the code `createMockFetch` shares, and
falling back to the original fetch. That is deliberate (owner, 2026-10-15): an
experimental msw API (`msw/experimental`'s `defineNetwork`, msw's interceptors)
may change in a minor, `getResponse` is public. Never reach for those, nor for
`createRequire`, to make this path richer. The cost is documented: `events` and
`boundary()` throw there, and `node:http` is not mocked. Its spec runs under
`bun test`; the nightly newest-peers run catches a minor that changes
`getResponse`. `scripts/node-smoke.mjs` runs a real msw server under Node against
the built `dist/`. `scripts/test-matrix.ts
<graphql> <msw>` runs the whole bar against other majors in a scratch copy;
the nightly `Full` job runs it for graphql 16 and for msw 2, with full versions (`16 3.0.3`,
`17 2.15.0`); on msw 2 it also runs `scripts/bun-fetch-probe.ts --expect
intercepted`, which prints whether the installed msw sees Bun's fetch.

`@softistx/playwright/msw`'s lower peer range (msw 2.12.10 with `@msw/playwright`
0.6.7) is measured by `packages/playwright/scripts/test-lower-peers.ts` (`bun
run test:lower-peers` there; CI runs it): in a scratch copy of the workspace it
installs those two, builds, typechecks the package and runs `test/e2e/msw.pw.ts`.
It keeps `bun.lock`, so the Chromium the lockfile's Playwright installed is
the one it uses.

The `@playwright/test` floor (`^1.61.0`) is measured by the same script with
`--playwright 1.61.1` (`bun run test:lower-peers --playwright 1.61.1`; a second
nightly step): only `@playwright/test` moves, (and `@softistx/msw-graphql`'s copy of it), with a root `overrides` entry for
`playwright-core` (`@axe-core/playwright` takes it as a peer, and the lockfile's
copy would be a second `Page` type). This leg downloads its own browser into the
shared cache (the workspace's is not that version's): it runs
`playwright install chromium-headless-shell`, as ci.yml's main step does, after
the install, then builds, typechecks
and runs the unit specs and both Playwright configs. Bump the version it is
given only to the newest patch of the floor's minor. The floor is 1.61 because
`goOffline` needs `context.setOffline` to reach the service worker's fetches:
`pwa.pw.ts` "offline, the worker answers from its cache" fails on 1.55.1, 1.56.1,
1.57.0, 1.58.2, 1.59.1 and 1.60.0, and passes on 1.61.0 and every later minor
tried. `--grep <title>` bisects a failing spec across versions.

The `@softistx/playwright/storybook` floors (`vitest` and `@vitest/browser-playwright`
`^4.0.0`, `@storybook/addon-vitest` `>=10.3.0 <11`) are measured by the same
script with `--vitest 4.0.18 --storybook 10.3.6` (a third nightly step; `--vite`
defaults to 7.3.7, as vitest 4.0 accepts vite 6 or 7 only). In the scratch copy
`vitest` and `@vitest/browser-playwright` move to the first, `@storybook/addon-vitest`,
`storybook` and `@storybook/html-vite` to the second; Playwright stays at the
lockfile's, so the cached Chromium is used. It builds, typechecks, runs `bun test
src/storybook` and the `test/storybook/` fixture. Measured on 2026-10-15: all
green on vitest 4.0.18 with addon-vitest 10.3.6, so both floors hold as declared.
Give it the newest patch of each floor's minor.

`packages/msw-graphql/scripts/test-matrix.ts` and
`packages/playwright/scripts/lower-peers/index.ts` (behind the
`test-lower-peers.ts` entry) carry the same SIGINT/SIGTERM handler (a signal skips their `finally`): it removes the scratch folder and
re-raises the signal. Change both; a shared helper would cross the package
boundary.

**Newest peers.** The `Newest peers` job of `.github/workflows/nightly.yml` (every
night, and on demand; not a required check) runs
`scripts/newest-peers.ts`. That script and its spec come from the graphql repository's
`scripts/newest-peers.ts` (itself nxgt-data's) and are kept in step with it, but for
one comment and its import of `./optional-peers` (the `nxgt.optionalPeers` reader): theirs says the lockfile pins "the oldest end of each peer range",
which is true there; here the lockfile pins the newest end of `graphql` and `msw`
(the oldest `msw` is `packages/playwright/scripts/test-lower-peers.ts`'s job), so
the comment names which end each peer is pinned at. It rewrites every peer to the newest end of its
range (TypeScript 7, graphql 17, msw 3, the latest `@playwright/test`,
`@msw/playwright`, `vitest`…), deletes `bun.lock`, installs, then builds,
typechecks, tests and verifies the artifacts. A red run is an upstream release
the range does not hold: fix the code or the range in a pull request, never
the workflow. Run it only in a scratch copy, never in a checkout you keep: it
edits the manifests, and a newer `playwright` replaces the Chromium build the
shared `~/.cache/ms-playwright` holds for the lockfile's version (run
`bunx playwright install chromium-headless-shell` in `packages/playwright`
again afterwards).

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

## Tests

**Build before typecheck.** In a fresh checkout or worktree, run `bun run build`
before `bun run typecheck` or `bun run test`. `@softistx/playwright`'s specs import
`@softistx/msw-graphql` through its `dist/` types, which only the build writes.

**Typecheck stays `tsc`, not `bun check`.** Bun 1.4.3's built-in checker
(there is no `bun tsc`: that runs `node_modules/.bin/tsc`) was measured here:
the same errors as tsc 6.0.3, word for word (a clean tree, a tree without
`dist/`, seeded errors), about ten times faster. It is not used, for three
reasons: it checks with Bun's own bundled TypeScript 6.0.3 and ignores
`node_modules/typescript` (shown in nxgt-graphql with a broken fake
`typescript` package; not re-measured here), so the newest-peers leg, which installs
TypeScript 7 (the peer is `^6.0.3 || ^7.0.0`), would silently check against
6; at the root, `bun check` runs this repository's `check` script (Biome)
instead of the built-in; and it emits nothing, so `build.ts` needs tsc for
the declarations anyway.

- `bun test src ./scripts/` — the pure logic: names, config, the Storybook
  project shape, and the lower-peers script's option parsing
  (`scripts/lower-peers/options.spec.ts`).
- `bun test ./test/storybook/` — a real-browser Storybook fixture (stories, a
  `.storybook`, a Vitest browser project made by `storybookProject`). Part of
  the package's `test` script. It imports the built `@softistx/playwright/storybook`,
  so `bun run build` comes first. `STORYBOOK_BROWSERS=chromium,firefox,webkit`
  picks the browsers (chromium by default); Firefox and WebKit
  run locally only (owner's rule: browser tests never run in CI; the
  `storybook-browsers` job was removed on 2026-11-05). The lower-peers leg below
  runs it too, on Chromium.
- `playwright test -c test/playwright.config.ts` — the pages, fixtures, fills
  and msw against `test/server.ts`, a Bun server whose form resets its input
  once 250 ms after load, the way hydration does. The config is written with
  `defineAppConfig` itself. Specs are `*.pw.ts` so `bun test` never picks
  them up. `PW_PORT` moves the server and its URL in both test configs
  (default 4599, read there and in `test/server.ts`): run two worktrees at
  once with `PW_PORT=4600`, or `reuseExistingServer` makes them share one
  server.

`@softistx/msw-graphql`'s `bun run test` also runs `test/vite` (`bun test`: a
fixture built with `vite build`, whose output must hold the inlined SDL) and
`test/browser` (Playwright, a plain config because this package cannot depend
on `@softistx/playwright`, which depends on it: a `Bun.serve` test server on port
4598 serves a page, its `Bun.build` bundle and msw's `mockServiceWorker.js`,
and `enableMocking({ enabled: true })` runs in Chromium). Neither is part of
`scripts/test-matrix.ts`: they run on the workspace's graphql 17 and msw 3.

The browser: `bunx playwright install chromium-headless-shell`, matching the
installed `playwright`. On Arch or Manjaro (the `playwright` AUR package reads
`~/.cache/ms-playwright` too) Playwright downloads an Ubuntu fallback, which
works; **do not install Ubuntu system packages there** — set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium` if the fallback fails.
CI runs on Ubuntu and uses `--with-deps`.

## The plugin for apps: changed in the same pull request

`plugins/nxgt-devkit` is the thin Claude Code plugin the apps load (plugin
name `devkit`; "In-house packages" in the owner's global rules, the recipe in
softistx/plugins' `AGENTS.md`, nxgt-janus as the reference). It holds three
things and no `version` field:

- the `use-nxgt-devkit` skill, an index that points at the README and `docs/`
  each tarball ships and never copies them: the docs are the source;
- `skills/use-nxgt-devkit/references/packages.md`, generated by
  `bun run plugins:index` from each `package.json` and `docs/` tree, never
  edited by hand;
- the `nxgt-devkit-upgrade-assistant` agent.

A pull request that changes a public surface (a subpath, a peer, a docs page
added, renamed or removed, a package description) runs `bun run plugins:index`
and commits the result, and updates the skill when the change moves what it
says. `scripts/plugin-manifests.spec.ts` (in `bun run test`) fails on a stale
index, a `version` field, a private app name or a dead Traps link;
`claude plugin validate plugins/nxgt-devkit` checks the manifest (its two
warnings, no version and no icon, are expected).

This repository is not a marketplace: softistx/plugins is the only catalogue
and lists the plugin through `git-subdir` (`path: plugins/nxgt-devkit`,
`ref: develop`). A change there goes to the session that owns it.

## Releasing

As in nxgt-data: `bun changeset`, merge to `develop`, merge the "Version
packages" pull request, then tag and publish.

- **Private on npmjs only** (owner, 2026-11-20, softistx/plugins#233: every
  in-house package moves to the private `@softistx` scope of the paid npm
  organisation; it replaces the "public" of 2026-11-19, set here by #199):
  every package's `publishConfig` is
  `{ "registry": "https://registry.npmjs.org", "access": "restricted" }`,
  which `verify:artifacts` checks (`accessProblems`), `.changeset/config.json`
  says `restricted`, and `scripts/publish.ts` publishes with
  `--access restricted`. Do not set it back to `public`: #205 asked, and the
  answer is the decision above. Never npm.softistx.com or GitHub Packages,
  never two registries. `bunfig.toml` maps the `@softistx` scope to npmjs with
  the read token `NPM_SOFTISTX_READ_TOKEN` (the org secret `NPM_TOKEN` in the
  workflows, `~/.config/secrets/npm-sofistx-read-token` on the laptop); Bun
  leaves the credential out when the variable is unset. There is no `.npmrc`.
  A consumer needs the same mapping, stated in each README's Install section.
  **Never `"private": true`** on a package: `accessProblems` refuses it. There
  is no npm publish token on the laptop: publishing is for CI.
- **`publish.yml` is the one workflow that publishes**, with the org secret
  `NPM_TOKEN` (no `environment`, no repository secret), on `push: tags` (`v*`,
  `**@*`), `release: published` and `workflow_dispatch`, concurrency group
  `publish-<sha>`. It refuses a commit that is not an ancestor of `develop`,
  builds, runs `verify:artifacts`, then `scripts/publish.ts`, which skips a
  version already on npmjs. `save-cache: 'false'` on its `setup` uses stops the
  cache post-save from hanging. Its `close-issues` job runs
  `scripts/close-released-issues.ts`, which comments on, labels `released` and
  closes the issues the published versions fix. `release.yml` only opens the
  Version PR (`chore: version packages`); merging it publishes nothing.
- **A release**: merge the Version PR, then from an up-to-date `develop` run
  `bunx changeset tag && git push --follow-tags` (or
  `gh release create <pkg>@<ver> --verify-tag`); a tag pushed by
  `GITHUB_TOKEN` triggers nothing. Check each version with
  `npm view <name> version --registry https://registry.npmjs.org`.
- A tarball still ships no secret, no private app name and no licensed
  asset (`npm pack --dry-run` shows what goes in): private access is not a
  reason to relax it.
- `scripts/publish.ts`, `scripts/publish/*`, `scripts/close-released-issues*`
  and `publish.yml` are verbatim copies of nxgt-core's (canonical, abb0ef3 and
  later): change nxgt-core's first, then every copy. `biome.json` has an
  override that turns the linter off for `scripts/close-released-issues*.ts`;
  keep it when copying again. `scripts/tsconfig.json` turns on `noImplicitAny`
  because the copied files rely on it. nxgt-core's
  `close-released-issues-copy.spec.ts` is left out on purpose: it reads
  nxgt-core's `plugins/nxgt-issues`, which this repository does not have.
- **Divergences from the canonical files**:
  - `scripts/verify-artifacts.ts` (nxgt-data's): one file here, not
    `scripts/artifacts/*` apart from `scripts/artifacts/access.ts` (and its
    spec), nxgt-data's `accessProblems` moved out as is; it also skips the
    browser-only subpaths (see above).
  - `release.yml` keeps `workflow_dispatch` (a manual Version PR run), which
    nxgt-core's does not have.
  - Workflows run on `${{ fromJSON(vars.CI_RUNNER_LIBS || '"ubuntu-latest"') }}`.

**CI stays light** (owner, 2026-11-05): a pull request runs ONE job, `CI`
(`ci.yml`): Biome, build, type checking, `bun run test` (both packages, their
Chromium specs included), `verify:artifacts` and the changeset check. There is
no affected-package selection (`scripts/affected.ts` of nxgt-data): the
repository holds two tightly coupled packages (`@softistx/playwright` has
`@softistx/msw-graphql` as a devDependency), so the job runs both; it takes
under a minute on the laptop. The workflow has no `push` trigger. **`nightly.yml`**
(07:23 UTC on `develop`, plus `workflow_dispatch`; `permissions: contents:
read`) takes the rest: `Full` (the PR job's steps on the lock), `Peer ranges` (the graphql/msw
matrix and the three lower-peers legs, apart so a red leg never stops `Full`
saving the caches; it only restores) and `Newest peers`, with an `Alert` job that
opens or updates one "Nightly run failed" issue on a scheduled red run and
closes it on the next green one. **`Full` is the job that warms develop's
caches for the pull requests** (the Bun install cache, keyed on `bun.lock`, and
the Playwright Chromium, keyed on the Playwright version `bun.lock` pins, with a `restore-keys` prefix): nothing runs on a push to `develop`, and a cache a
pull request writes is scoped to its own `refs/pull/<N>/merge`. `Newest peers`
installs outside the lock, so it only restores (`save-cache: 'false'`) and
never saves. A red nightly run is read, not required; a peer-range change that
needs the matrix before its merge runs it on the branch (`gh workflow run
nightly.yml --ref <branch>`). The Firefox and WebKit Storybook job was
removed (browser tests never run in CI). The job's name stays `CI`.
