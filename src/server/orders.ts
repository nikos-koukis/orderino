import { and, asc, desc, eq, inArray, lt, or, type SQL } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db";
import { clients, orderItems, orders, OrderStatus, products, suppliers } from "@/db/schema";
import { getDeliveryDate, isIsoDate } from "@/lib/delivery-date";
import { MAX_NOTES_LENGTH, type OrderQuantity } from "@/lib/order-draft";
import { DeliveryState, type ClientDelivery, type DeliveryLine } from "@/lib/order-summary";
import { MAX_QUANTITY } from "@/lib/quantity";
import { compareNames } from "@/lib/sort";

const MAX_TOKEN_LENGTH = 64;
const MAX_ORDER_LINES = 500;

export interface OrderPage {
  clientName: string;
  supplierName: string;
  cutoffTime: string;
  deliveryDate: string;
  products: { id: string; name: string; unitLabel: string }[];
  /** The order already sent for this delivery date. */
  currentOrder: { items: OrderQuantity[]; notes: string; updatedAt: Date } | null;
  /** Items of the latest earlier order that are still sold. Empty when there is nothing to repeat. */
  previousItems: OrderQuantity[];
}

export const saveOrderSchema = z.object({
  token: z.string().min(1).max(MAX_TOKEN_LENGTH),
  /** The date the client saw on screen. */
  deliveryDate: z.string().refine(isIsoDate),
  notes: z.string().trim().max(MAX_NOTES_LENGTH),
  items: z
    .array(
      z.object({
        productId: z.uuid(),
        quantity: z
          .number()
          .positive()
          .max(MAX_QUANTITY)
          .refine((value) => Math.round(value * 100) / 100 === value),
      }),
    )
    .max(MAX_ORDER_LINES)
    .refine((items) => new Set(items.map((item) => item.productId)).size === items.length),
});
export type SaveOrderInput = z.infer<typeof saveOrderSchema>;

export const SaveOrderResult = {
  Saved: "saved",
  InvalidLink: "invalid-link",
  /** The cutoff passed after the page was opened. */
  DateClosed: "date-closed",
  Locked: "locked",
  /** A product was removed or deactivated after the page was opened. */
  ProductsChanged: "products-changed",
  Empty: "empty",
} as const;
export type SaveOrderResult = (typeof SaveOrderResult)[keyof typeof SaveOrderResult];

/** The active client behind an order link, or null. */
export async function findClientByToken(db: Database, token: string) {
  if (!token || token.length > MAX_TOKEN_LENGTH) return null;
  const [client] = await db
    .select({
      id: clients.id,
      name: clients.name,
      supplierId: suppliers.id,
      supplierName: suppliers.name,
      cutoffTime: suppliers.cutoffTime,
    })
    .from(clients)
    .innerJoin(suppliers, eq(suppliers.id, clients.supplierId))
    .where(and(eq(clients.magicToken, token), eq(clients.active, true)));
  return client ?? null;
}

function toQuantities(items: readonly OrderQuantity[]): OrderQuantity[] {
  return items.map(({ productId, quantity }) => ({ productId, quantity }));
}

/** Everything the ordering page shows, or null when the link is unknown or the client is inactive. */
export async function getOrderPage(db: Database, token: string, now: Date): Promise<OrderPage | null> {
  const client = await findClientByToken(db, token);
  if (!client) return null;
  const deliveryDate = getDeliveryDate(now, client.cutoffTime);

  const [activeProducts, currentOrder, earlierOrders] = await Promise.all([
    db
      .select({ id: products.id, name: products.name, unitLabel: products.unitLabel })
      .from(products)
      .where(and(eq(products.supplierId, client.supplierId), eq(products.active, true)))
      .orderBy(asc(products.sortOrder), asc(products.name)),
    db.query.orders.findFirst({
      where: and(eq(orders.clientId, client.id), eq(orders.deliveryDate, deliveryDate)),
    }),
    db
      .select({ id: orders.id })
      .from(orders)
      // The join skips cancelled orders, which have no items
      .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
      .where(and(eq(orders.clientId, client.id), lt(orders.deliveryDate, deliveryDate)))
      .orderBy(desc(orders.deliveryDate))
      .limit(1),
  ]);

  const previousOrderId = earlierOrders[0]?.id;
  const orderIds = [currentOrder?.id, previousOrderId].filter((id) => id !== undefined);
  const items =
    orderIds.length > 0 ? await db.select().from(orderItems).where(inArray(orderItems.orderId, orderIds)) : [];
  const activeIds = new Set(activeProducts.map((product) => product.id));
  const itemsOf = (orderId: string | undefined) =>
    toQuantities(items.filter((item) => item.orderId === orderId && activeIds.has(item.productId)));

  return {
    clientName: client.name,
    supplierName: client.supplierName,
    cutoffTime: client.cutoffTime,
    deliveryDate,
    products: activeProducts,
    currentOrder: currentOrder
      ? { items: itemsOf(currentOrder.id), notes: currentOrder.notes ?? "", updatedAt: currentOrder.updatedAt }
      : null,
    previousItems: itemsOf(previousOrderId),
  };
}

