import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { checkCounter } from "../lib/counter-fit.mjs";
import { compareOwnership } from "../lib/business-economics.mjs";
const sku={width:807,depth:554,volts:"220/380",power:4.2,stock:true,height:"Высокая",groups:2,price:650000};
test("Select the same execution at exact price, power and counter limits",()=>{
 assert.equal(checkCounter(sku,{volts:"380",power:"4,2",width:"807",depth:"554",price:"650000",tall:true}).status,"match");
 assert.equal(checkCounter(sku,{width:"806",power:"4.19",depth:"553",price:"649999"}).blocked.length,4);
});
test("A missing measurement or adjustable group needs confirmation when requested",()=>{
 assert.equal(checkCounter({...sku,power:null,height:"Регулируемая"},{}).status,"match");
 assert.equal(checkCounter({...sku,power:null,height:"Регулируемая"},{power:"8",tall:true}).missing.length,2);
 assert.equal(checkCounter({...sku,depth:null},{depth:"700"}).status,"check");
});
test("Parallel extraction excludes single groups, unavailable stock never passes stock-only",()=>{
 assert.equal(checkCounter({...sku,groups:1},{baristas:"2"}).status,"blocked");
 assert.equal(checkCounter({...sku,stock:false},{stock:true}).status,"blocked");
 assert.equal(checkCounter({...sku,volts:"220"},{volts:"380"}).status,"blocked");
});
test("Ownership comparison permits existing assets, missing inputs are not zero",()=>{
 assert.deepEqual(compareOwnership(150000,"0","50000"),{total:150000,difference:0});
 assert.deepEqual(compareOwnership(250000,"200000","50000"),{total:350000,difference:-100000});
 for(const value of ["","-5","1e4","1.2.3"])assert.equal(compareOwnership(250000,value,"500"),null);
});
test("Nonbrand decisions, examples and the two heating schemes render without javascript",()=>{
 const page=(slug)=>readFileSync("out/"+slug+"/index.html","utf8").split("</main>")[0].replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
 const limits=page("solutions/professionalnye-kofemashiny").split('id="price-steps"')[1].split('</tbody>')[0];
 assert.equal(limits.match(/<tr>/g).length,6);
 assert.ok(page("choose").includes('id="counter-fit"'));
 assert.ok(page("guide/ekonomika-kofejni").includes('id="ownership-comparison"'));
 for(const path of ["products/d8/d8-pro","guide/multiboylernaya-kofemashina"])assert.ok(page(path).includes('id="heat-choice"'));
 assert.equal(page("products/cafe-racer/cafe-racer").split('id="open-counter"')[1].split("</section>")[0].match(/href="\/cases\//g).length,6);
});
