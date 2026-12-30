import { existsSync } from "node:fs";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { addDays, getTomorrow } from "@/lib/delivery-date";
import { DEMO_LOGIN } from "@/lib/demo-login";
import { createMagicToken } from "@/server/clients";
import { PASSWORD_HASH_ROUNDS } from "@/server/password";
import { closeDb, getDb, type Database } from ".";
import { clients, orderItems, orders, products, suppliers } from "./schema";

const DEMO_SUPPLIER = { name: "Μπιφτέκια Μαρία", email: DEMO_LOGIN.email, cutoffTime: "23:00" };

const DEMO_PRODUCTS = [
  { name: "Μπιφτέκι Μοσχαρίσιο 150γρ", unitLabel: "τεμ.", defaultPrice: 1.2, sortOrder: 1 },
  { name: "Μπιφτέκι Κοτόπουλο", unitLabel: "τεμ.", defaultPrice: 1, sortOrder: 2 },
  { name: "Μπιφτέκι Smash 100γρ", unitLabel: "τεμ.", defaultPrice: 0.85, sortOrder: 3 },
  { name: "Κιμάς Ειδικός", unitLabel: "κιλό", defaultPrice: 9.5, sortOrder: 4 },
];

interface DemoOrder {
  notes: string | null;
  /** Same order as DEMO_PRODUCTS. */
  quantities: number[];
}

interface DemoClient {
  name: string;
  phone: string;
  /** Null shows up on the dashboard as "has not ordered". */
  tomorrow: DemoOrder | null;
  /** An earlier order, so "repeat last order" has something to repeat. */
  earlier: DemoOrder;
}

const DEMO_CLIENTS: DemoClient[] = [
  {
    name: "Burger House",
    phone: "6900000001",
    tomorrow: { notes: "Παράδοση πριν τις 10:00", quantities: [40, 20, 60, 0] },
    earlier: { notes: null, quantities: [35, 20, 50, 0] },
  },
  {
    name: "Grill Corner",
    phone: "6900000002",
    tomorrow: { notes: null, quantities: [25, 30, 0, 5] },
    earlier: { notes: null, quantities: [25, 25, 0, 5] },
  },
  {
    name: "Το Στέκι",
    phone: "6900000003",
    tomorrow: { notes: "Από την πίσω πόρτα", quantities: [15, 0, 0, 2.5] },
    earlier: { notes: null, quantities: [15, 10, 0, 2.5] },
  },
  {
    name: "Street Food 24",
    phone: "6900000004",
    tomorrow: null,
    earlier: { notes: null, quantities: [0, 15, 80, 0] },
  },
];

/** Returns the demo supplier's id, creating the supplier, products and clients on the first run only. */
async function ensureDemoSupplier(db: Database): Promise<string> {
  const [existing] = await db
    .select({ id: suppliers.id })
    .from(suppliers)
    .where(eq(suppliers.email, DEMO_SUPPLIER.email));
  if (existing) return existing.id;

  const passwordHash = await bcrypt.hash(DEMO_LOGIN.password, PASSWORD_HASH_ROUNDS);
  return db.transaction(async (tx) => {
    const [supplier] = await tx
      .insert(suppliers)
      .values({ ...DEMO_SUPPLIER, passwordHash })
      .returning({ id: suppliers.id });
    if (!supplier) throw new Error("The demo supplier was not created");
    const supplierId = supplier.id;
    await tx.insert(products).values(DEMO_PRODUCTS.map((product) => ({ ...product, supplierId })));
    await tx
      .insert(clients)
      .values(DEMO_CLIENTS.map(({ name, phone }) => ({ name, phone, supplierId, magicToken: createMagicToken() })));
    return supplierId;
  });
}

/**
 * Adds the demo data. Never deletes or overwrites: run it again on another day and it only adds
 * the sample orders for the new "tomorrow".
 * @returns The demo clients with their magic tokens.
 */
export async function seed(db: Database, now: Date): Promise<{ name: string; magicToken: string }[]> {
  const supplierId = await ensureDemoSupplier(db);
  const [productRows, clientRows] = await Promise.all([
    db.select({ id: products.id, name: products.name }).from(products).where(eq(products.supplierId, supplierId)),
    db.select().from(clients).where(eq(clients.supplierId, supplierId)),
  ]);
  const productIds = new Map(productRows.map((product) => [product.name, product.id]));
  const clientsByName = new Map(clientRows.map((client) => [client.name, client]));
  const tomorrow = getTomorrow(now);

  await db.transaction(async (tx) => {
    for (const demo of DEMO_CLIENTS) {
      const clientId = clientsByName.get(demo.name)?.id;
      if (!clientId) continue; // Renamed or deleted since the first run

      const samples = [
        { deliveryDate: addDays(tomorrow, -1), order: demo.earlier },
        { deliveryDate: tomorrow, order: demo.tomorrow },
      ];
      for (const { deliveryDate, order } of samples) {
        if (!order) continue;
        const [created] = await tx
          .insert(orders)
          .values({ supplierId, clientId, deliveryDate, notes: order.notes, updatedAt: now })
          .onConflictDoNothing()
          .returning({ id: orders.id });
        if (!created) continue; // This client already has an order for that day

        const items = DEMO_PRODUCTS.flatMap((product, index) => {
          const productId = productIds.get(product.name);
          const quantity = order.quantities[index] ?? 0;
          return productId && quantity > 0 ? [{ orderId: created.id, productId, quantity }] : [];
        });
        if (items.length > 0) await tx.insert(orderItems).values(items);
      }
    }
  });

  return clientRows.map(({ name, magicToken }) => ({ name, magicToken }));
}

async function main(): Promise<void> {
  if (existsSync(".env")) process.loadEnvFile(".env");
  const demoClients = await seed(getDb(), new Date());
  console.log(`Demo data is ready. Log in at /login as ${DEMO_LOGIN.email} / ${DEMO_LOGIN.password}\n\nOrder links:`);
  for (const { name, magicToken } of demoClients) console.log(`  ${name}: http://localhost:3000/o/${magicToken}`);
}

if (process.argv[1]?.endsWith("seed.ts")) {
  main()
    .catch((error: unknown) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(closeDb);
}
