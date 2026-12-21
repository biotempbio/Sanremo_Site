import test from "node:test";
import assert from "node:assert/strict";
import { exactPartCode, matchesPart } from "../app/parts/part-search.mjs";

const ring = { article: "10505090A", code: "199231", name: "Уплотнительное кольцо", models: [] };

test("Invoice labels, lookalikes and diagram separators resolve to the original identifier", () => {
  for (const q of ["арт. 1050–5090А", "Артикул №1050 5090A", "Код позиции 199231", "Sanremo 10505090A", "SKU: 199231"]) {
    assert.ok(matchesPart(ring, q), q);
    assert.ok(exactPartCode(ring, q), q);
  }
  assert.ok(matchesPart(ring, "10505090"));
  for (const q of ["10505090", "10505090B", "10505090A F18", "кольцо", ""]) assert.ok(!exactPartCode(ring, q));
});

test("An alternate article can belong to two rows; preserve both options", () => {
  const rows = [{ article:"10502110", code:"169724" }, { article:"1486044, 10502110, 10502160", code:"183421" }];
  assert.equal(rows.filter(row => exactPartCode(row,"арт. 10502110")).length, 2);
  assert.ok(!exactPartCode(rows[1], "148604410502110"));
});

test("Letters alone are valid manufacturer identifiers", () => {
  assert.ok(exactPartCode({article: "KITPOMPAINT"}, "арт. KITPOMPAINT"));
  assert.ok(!exactPartCode({article: null}, "арт."));
});

import { unverifiedPart } from "../app/parts/part-search.mjs";
test("Unmatched model can request verification only for a unique exact unassigned part", () => {
  const part = {...ring, node:"Группа", modelSlugs:[]};
  const known = {...part, models:["Capri"]};
  assert.equal(unverifiedPart([part],"арт. 1050–5090А","Группа"), part);
  assert.equal(unverifiedPart([part],"199231",""), part);
  assert.equal(unverifiedPart([part],"10505090",""), undefined);
  assert.equal(unverifiedPart([part],"199231","Клапан"), undefined);
  assert.equal(unverifiedPart([known],"199231",""), undefined);
  assert.equal(unverifiedPart([part,known],"10505090A",""), undefined);
  assert.deepEqual(part.modelSlugs,[]);
});
