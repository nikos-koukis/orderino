"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { el } from "@/i18n/el";
import { cn } from "@/lib/utils";

interface DatePickerProps {
  date: string;
  today: string;
  tomorrow: string;
}

export function DatePicker({ date, today, tomorrow }: DatePickerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const shortcuts = [
    { label: el.dashboard.today, value: today },
    { label: el.dashboard.tomorrow, value: tomorrow },
  ];

  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      {shortcuts.map(({ label, value }) => (
        <Button key={label} asChild variant={value === date ? "default" : "outline"}>
          <Link href={`/admin?date=${value}`} aria-current={value === date ? "date" : undefined}>
            {label}
          </Link>
        </Button>
      ))}
      <Input
        // Remounted when the date changes elsewhere (shortcut, back button)
        key={date}
        type="date"
        defaultValue={date}
        aria-label={el.dashboard.pickDate}
        aria-busy={isPending}
        onChange={(event) => {
          const value = event.target.value;
          // Empty while the user is still typing the date
          if (value) startTransition(() => router.push(`/admin?date=${value}`));
        }}
        className={cn("w-44", isPending && "opacity-60")}
      />
      <Button asChild variant="outline">
        <Link href="/admin/history">{el.history.open}</Link>
      </Button>
    </div>
  );
}
