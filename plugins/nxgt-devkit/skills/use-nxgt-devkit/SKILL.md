---
name: use-nxgt-devkit
description: >-
  Wire and use the testing packages @softistx/playwright and
  @softistx/msw-graphql in an application: pick the package and the subpath by
  need (the shared Playwright config, page objects, storage-state sign-in,
  hydration-aware fills, screens, accessibility and CSP checks, PWA specs,
  Storybook stories as tests, a GraphQL API mocked with msw from the real
  schema, a control channel that resets, fails or overrides the mocks), install
  the peers that subpath needs, and read the traps. This is the index: the
  packages ship the detail. Use when an app depends on @softistx/playwright or
  @softistx/msw-graphql; when it adds or changes e2e specs, a
  playwright.config.ts, GraphQL mocks or Storybook browser tests; or when an
  error names one of the two packages or an optional peer that is not installed.
---

# Skill: Use the devkit packages

This skill is the index: which package, which subpath, which peers, which
traps. The detail lives in what each package ships, and **the installed copy
is the one that matches the app's version**. Read it there, never from memory.

```
node_modules/@softistx/<pkg>/README.md                    Subpaths, Usage and Traps: read before writing code
node_modules/@softistx/<pkg>/docs/README.md               every guide, and when to read it
node_modules/@softistx/<pkg>/docs/guide/                  one page per area, every option with an example
node_modules/@softistx/<pkg>/docs/troubleshooting.md      every error, by the message you see
node_modules/@softistx/<pkg>/docs/roadmap.md              what is next, what is not planned
node_modules/@softistx/<pkg>/CHANGELOG.md                 what changed, version by version
```

In a monorepo the packages may sit in a parent's `node_modules`: look up the
tree. `references/packages.md` (generated) lists both packages with their
entry points, peers and the exact docs pages they ship.

## 1. Choose the package by need

| Need | Package |
| --- | --- |
| A `playwright.config.ts`, page objects, sign-in once with storage state, fills that survive hydration, a page at rest, full-page screens, accessibility (axe, focus not obscured), CSP, PWA and offline specs, tap targets and text overflow on a phone | `@softistx/playwright` |
| msw in the browser per test (`/msw`), an SSR or BFF app's server mocks driven from a spec (`/mock-server`), mail links read from a local Mailpit (`/mailpit`), Storybook stories as Vitest browser tests (`/storybook`) | `@softistx/playwright`, the subpath named |
| A GraphQL API mocked by executing the real operations against the schema, in the browser worker and in the app's server, with typed answers in unit tests | `@softistx/msw-graphql` |
| Resetting, failing, reseeding or overriding those mocks from an e2e spec, one worker at a time | `@softistx/msw-graphql/control`, driven by `@softistx/playwright/mock-server` |

The two are independent: neither peers the other. An SSR or BFF app usually
takes both, a component library only `@softistx/playwright`.

## 2. Install, and the peers of each subpath

Both packages are private on npmjs: the app's `bunfig.toml` maps the
`@softistx` scope to npmjs with a read token. The Install section of each
README has the snippet.

Each package declares only the peers every subpath needs. **The peers of a
single subpath are not declared**, so nothing installs them for you: add them
to the app's `devDependencies` when you import that subpath. The table is in
each README, section "Optional peers: install when you use <subpath>", and in
`references/packages.md`. A missing one fails with
`<package>/<subpath> needs <peer> (<range>), an optional peer that is not installed`.

## 3. The wiring path

1. Read `node_modules/@softistx/<pkg>/README.md`: Install, Subpaths, then the
   Usage section of each area the app needs.
2. For a first setup follow the guide that walks the whole path once:
   `node_modules/@softistx/msw-graphql/docs/guide/getting-started.md` (an SPA,
   then an SSR or BFF app with the control and Playwright) and
   `node_modules/@softistx/playwright/docs/guide/config.md`. An app that
   already has a hand-written `playwright/` folder follows
   `node_modules/@softistx/playwright/docs/guide/migrating.md`.
3. Add one subpath at a time, each from its guide, with its peers, and run the
   app's typecheck after each.
4. Run the specs of what changed, with the tools of the app's own
   `package.json`. Only the specs of the routes and components that changed,
   on Chromium.

## 4. Traps

Read the Traps section of each package the app uses before shipping. One
pointer per package; the README is the only copy.

- [playwright](https://github.com/softistx/nxgt-devkit/blob/develop/packages/playwright/README.md#traps)
- [msw-graphql](https://github.com/softistx/nxgt-devkit/blob/develop/packages/msw-graphql/README.md#traps)

The links name the source repository (private: GitHub access needed); in the
app, the same text is `node_modules/@softistx/<pkg>/README.md`, section Traps.

## 5. When the docs and the code disagree

The installed README and `docs/troubleshooting.md` win over this skill. Search
the package's `troubleshooting.md` for the exact message first. A bug, a
missing helper or a wrong doc in one of the two packages is an issue on the
`softistx/nxgt-devkit` repository, never a copy of the helper in the app nor a
workaround built on parsing an error message. What the packages leave to the
app on purpose (its page objects, test ids, credentials, msw handlers and mock
data) is listed in each package's `docs/roadmap.md`, under "Not planned".
