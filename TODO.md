# TODO

**Status:** MVP built and checked. Ready to deploy, see `docs/DEPLOY.md`.
**Resume here:** pick the next item below.

- [x] MVP: ordering page, login, dashboard, products, clients, seed
- [x] Production setup for the VPS: Docker, migrations, supplier command, backups
- [ ] First deploy. Needs a domain
- [ ] Settings page, so the supplier can change the cutoff time and the password
- [ ] New link for a client whose link leaked (today: deactivate the client)
- [x] Generated Drizzle migrations before the first real data
- [ ] From 2027-01-08: update `minimatch` to 11.0.25 or later (GHSA-p9q2-3w37-w9wr, moderate). Only ESLint uses it, and the fix is too new to install before that date
