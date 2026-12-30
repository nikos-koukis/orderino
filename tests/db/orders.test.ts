import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb, type Database } from "@/db";
import { clients, orderItems, orders, products } from "@/db/schema";
import { getDeliveries, getOrderPage, saveOrder, saveOrderSchema, type SaveOrderInput } from "@/server/orders";
import { createShop, emptyDatabase, type Shop } from "./helpers";

const EVENING = new Date("2026-12-29T20:00:00Z"); // 22:00 in Athens, before the 23:00 cutoff
const NIGHT = new Date("2026-12-29T21:30:00Z"); // 23:30, after it
const TOMORROW = "2026-12-30";
const DAY_AFTER = "2026-12-31";

let db: Database;
let shop: Shop;
let other: Shop;

beforeEach(async () => {
  db = await emptyDatabase();
  shop = await createShop(db, "maria");
  other = await createShop(db, "other");
});
afterAll(closeDb);

function order(quantities: [string, number][], changes: Partial<SaveOrderInput> = {}): SaveOrderInput {
  const items = quantities.map(([productId, quantity]) => ({ productId, quantity }));
  return { token: shop.client.magicToken, deliveryDate: TOMORROW, notes: "", items, ...changes };
}

describe("saveOrder", () => {
  it("creates the order, then replaces it instead of adding a second one", async () => {
    expect(await saveOrder(db, order([[shop.beef.id, 40], [shop.mince.id, 2.5]], { notes: "πριν τις 10" }), EVENING)).toBe("saved");
    const later = new Date(EVENING.getTime() + 60_000);
    expect(await saveOrder(db, order([[shop.beef.id, 30]]), later)).toBe("saved");

    expect(await db.select().from(orders)).toMatchObject([
      { clientId: shop.client.id, supplierId: shop.supplier.id, deliveryDate: TOMORROW, notes: null, updatedAt: later },
    ]);
    expect(await db.select().from(orderItems)).toMatchObject([{ productId: shop.beef.id, quantity: 30 }]);
  });

  it("refuses the date on screen once the cutoff has passed, and writes nothing", async () => {
    expect(await saveOrder(db, order([[shop.beef.id, 1]]), NIGHT)).toBe("date-closed");
    expect(await db.select().from(orders)).toEqual([]);
    expect(await saveOrder(db, order([[shop.beef.id, 1]], { deliveryDate: DAY_AFTER }), NIGHT)).toBe("saved");
  });

  it("refuses a date the client picked by editing the request", async () => {
    expect(await saveOrder(db, order([[shop.beef.id, 1]], { deliveryDate: "2027-05-01" }), EVENING)).toBe("date-closed");
  });

  it("refuses unknown and inactive links", async () => {
    expect(await saveOrder(db, order([[shop.beef.id, 1]], { token: "nope" }), EVENING)).toBe("invalid-link");
    await db.update(clients).set({ active: false }).where(eq(clients.id, shop.client.id));
    expect(await saveOrder(db, order([[shop.beef.id, 1]]), EVENING)).toBe("invalid-link");
  });

  it("refuses another supplier's product and an inactive product", async () => {
    expect(await saveOrder(db, order([[other.beef.id, 1]]), EVENING)).toBe("products-changed");
    await db.update(products).set({ active: false }).where(eq(products.id, shop.beef.id));
    expect(await saveOrder(db, order([[shop.beef.id, 1]]), EVENING)).toBe("products-changed");
    expect(await db.select().from(orders)).toEqual([]);
  });

  it("refuses to change a locked order", async () => {
    await saveOrder(db, order([[shop.beef.id, 5]]), EVENING);
    await db.update(orders).set({ status: "locked" });
    expect(await saveOrder(db, order([[shop.beef.id, 9]]), EVENING)).toBe("locked");
    expect(await db.select().from(orderItems)).toMatchObject([{ quantity: 5 }]);
  });

  it("refuses an empty first order but lets the client empty a sent one", async () => {
    expect(await saveOrder(db, order([]), EVENING)).toBe("empty");
    await saveOrder(db, order([[shop.beef.id, 5]]), EVENING);
    expect(await saveOrder(db, order([]), EVENING)).toBe("saved");
    const [delivery] = await getDeliveries(db, shop.supplier.id, TOMORROW);
    expect(delivery).toMatchObject({ state: "cancelled", lines: [] });
  });

  it("keeps one complete order when two phones send the first one together", async () => {
    const results = await Promise.all([
      saveOrder(db, order([[shop.beef.id, 1], [shop.mince.id, 1]]), EVENING),
      saveOrder(db, order([[shop.beef.id, 2], [shop.mince.id, 2]]), EVENING),
    ]);
    expect(results).toEqual(["saved", "saved"]);
    expect(await db.select().from(orders)).toHaveLength(1);
    const quantities = (await db.select().from(orderItems)).map((item) => item.quantity);
    expect([[1, 1], [2, 2]]).toContainEqual(quantities);
  });
});

