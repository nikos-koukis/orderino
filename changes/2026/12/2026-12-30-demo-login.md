---
packages: [app]
type: feat
---

# Demo login on the login page

With `DEMO_LOGIN=true` during the build, `/login` shows the demo supplier's email and password and fills them in, so a visitor only presses the button. For a public demo without real data.

The login comes from `src/lib/demo-login.ts`, which the seed uses too.

## Changes to existing behaviour

None without `DEMO_LOGIN=true`: the login page stays as it was, and the login is not in its HTML.
