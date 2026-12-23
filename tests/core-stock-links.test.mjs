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
  ["/products/cafe-racer/", ["cafe-racer"]],
  ["/products/cafe-racer/cafe-racer/", ["cafe-racer"]],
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

test("Racer comparisons point to a real two-group SKU and prefer Racing when stocked", () => {
  const relevant = products.filter(p => p.comparison?.slug === "cafe-racer" && p.comparison.groups === 2);
  const preferred = relevant.find(p => p.code === "167326" && p.free > 0 && p.price > 0);
  const racer = read("/products/cafe-racer/cafe-racer/");
  const stock = racer.split('id="stocked-two-group"')[1]?.split("</section>")[0] ?? "";
  if (preferred) assert.equal(stock.match(/data-stocked-sku="([^"]+)"/)?.[1], preferred.code);
  for (const [slug, facts] of [
    ["sanremo-vs-victoria-arduino-eagle-one", ["PID-управление температурой бойлеров и групп", "counter-fit"]],
    ["sanremo-vs-la-marzocco-linea", ["racer-linea-pb", "710 × 590", "877 × 702"]],
  ]) {
    const page = read("/compare/" + slug + "/");
    for (const fact of facts) assert.ok(page.includes(fact), fact);
    assert.ok((preferred ? [preferred] : relevant).some(p => page.includes('href="' + p.url.replaceAll("&", "&amp;") + '"')), slug);
  }
});
