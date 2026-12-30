import { parseQuantity, toQuantityText } from "./quantity";

export const MAX_NOTES_LENGTH = 500;

/** What the client has on screen: the raw text of each quantity field, plus the notes. */
export interface OrderDraft {
  /** Product id to field text. Products without a quantity are missing or empty. */
  quantities: Record<string, string>;
  notes: string;
}

export interface OrderQuantity {
  productId: string;
  quantity: number;
}

export function toQuantityTexts(items: readonly OrderQuantity[]): Record<string, string> {
  return Object.fromEntries(items.map((item) => [item.productId, toQuantityText(item.quantity)]));
}

/** Only the products with a quantity above zero. */
export function getOrderedItems(draft: OrderDraft): OrderQuantity[] {
  const items: OrderQuantity[] = [];
  for (const [productId, text] of Object.entries(draft.quantities)) {
    const quantity = parseQuantity(text);
    if (quantity > 0) items.push({ productId, quantity });
  }
  return items;
}

/** True when both drafts would send the same order ("2" and "2,0" are the same quantity). */
export function isSameOrder(left: OrderDraft, right: OrderDraft): boolean {
  if (left.notes.trim() !== right.notes.trim()) return false;
  const leftItems = getOrderedItems(left);
  const rightItems = new Map(getOrderedItems(right).map((item) => [item.productId, item.quantity]));
  return (
    leftItems.length === rightItems.size &&
    leftItems.every((item) => rightItems.get(item.productId) === item.quantity)
  );
}
