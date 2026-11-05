---
'@softistx/msw-graphql': minor
'@softistx/playwright': minor
---

The packages moved from `@nxgt/msw-graphql` and `@nxgt/playwright` (npm) to `@softistx/msw-graphql` and `@softistx/playwright` on GitHub Packages, private. Nothing in the API changed: replace the `@nxgt/` names with `@softistx/` in your imports and `package.json`, and add the `@softistx` scope to `bunfig.toml` with a token that has `read:packages`. The `@nxgt/` names get no new version.
