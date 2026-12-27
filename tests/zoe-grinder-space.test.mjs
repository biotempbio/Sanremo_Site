import test from "node:test";
import assert from "node:assert/strict";
import { grinderSpace } from "../lib/zoe-grinder-space.mjs";

test("Two-group Zoe body widths leave different grinder space on the same counter", () => {
  const rows = grinderSpace("1200", "100", "300");
  assert.deepEqual(rows.map(row => [row.model, row.body, row.space, row.balance]), [
    ["compact", 530, 570, 270], ["competition", 720, 380, 80],
  ]);
});

test("Zoe counter separates grinder shortage from body overhang and accepts an exact fit", () => {
  const narrow = grinderSpace("1000", "100", "300");
  assert.equal(narrow[0].balance, 70);
  assert.equal(narrow[1].balance, -120);
  assert.equal(grinderSpace("1120", "100", "300")[1].balance, 0);
  assert.equal(grinderSpace("600", "100", "100")[0].space, -30);
  assert.equal(grinderSpace("530", "0", "100")[0].space, 0);
});

test("Unfinished and inconsistent Zoe measurements do not give a positive fit", () => {
  for (const bad of ["", "-5", "10,5", "1e3", "1 200", "100000", "0", "100"]) {
    assert.equal(grinderSpace(bad, "100", "250"), null);
  }
  assert.equal(grinderSpace("1000", "", "300"), null);
  assert.equal(grinderSpace("1000", "0", "0"), null);
});

test("Racer and D8 PRO counter examples use the axes of two-group drawings", async () => {
  const { createRequire } = await import("node:module");
  const require = createRequire(import.meta.url);
  require("tsx/cjs");
  const { verifiedCoreDimensions } = require("../lib/comparison-specifications.ts");
  const { readFileSync } = require("node:fs");
  const text = readFileSync(new URL("../app/components/FamilyTrials.tsx", import.meta.url), "utf8");
  const pro = verifiedCoreDimensions("d8-pro", 2, null);
  const racer = verifiedCoreDimensions("cafe-racer", 2, null);
  for (const machine of [pro, racer]) {
    assert.ok(text.includes(`шириной ${machine.w} мм и глубиной ${machine.d} мм`));
  }
  assert.ok(text.includes(`останется ${600 - pro.d} мм`));
  assert.ok(text.includes(`не хватит ${racer.d - 600} мм`));
});
