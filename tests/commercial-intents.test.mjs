import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("tsx/cjs");
const { editorialOffer } = require("../lib/editorial-offers.ts");
const { familyBySlug, modelsOfFamily, skusOfModel } = require("../lib/catalog.ts");
const { familyPriceDescription } = require("../lib/product-search.ts");
const { pageMetadata } = require("../lib/page-metadata.ts");
const html = path => readFileSync("out" + path + "index.html","utf8");

test("Zoe renders the selected SKU's height and article, comparing the actual counters", () => {
  const page = html("/products/zoe/").replaceAll("<!-- -->","");
  const skus = ["compact","competition","sap","sed"].map(model=>editorialOffer("zoe-"+model,2).sku);
  for (const sku of skus) {
    const row = page.split('data-zoe-option="'+sku.code+'"')[1].split("</a>")[0];
    if (sku.vendorCode) assert.ok(row.includes(sku.vendorCode));
    if (sku.groupHeight) assert.ok(row.includes(sku.groupHeight+" группа"));
  }
  // Zoe manual, p. 19, X. The first number of the raw size triple is not the Compact width.
  assert.match(page, /Compact — 530 мм, Competition — 720 мм/);
  assert.ok(page.includes("на "+(720-530)+" мм больше места"));
  assert.ok(html("/products/zoe/zoe-compact/").includes("530 мм"));
  assert.ok(!page.includes("Compact — 520 мм"));
});

test("Breakfast, restaurant and two-group decisions lead to the corresponding calculator", () => {
  const hotel = html("/solutions/otel/");
  const restaurant = html("/solutions/restoran/");
  const guide = html("/guide/dvuhgruppnaya-kofemashina/");
  assert.ok(hotel.includes("37,5 секунды") && hotel.includes('href="/guide/dvuhgruppnaya-kofemashina/#power-choice"'));
  assert.ok(restaurant.includes("каждые 30 секунд") && restaurant.includes('id="station-quote"'));
  assert.ok(guide.includes('href="/solutions/restoran/#station-quote"') && guide.includes('id="power-choice"'));
});

test("Commercial descriptions match the visible product and solution intent", () => {
  for (const [path, term] of Object.entries({
    "/":"КП в PDF", "/products/d8/":"Санремо Д8", "/products/zoe/":"Compact",
    "/solutions/otel/":"завтраке", "/solutions/restoran/":"десертам",
    "/guide/dvuhgruppnaya-kofemashina/":"двухрожковую",
  })) {
    const meta = pageMetadata(path,{});
    assert.ok(meta.description.includes(term));
    assert.equal(meta.openGraph.description, meta.description);
    const family = path.match(/^\/products\/(d8|zoe)\/$/)?.[1];
    const expected = family ? familyPriceDescription(familyBySlug(family), modelsOfFamily(family).flatMap(model => skusOfModel(model.slug))) : meta.description;
    assert.ok(expected.includes(term));
    assert.ok(html(path).includes('name="description" content="'+expected+'"'));
    assert.ok(html(path).includes('property="og:description" content="'+expected+'"'));
  }
});
