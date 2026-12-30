import { el } from "@/i18n/el";
import { getProductTotals, groupByState, type ClientDelivery } from "@/lib/order-summary";
import { formatQuantity } from "@/lib/quantity";

export function ProductionTotals({ deliveries }: { deliveries: ClientDelivery[] }) {
  const totals = getProductTotals(deliveries);
  const orderedCount = groupByState(deliveries).ordered.length;

  if (totals.length === 0) {
    return (
      <section className="border-y py-10">
        <h2 className="font-figures text-2xl font-bold">{el.dashboard.noOrders}</h2>
        <p className="mt-1 text-muted-foreground">{el.dashboard.noOrdersHint}</p>
      </section>
    );
  }

  return (
    <section>
      <h2 className="text-lg font-semibold">{el.dashboard.clientsOrderedOf(orderedCount, deliveries.length)}</h2>
      <ul className="mt-3 divide-y border-y">
        {totals.map((row) => (
          <li key={row.productId} className="flex break-inside-avoid items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="text-xl leading-snug font-semibold wrap-break-word">{row.productName}</p>
              <p className="text-muted-foreground">{el.dashboard.fromClients(row.clientCount)}</p>
            </div>
            <p data-marked="true" className="marker-stroke shrink-0 px-3 py-1 text-right">
              <span className="font-figures text-5xl leading-none font-extrabold tabular-nums sm:text-6xl">
                {formatQuantity(row.total)}
              </span>{" "}
              <span className="text-lg font-semibold">{row.unitLabel}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
