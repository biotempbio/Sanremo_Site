import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = file => readFileSync(new URL("../" + file, import.meta.url), "utf8");
const reviewed = JSON.parse(read("data/reviewed-part-models.json"));
const catalog = JSON.parse(read("data/catalog.json"));
const links = article => reviewed.find(entry => entry.article === article)?.models;

test("Reviewed parts have one record per code and only real model slugs", () => {
  const valid = new Set(catalog.models.map(m => m.slug));
  const codes = new Set();
  for (const {code, article, models} of reviewed) {
    assert.ok(code && article && !codes.has(code), code);
    codes.add(code);
    assert.ok(models.length > 0);
    assert.equal(new Set(models).size, models.length);
    for (const slug of models) assert.ok(valid.has(slug), slug);
  }
});

test("Basic D8 and PRO keyboards stay separate, disputed references remain unassigned", () => {
  assert.deepEqual(links("KR11A4101000"), ["d8"]);
  assert.deepEqual(links("KR11A4101001"), ["d8-pro"]);
  assert.deepEqual(links("10402764D"), ["you"]);
  assert.deepEqual(links("10114660D"), ["f18-sb"]);
  for (const disputed of ["10302048A", "10402731B", "10060030/10060030A", "10252095A"]) {
    assert.equal(links(disputed), undefined);
  }
});

test("Rendered model pages show reviewed references only while exact code and article are available", () => {
  const html = path => read("out" + path + "index.html").split("</main>")[0];
  const directory = html("/parts/").match(/<nav class="part-directory".*?<\/nav>/s)[0];
  const groups = directory.split("</details>").slice(0, 2).map(group =>
    Array.from(group.matchAll(/href="(\/parts\/([^/"]+)\/)"/g), ([, path, slug]) => [slug, html(path)]));
  const available = new Map();
  for (const [,page] of groups[0]) {
    for (const [,code,article] of page.matchAll(/data-part-code="([^"]+)"[^>]*>\s*<td[^>]*>\s*<span>([^<]+)/g)) {
      available.set(code, article.trim());
    }
  }
  assert.ok(available.size > 0);
  for (const [slug, page] of groups[1]) {
    for (const entry of reviewed) {
      if (available.get(entry.code) !== entry.article || !entry.models.includes(slug)) continue;
      assert.ok(page.includes('data-part-code="' + entry.code + '"'), slug + " " + entry.article);
    }
  }
});
