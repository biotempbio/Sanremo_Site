import { test } from "node:test";
import assert from "node:assert/strict";
import { budgetSelection, budgetLeasePath } from "../app/leasing/equipment-cost.mjs";

const options = [
  {slug: "machine", variants: [{codes: ["A", "A B"]}]},
  {slug: "x-one", variants: [{codes: ["C", "D"]}]},
];
const link = () => new URL(budgetLeasePath("A B", "2", "D", "4"), "https://example.org");

test("Opening budget transfers exact equipment codes and quantities without prices", () => {
  const url = link();
  assert.equal(url.pathname, "/leasing/");
  assert.equal(url.hash, "#leasing-calculator");
  url.searchParams.set("price", "1");
  assert.deepEqual(budgetSelection(url.searchParams, options), {sku:"A B", grinder:"D", quantity:"2", mills:"4"});
});

test("Stale kits and invalid quantities cannot silently turn into partial quotes", () => {
  for (const [field, value] of [["sku","C"], ["grinder","A"], ["grinder","gone"], ["quantity","0"], ["mills","100"], ["mills","1.5"]]) {
    const params = link().searchParams;
    params.set(field, value);
    assert.equal(budgetSelection(params, options), null);
  }
});
