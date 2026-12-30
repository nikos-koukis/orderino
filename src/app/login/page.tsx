import type { Metadata } from "next";
import { el } from "@/i18n/el";
import { getPrefilledDemoLogin } from "@/lib/demo-login";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: el.login.metaTitle };

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6 py-12">
      <h1 className="mb-6 font-figures text-4xl leading-tight font-bold">{el.login.title}</h1>
      <LoginForm demo={getPrefilledDemoLogin()} />
    </main>
  );
}
