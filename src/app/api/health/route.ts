import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { getDb } from "@/db";

/** For the container health check and uptime monitoring. Public, so it never says what is wrong. */
export async function GET(): Promise<Response> {
  await connection();
  try {
    await getDb().execute(sql`select 1`);
    return Response.json({ status: "ok" });
  } catch (error) {
    console.error("Health check failed", error);
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}
