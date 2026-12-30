import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { HistoryList } from "@/components/history-list";
import { OrderDetails } from "@/components/order-details";
import { getDb } from "@/db";
import { el } from "@/i18n/el";
import { formatFullDate, readIsoDate } from "@/lib/delivery-date";
import { getShopHistory } from "@/server/order-history";

export const metadata: Metadata = { title: el.history.metaTitle };

export default async function ShopHistoryPage({ params, searchParams }: PageProps<"/o/[token]/history">) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  // Orders change all the time, so this must never be prerendered
  await connection();
  const before = readIsoDate(query.before);
  const history = await getShopHistory(getDb(), token, before);
  if (!history) notFound();

  const orderPath = `/o/${encodeURIComponent(token)}`;
  return (
    <main className="mx-auto min-h-dvh max-w-xl px-4 pt-3 pb-10">
      <HistoryList
        title={el.history.title}
        description={el.history.shopDescription(history.supplierName)}
        back={{ href: orderPath, label: el.history.backToOrder }}
        path={`${orderPath}/history`}
        before={before}
        nextBefore={history.nextBefore}
        isEmpty={history.rows.length === 0}
        emptyTitle={el.history.shopEmpty}
      >
        <ul className="grid gap-y-8">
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
    </main>
  );
}
