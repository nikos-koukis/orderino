export const MAX_QUANTITY = 9999;
export const MAX_QUANTITY_LENGTH = 7;

// Greek keyboards type a comma for decimals. A trailing separator is allowed while typing.
const QUANTITY_TEXT = /^\d{0,4}([.,]\d{0,2})?$/;

const quantityFormat = new Intl.NumberFormat("el-GR", { maximumFractionDigits: 2 });
const quantityTextFormat = new Intl.NumberFormat("el-GR", { maximumFractionDigits: 2, useGrouping: false });

export function isQuantityText(text: string): boolean {
  return QUANTITY_TEXT.test(text);
}

/** Reads what the user typed. Empty means zero. */
export function parseQuantity(text: string): number {
  const value = Number(text.replace(",", "."));
  return Number.isFinite(value) ? value : 0;
}

/** Adding decimals drifts (0.1 + 0.2), so every sum is rounded back to two decimals. */
export function addQuantities(left: number, right: number): number {
  return Math.round((left + right) * 100) / 100;
}

/** For display: 1.250,5 */
export function formatQuantity(value: number): string {
  return quantityFormat.format(value);
}

/** For the input field: no thousands separator, empty for zero so there is nothing to delete before typing. */
export function toQuantityText(value: number): string {
  return value === 0 ? "" : quantityTextFormat.format(value);
}
