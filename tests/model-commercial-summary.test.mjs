import assert from "node:assert/strict";
import test from "node:test";
import { modelCommercialSummary } from "../lib/model-commercial-summary.ts";

const sku = (rrp, free, availability) => ({ rrp, free, availability });

test("Zoe: 83 stock units at 395900, order-only price starts at 383900", () => {
  const rows = [
    sku(395900, 10, "in_stock"), sku(395900, 73, "in_stock"),
    sku(462900, 0, "on_order"), sku(462900, 0, "on_order"),
    sku(383900, 0, "on_order"), sku(383900, 0, "on_order"),
  ];
  const expected = { stock: { priceFrom: 395900, units: 83 }, order: { priceFrom: 383900 } };
  assert.deepEqual(modelCommercialSummary(rows), expected);
  assert.deepEqual(modelCommercialSummary(rows.reverse()), expected);
});

test("stock and order prices only consider priced SKUs in their own group", () => {
  assert.deepEqual(modelCommercialSummary([
    sku(0, 2, "limited"), sku(720000, 3, "in_stock"), sku(600000, 1, "limited"),
    sku(0, 0, "on_order"), sku(550000, 0, "on_order"), sku(1, 0, "reserved"),
  ]), { stock: { priceFrom: 600000, units: 6 }, order: { priceFrom: 550000 } });
});

test("order-only and stock-only models preserve their own status and missing prices", () => {
  assert.deepEqual(modelCommercialSummary([sku(383900, 0, "on_order")]),
    { stock: null, order: { priceFrom: 383900 } });
  assert.deepEqual(modelCommercialSummary([sku(0, 1, "limited")]),
    { stock: { priceFrom: null, units: 1 }, order: null });
});

test("a reserved or missing SKU does not become an offer", () => {
  assert.deepEqual(modelCommercialSummary([sku(395900, 0, "reserved")]), { stock: null, order: null });
  assert.deepEqual(modelCommercialSummary([]), { stock: null, order: null });
});
