import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../out/" + path, import.meta.url), "utf8");

test("leasing offers concrete machine selections and keeps the comparison guide separate", () => {
  const page = read("leasing/index.html");
  const guide = read("guide/kupit-lizing-ili-arenda-kofemashiny/index.html");
  assert.match(page, /<meta name="description" content="[^"]*PDF/);
  assert.match(page, /rel="canonical" href="[^"]+\/leasing\/"/);
  assert.match(guide, /rel="canonical" href="[^"]+\/guide\/kupit-lizing-ili-arenda-kofemashiny\/"/);
  const items = JSON.parse(read("shop/catalog.json")).products;
  const examples = [...page.matchAll(/data-lease-example="([^"]+)"[^>]*>(.*?)<\/button>/gs)];
  assert.equal(examples.length, 3);
  assert.equal(new Set(examples.map(match => match[1])).size, 3);
  for (const [, code, label] of examples) {
    const item = items.find(row => row.code === code);
    assert.ok(item?.price > 0, code);
    assert.ok(label.includes(code));
    assert.ok(label.replace(/\s/g,"").includes(String(item.price)), code);
  }
  const links = [...guide.matchAll(/href="\/leasing\/\?sku=([^"#]+)#leasing-calculator"/g)];
  assert.ok(links.length >= 3);
  for (const [, sku] of links) assert.ok(items.some(item => item.code === sku), sku);
});
