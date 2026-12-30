import { el } from "@/i18n/el";
import { formatLongDate } from "./delivery-date";
import { addQuantities, formatQuantity } from "./quantity";
import { compareNames } from "./sort";

export interface DeliveryLine {
  productId: string;
  productName: string;
  unitLabel: string;
  sortOrder: number;
  quantity: number;
}

export const DeliveryState = {
  /** Sent an order with at least one product. */
  Ordered: "ordered",
  /** Sent an order and then emptied it. */
  Cancelled: "cancelled",
  /** Active client with no order for the day. */
  Missing: "missing",
} as const;
export type DeliveryState = (typeof DeliveryState)[keyof typeof DeliveryState];

export interface ClientDelivery {
  clientId: string;
  clientName: string;
  phone: string | null;
  state: DeliveryState;
  notes: string | null;
  updatedAt: Date | null;
  lines: DeliveryLine[];
}

export interface ProductTotal {
  productId: string;
  productName: string;
  unitLabel: string;
  sortOrder: number;
  total: number;
  /** How many clients ordered this product. */
  clientCount: number;
}

export function groupByState(deliveries: readonly ClientDelivery[]): Record<DeliveryState, ClientDelivery[]> {
  const groups: Record<DeliveryState, ClientDelivery[]> = { ordered: [], cancelled: [], missing: [] };
  for (const delivery of deliveries) groups[delivery.state].push(delivery);
  return groups;
}

/** Adds up every client's order into one row per product, in the supplier's product order. */
export function getProductTotals(deliveries: readonly ClientDelivery[]): ProductTotal[] {
  const totals = new Map<string, ProductTotal>();
  for (const { lines } of deliveries) {
    for (const { quantity, ...product } of lines) {
      const current = totals.get(product.productId);
      if (current) {
        current.total = addQuantities(current.total, quantity);
        current.clientCount += 1;
      } else {
        totals.set(product.productId, { ...product, total: quantity, clientCount: 1 });
      }
    }
  }
  return [...totals.values()].sort(
    (left, right) => left.sortOrder - right.sortOrder || compareNames(left.productName, right.productName),
  );
}

/** Plain text of the production totals, ready to paste in Viber or WhatsApp. */
export function toProductionText(date: string, deliveries: readonly ClientDelivery[]): string {
  const totals = getProductTotals(deliveries);
  if (totals.length === 0) return `${el.dashboard.copy.productionTitle(formatLongDate(date))}\n${el.dashboard.noOrders}`;
  return [
    el.dashboard.copy.productionTitle(formatLongDate(date)),
    ...totals.map((row) => `• ${row.productName}: ${formatQuantity(row.total)} ${row.unitLabel}`),
    el.dashboard.clientsOrdered(groupByState(deliveries).ordered.length),
  ].join("\n");
}

/** Plain text of the per-client list, ready to paste in Viber or WhatsApp. */
export function toDeliveryText(date: string, deliveries: readonly ClientDelivery[]): string {
  const { ordered, cancelled, missing } = groupByState(deliveries);
  const blocks = ordered.map((delivery) =>
    [
      delivery.clientName,
      ...delivery.lines.map((line) => `• ${line.productName}: ${formatQuantity(line.quantity)} ${line.unitLabel}`),
      ...(delivery.notes ? [el.dashboard.copy.notes(delivery.notes)] : []),
    ].join("\n"),
  );
  const names = (list: readonly ClientDelivery[]) => list.map((delivery) => delivery.clientName).join(", ");
  return [
    el.dashboard.copy.deliveryTitle(formatLongDate(date)),
    ...blocks,
    ...(cancelled.length > 0 ? [el.dashboard.copy.cancelled(names(cancelled))] : []),
    ...(missing.length > 0 ? [el.dashboard.copy.missing(names(missing))] : []),
  ].join("\n\n");
}
