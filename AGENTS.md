# AGENTS.md

Instructions for any coding agent working in `devkit`.

`@softistx/playwright` and `@softistx/msw-graphql`, the testing and CI packages, public on npmjs. They are under `packages/`, repository scripts under `scripts/`, the Claude Code plugin under `plugins/nxgt-devkit`.

## You touch X, read

| You touch | Read |
| --- | --- |
| what a package or a subpath offers, or where the skeleton comes from | `docs/agents/packages.md` |
| what a helper may contain (application code stays in the application) | `docs/agents/extraction.md` |
| a subpath, a peer, an import, the root barrel or an in-page `measure` function | `docs/agents/layering-and-peers.md` |
| msw under Bun, a peer range floor or the newest-peers job | `docs/agents/msw-and-peer-ranges.md` |
| `./storybook/*`, `screens/clear` or `nxgt.browserOnly` | `docs/agents/browser-only-subpaths.md` |
| a spec, the type check or a browser install | `docs/agents/tests.md` |
| a public surface, a docs page or `plugins/nxgt-devkit` | `docs/agents/plugin.md` |
| a changeset, a publish, a copied file or a workflow | `docs/agents/releasing.md` |

## Every task

- `bun run build` first, then `bun run typecheck` (tsc), `bun run test`, `bun run verify:artifacts`.
- An optional peer is not declared in `peerDependencies`: it lives in `nxgt.optionalPeers` and is loaded through `importPeer`.
- A change to a public surface runs `bun run plugins:index` in the same pull request.
- A change under `packages/` needs a changeset; publishing runs in `publish.yml` only, and the packages are public, so they ship no secret and no private name.
