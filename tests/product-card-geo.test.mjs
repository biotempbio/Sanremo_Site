import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = path => readFile(new URL("../out/" + path, import.meta.url), "utf8");

for (const path of ["d8/d8", "d8/d8-pro", "cafe-racer/cafe-racer"]) {
  test(`${path} exposes purchase answers, timestamps and executions in static HTML`, async () => {
    const source = await read("products/" + path + "/index.html");
    const schemas = [...source.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
    const group = schemas.find(x => x["@type"] === "ProductGroup");
    const page = schemas.find(x => x["@type"] === "WebPage");
    const { priceDate, stockDate } = JSON.parse(await read("shop/catalog.json"));
    assert.equal(page.mainEntity["@id"], group["@id"]);
    assert.equal(page.dateModified, [priceDate, stockDate].sort().at(-1));
    const html = source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replaceAll("<!-- -->", "");
    const stamp = html.match(/<small class="catalog-stamp">([\s\S]+?)<\/small>/)[1];
    for (const iso of [priceDate, stockDate]) {
      assert.ok(stamp.includes(iso.split("-").reverse().join(".")));
    }
    const opened = [...html.matchAll(/<details\b[^>]*\sopen\b[^>]*>([\s\S]*?)<\/details>/g)];
    assert.equal(opened.length, 4);
    assert.match(opened[0][1], /Сколько стоит/);
    assert.match(opened[2][1], /чашек в день/);
    assert.match(html, /id="product-audience"[^>]*>[\s\S]*?Кому подходит[\s\S]*?чашек в день/);
    const rows = [...html.matchAll(/<tr data-execution="([^"]+)">([\s\S]*?)<\/tr>/g)];
    assert.deepEqual(rows.map(m => m[1]).sort(), group.hasVariant.map(x => x.sku).sort());
    for (const [, , row] of rows) {
      assert.match(row, /[123]GR/);
      if (!row.includes("1GR")) assert.match(row, /\d+ × \d+ × \d+/);
    }
  });
}
