import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const page = path => readFileSync("out/" + path + "/index.html", "utf8").split("</main>")[0];
const title = path => page(path).match(/<title>(.*?)<\/title>/)?.[1];

test("The Zoe family compares models and prices before worktop measurements", () => {
  const zoe = page("products/zoe");
  const prices = zoe.indexOf('id="family-prices"');
  assert.ok(prices > 0 && zoe.indexOf('id="zoe-grinder-space"') > prices);
  for (const id of ["family-prices", "zoe-grinder-space"]) assert.ok(zoe.includes('href="#' + id + '"'));
});

test("D8 model headings leave execution labels outside the H1", () => {
  for (const slug of ["d8","d8-pro"]) {
    const source = page("products/d8/" + slug);
    const heading = source.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1].replace(/<!--.*?-->/g, "").trim();
    assert.match(heading, slug === "d8" ? /^Кофемашина Sanremo D8( ONE)?$/ : /^Кофемашина Sanremo D8 PRO$/);
    assert.ok(source.includes('id="product-availability"'));
  }
});

test("The catalogue, prices and buying guide answer different buyer questions", () => {
  assert.match(title("products"), /Каталог кофемашин Sanremo/);
  assert.match(title("prices"), /Цены на кофемашины Sanremo/);
  for (const count of [5,10]) assert.ok(page("guide/kofemashina-dlya-kofejni").includes(count + " напитков за 15 минут"));
  assert.match(page("solutions/pekarnya"), /кассир.*Zoe Competition/s);
  assert.match(page("leasing"), /аванс.*выкуп/s);
});
