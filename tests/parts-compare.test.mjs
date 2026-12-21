import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("tsx/cjs");
const { sections } = require("../app/parts/sections.ts");
const { compareParts } = require("../app/parts/compare.ts");

test("Each parts section compares two distinct local articles with fail-closed links", () => {
  const questions = new Set();
  for (const {slug,items} of sections) {
    const pair = compareParts(slug, items);
    if (!pair) continue; // catalogue entries can be withdrawn
    assert.ok(!questions.has(pair.question),slug);
    questions.add(pair.question);
    assert.equal(new Set(pair.links.map(row=>row.code)).size,2);
    for(const {code,article} of pair.links) {
      const row = items.find(row=>row.code===code);
      assert.ok(row.article.split(/[,;/]/).some(s=>s.trim()===article));
      assert.equal(compareParts(slug,items.filter(r=>r!==row)),undefined);
      assert.equal(compareParts(slug,[...items,row]),undefined);
    }
  }
  assert.ok(questions.size);
});
