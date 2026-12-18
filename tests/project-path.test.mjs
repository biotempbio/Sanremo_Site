import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const html = route => readFileSync(new URL("../out/" + route + "index.html",import.meta.url), "utf8").split("</main>")[0];

test("Coffee Combo links from model, catalog and business scenarios", () => {
  for (const route of ["", "products/", "products/d8/", "products/d8/d8/", "solutions/kofe-s-soboj/", "solutions/set-kofeen/"])
    assert.ok(html(route).includes('href="/cases/coffee-combo/"'), route);
  const story = html("cases/coffee-combo/");
  for (const path of ["/products/d8/d8/", "/guide/oborudovanie-dlya-kofejni/#counter", "/contacts/#request"])
    assert.ok(story.includes('href="' + path + '"'));
});

test("Counter measurements and project requests remain available in static HTML", () => {
  assert.match(html("guide/oborudovanie-dlya-kofejni/"), /id="counter".*808.*555/s);
  for (const family of ["opera","cafe-racer","d8","you"])
    assert.match(html("products/"+family+"/"),/href="\/about\/world\/[^/]+\//);
  assert.match(html("products/you/you/"),/href="\/documents\/you\/you-eng.pdf"/);
  assert.match(html("about/world/opera-ecuador-fankor/"), /Запросить подбор/);
});

test("Project images have text alternatives and reserved layout space", () => {
  for (const route of ["cases/","cases/coffee-combo/","about/world/","products/d8/d8/"]) {
    const images = html(route).match(/<img [^>]*src="\/photo\/(?:world|case-projects)\/[^>]*>/g);
    assert.ok(images?.length,route);
    for (const img of images) for(const attr of ["alt","width","height"]) assert.match(img,new RegExp(attr+'="[^"]+"'));
  }
});
