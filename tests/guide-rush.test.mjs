import test from "node:test";
import assert from "node:assert/strict";
import { rushTest } from "../app/guide/kofemashina-dlya-kofejni/rush-test.mjs";

const wave = [["4", "3"], ["12", "9"], ["4", "2"]];
const steady = [["7", "5"], ["7", "5"], ["6", "4"]];

test("Equal quarter-hour volumes can have very different five-minute targets", () => {
  const a = rushTest(wave, "2"), b = rushTest(steady, "2");
  for (const result of [a, b]) {
    assert.equal(result.total, 20);
    assert.equal(result.milk, 14);
    assert.equal(result.interval, 45);
  }
  assert.equal(a.peakInterval, 25);
  assert.equal(b.peakInterval, 300 / 7);
  assert.equal(a.milkInterval, 300 / 9);
  assert.deepEqual(b.peakWindows, ["0–5", "5–10"]);
});

test("An extra barista changes the available labor but not the order interval", () => {
  const alone = rushTest(wave, "1"), pair = rushTest(wave, "2");
  assert.equal(pair.staffSeconds, 50);
  assert.equal(pair.staffSeconds, alone.staffSeconds * 2);
  assert.equal(alone.peakInterval, pair.peakInterval);
});

test("Milk workload can peak outside the busiest interval or be absent", () => {
  const milk = rushTest([["9", "0"], ["6", "6"], ["1", "0"]], "1");
  assert.equal(milk.peakInterval, 300 / 9);
  assert.equal(milk.milkInterval, 50);
  assert.equal(rushTest(Array(3).fill(["2", "0"]), "1").milkInterval, null);
});

test("Reject incomplete, contradictory, empty and invalid shift counts", () => {
  for (const bad of [["1", "2"], ["1.2", "1"], ["0", ""], ["-1", "0"], ["0","0"], ["1000","1"]]) {
    assert.ok(rushTest(Array(3).fill(bad), "2").error);
  }
  assert.ok(rushTest(wave, "0").error);
  assert.ok(rushTest([], "1").error);
});
