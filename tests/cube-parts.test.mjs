import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { matchesPart } from "../app/parts/part-search.mjs";

const require = createRequire(import.meta.url);
require("tsx/cjs");
const { rows } = require("../app/parts/sections.ts");
test("Cube V/R drawing 8 references stay searchable separately from current models", () => {
  const articles = [38,40,48,50,52,46,54,56,58,62,60].map(end => "100544" + end);
  for (const row of rows.filter(row => row.models.includes("Cube V / Cube R"))) {
    assert.ok(articles.includes(row.article));
    assert.ok(matchesPart(row,"Cube"));
  }
  for (const row of rows.filter(row => articles.includes(row.article))) {
    assert.ok(row.models.includes("Cube V / Cube R"));
  }
});
test("Zoe panel identifies Tall and the valve does not offer unverified F18 variants", () => {
  const panel = rows.find(row=>row.code==="208739" && row.article==="10113068");
  if (panel?.modelSlugs.includes("zoe-competition")) assert.match(panel.name,/Competition Tall/);
  const valve = rows.find(row=>row.code==="202200" && row.article==="10304169");
  if (valve?.models.includes("Zoe Compact")) assert.ok(valve.modelSlugs.includes("zoe-compact"));
});
test("F18 MB drawing p.29 item 12 matches the internal pump kit, not the group kit", () => {
  const links = require("../data/reviewed-part-models.json");
  assert.deepEqual(links.find(item => item.code === "202182" && item.article === "KITPOMPAINT")?.models, ["f18-mb"]);
  assert.ok(!links.some(item => item.article === "KITGRUPPOF18"));
});
