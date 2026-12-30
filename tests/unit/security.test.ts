import { describe, expect, it } from "vitest";
import { getViberLink, getWhatsAppLink } from "@/lib/share-link";
import { createAttemptLimiter } from "@/server/attempt-limiter";
import { createMagicToken } from "@/server/clients";
import { createSessionToken, readSessionToken, SESSION_MAX_AGE_SECONDS } from "@/server/session-token";

const SECRET = "test-secret-with-at-least-32-characters";
const SUPPLIER_ID = "6f9619ff-8b86-4d01-b42d-00cf4fc964ff";
const NOW = new Date("2026-12-29T20:00:00Z");

describe("session token", () => {
  const token = createSessionToken(SUPPLIER_ID, NOW, SECRET);

  it("returns the supplier it was issued to", () => expect(readSessionToken(token, NOW, SECRET)).toBe(SUPPLIER_ID));

  it("expires", () => {
    const expiry = new Date(NOW.getTime() + SESSION_MAX_AGE_SECONDS * 1000);
    expect(readSessionToken(token, new Date(expiry.getTime() - 1), SECRET)).toBe(SUPPLIER_ID);
    expect(readSessionToken(token, expiry, SECRET)).toBeNull();
  });

  it("refuses a payload changed to another supplier", () => {
    const [, signature] = token.split(".");
    const forged = Buffer.from(
      JSON.stringify({ supplierId: "00000000-0000-4000-8000-000000000000", expiresAt: NOW.getTime() * 2 }),
    ).toString("base64url");
    expect(readSessionToken(`${forged}.${signature}`, NOW, SECRET)).toBeNull();
  });

  it("refuses a token signed with another secret", () =>
    expect(readSessionToken(token, NOW, `${SECRET}-other`)).toBeNull());

  it.each([undefined, "", ".", "abc", "a.b", `${token}.x`, token.slice(0, -4)])("refuses malformed token %j", (value) =>
    expect(readSessionToken(value, NOW, SECRET)).toBeNull(),
  );
});

describe("attempt limiter", () => {
  const options = { maxAttempts: 2, windowMs: 1000, maxKeys: 2 };
  const later = (ms: number) => new Date(NOW.getTime() + ms);

  it("blocks one key after too many attempts and opens again when the window ends", () => {
    const limiter = createAttemptLimiter(options);
    limiter.recordAttempt("a", NOW);
    expect(limiter.isBlocked("a", NOW)).toBe(false);
    limiter.recordAttempt("a", later(500));
    expect(limiter.isBlocked("a", later(999))).toBe(true);
    expect(limiter.isBlocked("b", later(999))).toBe(false);
    expect(limiter.isBlocked("a", later(1000))).toBe(false);
  });

  it("forgets a key after a successful login", () => {
    const limiter = createAttemptLimiter(options);
    limiter.recordAttempt("a", NOW);
    limiter.recordAttempt("a", NOW);
    limiter.clear("a");
    expect(limiter.isBlocked("a", NOW)).toBe(false);
  });

  it("drops the oldest key instead of growing without limit", () => {
    const limiter = createAttemptLimiter(options);
    for (const key of ["a", "a", "b", "b", "c"]) limiter.recordAttempt(key, NOW);
    expect(limiter.isBlocked("a", NOW)).toBe(false);
    expect(limiter.isBlocked("b", NOW)).toBe(true);
  });
});

describe("magic token and share links", () => {
  it("creates long, URL-safe, different tokens", () => {
    const tokens = Array.from({ length: 100 }, createMagicToken);
    expect(new Set(tokens).size).toBe(100);
    for (const token of tokens) expect(token).toMatch(/^[\w-]{32}$/);
  });

  it.each([
    ["6900000001", "306900000001"],
    ["690 000 0001", "306900000001"],
    ["+30 6900000001", "306900000001"],
    ["0030 6900000001", "306900000001"],
    ["+44 7700 900123", "447700900123"],
    [null, ""],
  ])("builds the WhatsApp number for %j", (phone, expected) =>
    expect(getWhatsAppLink(phone, "γεια & χαρά")).toBe(`https://wa.me/${expected}?text=${encodeURIComponent("γεια & χαρά")}`),
  );

  it("escapes the Viber text", () => expect(getViberLink("a&b=c")).toBe("viber://forward?text=a%26b%3Dc"));
});
