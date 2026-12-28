import test from "node:test";
import assert from "node:assert/strict";
import { purchasePerCup } from "../lib/cup-cost.mjs";

test("Purchase share per cup uses actual working days and the whole term", () => {
  assert.deepEqual([50, 100, 150].map(daily => [
    purchasePerCup(450000, daily, 300, 3),
    purchasePerCup(450000, daily, 300, 5),
  ]), [[10, 6], [5, 3], [10 / 3, 2]]);
  assert.equal(purchasePerCup(123456, 100, 250, 5), 123456 / 125000);
});

test("Purchase share rejects no-charge or invalid offers and invalid sales scenarios", () => {
  for (const values of [[0, 100, 300, 3], [NaN, 100, 300, 5], [1, 0, 300, 3],
    [1, 100, 367, 3], [1, 100, 300, -1], [1, 100, 300, 1.5]]) {
    assert.throws(() => purchasePerCup(...values), RangeError);
  }
});
