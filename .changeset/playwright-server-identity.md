---
'@nxgt/playwright': minor
---

`defineAppConfig` takes an `identity` option (`{ path?, header?, body? }`): once the web server is up, started or reused, a global setup checks that it answers with the marker and stops the run with a message naming the mismatch when it does not, so a dev server of another application on the same port is no longer reused silently. `expectServerIdentity` is exported. No check by default. Fixes #151.
