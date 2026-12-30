"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { el } from "@/i18n/el";
import { actionDone, actionFailed, type ActionResult } from "@/lib/action-result";
import { requireSupplier } from "@/server/auth";
import { createProduct, deleteProduct, productSchema, updateProduct, type ProductInput } from "@/server/products";

const idSchema = z.uuid();

function finish(succeeded: boolean, failureMessage: string): ActionResult {
  revalidatePath("/admin", "layout");
  return succeeded ? actionDone : actionFailed(failureMessage);
}

/** Creates a product, or updates it when an id is given. */
export async function saveProduct(productId: string | null, input: ProductInput): Promise<ActionResult> {
  const supplier = await requireSupplier();
  const id = idSchema.nullable().safeParse(productId);
  const parsed = productSchema.safeParse(input);
  if (!id.success || !parsed.success) return actionFailed(el.common.invalidFields);

  if (id.data) return finish(await updateProduct(getDb(), supplier.id, id.data, parsed.data), el.common.notFoundItem);
  await createProduct(getDb(), supplier.id, parsed.data);
  return finish(true, "");
}

export async function setProductActive(productId: string, active: boolean): Promise<ActionResult> {
  const supplier = await requireSupplier();
  const parsed = z.object({ id: idSchema, active: z.boolean() }).safeParse({ id: productId, active });
  if (!parsed.success) return actionFailed(el.common.invalidFields);
  const { id, ...changes } = parsed.data;
  return finish(await updateProduct(getDb(), supplier.id, id, changes), el.common.notFoundItem);
}

export async function removeProduct(productId: string): Promise<ActionResult> {
  const supplier = await requireSupplier();
  const id = idSchema.safeParse(productId);
  if (!id.success) return actionFailed(el.common.invalidFields);
  return finish(await deleteProduct(getDb(), supplier.id, id.data), el.products.deleteBlocked);
}
