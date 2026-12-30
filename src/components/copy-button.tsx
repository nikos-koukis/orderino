"use client";

import { CheckIcon, CopyIcon, TriangleAlertIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { el } from "@/i18n/el";

const FEEDBACK_MS = 2_000;

const CopyState = { Idle: "idle", Copied: "copied", Failed: "failed" } as const;
type CopyState = (typeof CopyState)[keyof typeof CopyState];

const icons = { idle: CopyIcon, copied: CheckIcon, failed: TriangleAlertIcon };

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<CopyState>(CopyState.Idle);
  const Icon = icons[state];

  useEffect(() => {
    if (state === CopyState.Idle) return;
    const timer = setTimeout(() => setState(CopyState.Idle), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy(): Promise<void> {
    try {
      // Missing on plain http (except localhost), and the user can refuse it
      await navigator.clipboard.writeText(text);
      setState(CopyState.Copied);
    } catch {
      setState(CopyState.Failed);
    }
  }

  const labels = { idle: label, copied: el.dashboard.copied, failed: el.dashboard.copyFailed };
  return (
    <Button type="button" variant="outline" onClick={copy}>
      <Icon />
      <span aria-live="polite">{labels[state]}</span>
    </Button>
  );
}
