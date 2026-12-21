import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("tsx/cjs");
const { resolveQuote } = require("../lib/quote.ts");
const { shopProducts } = require("../lib/shop-catalog.ts");
const products = shopProducts();
const catalog = { currency: "RUB", products };
const item = {code:products[0].code,quantity:1};
test("Each purchasable SKU links back to the exact variant, quantity and amount",()=>{
  assert.ok(products.length);
  for (const p of products) {
    const quote = resolveQuote([{code:p.code, quantity:2}],catalog);
    assert.equal(quote.total, Math.round(p.price*100)*2/100);
    assert.equal(quote.rows[0].url,p.url);
  }
  const lines=products.slice(0,20).map(p=>({code:p.code,quantity:3}));
  assert.equal(resolveQuote(lines,catalog).total,products.slice(0,20).reduce((s,p)=>s+Math.round(p.price*100)*3,0)/100);
});
test("A stale price, removed SKU or invalid quantity cannot produce a PDF",()=>{
  for (const items of [[],[item,item],[{...item,expectedPrice:0}],[{...item,code:"missing"}],...[0,-1,1.5,1000].map(quantity=>[{...item,quantity}])])
    assert.throws(()=>resolveQuote(items,catalog));
  assert.throws(()=>resolveQuote([item],{...catalog,currency:"EUR"}));
});
