import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const origin="https://sanremomachines.ru";
const products=JSON.parse(readFileSync("out/shop/catalog.json","utf8")).products;
const paths=["/products/zoe/zoe-competition/","/products/d8/d8/","/products/d8/d8-pro/","/products/cafe-racer/cafe-racer/"];
const html=path=>readFileSync(`out${path}index.html`,"utf8");
test("Core commercial snippets use stocked 2GR price and distinct variants",()=>{
 for(const path of paths){
  const page=html(path),desc=page.match(/<meta name="description" content="([^"]*)"/)[1];
  const rows=products.filter(row=>{const url=new URL(row.url,origin);return url.pathname===path&&url.searchParams.get("groups")==="2"&&row.free>0&&row.price>0;});
  if(rows.length){const min=Math.min(...rows.map(row=>row.price));assert.ok(desc.replace(/\s/g,"").includes(`Двегруппывналичииот${min}₽`),path);}
  assert.ok(page.includes(`property="og:description" content="${desc}"`),path);
  const group=[...page.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(([,s])=>JSON.parse(s)).find(x=>x["@type"]==="ProductGroup");
  assert.equal(new Set(group.hasVariant.map(x=>x.name)).size,group.hasVariant.length,path);
  for(const item of group.hasVariant){assert.ok(item.name.includes(item.sku));assert.equal(item.brand["@id"],origin+"/#brand");}
 }
 const compare=html("/compare/");assert.ok(compare.includes('id="commercial-reference"'));
 assert.equal([...compare.matchAll(/data-reference-sku="(\d+)"/g)].length,4);
 const racer=html(paths[3]);assert.ok(racer.includes('id="racer-finishes"'));
 for(const [,sku] of racer.matchAll(/data-finish-sku="(\d+)"/g))assert.ok(products.some(row=>row.code===sku&&row.price>0));
 assert.ok(html("/products/d8/").includes('id="temperature-reference"'));
 assert.ok(html("/cases/").includes('id="core-projects"'));
});
