import { describe, expect, it } from "vitest";
import { addQuantities, formatQuantity, isQuantityText, parseQuantity, toQuantityText } from "@/lib/quantity";
import { parsePrice, toPriceText } from "@/lib/price";

describe("quantity text", () => {
  it.each([
    ["", 0],
    ["0", 0],
    ["40", 40],
    ["2,5", 2.5],
    ["2.5", 2.5],
    ["2,", 2],
    [",", 0],
  ])("reads %j as %d", (text, expected) => expect(parseQuantity(text)).toBe(expected));

  it.each(["", "2,", "2,55", "9999"])("lets the user type %j", (text) => expect(isQuantityText(text)).toBe(true));
  it.each(["-1", "1e3", "abc", "2,555", "10000", "1.2.3", " 5"])("blocks %j", (text) =>
    expect(isQuantityText(text)).toBe(false),
  );

  it("shows an empty field for zero and a comma for decimals", () => {
    expect(toQuantityText(0)).toBe("");
    expect(toQuantityText(2.5)).toBe("2,5");
    expect(toQuantityText(1250)).toBe("1250");
  });

  it("groups thousands for display", () => expect(formatQuantity(1250.5)).toBe("1.250,5"));
  it("adds decimals without drift", () => expect(addQuantities(0.1, 0.2)).toBe(0.3));
});

describe("price text", () => {
  it("keeps an empty price empty", () => expect(parsePrice("  ")).toBeNull());
  it("reads a comma", () => expect(parsePrice("1,20")).toBe(1.2));
  it("turns garbage into NaN so validation refuses it", () => expect(parsePrice("abc")).toBeNaN());
  it("writes two decimals", () => {
    expect(toPriceText(1.2)).toBe("1,20");
    expect(toPriceText(null)).toBe("");
  });
});
