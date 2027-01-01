# Packages

## What this repository is

The `@softistx/*` packages for **testing and CI** — the boilerplate every
application repository used to copy by hand, written once and published,
public (`access: public`), to npmjs. They were `@nxgt/playwright` and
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
nxgt-data: see `docs/agents/releasing.md`.
