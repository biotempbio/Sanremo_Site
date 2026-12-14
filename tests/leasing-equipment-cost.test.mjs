import test from "node:test";
import assert from "node:assert/strict";
import { equipmentCost } from "../app/leasing/equipment-cost.mjs";

test("equipment price is multiplied only by the chosen number of units", () => {
  assert.deepEqual(equipmentCost(630000, "2"), { state: "ready", total: 1260000 });
  assert.equal(equipmentCost(10, "999").total, 9990);
  assert.equal(equipmentCost(10, "1").total, 10);
});
test("invalid count and unavailable price never produce a zero quote", () => {
  for (const count of ["", "0", "1000", "1.5", "-1", "3e2", " 1"]) {
    assert.equal(equipmentCost(100, count).state, "quantity");
  }
  for (const cost of [undefined, null, 0, -1, NaN, Infinity, Number.MAX_SAFE_INTEGER]) {
    assert.equal(equipmentCost(cost, "2").state, "quote");
  }
});
