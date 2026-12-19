---
'@softistx/msw-graphql': patch
---

`loadSdl` no longer takes Bun 1.5 for Vite: Bun now types `import.meta.env.DEV` as a boolean, so the file was ignored under `bun test` in favour of the `vite` callback.
