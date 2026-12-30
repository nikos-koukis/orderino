const priceFormat = new Intl.NumberFormat("el-GR", { style: "currency", currency: "EUR" });

/** Reads a price field. Empty means "no price"; anything unreadable becomes NaN, which validation refuses. */
export function parsePrice(text: string): number | null {
  const trimmed = text.trim();
  return trimmed === "" ? null : Number(trimmed.replace(",", "."));
}

/** For the input field: 1,20 */
export function toPriceText(price: number | null): string {
  return price === null ? "" : price.toFixed(2).replace(".", ",");
}

/** For display: 1,20 € */
export function formatPrice(price: number): string {
  return priceFormat.format(price);
}
