import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { exactPartCode, matchesPart } from "../app/parts/part-search.mjs";

const require = createRequire(import.meta.url);
require("tsx/cjs");
const { sections, byType, rows } = require("../app/parts/sections.ts");
const { selection } = require("../app/parts/selection.ts");

test("Every catalogue code has a single owning type and resolves by exact code", () => {
  const codes = byType.flatMap(type => type.items.map(item => item.code));
  assert.equal(new Set(codes).size, rows.length);
  assert.equal(codes.length, rows.length);
  for (const part of rows) {
    assert.ok(matchesPart(part, part.code) && exactPartCode(part, part.code), part.code);
  }
});

test("Every selection example finds one part and disappears if it is removed or ambiguous", () => {
  for (const {slug, items} of sections) {
    const example = selection(slug, items);
    if (!example) continue;
    const hits = items.filter(item => matchesPart(item, example.article));
    assert.equal(hits.length, 1, slug);
    assert.ok(exactPartCode(hits[0], example.article));
    assert.equal(selection(slug, items.filter(item => item !== hits[0])), undefined);
    assert.equal(selection(slug, [...items, hits[0]]), undefined);
  }
});
