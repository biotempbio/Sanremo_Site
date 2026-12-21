import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = path => readFileSync(new URL("../out" + path + "index.html", import.meta.url), "utf8");
const counter = "/guide/oborudovanie-dlya-kofejni/#counter";
const groups = "/guide/dvuhgruppnaya-kofemashina/";
const boilers = "/guide/multiboylernaya-kofemashina/";

test("Family and Verona replacement guides give model-specific advice in HTML", () => {
  for (const [slug, text, href] of [
    ["zoe", "Zoe Competition Tall", groups],
    ["d8", "228 мм", counter],
    ["you", "328 мм", counter],
    ["f18", "646,5 мм", boilers],
    ["cafe-racer", "180 мм", groups],
    ["verona", "524 мм", counter],
    ["verona-rs", "D8 PRO и F18 MB", boilers],
  ]) {
    const section = page("/products/" + slug + "/")
      .split(slug.startsWith("verona") ? 'id="replacement"' : 'id="family-prices"')[1].split("</section>")[0];
    assert.ok(section.includes(text) && section.includes('href="' + href + '"'), slug);
  }
  assert.ok(page(counter.split("#")[0]).includes('id="counter"'));
});
