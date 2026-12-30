import { existsSync } from "node:fs";
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { z } from "zod";
import { getEnv } from "@/lib/env";
import { createSupplier, supplierSchema } from "@/server/suppliers";
import { closeDb, getDb } from ".";

const DEFAULT_CUTOFF = "23:00";

/** Asks in the terminal, so the password never ends up in the shell history or in a process list. */
async function main(): Promise<void> {
  if (!process.stdin.isTTY) throw new Error("Run this in a terminal, it asks for a password");
  if (existsSync(".env")) process.loadEnvFile(".env");
  const { host, pathname } = new URL(getEnv("DATABASE_URL"));
  console.log(`New supplier in database ${host}${pathname}\n`);

  let muted = false;
  const output = new Writable({
    write(chunk, _encoding, done) {
      if (!muted) process.stdout.write(chunk);
      done();
    },
  });
  const terminal = createInterface({ input: process.stdin, output, terminal: true });

  async function ask<T>(label: string, schema: z.ZodType<T>, hidden = false): Promise<T> {
    for (;;) {
      if (hidden) process.stdout.write(label);
      muted = hidden;
      const answer = await terminal.question(hidden ? "" : label);
      muted = false;
      if (hidden) process.stdout.write("\n");
      const parsed = schema.safeParse(answer);
      if (parsed.success) return parsed.data;
      console.log(`  ${parsed.error.issues[0]?.message}`);
    }
  }

  async function askNewPassword(): Promise<string> {
    for (;;) {
      const password = await ask("Password (hidden): ", supplierSchema.shape.password, true);
      if ((await ask("Same password again: ", z.string(), true)) === password) return password;
      console.log("  The two passwords are different");
    }
  }

  try {
    const { name, email, cutoffTime } = supplierSchema.shape;
    const supplier = {
      name: await ask("Name shown to the shops: ", name),
      email: await ask("Email for the login: ", email),
      cutoffTime: await ask(
        `Orders close at [${DEFAULT_CUTOFF}]: `,
        z.string().trim().transform((value) => value || DEFAULT_CUTOFF).pipe(cutoffTime),
      ),
      password: await askNewPassword(),
    };
    if (!(await createSupplier(getDb(), supplier))) throw new Error(`${supplier.email} already exists, nothing changed`);
    console.log(`\nCreated. ${supplier.email} can now log in at /login`);
  } finally {
    terminal.close();
  }
}

main()
  .catch((error: unknown) => {
    console.error(`\n${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  })
  .finally(closeDb);
