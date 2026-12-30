import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { Client } from "pg";

/**
 * Rebuilds the test database from the migrations, so the tests run on the tables production gets.
 * Refuses any database that is not clearly a test one.
 */
export default async function setup(): Promise<void> {
  if (!process.env.TEST_DATABASE_URL && existsSync(".env")) process.loadEnvFile(".env");
  const url = process.env.TEST_DATABASE_URL;
  if (!url) throw new Error("TEST_DATABASE_URL is missing, see .env.example");
  if (!new URL(url).pathname.endsWith("_test")) {
    throw new Error("The name of the test database must end in _test, because everything in it is deleted");
  }
  process.env.DATABASE_URL = url;
  const client = new Client({ connectionString: url });
  await client.connect();
  await client.query("drop schema if exists drizzle cascade; drop schema public cascade; create schema public");
  await client.end();
  execFileSync("npx", ["drizzle-kit", "migrate"], { env: process.env, stdio: "pipe" });
}