/** Creates or replaces the client's order for the day. The server decides the day, never the browser. */
export async function saveOrder(db: Database, input: SaveOrderInput, now: Date): Promise<SaveOrderResult> {
  const client = await findClientByToken(db, input.token);
  if (!client) return SaveOrderResult.InvalidLink;

  const { deliveryDate, items } = input;
  if (deliveryDate !== getDeliveryDate(now, client.cutoffTime)) return SaveOrderResult.DateClosed;

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select({ status: orders.status })
      .from(orders)
      .where(and(eq(orders.clientId, client.id), eq(orders.deliveryDate, deliveryDate)))
      .for("update");
    if (existing?.status === OrderStatus.Locked) return SaveOrderResult.Locked;
    if (!existing && items.length === 0) return SaveOrderResult.Empty;

    if (items.length > 0) {
      const productIds = items.map((item) => item.productId);
      const sold = await tx
        .select({ id: products.id })
        .from(products)
        .where(
          and(
            eq(products.supplierId, client.supplierId),
            eq(products.active, true),
            inArray(products.id, productIds),
          ),
        );
      if (sold.length !== productIds.length) return SaveOrderResult.ProductsChanged;
    }

    const notes = input.notes || null;
    const [saved] = await tx
      .insert(orders)
      .values({ supplierId: client.supplierId, clientId: client.id, deliveryDate, notes, updatedAt: now })
      .onConflictDoUpdate({
        target: [orders.clientId, orders.deliveryDate],
        set: { notes, updatedAt: now },
        // Two phones can send the first order together, so the lock is checked here too
        setWhere: eq(orders.status, OrderStatus.Submitted),
      })
      .returning({ id: orders.id });
    if (!saved) return SaveOrderResult.Locked;

    await tx.delete(orderItems).where(eq(orderItems.orderId, saved.id));
    if (items.length > 0) {
      await tx.insert(orderItems).values(toQuantities(items).map((item) => ({ ...item, orderId: saved.id })));
    }
    return SaveOrderResult.Saved;
  });
}

/** The product lines of every order that matches, by order id. Cancelled orders have no lines, so no entry. */
export async function getLinesByOrder(db: Database, where: SQL | undefined): Promise<Map<string, DeliveryLine[]>> {
  const rows = await db
    .select({
      orderId: orderItems.orderId,
      productId: products.id,
      productName: products.name,
      unitLabel: products.unitLabel,
      sortOrder: products.sortOrder,
      quantity: orderItems.quantity,
    })
    .from(orders)
    .innerJoin(orderItems, eq(orderItems.orderId, orders.id))
    .innerJoin(products, eq(products.id, orderItems.productId))
    .where(where)
    .orderBy(asc(products.sortOrder), asc(products.name));

  const linesByOrder = new Map<string, DeliveryLine[]>();
  for (const { orderId, ...line } of rows) {
    const lines = linesByOrder.get(orderId);
    if (lines) lines.push(line);
    else linesByOrder.set(orderId, [line]);
  }
  return linesByOrder;
}

/** One entry per active client, plus inactive clients that did order for that day. Sorted by client name. */
export async function getDeliveries(db: Database, supplierId: string, deliveryDate: string): Promise<ClientDelivery[]> {
  const [clientRows, linesByOrder] = await Promise.all([
    db
      .select({
        clientId: clients.id,
        clientName: clients.name,
        phone: clients.phone,
        orderId: orders.id,
        notes: orders.notes,
        updatedAt: orders.updatedAt,
      })
      .from(clients)
      .leftJoin(orders, and(eq(orders.clientId, clients.id), eq(orders.deliveryDate, deliveryDate)))
      .where(and(eq(clients.supplierId, supplierId), or(eq(clients.active, true), eq(orders.deliveryDate, deliveryDate)))),
    getLinesByOrder(db, and(eq(orders.supplierId, supplierId), eq(orders.deliveryDate, deliveryDate))),
  ]);

  clientRows.sort((left, right) => compareNames(left.clientName, right.clientName));
  return clientRows.map(({ orderId, ...client }) => {
    const lines = (orderId && linesByOrder.get(orderId)) || [];
    const state = !orderId
      ? DeliveryState.Missing
      : lines.length > 0
        ? DeliveryState.Ordered
        : DeliveryState.Cancelled;
    return { ...client, lines, state };
  });
}