describe("saveOrderSchema", () => {
  const valid = () => order([[shop.beef.id, 2.5]]);

  it("accepts a normal order", () => expect(saveOrderSchema.safeParse(valid()).success).toBe(true));

  it.each([0, -1, 10_000, 1.234, Number.NaN, Number.POSITIVE_INFINITY])("refuses quantity %d", (quantity) =>
    expect(saveOrderSchema.safeParse(order([[shop.beef.id, quantity]])).success).toBe(false),
  );

  it("refuses the same product twice, long notes and bad dates", () => {
    expect(saveOrderSchema.safeParse(order([[shop.beef.id, 1], [shop.beef.id, 2]])).success).toBe(false);
    expect(saveOrderSchema.safeParse({ ...valid(), notes: "α".repeat(501) }).success).toBe(false);
    expect(saveOrderSchema.safeParse({ ...valid(), deliveryDate: "2026-02-30" }).success).toBe(false);
  });
});

describe("getOrderPage", () => {
  it("returns null for unknown, empty, oversized and inactive links", async () => {
    for (const token of ["nope", "", "x".repeat(500)]) expect(await getOrderPage(db, token, EVENING)).toBeNull();
    await db.update(clients).set({ active: false }).where(eq(clients.id, shop.client.id));
    expect(await getOrderPage(db, shop.client.magicToken, EVENING)).toBeNull();
  });

  it("moves to the day after tomorrow at the cutoff, where the sent order becomes the one to repeat", async () => {
    await saveOrder(db, order([[shop.beef.id, 40]], { notes: "ράμπα" }), EVENING);

    const before = await getOrderPage(db, shop.client.magicToken, EVENING);
    expect(before).toMatchObject({
      deliveryDate: TOMORROW,
      currentOrder: { items: [{ productId: shop.beef.id, quantity: 40 }], notes: "ράμπα", updatedAt: EVENING },
      previousItems: [],
    });

    const after = await getOrderPage(db, shop.client.magicToken, NIGHT);
    expect(after).toMatchObject({
      deliveryDate: DAY_AFTER,
      currentOrder: null,
      previousItems: [{ productId: shop.beef.id, quantity: 40 }],
    });
  });

  it("repeats the latest order that has items, without products that are no longer sold", async () => {
    const at = (day: string) => new Date(`2026-12-${day}T10:00:00Z`);
    await saveOrder(db, order([[shop.beef.id, 1]], { deliveryDate: "2026-12-26" }), at("25"));
    await saveOrder(db, order([[shop.beef.id, 7], [shop.mince.id, 3]], { deliveryDate: "2026-12-27" }), at("26"));
    await saveOrder(db, order([[shop.beef.id, 9]], { deliveryDate: "2026-12-28" }), at("27"));
    await saveOrder(db, order([], { deliveryDate: "2026-12-28" }), at("27")); // cancelled
    await db.update(products).set({ active: false }).where(eq(products.id, shop.mince.id));

    const page = await getOrderPage(db, shop.client.magicToken, EVENING);
    expect(page?.previousItems).toEqual([{ productId: shop.beef.id, quantity: 7 }]);
    expect(page?.products.map((product) => product.name)).toEqual(["Beef"]);
  });
});

describe("getDeliveries", () => {
  it("shows only this supplier's clients, with the ones who have not ordered", async () => {
    await db.insert(clients).values([
      { supplierId: shop.supplier.id, name: "a silent client", magicToken: "silent" },
      { supplierId: shop.supplier.id, name: "z inactive client", magicToken: "inactive", active: false },
    ]);
    await saveOrder(db, order([[shop.mince.id, 2.5], [shop.beef.id, 40]]), EVENING);

    const deliveries = await getDeliveries(db, shop.supplier.id, TOMORROW);
    expect(deliveries.map(({ clientName, state }) => [clientName, state])).toEqual([
      ["a silent client", "missing"],
      ["maria client", "ordered"],
    ]);
    expect(deliveries[1]?.lines.map((line) => [line.productName, line.quantity])).toEqual([["Beef", 40], ["Mince", 2.5]]);
  });

  it("still shows the order of a client who was deactivated afterwards", async () => {
    await saveOrder(db, order([[shop.beef.id, 4]]), EVENING);
    await db.update(clients).set({ active: false }).where(eq(clients.id, shop.client.id));
    expect(await getDeliveries(db, shop.supplier.id, TOMORROW)).toMatchObject([{ state: "ordered" }]);
    expect(await getDeliveries(db, shop.supplier.id, DAY_AFTER)).toEqual([]);
  });
});
