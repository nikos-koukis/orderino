import { describe, expect, it } from "vitest";
import { getProductTotals, toDeliveryText, toProductionText, type ClientDelivery, type DeliveryLine } from "@/lib/order-summary";

const beef = { productId: "beef", productName: "Μοσχαρίσιο", unitLabel: "τεμ.", sortOrder: 1 };
const mince = { productId: "mince", productName: "Κιμάς", unitLabel: "κιλό", sortOrder: 2 };

function delivery(clientName: string, state: ClientDelivery["state"], lines: DeliveryLine[], notes: string | null = null): ClientDelivery {
  return { clientId: clientName, clientName, phone: null, state, notes, updatedAt: null, lines };
}

const deliveries = [
  delivery("Το Στέκι", "ordered", [{ ...mince, quantity: 0.1 }]),
  delivery("Burger House", "ordered", [{ ...beef, quantity: 40 }, { ...mince, quantity: 0.2 }], "πριν τις 10:00"),
  delivery("Grill Corner", "cancelled", []),
  delivery("Street Food 24", "missing", []),
];

describe("order summary", () => {
  it("adds up each product and counts its clients, in the supplier's product order", () => {
    expect(getProductTotals(deliveries)).toEqual([
      { ...beef, total: 40, clientCount: 1 },
      { ...mince, total: 0.3, clientCount: 2 },
    ]);
  });

  it("does not change the deliveries it reads", () => {
    const before = structuredClone(deliveries);
    getProductTotals(deliveries);
    expect(deliveries).toEqual(before);
  });

  it("writes the production text", () => {
    expect(toProductionText("2026-12-31", deliveries)).toBe(
      "Παραγωγή για Πέμπτη 31 Δεκεμβρίου\n• Μοσχαρίσιο: 40 τεμ.\n• Κιμάς: 0,3 κιλό\nΠαρήγγειλαν 2 πελάτες",
    );
  });

  it("writes the delivery text with notes, cancelled and missing clients", () => {
    expect(toDeliveryText("2026-12-31", deliveries)).toBe(
      [
        "Παραδόσεις Πέμπτη 31 Δεκεμβρίου",
        "Το Στέκι\n• Κιμάς: 0,1 κιλό",
        "Burger House\n• Μοσχαρίσιο: 40 τεμ.\n• Κιμάς: 0,2 κιλό\nΣημείωση: πριν τις 10:00",
        "Ακύρωσαν: Grill Corner",
        "Δεν έχουν παραγγείλει: Street Food 24",
      ].join("\n\n"),
    );
  });

  it("says so when there are no orders", () => {
    expect(toProductionText("2026-12-31", [])).toContain("Δεν υπάρχουν παραγγελίες");
  });
});
