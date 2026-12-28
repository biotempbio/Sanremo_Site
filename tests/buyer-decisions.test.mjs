import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync("out" + path + "index.html", "utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, "").replaceAll("<!-- -->", "");

test("Twenty buyer answers are readable without JS and link to working destinations", () => {
  const questions = new Set(), destinations = new Set();
  for (const slug of ["kofemashina-dlya-malenkoj-kofejni", "dvuhgruppnaya-kofemashina", "kofemashina-dlya-kofejni", "multiboylernaya-kofemashina"]) {
    const path = "/guide/" + slug + "/";
    const rows = [...read(path).matchAll(/<div data-buyer-decision="\w+"><h3>([^<]+)<\/h3><p>([^<]+)<\/p><a href="([^"]+)"/g)];
    assert.equal(rows.length, 4, path);
    for (const [, q, a, href] of rows) {
      assert.ok(q.endsWith("?") && a.length > 65);
      questions.add(q);
      const [to, id] = href.split("#");
      const source = read(to || path);
      if (id) assert.ok(source.includes('id="' + id + '"'), href);
      destinations.add(to);
    }
  }
  for (const slug of ["rancilio-classe-5","nuova-simonelli-appia","la-marzocco-linea","victoria-arduino-eagle-one"]) {
    const path = "/compare/sanremo-vs-" + slug + "/";
    assert.ok(destinations.has(path));
    const section = read(path).split('id="choice-answer"')[1].split("</section>")[0];
    questions.add(section.match(/<h2[^>]*>([^<]+\?)<\/h2>/)[1]);
    assert.ok((section.match(/\?sku=/g) || []).length >= 2);
  }
  assert.equal(questions.size,20);
  for (const path of ["/products/d8/d8-pro/","/products/zoe/zoe-compact/","/guide/vodopodgotovka-dlya-professionalnoy-kofemashiny/","/guide/ekonomika-kofejni/","/solutions/kofe-s-soboj/"]) assert.ok(destinations.has(path),path);
});
