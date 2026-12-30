# Deploying to the VPS

The app runs next to the sportinghouse site, on the same server. It has its own database and its own memory limits. The two only share Caddy, which owns ports 80 and 443 and gets the HTTPS certificates.

```
internet ──► Caddy (sportinghouse) ──┬─► sportinghouse
                                     └─► orderino ──► db (PostgreSQL)
```

| On the server | What |
| --- | --- |
| `/opt/orderino` | Git checkout of `main`. Every deploy replaces it, so never edit files there |
| `/etc/orderino/orderino.env` | Settings and secrets (root, mode 600) |
| `/var/backups/orderino` | Database backups |
| Docker volume `orderino-prod_db-data` | The database. Deploys do not touch it |

Below, `<server>` is the server's address and `orders.example.gr` stands for the real domain.

## First time

### 1. Domain

Add an `A` record for the domain that points to the server. Choose the final name now: the clients' order links contain it, so changing it later breaks every link already sent.

### 2. Code and settings

On the server, as root:

```bash
git clone https://github.com/nikos-koukis/orderino.git /opt/orderino
install -d -m 700 /etc/orderino
install -m 600 /opt/orderino/deploy/env.example /etc/orderino/orderino.env
ln -s /etc/orderino/orderino.env /opt/orderino/deploy/.env
sed -i "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(openssl rand -hex 32)|; s|^SESSION_SECRET=.*|SESSION_SECRET=$(openssl rand -hex 32)|" /etc/orderino/orderino.env
```

Run the `sed` line only once. The database keeps the first password it was given.

If the GitHub repository becomes private, the server needs its own read-only deploy key. GitHub does not accept the sportinghouse key for a second repository.

### 3. First deploy

```bash
install -m 755 /opt/orderino/deploy/bin/orderino-deploy /usr/local/bin/orderino-deploy
orderino-deploy
```

It builds the images, creates the tables, starts the app and installs the nightly backup.

### 4. Supplier account

There is no sign-up. This asks for the name, email, cutoff time and password:

```bash
cd /opt/orderino/deploy
docker compose run --rm tools npm run supplier:create
```

Do not run `db:seed` or set `DEMO_LOGIN` here. The demo password is public.

### 5. Open it to the internet

In the **sportinghouse** repository, add the block from [`deploy/Caddyfile`](../deploy/Caddyfile) at the end of `deploy/Caddyfile`, with the real domain. Commit, push, and wait for its deploy to finish.

Then, on the server:

```bash
cd /opt/sportinghouse/deploy
docker compose run --rm --no-deps caddy caddy validate --adapter caddyfile --config /etc/caddy/Caddyfile
```

Only if it ends with `Valid configuration`:

```bash
docker compose up -d --no-deps --force-recreate caddy
```

This takes sportinghouse offline for a few seconds. The restart is needed because Git replaces the file, and a running container keeps reading the old one.

### 6. Check

- `https://orders.example.gr/api/health` answers `{"status":"ok"}`.
- Log in, add a product and a client, copy the client's link and open it on a phone.
- Add the health address to the uptime monitor. It is `ok` only when both the app and the database answer.

## New version

Push to `main`, then on the server:

```bash
orderino-deploy
```

It builds first, backs up the database, applies the migrations and then restarts the app. If the build or a migration fails, the running version stays up.

A change to `src/db/schema.ts` needs a migration in the same commit: `npm run db:generate`, then read the SQL file it adds to `drizzle/`. The old version keeps running while migrations are applied, so add new columns first and drop old ones in a later deploy.

## Going back

```bash
cd /opt/orderino && git log --oneline -10
orderino-deploy <commit>
```

Migrations are not undone. If the bad version changed the database, also restore the `predeploy` backup from just before that version, not the newest one: this deploy made its own. Orders sent since that backup are lost.

## Backups

| Kind | When | Kept |
| --- | --- | --- |
| `scheduled` | Every night at 03:45 | 14 |
| `predeploy` | Before every deploy | 5 |
| `manual` | `orderino-backup manual`, and before every restore | 10 |

```bash
orderino-restore                                      # lists the backups
orderino-restore scheduled-20270115-034500.sql.gz     # asks before it replaces anything
```

They are on the same server as the database, so a lost server loses both. Copy one off the server regularly, or install `rclone` and set `BACKUP_REMOTE` in `/etc/orderino/orderino.env`. The backups hold the clients' phone numbers and order links, so keep them private.

## When something is wrong

```bash
cd /opt/orderino/deploy
docker compose ps
docker compose logs --tail 100 orderino      # or db
tail /var/log/orderino-backup.log
```

| Symptom | Look at |
| --- | --- |
| 502 from the domain | `docker compose ps`: `orderino` must be `healthy` |
| Certificate error | `docker compose logs caddy` in `/opt/sportinghouse/deploy`. The domain must point to the server |
| Migration failed | `docker compose logs --tail 20 db` has the reason |
| Build fails or hangs | `df -h` and `docker system df`. `docker builder prune` frees old build files of every project on the server |
