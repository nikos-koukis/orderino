"use server";

import { refresh } from "next/cache";
import { getDb } from "@/db";
import { el } from "@/i18n/el";
import { actionDone, actionFailed, type ActionResult } from "@/lib/action-result";
import { saveOrder, saveOrderSchema, SaveOrderResult, type SaveOrderInput } from "@/server/orders";

const failureMessages: Record<Exclude<SaveOrderResult, "saved">, string> = {
  [SaveOrderResult.InvalidLink]: el.order.invalidLinkDescription,
  [SaveOrderResult.DateClosed]: el.order.errors.dateClosed,
  [SaveOrderResult.Locked]: el.order.errors.locked,
  [SaveOrderResult.ProductsChanged]: el.order.errors.productsChanged,
  [SaveOrderResult.Empty]: el.order.emptyHint,
};

/** Public on purpose: the magic token inside the input is what identifies the client. */
export async function submitOrder(input: SaveOrderInput): Promise<ActionResult> {
  const parsed = saveOrderSchema.safeParse(input);
  if (!parsed.success) return actionFailed(el.order.errors.invalid);

  const result = await saveOrder(getDb(), parsed.data, new Date());
  // Also after a failure: the page then shows the new date or the new product list
  refresh();
  return result === SaveOrderResult.Saved ? actionDone : actionFailed(failureMessages[result]);
}
