import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { matchesPart, exactPartCode } from "../app/parts/part-search.mjs";
const require = createRequire(import.meta.url);
require("tsx/cjs");
const {rows, byModel} = require("../app/parts/sections.ts");
const codes = list => list.map(p=>p.code).sort();
const hits = q => rows.filter(p=>matchesPart(p,q));

test("Russian spellings find the right machine and preserve identifier search",()=>{
  for (const [q,slug] of [["Санремо Д8 Про","d8-pro"],["зое компакт","zoe-compact"],["зои сед","zoe-sed"],["Кафе Рейсер","cafe-racer"],["ф18 мб","f18-mb"]]) {
    assert.deepEqual(codes(hits(q)), codes(byModel.find(m=>m.slug===slug).items),q);
  }
  for(const row of rows) assert.ok(exactPartCode(row,row.code));
  assert.equal(hits("10112522").some(r=>r.code==="169700"),false);
  assert.equal(hits("10216476").some(r=>r.code==="197467"),false);
});
test("Milano and Milano LX match full, separate equipment labels",()=>{
  for(const [q,label] of [["Милано","MILANO"],["Milano LX","MILANO LX"]]){
    const source=require("../lib/catalog.ts").parts.filter(p=>p.model?.split(",").some(s=>s.trim().toUpperCase()===label));
    assert.ok(source.length);
    assert.deepEqual(codes(hits(q)),codes(source));
  }
});
