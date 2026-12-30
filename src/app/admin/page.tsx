import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDb } from "@/db";
import { el } from "@/i18n/el";
import { formatDeadline, formatLongDate, getDeliveryDate, getToday, getTomorrow, isIsoDate } from "@/lib/delivery-date";
import { toDeliveryText, toProductionText } from "@/lib/order-summary";
import { requireSupplier } from "@/server/auth";
import { getDeliveries } from "@/server/orders";
import { DatePicker } from "./date-picker";
import { DeliveryList } from "./delivery-list";
import { ProductionTotals } from "./production-totals";
import { SummaryActions } from "./summary-actions";

export const metadata: Metadata = { title: el.dashboard.metaTitle };

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const [supplier, query] = await Promise.all([requireSupplier(), searchParams]);
  const now = new Date();
  const tomorrow = getTomorrow(now);
  const date = typeof query.date === "string" && isIsoDate(query.date) ? query.date : tomorrow;
  const deliveries = await getDeliveries(getDb(), supplier.id, date);
  // Clients can only order for the current delivery date or later, so anything earlier is final
  const isClosed = date < getDeliveryDate(now, supplier.cutoffTime);

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <h1 className="font-figures text-5xl leading-[0.95] font-bold text-primary">
          <span className="block text-2xl leading-tight font-semibold text-foreground">{el.dashboard.delivery}</span>{" "}
          {formatLongDate(date)}
        </h1>
        <DatePicker date={date} today={getToday(now)} tomorrow={tomorrow} />
      </div>
      <p className="mt-3 text-muted-foreground print:hidden">
        {isClosed ? el.dashboard.closed : el.dashboard.open(formatDeadline(date, supplier.cutoffTime))}
      </p>

      {deliveries.length === 0 ? (
        <section className="mt-6 border-y py-10">
          <h2 className="font-figures text-2xl font-bold">{el.dashboard.noClients}</h2>
          <Button asChild className="mt-4">
            <Link href="/admin/clients">{el.dashboard.addClients}</Link>
          </Button>
        </section>
      ) : (
        <Tabs defaultValue="production" className="mt-6 gap-0">
          <TabsList className="h-12! w-full print:hidden sm:w-auto sm:self-start">
            <TabsTrigger value="production" className="px-4 text-base font-semibold">
              {el.dashboard.productionTab}
            </TabsTrigger>
            <TabsTrigger value="delivery" className="px-4 text-base font-semibold">
              {el.dashboard.deliveryTab}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="production" className="pt-5">
            <SummaryActions text={toProductionText(date, deliveries)} />
            <ProductionTotals deliveries={deliveries} />
          </TabsContent>
          <TabsContent value="delivery" className="pt-5">
            <SummaryActions text={toDeliveryText(date, deliveries)} />
            <DeliveryList deliveries={deliveries} />
          </TabsContent>
        </Tabs>
      )}
    </>
  );
}
