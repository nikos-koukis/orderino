import type { Metadata } from "next";
import { PlusIcon } from "lucide-react";
import { ListPage } from "@/components/list-page";
import { Button } from "@/components/ui/button";
import { getDb } from "@/db";
import { el } from "@/i18n/el";
import { requireSupplier } from "@/server/auth";
import { listProducts } from "@/server/products";
import { ProductDialog } from "./product-dialog";
import { ProductRow } from "./product-row";

export const metadata: Metadata = { title: el.products.metaTitle };

export default async function ProductsPage() {
  const supplier = await requireSupplier();
  const products = await listProducts(getDb(), supplier.id);
  // The list is sorted, so the last product has the highest number
  const nextSortOrder = (products.at(-1)?.sortOrder ?? 0) + 1;

  return (
    <ListPage
      title={el.products.title}
      description={el.products.description}
      emptyTitle={el.products.empty}
      emptyHint={el.products.emptyHint}
      isEmpty={products.length === 0}
      addButton={
        <ProductDialog
          product={null}
          nextSortOrder={nextSortOrder}
          trigger={
            <Button>
              <PlusIcon />
              {el.products.add}
            </Button>
          }
        />
      }
    >
      {products.map((product) => (
        <ProductRow key={product.id} product={product} />
      ))}
    </ListPage>
  );
}
