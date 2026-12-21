import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("tsx/cjs");
const { comparisonSpecifications } = require("../lib/comparison-specifications.ts");
const two = "dvuhgruppnaya-kofemashina";
const multi = "multiboylernaya-kofemashina";
const guide = slug => readFileSync("app/guide/" + slug + "/page.tsx", "utf8");

test("Counter example uses two-group width and depth from reviewed drawings", () => {
  const section = guide(two).split('id="counter-depth"')[1].split("</ul>")[0];
  for (const slug of ["zoe-competition", "d8", "cafe-racer"]) {
    const [w,,d] = comparisonSpecifications[slug].dimensions.match(/\d+/g).map(Number);
    const item = section.split("/" + slug + '/">')[1].split("</li>")[0];
    for (const n of [w, d, Math.abs(d - 600)]) assert.ok(item.includes(n + " мм") || item.includes(n + " ×"), slug);
    if (d <= 600) assert.ok(item.includes((900 - w) + " мм"));
  }
});

test("Counter and recipe checks have reciprocal links to specific sections", () => {
  for (const [from,to,id] of [[two,multi,"recipe-test"],[multi,two,"counter-depth"]]) {
    assert.ok(guide(from).includes('href="/guide/' + to + '/#' + id + '"'));
    assert.ok(guide(to).includes('id="' + id + '"'));
  }
});
