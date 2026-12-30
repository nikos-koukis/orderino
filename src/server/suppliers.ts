import bcrypt from "bcryptjs";
import { z } from "zod";
import type { Database } from "@/db";
import { suppliers } from "@/db/schema";
import { MAX_PASSWORD_BYTES, MIN_PASSWORD_LENGTH, PASSWORD_HASH_ROUNDS } from "./password";

export const supplierSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  cutoffTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM, for example 23:00"),
  password: z
    .string()
    .min(MIN_PASSWORD_LENGTH)
    .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, `Use at most ${MAX_PASSWORD_BYTES} bytes`),
});
export type SupplierInput = z.infer<typeof supplierSchema>;

/** @returns False when a supplier with this email exists. That supplier is left as it was. */
export async function createSupplier(db: Database, { password, ...supplier }: SupplierInput): Promise<boolean> {
  const passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);
  const created = await db
    .insert(suppliers)
    .values({ ...supplier, passwordHash })
    .onConflictDoNothing({ target: suppliers.email })
    .returning({ id: suppliers.id });
  return created.length > 0;
}
