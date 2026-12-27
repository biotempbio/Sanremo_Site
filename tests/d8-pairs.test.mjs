import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { d8Pairs } from "../lib/d8-pairs.mjs";

const a = {code:"a",model:"d8",groups:2,power:4.2,voltage:"220",groupHeight:"Высокая",color:"Чёрная",vendorCode:"DA",rrp:100,free:2};
const b = {...a,code:"b",model:"d8-pro",vendorCode:"DB",voltage:"220/380 В",rrp:180};
test("D8 compares only compatible, priced, available versions",()=>{
  assert.equal(d8Pairs([b,a])[0].delta,80);
  assert.deepEqual(d8Pairs([a,b])[0].common,["220"]);
  for(const diff of [{groupHeight:null},{groups:3},{color:"Белая"},{voltage:"380"},{voltage:"1220"},{power:5.7},{rrp:0},{free:0},{markdown:true},{vendorCode:null}])
    assert.deepEqual(d8Pairs([a,{...b,...diff}]),[]);
});
test("D8 handles changes of stock and differences in either direction",()=>{
  const c={...b,code:"c",rrp:90};
  assert.equal(d8Pairs([a,b,c])[0].delta,-10);
  assert.equal(d8Pairs([a,b,{...c,free:0}])[0].delta,80);
  assert.equal(d8Pairs([a,{...b,rrp:100}])[0].delta,0);
});
test("Professional selection and D8 links are in the initial document",()=>{
  const main=k=>readFileSync("out/"+k+"/index.html","utf8").split("</main>")[0];
  const professional=main("solutions/professionalnye-kofemashiny");
  assert.match(professional,/профессиональную двухрожковую кофемашину/);
  assert.ok(professional.includes('#group-diagram'));
  assert.ok(main('products/d8').includes('/compare/#d8-price-gap'));
  assert.ok(main('compare').includes('id="d8-price-gap"'));
});
