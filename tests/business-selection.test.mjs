import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync,existsSync} from "node:fs";
const site="https://sanremomachines.ru";
const get=route=>readFileSync(`out/${route}/index.html`,"utf8");
const products=JSON.parse(readFileSync("out/shop/catalog.json","utf8")).products;
test("Business selection uses real offers, all five workload scenarios and local media",()=>{
  const routes=["prices","guide/kofemashina-dlya-kofejni","guide/dvuhgruppnaya-kofemashina","guide/multiboylernaya-kofemashina","guide/kofemashina-dlya-malenkoj-kofejni","solutions/kofejnya","solutions/professionalnye-kofemashiny","solutions/set-kofeen"];
  const ids=["business-budget","daily-capacity","stocked-power-options","boiler-architecture","business-format","business-format","business-format","business-format"];
  for(let i=0;i<routes.length;i++){
    const html=get(routes[i]);assert.ok(html.includes(`id="${ids[i]}"`),routes[i]);
    for(const [,code] of html.matchAll(/data-business-sku="(\d+)"/g)){
      const p=products.find(x=>x.code===code);assert.ok(p?.price>0,code);
      if(i===0||i===2)assert.ok(p.free>0,code);
      assert.ok(html.includes(`sku=${code}`),code);
    }
  }
  const capacity=get(routes[1]).split('id="daily-capacity"')[1].split('</section>')[0].replace(/<!--.*?-->/g, '');
  for(const n of [50,100,200,300,500])assert.ok(capacity.includes(`>${n}</td>`));
  assert.ok(capacity.includes("180 с/чашку")&&capacity.includes("18 с/чашку"));
  for(const route of ["products/zoe/zoe-competition","products/d8/d8","products/d8/d8-pro","products/cafe-racer/cafe-racer"]){
    const section=get(route).split('id="model-in-use"')[1].split('</section>')[0];
    const match=section.match(/<img[^>]*src="([^"]+)"/);assert.ok(match,route);assert.ok(existsSync("out"+new URL(match[1],site).pathname),route);
  }
});
