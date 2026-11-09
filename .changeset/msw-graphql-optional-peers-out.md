---
"@softistx/msw-graphql": minor
---

The optional peers `@graphql-tools/schema` and `@graphql-tools/mock` are no longer declared in `peerDependencies`: GitHub Packages drops `peerDependenciesMeta`, so every consumer installed both. If you import `/schema` (`buildMockSchema`), add them to your own `devDependencies`:

- `/schema`: `@graphql-tools/schema` (`^10.0.0 || ^11.0.0`) and `@graphql-tools/mock` (`^9.1.0 || ^10.0.0`)

Importing `/schema` without one now fails with `@softistx/msw-graphql/schema needs <package> (<range>), an optional peer that is not installed`, and the install command. The required peers are unchanged: `msw`, `graphql` and `typescript`.
