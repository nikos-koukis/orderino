# Orderino

Wholesale ordering for small food suppliers. Shops order from a private link on their phone, without an account. The supplier sees what to produce and what to pack for each delivery day.

## Set up

Needs Node 24 and Docker (or any PostgreSQL 17).

```sh
npm ci
cp .env.example .env
openssl rand -base64 32        # paste the result as SESSION_SECRET in .env
docker compose up -d --wait    # Postgres on port 5434
npm run db:push                # creates the tables
npm run db:seed                # demo data, prints the order links
npm run dev
```

Open http://localhost:3000 and log in with `maria@example.com` / `demo1234`. The seed prints one order link per demo shop.

The seed never deletes or overwrites anything. Run it again on another day to add sample orders for the new "tomorrow".

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run check` | Lint, types, unit tests and production build |
| `npm test` | Unit tests, no database needed |
| `npm run test:db` | Tests against the real PostgreSQL in `TEST_DATABASE_URL`. Rebuilds that database from the migrations, so its name must end in `_test` |
| `npm run db:push` | Applies `src/db/schema.ts` to the development database |
| `npm run db:generate` | Writes a migration for the changes in `src/db/schema.ts`. Commit it with them |
| `npm run db:migrate` | Applies the migrations. For production, deploys run it |
| `npm run db:seed` | Adds the demo data, for development and the demo site only |
| `npm run supplier:create` | Asks for the details of a new supplier and creates the account |

## Pages

| Path | Who | What |
| --- | --- | --- |
| `/o/[token]` | Shop | Place, change or cancel the order for the next delivery |
| `/login` | Supplier | Email and password |
| `/admin` | Supplier | Production totals and per-client list for one delivery day, with copy and print |
| `/admin/products` | Supplier | Product catalogue |
| `/admin/clients` | Supplier | Clients and their order links |
| `/api/health` | Monitoring | 200 when the app and the database answer, otherwise 503 |

## How ordering works

- All times are Greek time (`Europe/Athens`), whatever the server's time zone.
- Before the supplier's cutoff an order is for tomorrow, after it for the day after. The server decides the date. If the cutoff passes while a page is open, the order is refused, the page moves to the new date and the typed quantities stay.
- One order per client and delivery day. Sending again replaces it. Emptying it cancels it, and the supplier sees "Ακύρωσε".
- "Repeat last order" uses the latest earlier order that has items, without products that are no longer active.
- Deactivating a product hides it from clients. Orders already sent keep it, until the client sends a change.
- Products and clients with orders cannot be deleted, only deactivated.
- An order with status `locked` cannot be changed by the client. Nothing in the app sets it yet.

## Where things are

| Path | Contents |
| --- | --- |
| `src/i18n/el.ts` | Every text the user sees |
| `src/lib` | Pure logic: dates, quantities, totals |
| `src/server` | Database reads and writes, login, sessions |
| `src/db` | Schema, connection, seed |
| `src/app` | Pages and server actions |
| `drizzle` | Database migrations |
| `deploy`, `Dockerfile` | Production setup |
| `tests/unit`, `tests/db` | Tests |

## Demo site

A public demo without real data, for example on Vercel with a Neon database:

- Set `DEMO_LOGIN=true` before the build. The login page then shows the demo login, already filled in.
- Run `npm run db:seed` with `DATABASE_URL` set to the demo database. Run it again to add sample orders for the new "tomorrow".
- Anyone who opens the site can log in and change everything, so keep real shops, phones and orders out of it.

Before real use, start with an empty database, leave `DEMO_LOGIN` out and create the account with `npm run supplier:create`.

## Going live

[docs/DEPLOY.md](docs/DEPLOY.md) has the steps for the VPS. Good to know, wherever it runs:

- It needs HTTPS. The session cookie is `Secure` in production, and copying to the clipboard needs HTTPS too.
- Run one app process only. The login attempt limit is kept in memory, so with more it has to move to a shared store.
- The cutoff time and the password of a supplier can only be changed directly in the database for now.
