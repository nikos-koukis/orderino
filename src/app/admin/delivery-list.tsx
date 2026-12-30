import { PhoneIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { el } from "@/i18n/el";
import { formatTimestamp } from "@/lib/delivery-date";
import { groupByState, type ClientDelivery } from "@/lib/order-summary";
import { formatQuantity } from "@/lib/quantity";

export function DeliveryList({ deliveries }: { deliveries: ClientDelivery[] }) {
  const { ordered, cancelled, missing } = groupByState(deliveries);

  return (
    <div className="grid gap-8">
      {missing.length > 0 ? <MissingClients clients={missing} /> : (
        <p className="bg-sent-soft px-4 py-3 font-semibold text-sent">{el.dashboard.noMissing}</p>
      )}

      {[...ordered, ...cancelled].length > 0 ? (
        <ul className="grid gap-x-10 gap-y-8 md:grid-cols-2 print:grid-cols-2">
          {[...ordered, ...cancelled].map((delivery) => (
            <ClientOrder key={delivery.clientId} delivery={delivery} />
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">{el.dashboard.noOrders}</p>
      )}
    </div>
  );
}

function MissingClients({ clients }: { clients: ClientDelivery[] }) {
  return (
    <section className="bg-missing-soft px-4 py-3">
      <h2 className="font-semibold text-missing">{el.dashboard.missing(clients.length)}</h2>
      <ul className="divide-y divide-missing/20">
        {clients.map(({ clientId, clientName, phone }) => (
          <li key={clientId} className="flex min-h-14 items-center justify-between gap-4 py-1.5">
            <span className="min-w-0 text-lg font-semibold wrap-break-word">{clientName}</span>
            {phone ? (
              <Button asChild variant="outline" className="shrink-0">
                <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} aria-label={`${el.dashboard.call(phone)}, ${clientName}`}>
                  <PhoneIcon />
                  {phone}
                </a>
              </Button>
            ) : (
              <span className="shrink-0 text-muted-foreground">{el.dashboard.noPhone}</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ClientOrder({ delivery }: { delivery: ClientDelivery }) {
  const isCancelled = delivery.state === "cancelled";
  const describeTime = isCancelled ? el.dashboard.cancelledAt : el.dashboard.sentAt;

  return (
    <li className="break-inside-avoid">
      <div className="border-b-2 border-foreground pb-2">
        <h2 className="font-figures text-2xl leading-tight font-bold wrap-break-word">{delivery.clientName}</h2>
        {delivery.updatedAt && (
          <p className="text-muted-foreground">{describeTime(formatTimestamp(delivery.updatedAt))}</p>
        )}
      </div>
      {isCancelled ? (
        <p className="py-3 font-semibold text-missing">{el.dashboard.cancelledBadge}</p>
      ) : (
        <ul className="divide-y">
          {delivery.lines.map((line) => (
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
      {delivery.notes && (
        <p data-marked="true" className="marker-stroke mt-1 px-3 py-2 font-semibold wrap-break-word whitespace-pre-line">
          {delivery.notes}
        </p>
      )}
    </li>
  );
}
