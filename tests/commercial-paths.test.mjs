import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync("out" + path + "index.html","utf8");
test("Legacy parts URL points directly to the directory outside the sitemap", () => {
  const page = read("/parts/-Запчасти/");
  assert.match(page,/content="0;url=\/parts\/"/);
  assert.match(page,/rel="canonical" href="https:\/\/sanremomachines.ru\/parts\/"/);
  assert(!readFileSync("out/sitemap.xml","utf8").includes("-Запчасти"));
});
test("The model parts directory only links to matching parts drawings", () => {
  const docs = JSON.parse(readFileSync("data/documents.json","utf8"));
  const pages = [...readFileSync("out/sitemap.xml","utf8").matchAll(/<loc>[^<]+(\/parts\/([^/]+)\/)<\/loc>/g)];
  const models = pages.filter(([,url]) => read(url).includes('class="part-drawings"'));
  assert.equal(models.length,11);
  for (const [,url,slug] of models) {
    const section = read(url).split('class="part-drawings"')[1].split('</details>')[0];
    const expected = docs.filter(doc => doc.type==="Взрыв-схема" && doc.models.includes(slug));
    assert(expected.length);
    assert.deepEqual([...section.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),expected.map(d=>d.href));
  }
});
test("All 389 catalogue codes are searchable as link parameters", async () => {
  const { matchesPart } = await import('../app/parts/part-search.mjs');
  const pages = [...read("/parts/").split('class="part-directory"')[1].split('</details>')[0].matchAll(/href="(\/parts\/[^/]+\/)"/g)];
  const rows = pages.flatMap(([,url]) => [...read(url).matchAll(/data-part-code="([^"]+)"/g)].map(([,code])=>code));
  assert.equal(new Set(rows).size,389);
  for(const code of rows) assert(matchesPart({ code, article:null, models:[] },code));
});
