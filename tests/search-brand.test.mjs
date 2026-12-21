import test from "node:test";
import assert from "node:assert/strict";
import {matches} from "../app/search/match.mjs";
test("Russian names and commercial queries retain the requested version",()=>{
 for(const [q,model] of [["сан ремо д8 про","D8 PRO"],["Санремо Зоё купить","Zoe SAP"],["кафе рейсер","Café Racer"],["икс уан","X-One"],["ф-18 мб цена","F18 MB"]])
   assert.ok(matches(q,"Sanremo "+model),q);
 for (const q of ["цена","сан ремо д8 про","д80","ф18"]) assert.ok(!matches(q,"Sanremo D8"));
});
import {partLookup} from "../app/search/match.mjs";
test("base references lead to parts search without assuming a revision",()=>{
 const codes=["10655557C","10655557E"];
 assert.equal(partLookup("10655557",codes),"10655557");
 assert.equal(partLookup("10655557e",codes),"10655557E");
 for (const q of ["10655557X","10655","10655557111",""]) assert.equal(partLookup(q,codes),"");
});
