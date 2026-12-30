import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getDb } from "@/db";
import { el } from "@/i18n/el";
import { formatDeadline, formatLongDate, formatTimestamp, isPastCutoff } from "@/lib/delivery-date";
import { getOrderPage } from "@/server/orders";
import { OrderForm } from "./order-form";

export const metadata: Metadata = { title: el.order.metaTitle };

export default async function OrderPage({ params }: PageProps<"/o/[token]">) {
  const { token } = await params;
  // The delivery date depends on the current time, so this must never be prerendered
  await connection();
  const now = new Date();
  const page = await getOrderPage(getDb(), token, now);
  if (!page) notFound();

  const { clientName, supplierName, cutoffTime, deliveryDate, currentOrder } = page;
  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <header className="px-4 pt-5 pb-4">
        <div className="flex items-start justify-between gap-4">
          <p className="min-w-0 text-muted-foreground wrap-break-word">{el.order.from(clientName, supplierName)}</p>
          {/* The negative margin gives the finger 44px without pushing the date down */}
          <Link
            href={`/o/${encodeURIComponent(token)}/history`}
            className="-my-2.5 shrink-0 py-2.5 font-semibold text-primary underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring"
          >
            {el.history.open}
          </Link>
        </div>
        <h1 className="mt-3 font-figures text-5xl leading-[0.95] font-bold text-primary">
          <span className="block text-2xl leading-tight font-semibold text-foreground">{el.order.delivery}</span>{" "}
          {formatLongDate(deliveryDate)}
        </h1>
        {isPastCutoff(now, cutoffTime) && <p className="mt-3 font-semibold">{el.order.pastCutoff(cutoffTime)}</p>}
        <p className="mt-3">{el.order.deadline(formatDeadline(deliveryDate, cutoffTime))}</p>
      </header>

      {page.products.length > 0 ? (
        <OrderForm
          token={token}
          deliveryDate={deliveryDate}
          products={page.products}
          previousItems={page.previousItems}
          currentOrder={
            currentOrder && {
              items: currentOrder.items,
              notes: currentOrder.notes,
              updatedAt: formatTimestamp(currentOrder.updatedAt),
            }
          }
        />
      ) : (
        <section className="border-t px-4 py-10">
          <h2 className="font-figures text-2xl font-bold">{el.order.noProductsTitle}</h2>
          <p className="mt-1 text-muted-foreground">{el.order.noProductsDescription(supplierName)}</p>
        </section>
      )}
    </main>
  );
}
