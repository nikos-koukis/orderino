"use client";

import { RotateCcwIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { el } from "@/i18n/el";
import {
  getOrderedItems,
  isSameOrder,
  MAX_NOTES_LENGTH,
  toQuantityTexts,
  type OrderDraft,
  type OrderQuantity,
} from "@/lib/order-draft";
import { cn } from "@/lib/utils";
import { submitOrder } from "./actions";
import { QuantityStepper } from "./quantity-stepper";

interface SentOrder {
  items: OrderQuantity[];
  notes: string;
  /** Already formatted for display. */
  updatedAt: string;
}

interface OrderFormProps {
  token: string;
  deliveryDate: string;
  products: { id: string; name: string; unitLabel: string }[];
  currentOrder: SentOrder | null;
  previousItems: OrderQuantity[];
}

function toDraft(order: SentOrder | null): OrderDraft {
  return { quantities: toQuantityTexts(order?.items ?? []), notes: order?.notes ?? "" };
}

export function OrderForm({ token, deliveryDate, products, currentOrder, previousItems }: OrderFormProps) {
  const router = useRouter();
  const [sentDraft, setSentDraft] = useState(() => toDraft(currentOrder));
  const [draft, setDraft] = useState(sentDraft);
  const [error, setError] = useState<string | null>(null);
  const [isSending, startSending] = useTransition();

  // Only products on screen count: one that was just deactivated must not be sent invisibly
  const visibleDraft: OrderDraft = {
    notes: draft.notes,
    quantities: Object.fromEntries(products.map((product) => [product.id, draft.quantities[product.id] ?? ""])),
  };

  // The server data changes after a send, or when the page is reopened on another day.
  // Quantities the client typed but did not send are kept, everything else follows the server.
  const serverVersion = JSON.stringify([deliveryDate, currentOrder]);
  const [seenVersion, setSeenVersion] = useState(serverVersion);
  if (serverVersion !== seenVersion) {
    const nextSentDraft = toDraft(currentOrder);
    setSeenVersion(serverVersion);
    setSentDraft(nextSentDraft);
    if (isSameOrder(visibleDraft, sentDraft)) setDraft(nextSentDraft);
  }

  // Phones keep the tab open for days, so the delivery date must catch up when the client comes back
  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => document.removeEventListener("visibilitychange", refreshWhenVisible);
  }, [router]);

  const items = getOrderedItems(visibleDraft);
  const hasChanges = !isSameOrder(visibleDraft, sentDraft);
  // A cancelled order still exists on the server, but for the client it is as if nothing was sent
  const hasSentItems = currentOrder !== null && currentOrder.items.length > 0;
  const isCancelling = hasSentItems && items.length === 0;
  const canSend = hasChanges && (items.length > 0 || hasSentItems);

  function setQuantity(productId: string, text: string): void {
    setError(null);
    setDraft((current) => ({ ...current, quantities: { ...current.quantities, [productId]: text } }));
  }

  function repeatPreviousOrder(): void {
    setError(null);
    setDraft((current) => ({ ...current, quantities: toQuantityTexts(previousItems) }));
  }

  function send(event: FormEvent): void {
    event.preventDefault();
    if (!canSend || isSending) return;
    setError(null);
    startSending(async () => {
      try {
        const result = await submitOrder({ token, deliveryDate, items, notes: draft.notes });
        if (!result.ok) setError(result.message);
      } catch {
        setError(el.order.errors.connection);
      }
    });
  }

  function getSubmitLabel(): string {
    if (isSending) return el.order.sending;
    if (isCancelling) return el.order.cancel;
    return hasSentItems ? el.order.update : el.order.submit;
  }

  return (
    <form onSubmit={send} className="flex flex-1 flex-col">
      {previousItems.length > 0 && (
        <div className="px-4 pb-5">
          <Button type="button" variant="outline" size="lg" onClick={repeatPreviousOrder} className="h-auto min-h-14 w-full py-2 text-base leading-tight whitespace-normal text-primary has-[>svg]:px-3">
            <RotateCcwIcon className="size-5" />
            {el.order.repeat}
          </Button>
        </div>
      )}

      <ul aria-label={el.order.products} className="divide-y border-y">
        {products.map((product) => (
          <QuantityStepper
            key={product.id}
            name={product.name}
            unitLabel={product.unitLabel}
            text={draft.quantities[product.id] ?? ""}
            onChange={(text) => setQuantity(product.id, text)}
          />
        ))}
      </ul>

      <div className="flex-1 px-4 py-5">
        <Label htmlFor="notes">{el.order.notes}</Label>
        <Textarea
          id="notes"
          value={draft.notes}
          maxLength={MAX_NOTES_LENGTH}
          placeholder={el.order.notesPlaceholder}
          onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))}
          className="mt-2"
        />
      </div>

      <div className="sticky bottom-0 border-t bg-background pb-[env(safe-area-inset-bottom)]">
        <OrderStatusLine
          error={error}
          hasChanges={hasChanges}
          productCount={items.length}
          currentOrder={currentOrder}
        />
        <div className="px-4 pt-2 pb-3">
          <Button
            type="submit"
            size="lg"
            disabled={!canSend || isSending}
            variant={isCancelling ? "destructive" : "default"}
            className="w-full text-xl"
          >
            {getSubmitLabel()}
          </Button>
        </div>
      </div>
    </form>
  );
}

interface OrderStatusLineProps {
  error: string | null;
  hasChanges: boolean;
  productCount: number;
  currentOrder: SentOrder | null;
}

/** Always answers one question: has my order been sent? */
function OrderStatusLine({ error, hasChanges, productCount, currentOrder }: OrderStatusLineProps) {
  const isSent = !error && !hasChanges && currentOrder !== null;

  function getMessage(): string {
    if (error) return error;
    const hasSentItems = currentOrder !== null && currentOrder.items.length > 0;
    if (currentOrder && !hasChanges) {
      return hasSentItems ? el.order.sent(currentOrder.updatedAt) : el.order.cancelled(currentOrder.updatedAt);
    }
    if (hasSentItems) return el.order.unsentHint;
    return productCount > 0 ? el.order.readyHint(productCount) : el.order.emptyHint;
  }

  return (
    <p
      role={error ? "alert" : "status"}
      className={cn(
        "px-4 pt-3 font-semibold",
        isSent && "bg-sent-soft py-3 text-lg text-sent",
        error && "bg-missing-soft py-3 text-missing",
      )}
    >
      {getMessage()}
    </p>
  );
}
