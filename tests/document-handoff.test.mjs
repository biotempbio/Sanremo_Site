import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { exactPartCode } from "../app/parts/part-search.mjs";

test("Italian and English drawing labels only match the complete identifier", () => {
  const part = { code: "199433", article: "10402731B" };
  for (const q of ["Cod. 10402731B", "Art. 1040-2731В", "P/N: 10402731B", "Part No. 10402731B", "Codice 10402731B"]) {
    assert.ok(exactPartCode(part, q), q);
  }
  for (const q of ["Art. 10402731", "COD. 10402731C", "10402731B/10402731A", "artwork 10402731B"]) {
    assert.ok(!exactPartCode(part, q), q);
  }
});

test("Manuals lead to service and brochures to the matching equipment on desktop and mobile", () => {
  const html = readFileSync("out/documents/index.html","utf8").split("</main>")[0];
  const docs = JSON.parse(readFileSync("data/documents.json","utf8"));
  for (const file of docs) {
    const row = html.split('<tr id="'+file.id+'">')[1].split('</tr>')[0];
    const card = html.split('<article class="document-card">').slice(1).map(s=>s.split('</article>')[0]).find(s=>s.includes('href="'+file.href+'"'));
    for (const text of [row, card]) {
      assert.ok(text.includes('href="'+file.href+'"'),file.id);
      if (file.type === "Эксплуатационная документация") {
        const path = file.models.length === 1 ? "/service/?model="+file.models[0]+"#request" : "/service/#request";
        assert.ok(text.includes('href="'+path+'"'), file.id);
      }
      if (file.type === "Брошюра") assert.ok(text.includes("/"+file.models[0]+"/"),file.id);
      if (file.type.endsWith("схема")) assert.ok(text.includes("/parts/?drawing="+file.id),file.id);
    }
  }
});
