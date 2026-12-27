import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const guide = slug => readFileSync(`out/guide/${slug}/index.html`, "utf8")
  .split("</main>")[0].replaceAll("<!-- -->", "");

test("Two spouts and two independent brew heads are distinguished in server HTML", () => {
  const html = guide("dvuhgruppnaya-kofemashina");
  const diagram = html.split('id="group-diagram"')[1].split("</section>")[0];
  assert.equal((diagram.match(/<svg [^>]*role="img"[^>]*aria-label=/g) ?? []).length, 2);
  assert.equal((diagram.match(/<figcaption>/g) ?? []).length, 2);
  assert.match(diagram, /Один пролив на две чашки/);
  assert.match(diagram, /Два пролива одновременно/);
  assert.match(diagram, /href="\/solutions\/odnogruppnye-kofemashiny\/"/);
  assert.match(diagram, /href="#two-group-prices"/);
  assert.match(html, /id="two-group-prices"/);
});

test("The two 200-cup menus lead to the correct model and manual before the calculator", () => {
  const html = guide("kofemashina-dlya-kofejni");
  const answer = html.split('id="rush-matrix"')[1].split("</section>")[0];
  assert.ok(html.indexOf('id="two-cafes"') < html.indexOf('id="rush-test"'));
  assert.match(answer, /id="two-cafes"/);
  assert.match(answer, /Sanremo Zoe Competition/);
  assert.match(answer, /общую температуру для обеих групп/);
  assert.match(answer, /Sanremo D8 PRO<\/a> один бойлер/);
  assert.match(answer, /d8-pro-manual-eng-ru\.pdf#page=112/);
  assert.match(answer, /отдельно для каждой группы/);
  assert.match(answer, /отдельные бойлеры для кофе и пара/);
  assert.match(answer, /Café Racer/);
});
