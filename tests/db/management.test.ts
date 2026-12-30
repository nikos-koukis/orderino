import { eq, gte } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb, type Database } from "@/db";
import { clients, orderItems, orders, products, suppliers } from "@/db/schema";
import { seed } from "@/db/seed";
import { clientSchema, deleteClient, listClients, updateClient } from "@/server/clients";
import { getClientHistory, getDeliveryDays } from "@/server/order-history";
import { getDeliveries, saveOrder } from "@/server/orders";
import { deleteProduct, listProducts, productSchema, updateProduct } from "@/server/products";
import { createShop, emptyDatabase, type Shop } from "./helpers";

const NOW = new Date("2026-12-29T20:00:00Z");
let db: Database;
let shop: Shop;
let other: Shop;

beforeEach(async () => {
  db = await emptyDatabase();
  shop = await createShop(db, "maria");
  other = await createShop(db, "other");
});
afterAll(closeDb);

describe("supplier isolation", () => {
  it("does not let a supplier change or delete another supplier's rows", async () => {
    const me = shop.supplier.id;
    expect(await updateProduct(db, me, other.beef.id, { name: "hacked" })).toBe(false);
    expect(await deleteProduct(db, me, other.beef.id)).toBe(false);
    expect(await updateClient(db, me, other.client.id, { active: false })).toBe(false);
    expect(await deleteClient(db, me, other.client.id)).toBe(false);

    expect(await listProducts(db, other.supplier.id)).toEqual([other.beef, other.mince]);
    expect(await listClients(db, other.supplier.id)).toEqual([other.client]);
  });
});

describe("listClients", () => {
  it("sorts by the Greek alphabet, ignoring accents and case", async () => {
    const names = ["Ωμέγα", "άλφα", "Βήτα", "Άννα"];
    await db.insert(clients).values(
      names.map((name) => ({ supplierId: shop.supplier.id, name, magicToken: `token-${name}` })),
    );
    const sorted = (await listClients(db, shop.supplier.id)).map((client) => client.name);
    expect(sorted.filter((name) => names.includes(name))).toEqual(["άλφα", "Άννα", "Βήτα", "Ωμέγα"]);
  });
});

describe("deleting", () => {
  it("deletes unused rows and keeps the ones with orders", async () => {
    const items = [{ productId: shop.beef.id, quantity: 1 }];
    await saveOrder(db, { token: shop.client.magicToken, deliveryDate: "2026-12-30", notes: "", items }, NOW);

    expect(await deleteProduct(db, shop.supplier.id, shop.beef.id)).toBe(false);
    expect(await deleteProduct(db, shop.supplier.id, shop.mince.id)).toBe(true);
    expect(await deleteClient(db, shop.supplier.id, shop.client.id)).toBe(false);
    expect(await deleteClient(db, other.supplier.id, other.client.id)).toBe(true);
    expect(await db.select().from(orderItems)).toHaveLength(1);
  });
});

describe("input validation", () => {
  const product = { name: " Μπιφτέκι ", unitLabel: "τεμ.", defaultPrice: null, sortOrder: 1 };

  it("trims names and accepts a missing price", () =>
    expect(productSchema.parse(product)).toEqual({ ...product, name: "Μπιφτέκι" }));

  it.each([{ name: "  " }, { name: "α".repeat(101) }, { defaultPrice: Number.NaN }, { defaultPrice: -1 }, { sortOrder: 1.5 }])(
    "refuses product %j",
    (change) => expect(productSchema.safeParse({ ...product, ...change }).success).toBe(false),
  );

  it("stores an empty phone as null and refuses text", () => {
    expect(clientSchema.parse({ name: "Shop", phone: " " }).phone).toBeNull();
    expect(clientSchema.safeParse({ name: "Shop", phone: "javascript:alert(1)" }).success).toBe(false);
  });
});

describe("seed", () => {
  it("shows three orders and one missing client for tomorrow, and changes nothing on a second run", async () => {
    await emptyDatabase();
    const first = await seed(db, NOW);
    const second = await seed(db, NOW);
    expect(second).toEqual(first);
    expect(await db.select().from(suppliers)).toHaveLength(1);
    expect(await db.select().from(products)).toHaveLength(4);
    expect(await db.select().from(clients)).toHaveLength(4);
    expect(await db.select().from(orders).where(gte(orders.deliveryDate, "2026-12-29"))).toHaveLength(7);

    const [supplier] = await db.select().from(suppliers);
    const deliveries = await getDeliveries(db, supplier!.id, "2026-12-30");
    expect(deliveries.filter(({ state }) => state === "ordered")).toHaveLength(3);
    expect(deliveries.find(({ state }) => state === "missing")?.clientName).toBe("Street Food 24");
  });

  it("fills two weeks of history, and a later run adds the days in between without changing the old ones", async () => {
    await emptyDatabase();
    await seed(db, NOW);
    const [supplier] = await db.select().from(suppliers);
    const [client] = await db.select().from(clients).where(eq(clients.name, "Burger House"));
    const before = await getClientHistory(db, supplier!.id, client!.id, null);
    expect(before!.rows.length).toBeGreaterThan(8);
    expect(before!.rows.at(-1)!.deliveryDate >= "2026-12-15").toBe(true);
    for (const { deliveryDate, updatedAt, lines } of before!.rows) {
      expect(updatedAt.getTime()).toBeLessThan(Date.parse(deliveryDate));
      for (const { quantity } of lines) expect(Number.isInteger(quantity)).toBe(true);
    }

    await seed(db, new Date(NOW.getTime() + 5 * 24 * 60 * 60 * 1000));
    const after = await getClientHistory(db, supplier!.id, client!.id, null);
    expect(after!.rows.slice(-before!.rows.length)).toEqual(before!.rows);
    expect(after!.rows[0]?.deliveryDate).toBe("2027-01-04");
    expect((await getDeliveryDays(db, supplier!.id, null)).rows).toHaveLength(21);
  });
});
