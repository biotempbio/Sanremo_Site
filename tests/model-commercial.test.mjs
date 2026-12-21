import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync("out/" + path,"utf8");
const { products } = JSON.parse(read("shop/catalog.json"));
test("Every machine in the shop can be requested directly from its price row", () => {
  for (const product of products.filter(item => !item.url.startsWith("/products/x-one/"))) {
    const page = read(product.url.split("?")[0]+"index.html").split("</main>")[0];
    const label = 'aria-label="Запросить КП на '+(product.article || product.code)+'"';
    assert.ok(page.includes(label), label);
    assert.ok(page.includes('id="product-request"'));
  }
});
test("Yandex machine groups and colors belong to individual offers", () => {
  const feed = read("feed/yandex.yml");
  for (const [,code,body] of feed.matchAll(/<offer id="([^"]+)"[^>]*>(.*?)<\/offer>/gs)) {
    const product = products.find(p => p.code === code);
    const groups = new URL(product.url, "https://sanremomachines.ru").searchParams.get("groups");
    const count = body.match(/<param name="Количество групп">(\d+)<\/param>/)?.[1];
    assert.equal(count ?? null, groups);
  }
});
