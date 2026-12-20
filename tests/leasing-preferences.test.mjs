import test from "node:test";
import assert from "node:assert/strict";
import { leasePreferences } from "../app/leasing/equipment-cost.mjs";

test("lease: preferences are optional and follow a changed equipment subtotal", () => {
  assert.equal(leasePreferences(125000, "", ""), "");
  assert.equal(leasePreferences(125000, "", "24"), "Пожелания к расчёту — срок 24 мес.");
  for (const [price, amount] of [[125000, 25000], [270000, 54000]]) {
    assert.equal(leasePreferences(price, "20", "36").replace(/\s/g,""), `Пожеланиякрасчёту—аванс20%(≈${amount}₽),срок36мес.`);
  }
});
test("lease: exclude incomplete terms and unpriced packages", () => {
  for (const bad of [0, NaN, -1, Infinity]) assert.equal(leasePreferences(bad, "10", "36"), "");
  assert.equal(leasePreferences(1000, "100", "0"), "");
  assert.equal(leasePreferences(1000, "-1", "1.5"), "");
  assert.match(leasePreferences(1000, "0", ""), /аванс 0%/);
});
