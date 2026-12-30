import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb, type Database } from "@/db";
import { clients, orderItems, orders } from "@/db/schema";
import { addDays } from "@/lib/delivery-date";
import { getClientHistory, getDeliveryDays, getShopHistory, HISTORY_PAGE_SIZE } from "@/server/order-history";
import { createShop, emptyDatabase, type Shop } from "./helpers";

const DAY = "2026-12-30";
const SENT_AT = new Date("2026-12-29T20:00:00Z");
const UNKNOWN_ID = "00000000-0000-4000-8000-000000000000";

let db: Database;
let shop: Shop;
let other: Shop;

beforeEach(async () => {
  db = await emptyDatabase();
  shop = await createShop(db, "maria");
  other = await createShop(db, "other");
});
afterAll(closeDb);

/** Written straight to the tables, because saveOrder only accepts the current delivery date. */
async function addOrder(
  owner: Shop,
  deliveryDate: string,
  quantities: [string, number][],
  clientId = owner.client.id,
): Promise<void> {
  const [order] = await db
    .insert(orders)
    .values({ supplierId: owner.supplier.id, clientId, deliveryDate, notes: `for ${deliveryDate}`, updatedAt: SENT_AT })
    .returning({ id: orders.id });
  if (quantities.length === 0) return;
  await db.insert(orderItems).values(quantities.map(([productId, quantity]) => ({ orderId: order!.id, productId, quantity })));
}

describe("getShopHistory", () => {
  it("lists only this shop's orders, newest delivery first, with cancelled ones", async () => {
    await addOrder(shop, "2026-12-28", [[shop.mince.id, 2.5], [shop.beef.id, 40]]);
    await addOrder(shop, DAY, [[shop.beef.id, 10]]);
    await addOrder(shop, "2026-12-29", []);
    await addOrder(other, DAY, [[other.beef.id, 99]]);

    const history = await getShopHistory(db, shop.client.magicToken, null);
    expect(history).toMatchObject({ supplierName: "maria", nextBefore: null });
    expect(history?.rows.map(({ deliveryDate, lines }) => [deliveryDate, lines.map((line) => line.quantity)])).toEqual([
      [DAY, [10]],
      ["2026-12-29", []],
      ["2026-12-28", [40, 2.5]],
    ]);
    expect(history?.rows[2]).toMatchObject({ notes: "for 2026-12-28", updatedAt: SENT_AT });
    expect(history?.rows[2]?.lines[0]).toMatchObject({ productName: "Beef", unitLabel: "τεμ." });
  });

  it("is empty before the first order", async () => {
    expect(await getShopHistory(db, shop.client.magicToken, null)).toMatchObject({ rows: [], nextBefore: null });
  });

  it("returns null for unknown, empty, oversized and inactive links", async () => {
    for (const token of ["nope", "", "x".repeat(500)]) expect(await getShopHistory(db, token, null)).toBeNull();
    await db.update(clients).set({ active: false }).where(eq(clients.id, shop.client.id));
    expect(await getShopHistory(db, shop.client.magicToken, null)).toBeNull();
  });

  it("pages through everything once, without a gap or an empty last page", async () => {
    const dates = Array.from({ length: HISTORY_PAGE_SIZE * 2 }, (_, index) => addDays(DAY, -index));
    for (const date of dates) await addOrder(shop, date, [[shop.beef.id, 1]]);

    const first = await getShopHistory(db, shop.client.magicToken, null);
    const second = await getShopHistory(db, shop.client.magicToken, first!.nextBefore);
    expect(first?.rows).toHaveLength(HISTORY_PAGE_SIZE);
    expect([...first!.rows, ...second!.rows].map((order) => order.deliveryDate)).toEqual(dates);
    expect(second?.nextBefore).toBeNull();
    expect(await getShopHistory(db, shop.client.magicToken, dates.at(-1)!)).toMatchObject({ rows: [], nextBefore: null });
  });
});

describe("getClientHistory", () => {
  it("shows the supplier one client's orders, also after the client was deactivated", async () => {
    await addOrder(shop, DAY, [[shop.beef.id, 10]]);
    await db.update(clients).set({ active: false }).where(eq(clients.id, shop.client.id));
    expect(await getClientHistory(db, shop.supplier.id, shop.client.id, null)).toMatchObject({
      clientName: "maria client",
      rows: [{ deliveryDate: DAY, lines: [{ quantity: 10 }] }],
    });
  });

  it("returns null for another supplier's client and for ids that do not exist", async () => {
    await addOrder(other, DAY, [[other.beef.id, 10]]);
    for (const id of [other.client.id, UNKNOWN_ID, "not-a-uuid", ""]) {
      expect(await getClientHistory(db, shop.supplier.id, id, null)).toBeNull();
    }
  });
});

describe("getDeliveryDays", () => {
  it("counts the clients per day, without cancelled orders and other suppliers", async () => {
    const [second] = await db
      .insert(clients)
      .values({ supplierId: shop.supplier.id, name: "second", magicToken: "second" })
      .returning();
    await addOrder(shop, DAY, [[shop.beef.id, 1], [shop.mince.id, 1]]);
    await addOrder(shop, DAY, [[shop.beef.id, 1]], second!.id);
    await addOrder(shop, "2026-12-28", [[shop.beef.id, 1]]);
    await addOrder(shop, "2026-12-28", [], second!.id);
    await addOrder(shop, "2026-12-27", []);
    await addOrder(other, "2026-12-26", [[other.beef.id, 1]]);

    expect(await getDeliveryDays(db, shop.supplier.id, null)).toEqual({
      rows: [
        { deliveryDate: DAY, clientCount: 2 },
        { deliveryDate: "2026-12-28", clientCount: 1 },
      ],
      nextBefore: null,
    });
    expect((await getDeliveryDays(db, shop.supplier.id, DAY)).rows).toEqual([{ deliveryDate: "2026-12-28", clientCount: 1 }]);
  });

  it("stops at a full page and says where the next one starts", async () => {
    for (let index = 0; index <= HISTORY_PAGE_SIZE; index += 1) await addOrder(shop, addDays(DAY, -index), [[shop.beef.id, 1]]);
    const first = await getDeliveryDays(db, shop.supplier.id, null);
    expect(first.rows).toHaveLength(HISTORY_PAGE_SIZE);
    const last = addDays(DAY, -HISTORY_PAGE_SIZE);
    expect(await getDeliveryDays(db, shop.supplier.id, first.nextBefore)).toEqual({
      rows: [{ deliveryDate: last, clientCount: 1 }],
      nextBefore: null,
    });
  });
});
