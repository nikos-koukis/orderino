"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { el } from "@/i18n/el";
import type { DemoLogin } from "@/lib/demo-login";
import { submitLogin, type LoginState } from "./actions";

interface LoginFormProps {
  /** Shown and filled in on a demo site, null everywhere else. */
  demo: DemoLogin | null;
}

export function LoginForm({ demo }: LoginFormProps) {
  const initialState: LoginState = { error: null, email: demo?.email ?? "" };
  const [state, formAction, isPending] = useActionState(submitLogin, initialState);

  return (
    <form action={formAction} className="grid gap-5">
      {demo && (
        <div className="grid gap-2 rounded-md border border-border px-4 py-3">
          <p className="font-semibold">{el.login.demoHint}</p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3">
            <dt>{el.login.email}</dt>
            <dd className="font-semibold break-all">{demo.email}</dd>
            <dt>{el.login.password}</dt>
            <dd className="font-semibold break-all">{demo.password}</dd>
          </dl>
        </div>
      )}
      <div className="grid gap-2">
        <Label htmlFor="email">{el.login.email}</Label>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          maxLength={254}
          defaultValue={state.email}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">{el.login.password}</Label>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          maxLength={72}
          defaultValue={demo?.password}
        />
      </div>
      {state.error && (
        <p role="alert" className="font-semibold text-missing">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={isPending}>
        {isPending ? el.login.submitting : el.login.submit}
      </Button>
    </form>
  );
}
