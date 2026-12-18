import test from "node:test";
import assert from "node:assert/strict";
import { initialGroup, preferred, preferredGrinder } from "../app/products/catalogSelection.mjs";

const black = { groups: 2, code: "167328", color: "Чёрная", free: 0 };
const naked = { ...black, code: "208791", free: 2 };

test("a single available unit wins over a sold out default colour", () => {
  const white = { ...black, color: "Белая", free: 1 };
  assert.equal(preferred([black, white], "opera"), white);
  assert.equal(preferred([black, naked, { ...black, code: "211503" }], "cafe-racer"), naked);
  assert.equal(preferred([], "opera"), undefined);
});

test("choose an available group before applying model preferences", () => {
  const three = { ...black, groups: 3, free: 1 };
  assert.equal(initialGroup([black, three], "f18-mb"), 3);
  assert.equal(initialGroup([three, naked], "cafe-racer"), 2);
  assert.equal(initialGroup([{ ...three, free: 0 }, black], "f18-mb"), 2);
  assert.equal(initialGroup([], "you"), null);
});

test("X-One switches to White when only White is stocked", () => {
  const nero = { color: "Nero", availability: "on_order" };
  const white = { color: "White", availability: "limited" };
  assert.equal(preferredGrinder([nero, white]), white);
  assert.equal(preferredGrinder([nero, {...white, availability: "on_order"}]), nero);
});
