import test from "node:test";
import assert from "node:assert/strict";
import { matchingExecutions } from "../app/products/catalogSelection.mjs";

const executions = [
  { code: "a", free: 8, groups: 1, rrp: 400000, options: [] },
  { code: "b", free: 0, groups: 2, rrp: 480000, options: ["Cold Touch"] },
  { code: "c", free: 4, groups: 2, rrp: 700000, options: ["AutoSteam"] },
  { code: "d", free: 0, groups: 3, rrp: 950000, options: [] },
];
const select = (params) => matchingExecutions(executions, {
  groups: [], options: [], bands: [], stockOnly: false, ...params
}).map((x) => x.code);

test("matching SKU must have the chosen group count and stock together", () => {
  assert.deepEqual(select({ groups: ["3"], stockOnly: true }), []);
  assert.deepEqual(select({ groups: ["2"] }), ["c", "b"]);
  assert.deepEqual(select({ groups: ["1", "3"] }), ["a", "d"]);
});
test("group and price band apply to the same execution at price boundaries", () => {
  assert.deepEqual(select({ groups: ["2"], bands: [{ min: 450000, max: 700000 }] }), ["b"]);
  assert.deepEqual(select({ groups: ["2"], bands: [{ min: 700000, max: 1000000 }] }), ["c"]);
  assert.deepEqual(select({ groups: ["1"], bands: [{ min: 700000, max: Infinity }] }), []);
});
test("different variants cannot supply each other's options or availability", () => {
  assert.deepEqual(select({ options: ["Cold Touch", "AutoSteam"] }), []);
  assert.deepEqual(select({ options: ["Cold Touch"], stockOnly: true }), []);
});
