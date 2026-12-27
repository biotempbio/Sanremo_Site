import assert from "node:assert/strict";
import test from "node:test";
import { openingList, readOpeningList } from "../lib/opening-list.mjs";
const costs = ["150","200","300","400","500","600"];
const plan = Array(8).fill("now");
test("launch plan adds machine, grinders and installation once across two calculations",()=>{
  const result = openingList([10000,2000],["1","2"],costs,plan);
  assert.equal(result.total,16150);
  assert.deepEqual(result.transfer,{installation:"400",otherInvestment:"5750"});
  assert.equal(Number(result.transfer.otherInvestment)+Number(result.transfer.installation)+10000,result.total);
});
test("owned and deferred items retain no spend in transferred budget",()=>{
  const result=openingList([10000,2000],["1",""],costs,["now","owned","later","owned","now","owned","now","now"]);
  assert.equal(result.total,11400);
  assert.deepEqual(result.transfer,{installation:"0",otherInvestment:"1400"});
  assert.equal(openingList([100,50],["1","1"],costs,plan.map(()=>"owned")).total,0);
});
test("no silent substitution for incomplete estimates or a missing machine",()=>{
  for(const n of ["0","2","","100"]) assert.equal(openingList([100,50],[n,"1"],costs,plan).transfer,null);
  for(const v of ["","-1","1.2","1e4","999999999"]) assert.equal(openingList([100,50],["1","1"],[v,...costs.slice(1)],plan).transfer,null);
  const fixture={installation:"60",otherInvestment:"800",code:"21"};
  assert.equal(readOpeningList(JSON.stringify(fixture),["20","21"]).selected,1);
  assert.equal(readOpeningList(JSON.stringify(fixture),["30"]),null);
  assert.equal(readOpeningList(JSON.stringify({...fixture,installation:"-60"}),["21"]),null);
  assert.equal(readOpeningList("{",["21"]),null);
});
