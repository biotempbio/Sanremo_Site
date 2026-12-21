import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const products = JSON.parse(readFileSync("out/shop/catalog.json", "utf8")).products;
const page = slug => readFileSync("out/solutions/"+slug+"/index.html","utf8").split("</main>")[0];

test("Cafe quotes show both exact SKUs, their total and combined stock", () => {
  const section = page("kofejnya").split('id="coffee-sets"')[1].split('</section>')[0];
  const cards = [...section.matchAll(/<article>(.*?)<\/article>/gs)];
  assert.equal(cards.length, 3);
  for (const [, body] of cards) {
    const items = [...body.matchAll(/href="(\/products\/[^"]+)"/g)].map(([,href]) =>
      products.find(item => item.url === href.replaceAll("&amp;", "&")));
    assert.equal(items.length, 2);
    assert.ok(items[1].url.startsWith("/products/x-one/"));
    assert.equal(Number(body.match(/<strong>(.*?)<\/strong>/)[1].replace(/\D/g,"")), items[0].price + items[1].price);
    assert.equal(body.includes("Обе позиции в наличии"), items.every(item => item.free > 0));
    assert.ok(body.includes('href="/contacts/#request"'));
  }
});
