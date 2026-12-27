import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const products = JSON.parse(readFileSync("out/shop/catalog.json", "utf8")).products;
const routes = ["products/zoe/zoe-competition", "products/d8/d8", "products/d8/d8-pro", "products/cafe-racer/cafe-racer"];
test("Core model selection renders priced executions with valid SKU links", () => {
  for (const route of routes) {
    const page = readFileSync(`out/${route}/index.html`, "utf8");
    assert.ok(page.includes('id="workplace-selection"'), route);
    for (const [, code] of page.matchAll(/data-core-sku="(\d+)"/g)) {
      const row = products.find(item => item.code === code);
      assert.ok(row?.price > 0, code);
      assert.equal(new URL(row.url, "https://sanremomachines.ru").pathname, `/${route}/`);
      assert.ok(page.includes(`sku=${code}`));
    }
  }
  for (const route of ["compare", "guide/kofemashina-dlya-kofejni", "guide/dvuhgruppnaya-kofemashina"]) {
    const page = readFileSync(`out/${route}/index.html`, "utf8");
    assert.ok(page.includes('id="core-machine-selection"'), route);
    for (const model of routes) assert.ok(page.includes(`href="/${model}/"`), model);
  }
});

test("A buyer can verify the fit, connection and alternative before choosing a SKU without JS", () => {
  const anchors = ["zoe-competition/81003016-zoe-ru.pdf#page=19", "d8/81017010-en-ru-r0.pdf#page=77",
    "d8-pro/d8-pro-manual-eng-ru.pdf#page=88", "cafe-racer/instruktsiya-cafe-racer.pdf#page=22"];
  for (const [i, route] of routes.entries()) {
    const section = readFileSync(`out/${route}/index.html`, "utf8").split('id="workplace-selection"')[1].split("</section>")[0];
    assert.ok(section.includes("/documents/" + anchors[i]), route);
    assert.ok(section.includes("Питание ·") && section.includes("15 минут") && section.includes("монтажник"), route);
    assert.equal((section.match(/<time /g) ?? []).length, 2, route);
    assert.match(section, /href="\/(guide|products)\//);
  }
});

test("Comparisons distinguish a single D8 PRO boiler from independent group setpoints", () => {
  const page = readFileSync("out/compare/sanremo-vs-la-marzocco-linea/index.html", "utf8").split("</main>")[0];
  assert.ok(page.includes("Один бойлер, гибридные группы, PID"));
  assert.ok(page.includes("Раздельная настройка групп"));
  assert.ok(!page.includes("Гибридная платформа"));
});

test("Nonbrand budget answer lists only live two-group offers within the limit", () => {
  const page = readFileSync("out/solutions/professionalnye-kofemashiny/index.html", "utf8");
  const valid = products.filter(row => row.free > 0 && row.price > 0 && row.price <= 700000 && row.comparison?.groups === 2);
  const section = page.split('id="budget-2gr"')[1]?.split("</div>")[0] ?? "";
  const codes = [...section.matchAll(/sku=(\d+)/g)].map(match => match[1]);
  assert.equal(!!section, valid.length > 0);
  assert.equal(new Set(codes).size, codes.length);
  for (const code of codes) assert.ok(valid.some(row => row.code === code), code);
  for (const slug of ["zoe-competition", "d8", "d8-pro", "cafe-racer"]) {
    const eligible = valid.filter(row => row.comparison.slug === slug);
    if (eligible.length) assert.ok(eligible.some(row => codes.includes(row.code)), slug);
  }
});
