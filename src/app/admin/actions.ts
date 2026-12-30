"use server";

import { redirect } from "next/navigation";
import { logOut } from "@/server/auth";

export async function submitLogOut(): Promise<void> {
  await logOut();
  redirect("/login");
}
