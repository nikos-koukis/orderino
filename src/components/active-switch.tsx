"use client";

import { useOptimistic, useState, useTransition } from "react";
import { Switch } from "@/components/ui/switch";
import { el } from "@/i18n/el";
import type { ActionResult } from "@/lib/action-result";

interface ActiveSwitchProps {
  active: boolean;
  label: string;
  onToggle: (active: boolean) => Promise<ActionResult>;
}

/** Flips at once and goes back, with a message, when the server refuses. */
export function ActiveSwitch({ active, label, onToggle }: ActiveSwitchProps) {
  const [shownActive, setShownActive] = useOptimistic(active);
  const [error, setError] = useState<string | null>(null);
  const [, startToggle] = useTransition();

  function toggle(nextActive: boolean): void {
    setError(null);
    startToggle(async () => {
      setShownActive(nextActive);
      try {
        const result = await onToggle(nextActive);
        if (!result.ok) setError(result.message);
      } catch {
        setError(el.common.connectionError);
      }
    });
  }

  return (
    <div className="flex items-center gap-2">
      {error && (
        <p role="alert" className="text-sm font-semibold text-missing">
          {error}
        </p>
      )}
      <Switch checked={shownActive} onCheckedChange={toggle} aria-label={label} />
    </div>
  );
}
