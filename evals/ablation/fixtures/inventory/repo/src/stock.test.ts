import { expect, test } from "bun:test";
import { available } from "./stock.ts";

test("available excludes reserved stock", () => {
  expect(
    available({ sku: "A", quantity: 8, reserved: 3, unitPriceCents: 125 }),
  ).toBe(5);
});
