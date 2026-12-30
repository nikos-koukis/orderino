import { el } from "@/i18n/el";
import { formatTimestamp } from "@/lib/delivery-date";
import type { DeliveryLine } from "@/lib/order-summary";
import { formatQuantity } from "@/lib/quantity";

interface OrderDetailsProps {
  /** What tells this order apart in its list: the client on a delivery day, the date in a client's history. */
  title: string;
  updatedAt: Date | null;
  /** Empty when the client cancelled the order. */
  lines: DeliveryLine[];
  notes: string | null;
}

/** One sent order as a list item. The packing list and the history show orders the same way. */
export function OrderDetails({ title, updatedAt, lines, notes }: OrderDetailsProps) {
  const isCancelled = lines.length === 0;
  const describeTime = isCancelled ? el.dashboard.cancelledAt : el.dashboard.sentAt;

  return (
    <li className="break-inside-avoid">
      <div className="border-b-2 border-foreground pb-2">
        <h2 className="font-figures text-2xl leading-tight font-bold wrap-break-word">{title}</h2>
        {updatedAt && <p className="text-muted-foreground">{describeTime(formatTimestamp(updatedAt))}</p>}
      </div>
      {isCancelled ? (
        <p className="py-3 font-semibold text-missing">{el.dashboard.cancelledBadge}</p>
      ) : (
        <ul className="divide-y">
          {lines.map((line) => (
            <li key={line.productId} className="flex items-baseline justify-between gap-4 py-2">
              <span className="min-w-0 wrap-break-word">{line.productName}</span>
              <span className="shrink-0 text-right">
                <span className="font-figures text-2xl leading-none font-bold tabular-nums">
                  {formatQuantity(line.quantity)}
                </span>{" "}
                {line.unitLabel}
              </span>
            </li>
          ))}
        </ul>
      )}
      {notes && (
        <p data-marked="true" className="marker-stroke mt-1 px-3 py-2 font-semibold wrap-break-word whitespace-pre-line">
          {notes}
        </p>
      )}
    </li>
  );
}
