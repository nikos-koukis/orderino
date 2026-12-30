import type { Metadata } from "next";
import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { HistoryList } from "@/components/history-list";
import { getDb } from "@/db";
import { el } from "@/i18n/el";
import { formatFullDate, readIsoDate } from "@/lib/delivery-date";
import { requireSupplier } from "@/server/auth";
import { getDeliveryDays } from "@/server/order-history";

export const metadata: Metadata = { title: el.history.metaTitle };

export default async function DeliveryDaysPage({ searchParams }: PageProps<"/admin/history">) {
  const [supplier, query] = await Promise.all([requireSupplier(), searchParams]);
  const before = readIsoDate(query.before);
  const { rows, nextBefore } = await getDeliveryDays(getDb(), supplier.id, before);

  return (
    <HistoryList
      title={el.history.title}
      description={el.history.daysDescription}
      back={{ href: "/admin", label: el.history.backToOrders }}
      path="/admin/history"
      before={before}
      nextBefore={nextBefore}
      isEmpty={rows.length === 0}
      emptyTitle={el.history.daysEmpty}
    >
      <ul className="divide-y border-y">
        {rows.map(({ deliveryDate, clientCount }) => (
          <li key={deliveryDate}>
            <Link
              href={`/admin?date=${deliveryDate}`}
              className="flex min-h-14 items-center justify-between gap-4 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring"
            >
              <span className="min-w-0">
                <span className="block text-lg leading-snug font-semibold">{formatFullDate(deliveryDate)}</span>
                <span className="text-muted-foreground">{el.dashboard.clientsOrdered(clientCount)}</span>
              </span>
              <ChevronRightIcon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </HistoryList>
  );
}
