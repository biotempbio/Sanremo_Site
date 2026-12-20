import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

test("Service symptoms point to specific manuals, parts sections and a draft request", () => {
  const html = readFileSync("out/service/index.html", "utf8");
  const section = html.split('id="diagnosis">')[1]?.split("</section>")[0] ?? "";
  const docs = [
    "d8/81017010-en-ru-r0.pdf#page=114",
    "cafe-racer/instruktsiya-cafe-racer.pdf#page=60",
    "zoe-competition/81003016-zoe-ru.pdf#page=45",
    "d8/81017010-en-ru-r0.pdf#page=116",
    "d8-pro/d8-pro-manual-eng-ru.pdf#page=138",
    "d8-pro/d8-pro-manual-eng-ru.pdf#page=139"
  ];
  for (const doc of docs) {
    assert.ok(section.includes('href="/documents/' + doc + '"'), doc);
    assert.ok(existsSync("out/documents/" + doc.split("#")[0]));
  }
  assert.equal(section.match(/href="#request"/g)?.length, docs.length);
  for (const slug of ["gidravlika", "nagrev", "datchiki", "uplotneniya", "gruppa", "par", "klapany"]) {
    assert.ok(section.includes('href="/parts/' + slug + '/"'), slug);
    assert.ok(existsSync("out/parts/" + slug + "/index.html"));
  }
});
