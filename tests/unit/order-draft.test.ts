import { describe, expect, it } from "vitest";
import { getOrderedItems, isSameOrder, toQuantityTexts } from "@/lib/order-draft";

describe("order draft", () => {
  it("keeps only products with a quantity", () => {
    expect(getOrderedItems({ notes: "", quantities: { a: "2", b: "", c: "0", d: "1,5" } })).toEqual([
      { productId: "a", quantity: 2 },
      { productId: "d", quantity: 1.5 },
    ]);
  });

  it("treats different spellings of the same order as unchanged", () => {
    const sent = { notes: "πριν τις 10", quantities: toQuantityTexts([{ productId: "a", quantity: 2 }]) };
    expect(isSameOrder({ notes: " πριν τις 10 ", quantities: { a: "2,0", b: "0" } }, sent)).toBe(true);
  });

  it.each([
    ["a changed quantity", { notes: "", quantities: { a: "3" } }],
    ["an added product", { notes: "", quantities: { a: "2", b: "1" } }],
    ["a removed product", { notes: "", quantities: {} }],
    ["a swapped product", { notes: "", quantities: { b: "2" } }],
    ["changed notes", { notes: "νέο", quantities: { a: "2" } }],
  ])("notices %s", (_case, draft) => {
    expect(isSameOrder(draft, { notes: "", quantities: { a: "2" } })).toBe(false);
  });
});
