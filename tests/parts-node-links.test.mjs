import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync("out" + path + "index.html", "utf8");
const codes = html => new Set([...html.matchAll(/data-part-code="([^"]+)"/g)].map(m=>m[1]));
const directory = path => read(path).split('data-part-nodes=""')[1].split("</nav>")[0];

test("Documents link to each type once, accounting for all 389 codes", () => {
  const all = new Set();
  const links = [...directory("/documents/").matchAll(/href="(\/parts\/[^/]+\/)"/g)];
  assert.equal(links.length,10);
  for(const [,path] of links) {
    for (const code of codes(read(path))) {
      assert.ok(!all.has(code),code);
      all.add(code);
    }
  }
  assert.equal(all.size,389);
});

test("D8 node shortcuts retain the model and lead to actual matches", () => {
  const d8 = codes(read("/parts/d8/"));
  const links = [...directory("/products/d8/d8/").matchAll(/href="(\/parts\/[^/]+\/)\?model=d8"/g)];
  assert.ok(links.length);
  let matched=0;
  for(const [,path] of links) {
    const hits=[...codes(read(path))].filter(code=>d8.has(code));
    assert.ok(hits.length,path);
    matched += hits.length;
  }
  assert.equal(matched,d8.size);
});
