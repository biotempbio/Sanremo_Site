import test from "node:test";
import assert from "node:assert/strict";
import { packageCost } from "../app/leasing/equipment-cost.mjs";

const machine = { price: 600000, quantity: "2" };
test("lease: machine and grinder counts are independent and removing the grinder resets total", () => {
  const kit = [machine, { price: 120000, quantity: "4" }];
  assert.deepEqual(packageCost(kit), { state: "ready", total: 1680000 });
  assert.deepEqual(packageCost([machine]), { state: "ready", total: 1200000 });
});
test("lease: no partial package totals for missing prices or invalid counts", () => {
  assert.equal(packageCost([]).state, "quote");
  for (const price of [0, undefined, -1, Infinity]) {
    assert.equal(packageCost([machine, { price, quantity: "1" }]).state, "quote");
  }
  for (const quantity of ["", "0", "1000", "1.5", "-1"]) {
    assert.equal(packageCost([machine, { price: 10, quantity }]).state, "quantity");
  }
  assert.equal(packageCost([machine, { price: Number.MAX_SAFE_INTEGER / 100, quantity: "1" }]).state, "quote");
});
