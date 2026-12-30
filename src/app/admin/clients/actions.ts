"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb } from "@/db";
import { el } from "@/i18n/el";
import { actionDone, actionFailed, type ActionResult } from "@/lib/action-result";
import { requireSupplier } from "@/server/auth";
import { clientSchema, createClient, deleteClient, updateClient, type ClientInput } from "@/server/clients";

const idSchema = z.uuid();

function finish(succeeded: boolean, failureMessage: string): ActionResult {
  revalidatePath("/admin", "layout");
  return succeeded ? actionDone : actionFailed(failureMessage);
}

/** Creates a client, or updates it when an id is given. */
export async function saveClient(clientId: string | null, input: ClientInput): Promise<ActionResult> {
  const supplier = await requireSupplier();
  const id = idSchema.nullable().safeParse(clientId);
  const parsed = clientSchema.safeParse(input);
  if (!id.success || !parsed.success) return actionFailed(el.common.invalidFields);

  if (id.data) return finish(await updateClient(getDb(), supplier.id, id.data, parsed.data), el.common.notFoundItem);
  await createClient(getDb(), supplier.id, parsed.data);
  return finish(true, "");
}

export async function setClientActive(clientId: string, active: boolean): Promise<ActionResult> {
  const supplier = await requireSupplier();
  const parsed = z.object({ id: idSchema, active: z.boolean() }).safeParse({ id: clientId, active });
  if (!parsed.success) return actionFailed(el.common.invalidFields);
  const { id, ...changes } = parsed.data;
  return finish(await updateClient(getDb(), supplier.id, id, changes), el.common.notFoundItem);
}

export async function removeClient(clientId: string): Promise<ActionResult> {
  const supplier = await requireSupplier();
  const id = idSchema.safeParse(clientId);
  if (!id.success) return actionFailed(el.common.invalidFields);
  return finish(await deleteClient(getDb(), supplier.id, id.data), el.clients.deleteBlocked);
}
