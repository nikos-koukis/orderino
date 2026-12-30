"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { el } from "@/i18n/el";
import { addQuantities, isQuantityText, MAX_QUANTITY, MAX_QUANTITY_LENGTH, parseQuantity, toQuantityText } from "@/lib/quantity";

interface QuantityStepperProps {
  name: string;
  unitLabel: string;
  text: string;
  onChange: (text: string) => void;
}

export function QuantityStepper({ name, unitLabel, text, onChange }: QuantityStepperProps) {
  const quantity = parseQuantity(text);

  function step(change: number): void {
    const next = Math.min(MAX_QUANTITY, Math.max(0, addQuantities(quantity, change)));
    onChange(toQuantityText(next));
  }

  return (
    <li data-marked={quantity > 0} className="marker-stroke flex items-center gap-2 px-4 py-3 min-[360px]:gap-3">
      <div className="min-w-0 flex-1">
        <p className="text-lg leading-snug font-semibold wrap-break-word">{name}</p>
        <p className="text-muted-foreground">{unitLabel}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          disabled={quantity === 0}
          aria-label={el.order.decrease(name)}
          onClick={() => step(-1)}
        >
          <MinusIcon strokeWidth={3} />
        </Button>
        <input
          type="text"
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint="done"
          value={text}
          placeholder="0"
          maxLength={MAX_QUANTITY_LENGTH}
          aria-label={el.order.quantity(name, unitLabel)}
          onFocus={(event) => event.target.select()}
          onChange={(event) => {
            if (isQuantityText(event.target.value)) onChange(event.target.value);
          }}
          onKeyDown={(event) => {
            // "Done" on the phone keyboard closes the keyboard, it must not send the order
            if (event.key !== "Enter") return;
            event.preventDefault();
            event.currentTarget.blur();
          }}
          className="h-14 w-14 rounded-md bg-transparent text-center font-figures text-3xl font-bold tabular-nums outline-none placeholder:text-muted-foreground/60 focus-visible:bg-background focus-visible:ring-3 focus-visible:ring-ring min-[360px]:w-16"
        />
        <Button type="button" size="icon-lg" aria-label={el.order.increase(name)} onClick={() => step(1)}>
          <PlusIcon strokeWidth={3} />
        </Button>
      </div>
    </li>
  );
}
