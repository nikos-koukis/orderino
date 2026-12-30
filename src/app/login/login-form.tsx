"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { el } from "@/i18n/el";
import { submitLogin, type LoginState } from "./actions";

const initialState: LoginState = { error: null, email: "" };

export function LoginForm() {
  const [state, formAction, isPending] = useActionState(submitLogin, initialState);

  return (
    <form action={formAction} className="grid gap-5">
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
        <Input id="password" name="password" type="password" autoComplete="current-password" required maxLength={72} />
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
