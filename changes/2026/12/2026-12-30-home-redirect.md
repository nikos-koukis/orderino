---
packages: [app]
type: fix
---

# Home page redirect without a dev error

Opening `/` still goes to `/admin`, but the redirect now lives in `next.config.ts` instead of a page. Next.js logged a "Could not validate `instant`" error for that page on every visit during development.

## Changes to existing behaviour

None. `/` answers with the same temporary redirect (307) as before.
