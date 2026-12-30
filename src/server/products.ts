import { and, asc, eq, notExists } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db";
import { orderItems, products, type Product } from "@/db/schema";

const MAX_PRICE = 99_999.99;
const MAX_SORT_ORDER = 9_999;

export const productSchema = z.object({
  name: z.string().trim().min(1).max(100),
  unitLabel: z.string().trim().min(1).max(20),
  defaultPrice: z.number().min(0).max(MAX_PRICE).nullable(),
  sortOrder: z.number().int().min(0).max(MAX_SORT_ORDER),
});
export type ProductInput = z.infer<typeof productSchema>;

export function listProducts(db: Database, supplierId: string): Promise<Product[]> {
  return db
    .select()
    .from(products)
    .where(eq(products.supplierId, supplierId))
    .orderBy(asc(products.sortOrder), asc(products.name));
}

export async function createProduct(db: Database, supplierId: string, input: ProductInput): Promise<void> {
  await db.insert(products).values({ ...input, supplierId });
}

/** Every write is limited to the supplier's own rows. Returns false when the product is not theirs. */
export async function updateProduct(
  db: Database,
  supplierId: string,
  productId: string,
  changes: Partial<ProductInput & Pick<Product, "active">>,
): Promise<boolean> {
  const updated = await db
    .update(products)
    .set(changes)
    .where(and(eq(products.id, productId), eq(products.supplierId, supplierId)))
    .returning({ id: products.id });
  return updated.length > 0;
}

/** Deletes a product nobody has ordered. Returns false when it has orders (or is not the supplier's). */
export async function deleteProduct(db: Database, supplierId: string, productId: string): Promise<boolean> {
  const deleted = await db
    .delete(products)
    .where(
      and(
        eq(products.id, productId),
        eq(products.supplierId, supplierId),
        notExists(db.select().from(orderItems).where(eq(orderItems.productId, products.id))),
      ),
    )
    .returning({ id: products.id });
  return deleted.length > 0;
}
