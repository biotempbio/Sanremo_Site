import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

for (const [slug, topic, destination] of [
  ["kofemashina-dlya-restorana", "restaurant", "/solutions/restoran/#station-quote"],
  ["kofemolka-dlya-kofejni", "grinder", "/products/grinders/"],
  ["dvuhgruppnaya-kofemashina", "two", "/products/zoe/"],
  ["oborudovanie-dlya-kofejni", "equipment", "/prices/"],
  ["kupit-lizing-ili-arenda-kofemashiny", "finance", "/leasing/"],
  ["linejki-sanremo", "lineup", "/prices/"],
]) {
  test("Guide gives a direct fallback and a relevant next step: " + slug, () => {
    const html = readFileSync("out/guide/" + slug + "/index.html", "utf8");
    const sections = [...html.matchAll(/<section [^>]*data-guide-request="([^"]+)"[^>]*>([\s\S]*?)<\/section>/g)];
    assert.equal(sections.length, 1);
    const [, name, body] = sections[0];
    assert.equal(name, topic);
    assert.deepEqual([...body.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m => m[1]), ["/contacts/#request", destination]);
  });
}
