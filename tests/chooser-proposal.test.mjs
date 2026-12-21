import {test} from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {budgetLeasePath} from "../app/leasing/equipment-cost.mjs";
const require = createRequire(import.meta.url);
require("tsx/cjs");
const {shopProducts}=require("../lib/shop-catalog.ts");
const {resolveQuote}=require("../lib/quote.ts");
const {parseProposal,proposalPath}=require("../lib/shared-quote.ts");
const products=shopProducts();
const grinders=products.filter(item=>item.url.startsWith("/products/x-one/"));
const machines=products.filter(item=>!grinders.includes(item));
test("Any chooser selection can be shared alone or with one grinder, keeping the exact SKU and amount",()=>{
  assert.ok(machines.length);
  for(const machine of machines) for(const mill of [null,...grinders]){
    const items=[machine,mill].filter(Boolean).map(i=>({code:i.code,quantity:1}));
    const selection=parseProposal(new URL(proposalPath(items),"https://sanremomachines.ru").hash);
    assert.deepEqual(selection.items,items);
    assert.equal(resolveQuote(selection.items,{currency:"RUB",products}).total,machine.price+(mill?.price||0));
    if(mill){
      const url=new URL(budgetLeasePath(machine.code,"1",mill.code,"1"),"https://sanremomachines.ru");
      assert.equal(url.searchParams.get("sku"),machine.code);
      assert.equal(url.searchParams.get("grinder"),mill.code);
    }
  }
});
