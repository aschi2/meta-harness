import { expect, test } from "bun:test";
import { InventoryError } from "./errors.ts";

test("domain errors have a stable name", () => {
  expect(new InventoryError("invalid").name).toBe("InventoryError");
});
