import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../out/" + path, import.meta.url), "utf8");

test("Regional discovery keeps partners and D8 visible in the dealer directory without scripts", () => {
  const page = read("dealers/index.html").split("</main>")[0];
  const cards = [...page.matchAll(/<article class="card">([\s\S]*?)<\/article>/g)].map(match => match[1]);
  for (const city of ["Екатеринбург", "Казань", "Новосибирск"]) {
    assert.ok(page.includes('class="chip">' + city + '</button>'), city);
    assert.ok(cards.some(card => card.includes(city) && card.includes("data-dealer-link")), city);
  }
  const novosibirsk = cards.find(card => card.includes("Новосибирск"));
  assert.ok(novosibirsk.includes('href="/products/d8/d8/"'));
  assert.ok(novosibirsk.includes('Запросить D8 в Новосибирске'));
  assert.doesNotMatch(read("sitemap.xml"), /\/dealers\/\?city=/);
});
