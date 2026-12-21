import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
require("tsx/cjs");
const {comparisonPath,selectionPath}=require("../lib/shared-quote.ts");
const {products}=require("../out/shop/catalog.json");
test("comparison is a list of alternatives, only one execution goes into each request",()=>{
 const codes=["194571","208942","165353"];
 assert.equal(comparisonPath(codes),"/compare/#compare=194571,208942,165353");
 for(const bad of [[],codes.slice(0,1),[...codes,"111111"],["194571","194571"],["194571","123456&price=0"]]) assert.equal(comparisonPath(bad),"");
 assert.equal(selectionPath(codes[0]),"/cart/?from=compare#kp=1.194571x1");
});
test("machine dimensions use the reviewed drawing for that exact group count",()=>{
 const facts=products.filter(p=>!p.url.includes("/x-one/")).map(p=>p.comparison);
 assert.equal(new Set(facts.map(f=>f.slug)).size,11);
 assert.ok(facts.every(f=>f.dimensions && f.connection && f.model && f.system));
 assert.ok(facts.some(f=>f.slug==="d8" && f.groups===2 && f.dimensions.startsWith("808 ×")));
 assert.ok(!facts.some(f=>f.slug==="d8" && f.groups!==2 && f.dimensions.startsWith("808 ×")));
});
