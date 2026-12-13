import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const page = path => readFile(new URL("../out/" + path + "/index.html", import.meta.url), "utf8");

test("All model links to parts have a matching model option", async () => {
  const parts = await page("parts");
  const docs = await page("documents");
  const select = parts.match(/<select aria-label="Модель кофемашины"[^>]*>(.*?)<\/select>/s)?.[1];
  assert.ok(select);
  for (const slug of ["d8-pro", "zoe-sed", "zoe-sap", "zoe-compact", "d8"]) {
    assert.ok(select.includes('value="'+slug+'"'), slug);
  }
  assert.match(docs, /href="\/parts\/">Подобрать запчасть/);
  assert.doesNotMatch(parts, /Ст[её]кла и стеклопакеты/);
  assert.match(parts, /aria-label="Запросить деталь /);
});

test("Price and budget pages link to leasing from main content", async () => {
  for (const path of ["prices", "guide/kofemashina-dlya-kofejni"]) {
    assert.match((await page(path)).split("<main")[1].split("</main>")[0], /href="\/leasing\/"/);
  }
});
