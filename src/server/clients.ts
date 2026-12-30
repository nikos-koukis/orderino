import { randomBytes } from "node:crypto";
import { and, eq, notExists } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "@/db";
import { clients, orders, type Client } from "@/db/schema";
import { compareNames } from "@/lib/sort";

const TOKEN_BYTES = 24;
const PHONE = /^\+?[\d\s()-]{6,}$/;

export const clientSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z
    .string()
    .trim()
    .max(30)
    .refine((value) => value === "" || PHONE.test(value))
    .transform((value) => value || null),
});
export type ClientInput = z.infer<typeof clientSchema>;

/** 192 random bits, URL-safe. Whoever holds it can order for the client, so it must not be guessable. */
export function createMagicToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

export async function listClients(db: Database, supplierId: string): Promise<Client[]> {
  const rows = await db.select().from(clients).where(eq(clients.supplierId, supplierId));
  return rows.sort((left, right) => compareNames(left.name, right.name));
}

export async function createClient(db: Database, supplierId: string, input: ClientInput): Promise<void> {
  await db.insert(clients).values({ ...input, supplierId, magicToken: createMagicToken() });
}

/** Every write is limited to the supplier's own rows. Returns false when the client is not theirs. */
export async function updateClient(
  db: Database,
  supplierId: string,
  clientId: string,
  changes: Partial<ClientInput & Pick<Client, "active">>,
): Promise<boolean> {
  const updated = await db
    .update(clients)
    .set(changes)
    .where(and(eq(clients.id, clientId), eq(clients.supplierId, supplierId)))
    .returning({ id: clients.id });
  return updated.length > 0;
}

/** Deletes a client who never ordered. Returns false when they have orders (or are not the supplier's). */
export async function deleteClient(db: Database, supplierId: string, clientId: string): Promise<boolean> {
  const deleted = await db
    .delete(clients)
    .where(
      and(
        eq(clients.id, clientId),
        eq(clients.supplierId, supplierId),
        notExists(db.select().from(orders).where(eq(orders.clientId, clients.id))),
      ),
    )
    .returning({ id: clients.id });
  return deleted.length > 0;
}
