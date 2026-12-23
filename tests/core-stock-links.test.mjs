import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync("out" + path + "index.html", "utf8");
const products = JSON.parse(readFileSync("out/shop/catalog.json", "utf8")).products;
const cases = [
  ["/products/zoe/", ["zoe-competition"]],
  ["/products/zoe/zoe-competition/", ["zoe-competition"]],
  ["/products/d8/", ["d8", "d8-pro"]],
  ["/products/d8/d8/", ["d8"]],
  ["/products/d8/d8-pro/", ["d8-pro"]],
];

test("Core two-group links contain exactly the published warehouse SKUs with prices", () => {
  for (const [path, models] of cases) {
    const section = read(path).split('id="stocked-two-group"')[1]?.split("</section>")[0] ?? "";
    const wanted = products.filter(p => p.free > 0 && p.price > 0 && p.comparison?.groups === 2 && models.includes(p.comparison.slug));
    const actual = [...section.matchAll(/data-stocked-sku="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(actual.sort(), wanted.map(p => p.code).sort(), path);
    for (const product of wanted) assert.ok(section.includes('href="' + product.url.replaceAll("&", "&amp;") + '"'), product.code);
  }
});

test("The D8 group table uses drawing axes and keeps width distinct from depth", () => {
  const section = read("/products/d8/d8/").split('id="group-offers"')[1].split("</section>")[0];
  assert.ok(section.includes("808 × 555"));
  assert.ok(section.includes("1036 × 555"));
  assert.ok(!section.includes("555 × 500"));
});
