import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = slug => readFileSync("out/products/" + slug + "/index.html", "utf8");

test("grinder enquiry goes straight to the matching X-One offer with its SKU", () => {
  assert.match(page("grinders"), /href="\/products\/x-one\/#xone-request"[^>]*>Запросить поставку/);
  const section = page("x-one").match(/id="xone-request"[^>]*>(.*?)<\/section>/s)?.[1];
  assert.ok(section);
  assert.match(section, /name="model" value="X-One [^"]+"/);
  assert.match(section, /name="sku" value="[^"]+"/);
  assert.match(section, /<input(?=[^>]*name="consent")(?=[^>]*required)/);
});
