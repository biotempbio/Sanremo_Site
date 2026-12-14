import test from "node:test";
import assert from "node:assert/strict";
import { openingBudget, peakLoad } from "../lib/cafe-planning.mjs";

test("Peak interval in the guide, black coffee only and milk only", () => {
  const actual = peakLoad(["15", "12", "6"]);
  assert.deepEqual(actual, { total: 18, seconds: 50, hourly: 72, milkShare: 1200 / 18 });
  assert.equal(peakLoad(["60", "0", "9999"]).milkShare, 0);
  assert.equal(peakLoad(["1", "1", "0"]).milkShare, 100);
});

test("Reject empty, fractional, negative and out-of-range values", () => {
  for (const fields of [["15", "", "2"], ["60", "0", "0"], ["0", "1", "2"], ["61", "1", "2"], ["1", "-1", "1"], ["1", "1.5", "1"], ["1", "1", "10000"]]) {
    assert.ok(peakLoad(fields).error);
  }
});

test("Unpriced costs count separately from explicit zeroes and remain independent of model choice", () => {
  assert.deepEqual(openingBudget(1000, 50, ["", "0", "10"]), { total: 1060, subtotal: 10, missing: 1 });
  assert.deepEqual(openingBudget(2000, 50, ["", "0", "10"]), { total: 2060, subtotal: 10, missing: 1 });
  assert.equal(openingBudget(100, 50, ["999999999"]).total, 1000000149);
  for (const bad of ["-1", "1.5", "1e2", "1000000000"]) assert.ok(openingBudget(100, 50, [bad]).error);
  assert.ok(openingBudget(100, 0, []).error);
  assert.ok(openingBudget(0, 50, []).error);
});
