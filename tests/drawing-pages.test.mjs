import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const read = file => readFileSync(file, "utf8");
const sheets = JSON.parse(read("data/part-drawing-pages.json"));
const docs = JSON.parse(read("data/documents.json"));
test("Part page references are pinned to the reviewed drawing revision", () => {
  for (const sheet of sheets) {
    const doc = docs.find(item => item.id === sheet.id);
    assert.equal(doc.type, "Взрыв-схема");
    assert.equal(createHash("sha256").update(readFileSync("public" + doc.href)).digest("hex"), sheet.sha256, doc.href);
    for (const page of Object.values(sheet.pages)) assert.ok(Number.isInteger(page) && page > 0 && (!doc.pages || page <= doc.pages));
  }
});
test("Static model rows link to exact PDF pages and keep SAP separate", () => {
  for (const [slug, code, article, page] of [["zoe-sap","202351","10003172",20],["f18-mb","199438","KITRESCA3.5K",37]]) {
    const row = read("out/parts/"+slug+"/index.html").split('data-part-code="'+code+'"')[1].split("</tr>")[0];
    assert.ok(row.includes(article));
    const doc = docs.find(d => d.models.includes(slug) && row.includes(d.href+"#page="+page+'"'));
    assert.equal(sheets.find(d => d.id === doc.id).pages[article], page);
  }
  assert.ok(!read("out/parts/zoe-sed/index.html").includes('data-part-code="202351"'));
});
