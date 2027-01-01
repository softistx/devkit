# msw under Bun and peer ranges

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
