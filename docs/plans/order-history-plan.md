# Order history plan

Status: waiting for approval (2026-12-30)

Goal: a shop sees what it ordered before, from its own link. A supplier sees past delivery days, and everything one client ordered.

## What exists today

- Orders are never deleted, so the history is already in the database. No new tables, columns or migration.
- The supplier can open any past day with the date picker on `/admin`, but has to know which day. There is no list of days and no view per client.
- The shop sees only the current order. "Repeat last order" uses the latest earlier one without showing it.

## Pages

| Path | Who | What |
| --- | --- | --- |
| `/o/[token]/history` | Shop | Its orders, newest delivery first: date, products with quantities, notes, "cancelled" where it applies. Opened from a link on the ordering page, with a link back |
| `/admin/history` | Supplier | Delivery days with orders, newest first, with how many clients ordered. A tap opens the existing `/admin?date=…` with totals and packing list. Opened from a link next to the date picker |
| `/admin/clients/[id]` | Supplier | One client's orders, the same list the shop sees. Opened from a "history" button on the client's row |

The main menu stays at three items: a fourth does not fit on a 375px phone, and history belongs to the orders page.

## Tasks

1. **Queries** in `src/server/order-history.ts`: `getClientOrders` (one client) and `getDeliveryDays` (one supplier).
   - 30 rows per page plus one to know if there are more. "Older" is a link with `?before=YYYY-MM-DD`, so every page reads a fixed number of rows however long the history gets.
   - Two queries per page at most (orders, then all their items together). The existing indexes on `(client_id, delivery_date)` and `(supplier_id, delivery_date)` serve both.
   - The shop is found by its token, the supplier's client by id **and** supplier id.
   - Verify: database tests for order, paging, cancelled orders, inactive link, another supplier's client, invalid `before`.
2. **Shared list** `src/components/order-history.tsx`, used by the shop page and the client page. The order lines and notes come out of `delivery-list.tsx`, so the packing list and the history look the same.
3. **Pages** as in the table, each with loading and empty states. All texts in `src/i18n/el.ts`.
4. **Demo data:** the seed adds orders for the last 14 days, so the history is not empty online. It still only adds.
5. **Gate:** lint, types, tests, build, then the real flows in a browser at 375px and desktop.

## Good to know

- **Names are today's names.** An order points to the product, so renaming a product renames it in old orders too. Quantities never change.
- **Only the final version of an order is kept.** Sending again replaces it, so the history does not show what it was before the change.
- **Whoever has a shop's link also sees its history.** Same rule as today for the current order. Prices are not shown to shops.

## Optional

"Order again" on each past order: opens the ordering page with those quantities filled in, products still sold only. Useful when Friday's order differs from Monday's.
