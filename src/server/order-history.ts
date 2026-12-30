import { and, count, desc, eq, exists, inArray, lt } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db";
import { clients, orderItems, orders } from "@/db/schema";
import type { DeliveryLine } from "@/lib/order-summary";
import { findClientByToken, getLinesByOrder } from "./orders";

export const HISTORY_PAGE_SIZE = 30;

export interface PastOrder {
  id: string;
  deliveryDate: string;
  notes: string | null;
  updatedAt: Date;
  /** Empty when the client cancelled the order. */
  lines: DeliveryLine[];
}

export interface DeliveryDay {
  deliveryDate: string;
  clientCount: number;
}

/** Newest delivery first. */
export interface HistoryPage<Row> {
  rows: Row[];
  /** Pass it as `before` for the next page. Null on the last one. */
  nextBefore: string | null;
}

/** Expects one row more than a page holds, which only says that there is a next page. */
function toPage<Row extends { deliveryDate: string }>(found: Row[]): HistoryPage<Row> {
  const rows = found.slice(0, HISTORY_PAGE_SIZE);
  return { rows, nextBefore: found.length > rows.length ? (rows.at(-1)?.deliveryDate ?? null) : null };
}

async function getClientOrders(db: Database, clientId: string, before: string | null): Promise<HistoryPage<PastOrder>> {
  const found = await db
    .select({ id: orders.id, deliveryDate: orders.deliveryDate, notes: orders.notes, updatedAt: orders.updatedAt })
    .from(orders)
    .where(and(eq(orders.clientId, clientId), before ? lt(orders.deliveryDate, before) : undefined))
    .orderBy(desc(orders.deliveryDate))
    .limit(HISTORY_PAGE_SIZE + 1);
  const { rows, nextBefore } = toPage(found);
  if (rows.length === 0) return { rows: [], nextBefore };

  const orderIds = rows.map((order) => order.id);
  const linesByOrder = await getLinesByOrder(db, inArray(orders.id, orderIds));
  return { rows: rows.map((order) => ({ ...order, lines: linesByOrder.get(order.id) ?? [] })), nextBefore };
}

/** What a shop sees behind its own link, or null when the link is unknown or the client is inactive. */
export async function getShopHistory(
  db: Database,
  token: string,
  before: string | null,
): Promise<(HistoryPage<PastOrder> & { supplierName: string }) | null> {
  const client = await findClientByToken(db, token);
  if (!client) return null;
  return { ...(await getClientOrders(db, client.id, before)), supplierName: client.supplierName };
}

/** One client's orders for the supplier, or null when the client is not theirs. Inactive clients keep their history. */
export async function getClientHistory(
  db: Database,
  supplierId: string,
  clientId: string,
  before: string | null,
): Promise<(HistoryPage<PastOrder> & { clientName: string }) | null> {
  if (!z.uuid().safeParse(clientId).success) return null;
  const [client] = await db
    .select({ name: clients.name })
    .from(clients)
    .where(and(eq(clients.id, clientId), eq(clients.supplierId, supplierId)));
  if (!client) return null;
  return { ...(await getClientOrders(db, clientId, before)), clientName: client.name };
}

/** The days with at least one order that was not cancelled. */
export async function getDeliveryDays(
  db: Database,
  supplierId: string,
  before: string | null,
): Promise<HistoryPage<DeliveryDay>> {
  const found = await db
    .select({ deliveryDate: orders.deliveryDate, clientCount: count() })
    .from(orders)
    .where(
      and(
        eq(orders.supplierId, supplierId),
        before ? lt(orders.deliveryDate, before) : undefined,
        exists(db.select().from(orderItems).where(eq(orderItems.orderId, orders.id))),
      ),
    )
    .groupBy(orders.deliveryDate)
    .orderBy(desc(orders.deliveryDate))
    .limit(HISTORY_PAGE_SIZE + 1);
  return toPage(found);
}
