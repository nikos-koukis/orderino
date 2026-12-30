import "server-only";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { getDb } from "@/db";
import { suppliers, type Supplier } from "@/db/schema";
import { getEnv } from "@/lib/env";
import { createAttemptLimiter } from "./attempt-limiter";
import { PASSWORD_HASH_ROUNDS } from "./password";
import { createSessionToken, readSessionToken, SESSION_COOKIE, SESSION_MAX_AGE_SECONDS } from "./session-token";

export type SignedInSupplier = Omit<Supplier, "passwordHash">;

export const LoginResult = { Ok: "ok", WrongCredentials: "wrong-credentials", TooManyAttempts: "too-many-attempts" } as const;
export type LoginResult = (typeof LoginResult)[keyof typeof LoginResult];

// Per email, not per IP: the forwarded IP header can be faked, which would make the limit useless
const loginLimiter = createAttemptLimiter({ maxAttempts: 10, windowMs: 15 * 60 * 1000, maxKeys: 10_000 });

let unknownUserHash: Promise<string> | undefined;

/** Compared when the email does not exist, so the response time does not reveal which emails do. */
function getUnknownUserHash(): Promise<string> {
  unknownUserHash ??= bcrypt.hash(randomBytes(16).toString("hex"), PASSWORD_HASH_ROUNDS);
  return unknownUserHash;
}

/** Checks the credentials and, when they are right, sets the session cookie. */
export async function logIn(email: string, password: string): Promise<LoginResult> {
  const now = new Date();
  const key = email.toLowerCase();
  if (loginLimiter.isBlocked(key, now)) return LoginResult.TooManyAttempts;
  // Counted before the slow comparison, otherwise parallel guesses would all pass the check above
  loginLimiter.recordAttempt(key, now);

  const [supplier] = await getDb()
    .select({ id: suppliers.id, passwordHash: suppliers.passwordHash })
    .from(suppliers)
    .where(eq(suppliers.email, key));
  const matches = await bcrypt.compare(password, supplier?.passwordHash ?? (await getUnknownUserHash()));
  if (!supplier || !matches) return LoginResult.WrongCredentials;

  loginLimiter.clear(key);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, createSessionToken(supplier.id, now, getEnv("SESSION_SECRET")), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return LoginResult.Ok;
}

export async function logOut(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/**
 * The signed-in supplier, or a redirect to the login page. Call it in every admin page and action:
 * the check in proxy.ts only saves a render, this one is the real gate.
 */
export const requireSupplier = cache(async (): Promise<SignedInSupplier> => {
  // The expiry check reads the current time, so this must never be prerendered
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const supplierId = readSessionToken(token, new Date(), getEnv("SESSION_SECRET"));
  if (!supplierId) redirect("/login");

  const [supplier] = await getDb()
    .select({
      id: suppliers.id,
      name: suppliers.name,
      email: suppliers.email,
      cutoffTime: suppliers.cutoffTime,
      createdAt: suppliers.createdAt,
    })
    .from(suppliers)
    .where(eq(suppliers.id, supplierId));
  if (!supplier) redirect("/login");
  return supplier;
});
