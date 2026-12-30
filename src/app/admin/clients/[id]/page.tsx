import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { HistoryList } from "@/components/history-list";
import { OrderDetails } from "@/components/order-details";
import { getDb } from "@/db";
import { el } from "@/i18n/el";
import { formatFullDate, readIsoDate } from "@/lib/delivery-date";
import { requireSupplier } from "@/server/auth";
import { getClientHistory } from "@/server/order-history";

export const metadata: Metadata = { title: el.history.metaTitle };

export default async function ClientHistoryPage({ params, searchParams }: PageProps<"/admin/clients/[id]">) {
  const [supplier, { id }, query] = await Promise.all([requireSupplier(), params, searchParams]);
  const before = readIsoDate(query.before);
  const history = await getClientHistory(getDb(), supplier.id, id, before);
  if (!history) notFound();

  return (
    <HistoryList
      title={history.clientName}
      description={el.history.clientDescription}
      back={{ href: "/admin/clients", label: el.history.backToClients }}
      path={`/admin/clients/${id}`}
      before={before}
      nextBefore={history.nextBefore}
      isEmpty={history.rows.length === 0}
      emptyTitle={el.history.clientEmpty}
    >
      <ul className="grid gap-x-10 gap-y-8 md:grid-cols-2 print:grid-cols-2">
        {history.rows.map((order) => (
          <OrderDetails
            key={order.id}
            title={formatFullDate(order.deliveryDate)}
            updatedAt={order.updatedAt}
            lines={order.lines}
            notes={order.notes}
          />
        ))}
      </ul>
    </HistoryList>
  );
}
