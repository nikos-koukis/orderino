import { PhoneIcon } from "lucide-react";
import { OrderDetails } from "@/components/order-details";
import { Button } from "@/components/ui/button";
import { el } from "@/i18n/el";
import { groupByState, type ClientDelivery } from "@/lib/order-summary";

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
            <OrderDetails
              key={delivery.clientId}
              title={delivery.clientName}
              updatedAt={delivery.updatedAt}
              lines={delivery.lines}
              notes={delivery.notes}
            />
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
