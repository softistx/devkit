---
"@softistx/playwright": minor
---

The optional peers are no longer declared in `peerDependencies`: GitHub Packages drops `peerDependenciesMeta`, so every consumer installed all of them (vitest, Storybook, msw…). Add the ones your subpaths use to your own `devDependencies`:

- `/a11y`, `/screens` (and the root's `checkScreen` when it scans): `@axe-core/playwright` (`>=4.10.0 <5`)
- `/msw`: `msw` (`^2.12.10 || ^3.0.0`) and `@msw/playwright` (`>=0.6.7 <0.8`)
- `/storybook`: `vitest` (`^4.0.0`), `@vitest/browser-playwright` (`^4.0.0`) and `@storybook/addon-vitest` (`>=10.3.0 <11`), with `storybook` and `playwright` beside them

A subpath whose package is missing now fails with `@softistx/playwright/<subpath> needs <package> (<range>), an optional peer that is not installed`, and the install command. `@playwright/test` (`^1.61.0`) is now a required peer, beside `typescript`.
