import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = file => readFile(new URL("../" + file, import.meta.url), "utf8");

test("Document shortcuts use physical PDF pages and reach the matching model", async () => {
  const library = await read("out/documents/index.html");
  const docs = JSON.parse(await read("data/documents.json"));
  const anchors = [...library.matchAll(/href="(\/documents\/[^"#]+\.pdf)#page=(\d+)"/g)];
  const unique = new Set(anchors.map(match => match[0]));
  assert.ok(unique.size >= 25);
  for (const [, href, page] of anchors) {
    const file = docs.find(item => item.href === href);
    assert.ok(file && +page > 0 && +page <= file.pages, href);
  }
  for (const [model, page] of [["d8/d8", 61], ["d8/d8-pro", 72], ["f18/f18-sb", 38], ["f18/f18-mb", 42]]) {
    const product = await read("out/products/" + model + "/index.html");
    assert.ok(product.includes(".pdf#page=" + page + '"'), model);
  }
});
