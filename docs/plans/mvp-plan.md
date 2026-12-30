# Orderino MVP plan

Status: done (approved and built 2026-12-29)

Goal: shops order from a magic link in under 10 seconds on a phone. Suppliers open one page and see what to produce and what to pack.

## Stack

| Piece | Choice |
| --- | --- |
| Runtime | Node 24 LTS (`.nvmrc`). Node 20 is end of life and Vitest 5 does not run on it |
| App | Next.js 16 App Router, React 19, TypeScript strict |
| UI | Tailwind CSS 4, shadcn/ui |
| Data | PostgreSQL 17, Drizzle ORM, `pg` |
| Validation | Zod in every server action |

Packages the brief does not name: `bcryptjs` (password hashes, no install scripts), `vitest` (tests), `tsx` (runs the seed script). Every version is at least 14 days old (cutoff 2026-12-15).

## Design brief

- **Direction:** the supplier's order pad. White paper, blue ink, and a highlighter over the lines that count.
- **Signature:** a product row turns highlighter yellow the moment its quantity is above zero, so the order can be checked at a glance before sending. The same mark shows up in the supplier's totals.
- **Colour:** paper `#FFFFFF`, desk `#EEF1F8`, ink `#14204A`, pen blue `#2743C0`, highlighter `#FFE45C`, sent green `#0B6B43`, missing red `#B42A16`.
- **Type:** Sofia Sans for text, Sofia Sans Condensed for quantities (both have real Greek glyphs). Self-hosted at build time by `next/font`.
- **Layout:** full-width ruled rows instead of cards, left aligned, numbers right aligned. 56px stepper buttons. Send button fixed at the bottom.
- **Motion:** only the highlight filling in on a quantity change. Off under reduced motion.

## Tasks

1. **Scaffold** (no auto commit), `.env.example`, `docker-compose.yml` with Postgres on port 5434 (5433 is taken on this machine). Verify: build passes.
2. **Database** `src/db/schema.ts`, `src/db/seed.ts`. Five tables as in the brief, plus indexes for every query. The seed never deletes and can run again. Verify: push and seed twice on a temporary database.
3. **Dates** `src/lib/delivery-date.ts`: pure functions in Europe/Athens time, whatever the server's time zone. Verify: unit tests around the cutoff, midnight, month end and DST.
4. **Client page** `/o/[token]`. Verify: order, change, repeat, invalid link, inactive client, cutoff passing while the page is open.
5. **Login** `/login`, signed HttpOnly cookie, checked in `proxy.ts` and again in every admin page and action. Verify: wrong password, tampered and expired cookie, attempt limit.
6. **Dashboard** `/admin`: date picker, production totals, per client list, copy and print. Verify: totals match the seed, missing client is visible, print view.
7. **Products and clients** `/admin/products`, `/admin/clients`. Verify: a supplier cannot read or change another supplier's rows.
8. **Gate:** lint, typecheck, tests, build, then the real flows in a browser at 390px and desktop.

## Behaviour the brief leaves open

- **Cutoff passes while the page is open:** the order is refused with a message and the page moves to the new date. It is never saved silently for another day.
- **Emptying a sent order:** counts as a cancellation and the supplier sees it as such, not as "has not ordered".
- **Repeat last order:** uses the latest order before the current delivery date, active products only. Hidden when there is none.
- **Quantities** accept decimals (2,5 κιλά). The buttons step by 1.
- **Delete** works only for products and clients without orders. The rest are deactivated, so history survives.
- **`locked`:** a locked order is refused by the server. Orders also close by time at the cutoff. There is no manual lock button, since the brief has none.

## Not in the MVP

Settings page (cutoff is set in the database), supplier sign-up, password reset, new link for an existing client, prices shown to clients.
