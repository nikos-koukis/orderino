# TODO

**Status:** MVP built and checked. Demo at https://orderino.vercel.app. The VPS setup is ready, see `docs/DEPLOY.md`.
**Resume here:** pick the next item below.

- [x] MVP: ordering page, login, dashboard, products, clients, seed
- [x] Production setup for the VPS: Docker, migrations, supplier command, backups
- [x] Demo site: login filled in on the login page with `DEMO_LOGIN=true`
- [ ] First VPS deploy, when real shops use it. Needs a domain
- [ ] Settings page, so the supplier can change the cutoff time and the password
- [ ] New link for a client whose link leaked (today: deactivate the client)
- [x] Generated Drizzle migrations before the first real data
- [ ] From 2027-01-08: update `minimatch` to 11.0.25 or later (GHSA-p9q2-3w37-w9wr, moderate). Only ESLint uses it, and the fix is too new to install before that date
