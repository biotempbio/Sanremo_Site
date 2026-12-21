import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const main = async slug => (await readFile(new URL(`../out/products/${slug}/index.html`, import.meta.url), "utf8"))
  .split("<main")[1].split("</main>")[0];

test("Zoe compares two pairs of real two-group configurations with a shared quote per pair", async () => {
  const page = await main("zoe");
  const links = [...page.matchAll(/<a ([^>]*data-zoe-option="([^"]+)"[^>]*)>(.*?)<\/a>/gs)];
  assert.equal(links.length, 4);
  for (const [, attributes, code, label] of links) {
    const href = attributes.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&");
    const link = new URL(href, "https://sanremomachines.ru");
    assert.equal(link.searchParams.get("sku"), code);
    assert.equal(link.searchParams.get("groups"), "2");
    assert.ok(link.pathname.startsWith("/products/zoe/zoe-"));
    assert.match(label, /₽/);
    assert.match(label, /На складе|В наличии|Под заказ|Зарезервировано/);
    assert.ok(page.split('class="table-scroll family-matrix"')[1].includes(`sku=${code}&amp;groups=2`));
  }
  assert.equal(new Set(links.map(match => match[2])).size, 4);
  assert.equal((page.match(/Сравнить в одном КП/g) ?? []).length, 2);
});

test("Verona owners can distinguish RS, request service, or ask for a replacement", async () => {
  for (const [slug, sibling] of [["verona", "verona-rs"], ["verona-rs", "verona"]]) {
    const page = await main(slug);
    assert.match(page, /снята с поставки/);
    assert.ok(page.includes(`href="/products/${sibling}/"`));
    assert.match(page, /href="\/parts\/\?q=Verona/);
    for (const family of ["zoe", "d8"]) {
      assert.ok(page.includes(`href="/products/${family}/#family-prices"`));
      assert.ok((await main(family)).includes('id="family-prices"'));
    }
    assert.match(page, /href="\/contacts\/#request"[^>]*>Запросить подбор замены/);
  }
});
