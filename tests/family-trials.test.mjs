import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { cupFit } from "../lib/zoe-cup-fit.mjs";

test("Zoe cup clearance accounts for the scale and optional stand in millimetres", () => {
  assert.equal(cupFit("149", "120", "20", "0"), 9);
  assert.equal(cupFit("149", "120", "20", "10"), -1);
  assert.equal(cupFit("85", "75", "10", "0"), 0);
  assert.equal(cupFit("85", "75,5", "9.4", "0"), 0.1);
});

test("Unknown or invalid cup dimensions do not yield a fit", () => {
  for (const x of ["", "0", "Tall", "-1", "149x", "10.01"]) assert.equal(cupFit(x, "120", "20", "0"), null);
  assert.equal(cupFit("149", "", "20", "0"), null);
  assert.equal(cupFit("149", "120", "", "0"), null);
  assert.equal(cupFit("149", "120", "20", "-10"), null);
});

test("Racer annotated photographs belong to the named installations", () => {
  const projects = JSON.parse(readFileSync(new URL("../data/cases.json", import.meta.url)));
  for (const [slug,file] of [["litsey","04.webp"],["notik","photo-2.webp"]]) {
    const project = projects.find(entry => entry.slug === slug);
    assert.equal(project.model.family, "cafe-racer");
    const photo = project.photos.find(p => p.value.endsWith("/"+slug+"/"+file));
    assert.ok(photo?.alt);
    assert.ok(existsSync(new URL("../public"+photo.value, import.meta.url)));
  }
});
