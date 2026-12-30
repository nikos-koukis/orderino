"use client";

import type { ReactNode } from "react";
import { FormDialog, FormField } from "@/components/form-dialog";
import type { Product } from "@/db/schema";
import { el } from "@/i18n/el";
import { parsePrice, toPriceText } from "@/lib/price";
import { saveProduct } from "./actions";

interface ProductDialogProps {
  /** Null creates a new product. */
  product: Product | null;
  nextSortOrder: number;
  trigger: ReactNode;
}

export function ProductDialog({ product, nextSortOrder, trigger }: ProductDialogProps) {
  return (
    <FormDialog
      title={product ? el.products.editTitle : el.products.add}
      trigger={trigger}
      onSubmit={(data) =>
        saveProduct(product?.id ?? null, {
          name: String(data.get("name")),
          unitLabel: String(data.get("unitLabel")),
          defaultPrice: parsePrice(String(data.get("defaultPrice"))),
          sortOrder: Number(data.get("sortOrder")),
        })
      }
    >
      <FormField name="name" label={el.products.name} defaultValue={product?.name} required maxLength={100} autoComplete="off" />
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField
          name="unitLabel"
          label={el.products.unitLabel}
          placeholder={el.products.unitPlaceholder}
          defaultValue={product?.unitLabel}
          required
          maxLength={20}
          autoComplete="off"
        />
        <FormField
          name="defaultPrice"
          label={el.products.price}
          hint={el.products.priceHint}
          defaultValue={toPriceText(product?.defaultPrice ?? null)}
          inputMode="decimal"
          pattern="\d{1,5}([.,]\d{1,2})?"
          autoComplete="off"
          className="text-right"
        />
      </div>
      <FormField
        name="sortOrder"
        label={el.products.sortOrder}
        hint={el.products.sortOrderHint}
        type="number"
        min={0}
        max={9999}
        step={1}
        required
        defaultValue={product?.sortOrder ?? nextSortOrder}
        className="text-right"
      />
    </FormDialog>
  );
}
