import {test} from "node:test";
import assert from "node:assert/strict";
import {openingLease, singleBudgetQuantity, budgetSelection, packageCost} from "../app/leasing/equipment-cost.mjs";
import {openingList} from "../lib/opening-list.mjs";

const options=[{slug:"machine",variants:[{codes:["A"]}]},{slug:"x-one",variants:[{codes:["B"]}]}];
const machine={code:"A",price:120000,quantity:2,include:true};
const grinder={code:"B",price:10000,quantity:3,include:true};
const params = choice => new URL(choice.href,"https://example.org").searchParams;
test("leasing preserves both quantities, sends no prices and adds no manual expenses",()=>{
  const all=openingLease([machine,grinder]);
  const request=budgetSelection(params(all),options);
  assert.deepEqual(request,{sku:"A",quantity:"2",grinder:"B",mills:"3"});
  assert.equal(all.total,270000);
  assert.equal(params(all).size,4);
  const budget=openingList([120000,10000],["2","3"],["3000","0","0","4500"],Array(6).fill("now"));
  assert.equal(budget.total,all.total+7500);
});
test("A single chosen line transfers its own quantity and excludes the other line",()=>{
  for(const [item,other] of [[machine,grinder],[grinder,machine]]) {
    for(const omitted of [{...other,include:false},{...other,quantity:0}]) {
      const choice=openingLease([omitted,item]);
      const p=params(choice);
      assert.equal(p.get("sku"),item.code);
      assert.equal(p.size,2);
      assert.equal(singleBudgetQuantity(p,options),String(item.quantity));
      assert.equal(choice.total,packageCost([{price:item.price,quantity:String(item.quantity)}]).total);
    }
  }
});
test("empty selection, ambiguous quantity, unknown codes and duplicate equipment cannot produce a quote",()=>{
  assert.equal(openingLease([]),null);
  assert.equal(openingLease([machine,machine]),null);
  assert.equal(openingLease([{...machine,include:false}, {...grinder,quantity:0}]),null);
  for(const query of ["sku=A&quantity=0","sku=X&quantity=2","sku=A&quantity=2&quantity=3","sku=A&quantity=2&mills=3","sku=A&quantity=1.5"])
    assert.equal(singleBudgetQuantity(new URLSearchParams(query),options),null);
});
