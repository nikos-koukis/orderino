import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

/** Creates the tables in the test database. Refuses any database that is not clearly a test one. */
export default function setup(): void {
  if (!process.env.TEST_DATABASE_URL && existsSync(".env")) process.loadEnvFile(".env");
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL is missing, see .env.example");
  if (!new URL(url).pathname.endsWith("_test")) {
    throw new Error("The name of the test database must end in _test, because its rows are deleted");
  }
  process.env.DATABASE_URL = url;
  execFileSync("npx", ["drizzle-kit", "push", "--force"], { env: process.env, stdio: "pipe" });
}
