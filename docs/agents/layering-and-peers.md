# Layering and peers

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
