import bcrypt from "bcryptjs";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb, type Database } from "@/db";
import { suppliers } from "@/db/schema";
import { createSupplier, supplierSchema } from "@/server/suppliers";
import { emptyDatabase } from "./helpers";

const INPUT = { name: "Φούρνος", email: "baker@example.com", cutoffTime: "21:30", password: "long enough" };
let db: Database;

beforeEach(async () => {
  db = await emptyDatabase();
});
afterAll(closeDb);

describe("createSupplier", () => {
  it("stores the supplier with a hash of the password", async () => {
    expect(await createSupplier(db, INPUT)).toBe(true);
    const [saved] = await db.select().from(suppliers);
    expect(saved).toMatchObject({ name: "Φούρνος", email: "baker@example.com", cutoffTime: "21:30" });
    expect(await bcrypt.compare(INPUT.password, saved!.passwordHash)).toBe(true);
  });

  it("leaves an existing supplier with the same email alone", async () => {
    await createSupplier(db, INPUT);
    const before = await db.select().from(suppliers);
    expect(await createSupplier(db, { ...INPUT, name: "Other", password: "another password" })).toBe(false);
    expect(await db.select().from(suppliers)).toEqual(before);
  });
});

describe("supplierSchema", () => {
  it("trims the name and stores the email in lower case, like the login looks it up", () => {
    const parsed = supplierSchema.parse({ ...INPUT, name: " Φούρνος ", email: " Baker@Example.com " });
    expect(parsed).toMatchObject({ name: "Φούρνος", email: "baker@example.com" });
  });

  it.each([
    ["empty name", { name: " " }],
    ["bad email", { email: "baker" }],
    ["cutoff out of range", { cutoffTime: "24:00" }],
    ["cutoff without leading zero", { cutoffTime: "9:00" }],
    ["short password", { password: "123456789" }],
    ["password bcrypt would cut", { password: "ω".repeat(37) }],
  ])("refuses %s", (_name, change) => {
    expect(supplierSchema.safeParse({ ...INPUT, ...change }).success).toBe(false);
  });
});
