"use client";

import { PrinterIcon } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { el } from "@/i18n/el";

/** Copies the open tab as text for Viber or WhatsApp, or prints it. */
export function SummaryActions({ text }: { text: string }) {
  return (
    <div className="mb-5 flex flex-wrap gap-2 print:hidden">
      <CopyButton text={text} label={el.dashboard.copyText} />
      <Button type="button" variant="outline" onClick={() => window.print()}>
        <PrinterIcon />
        {el.dashboard.print}
      </Button>
    </div>
  );
}
