"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { el } from "@/i18n/el";
import { logIn, LoginResult } from "@/server/auth";
import { MAX_PASSWORD_BYTES } from "@/server/password";

const loginSchema = z.object({
  email: z.string().trim().max(254).pipe(z.email()),
  password: z
    .string()
    .min(1)
    .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES),
});

export interface LoginState {
  error: string | null;
  email: string;
}

export async function submitLogin(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  const email = String(formData.get("email") ?? "");
  // Same message as a wrong password, so the answer never says which part was wrong
  if (!parsed.success) return { error: el.login.wrongCredentials, email };

  const result = await logIn(parsed.data.email, parsed.data.password);
  if (result === LoginResult.TooManyAttempts) return { error: el.login.tooManyAttempts, email };
  if (result === LoginResult.WrongCredentials) return { error: el.login.wrongCredentials, email };
  redirect("/admin");
}
