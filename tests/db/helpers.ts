import { sql } from "drizzle-orm";
import { getDb, type Database } from "@/db";
import { clients, products, suppliers, type Client, type Product, type Supplier } from "@/db/schema";
import { createMagicToken } from "@/server/clients";

export async function emptyDatabase(): Promise<Database> {
  const db = getDb();
  await db.execute(sql`truncate suppliers, products, clients, orders, order_items`);
  return db;
}

export interface Shop {
  supplier: Supplier;
  client: Client;
  beef: Product;
  mince: Product;
}

/** A supplier with one client and two products. */
export async function createShop(db: Database, name: string): Promise<Shop> {
  const [supplier] = await db
    .insert(suppliers)
    .values({ name, email: `${name}@example.com`, passwordHash: "unused" })
    .returning();
  const supplierId = supplier!.id;
  const [client] = await db
    .insert(clients)
    .values({ supplierId, name: `${name} client`, magicToken: createMagicToken() })
    .returning();
  const [beef, mince] = await db
    .insert(products)
    .values([
      { supplierId, name: "Beef", unitLabel: "τεμ.", sortOrder: 1 },
      { supplierId, name: "Mince", unitLabel: "κιλό", sortOrder: 2 },
    ])
    .returning();
  return { supplier: supplier!, client: client!, beef: beef!, mince: mince! };
}
