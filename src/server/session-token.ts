import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export const SESSION_COOKIE = "orderino_session";
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

const payloadSchema = z.object({ supplierId: z.uuid(), expiresAt: z.number() });

function sign(body: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(`session:${body}`).digest();
}

/** Builds the signed value of the session cookie: `payload.signature`, both base64url. */
export function createSessionToken(supplierId: string, now: Date, secret: string): string {
  const expiresAt = now.getTime() + SESSION_MAX_AGE_SECONDS * 1000;
  const body = Buffer.from(JSON.stringify({ supplierId, expiresAt })).toString("base64url");
  return `${body}.${sign(body, secret).toString("base64url")}`;
}

/** Returns the supplier id, or null when the token is malformed, tampered with or expired. */
export function readSessionToken(token: string | undefined, now: Date, secret: string): string | null {
  const [body, signature, ...rest] = token?.split(".") ?? [];
  if (!body || !signature || rest.length > 0) return null;

  const expected = sign(body, secret);
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  // The signature is valid, so the body is JSON this server wrote
  const payload = payloadSchema.safeParse(JSON.parse(Buffer.from(body, "base64url").toString("utf8")));
  if (!payload.success || payload.data.expiresAt <= now.getTime()) return null;
  return payload.data.supplierId;
}
