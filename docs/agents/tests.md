# Tests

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
