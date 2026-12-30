---
packages: [app, deploy]
type: feat
---

# Production setup for the VPS

The app can be deployed with one command, next to the sportinghouse site. It comes with database migrations, a command that creates the real supplier account, a nightly backup with a restore command, and a health address for monitoring. Steps in `docs/DEPLOY.md`.

## Changes to existing behaviour

- Development stays as it was: `db:push` and `db:seed`.
- A change to `src/db/schema.ts` now needs `npm run db:generate` in the same commit, otherwise production does not get it.
- `npm run test:db` rebuilds the test database from the migrations instead of only emptying its tables.
- `next build` also writes `.next/standalone`. It includes a copy of the local `.env`, so never share that folder. The Docker build leaves `.env` out.
