"use client";

import { ActiveSwitch } from "@/components/active-switch";
import { DeleteButton } from "@/components/delete-button";
import type { Product } from "@/db/schema";
import { el } from "@/i18n/el";
import { formatPrice } from "@/lib/price";
import { cn } from "@/lib/utils";
import { removeProduct, setProductActive } from "./actions";
import { ProductDialog } from "./product-dialog";

export function ProductRow({ product }: { product: Product }) {
  return (
    <li className="relative flex items-center gap-4 py-3 hover:bg-muted">
      <span className="w-8 shrink-0 text-right font-figures text-2xl font-bold text-muted-foreground tabular-nums">
        {product.sortOrder}
      </span>
      <div className="min-w-0 flex-1">
        <ProductDialog
          product={product}
          nextSortOrder={product.sortOrder}
          trigger={
            // The ::after covers the whole row, so a tap anywhere opens the edit form
            <button
              type="button"
              className={cn(
                "text-left text-lg leading-snug font-semibold wrap-break-word outline-none after:absolute after:inset-0 focus-visible:after:ring-3 focus-visible:after:ring-ring",
                !product.active && "text-muted-foreground line-through",
              )}
            >
              {product.name}
            </button>
          }
        />
        <p className="text-muted-foreground">
          {product.unitLabel}
          {product.defaultPrice !== null && <span className="ml-3">{formatPrice(product.defaultPrice)}</span>}
        </p>
      </div>
      <div className="relative z-10 flex shrink-0 items-center gap-2">
        <ActiveSwitch
          active={product.active}
          label={el.products.toggle(product.name)}
          onToggle={(active) => setProductActive(product.id, active)}
        />
        <DeleteButton
          itemName={product.name}
          title={el.products.deleteTitle(product.name)}
          description={el.products.deleteDescription}
          onDelete={() => removeProduct(product.id)}
        />
      </div>
    </li>
  );
}
