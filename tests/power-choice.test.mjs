import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = path => readFileSync(new URL("../out/" + path + "/index.html", import.meta.url), "utf8").split("</main>")[0];
test("Two-group guide receives links for checking power and passes the exact selection to the machine", () => {
  const guide = "guide/dvuhgruppnaya-kofemashina";
  for (const slug of ["restoran", "professionalnye-kofemashiny", "kofe-s-soboj", "kofejnya"]) {
    assert.ok(page("solutions/" + slug).includes('href="/' + guide + '/#power-choice"'), slug);
  }
  const section = page(guide).split('id="power-choice"')[1]?.split("</section>")[0];
  assert.ok(section);
  assert.match(section,/href="\/products\/[^"]+\?sku=[^"]+&amp;groups=2"/);
  assert.ok(section.includes('href="/contacts/#request"'));
  assert.equal(section.match(/<select/g).length,3);
});
