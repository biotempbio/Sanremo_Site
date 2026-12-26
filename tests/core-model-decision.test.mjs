import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const products = JSON.parse(readFileSync("out/shop/catalog.json", "utf8")).products;
const routes = ["products/zoe/zoe-competition", "products/d8/d8", "products/d8/d8-pro", "products/cafe-racer/cafe-racer"];
test("Core model selection renders priced executions with valid SKU links", () => {
  for (const route of routes) {
    const page = readFileSync(`out/${route}/index.html`, "utf8");
    assert.ok(page.includes('id="workplace-selection"'), route);
    for (const [, code] of page.matchAll(/data-core-sku="(\d+)"/g)) {
      const row = products.find(item => item.code === code);
      assert.ok(row?.price > 0, code);
      assert.equal(new URL(row.url, "https://sanremomachines.ru").pathname, `/${route}/`);
      assert.ok(page.includes(`sku=${code}`));
    }
  }
  for (const route of ["compare", "guide/kofemashina-dlya-kofejni", "guide/dvuhgruppnaya-kofemashina"]) {
    const page = readFileSync(`out/${route}/index.html`, "utf8");
    assert.ok(page.includes('id="core-machine-selection"'), route);
    for (const model of routes) assert.ok(page.includes(`href="/${model}/"`), model);
  }
});
