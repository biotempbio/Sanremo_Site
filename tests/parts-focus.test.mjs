import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("tsx/cjs");
const { sections, byType, byModel } = require("../app/parts/sections.ts");

test("Part catalogue cross-links always land on the same position in a matching static section", () => {
  for (const section of sections) {
    const html = readFileSync("out/parts/" + section.slug + "/index.html", "utf8");
    const rows = new Map([...html.matchAll(/<tr[^>]*data-part-code="([^"]+)"[^>]*>(.*?)<\/tr>/gs)].map(([,code,row]) => [code,row]));
    for (const item of section.items) {
      const destinations = [...rows.get(item.code).matchAll(/href="\/parts\/([^/]+)\/#part-([^"]+)"/g)];
      const expected = (section.model ? byType : byModel).filter(other =>
        other.slug !== section.slug && other.items.some(p => p.code === item.code));
      assert.deepEqual(destinations.map(([,slug,code]) => slug + "/" + code).sort(),
        expected.map(other => other.slug + "/" + item.code).sort(), section.slug + " " + item.code);
    }
  }
});
