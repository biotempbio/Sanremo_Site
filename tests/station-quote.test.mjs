import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync("out/" + path, "utf8");
const { products } = JSON.parse(read("shop/catalog.json"));

for (const slug of ["restoran", "otel", "pekarnya", "kofe-s-soboj"]) {
  test("Station price, SKU, availability and leasing handoff for " + slug, () => {
    const html = read("solutions/" + slug + "/index.html");
    assert.ok(html.includes('href="#station-quote"'));
    const block = html.split('<section id="station-quote"')[1].split('</section>')[0].replaceAll('&amp;', '&');
    const codes = [...block.matchAll(/<option[^>]*value="([^"]+)"/g)].map(m => m[1]);
    assert.ok(codes.length >= 2 && new Set(codes).size === codes.length);
    const offer = code => products.find(row => row.code === code);
    const lease = new URL(block.match(/href="(\/leasing\/\?[^"]+)"/)[1], "https://sanremomachines.ru");
    assert.equal(lease.searchParams.get("sku"), codes[0]);
    const machine = offer(codes[0]), grinder = offer(lease.searchParams.get("grinder"));
    if (codes.some(code => offer(code).free > 0)) assert.ok(machine.free > 0);
    for (const item of [machine, grinder]) {
      assert.ok(item.price > 0 && block.includes('href="' + item.url + '"'));
    }
    const text = block.replace(/<[^>]*>|\s/g,"");
    assert.ok(text.includes("Заоборудование" + (machine.price + grinder.price) + "₽"));
    assert.ok(block.includes('href="/contacts/#request"'));
  });
}
