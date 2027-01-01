# Releasing and CI

## Releasing

As in nxgt-data: `bun changeset`, merge to `develop`, merge the "Version
packages" pull request, then tag and publish.

- **Public on npmjs only** (owner, 2026-12-01; replaces the private scope of
  2026-11-20, softistx/plugins#233): every package's `publishConfig` is
  `{ "registry": "https://registry.npmjs.org", "access": "public" }`,
  which `verify:artifacts` checks (`accessProblems`), `.changeset/config.json`
  says `public`, and `scripts/publish.ts` publishes with `--access public`.
  Never npm.softistx.com or GitHub Packages, never two registries. A consumer
  installs with no token and no scope mapping. **Never `"private": true`** on
  a package: `accessProblems` refuses it. There is no npm publish token on the
  laptop: publishing is for CI.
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
  asset (`npm pack --dry-run` shows what goes in): the packages are public, so
  whatever ships is world-readable.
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
