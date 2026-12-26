import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const html = path => readFileSync('out'+path+'index.html','utf8');
const schema = text => [...text.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m=>JSON.parse(m[1]));

test('new Classe 5 comparison is crawlable and contains exact documented variants',()=>{
 const path='/compare/sanremo-vs-rancilio-classe-5/'; const page=html(path);
 assert(page.includes('rel="canonical" href="https://sanremomachines.ru'+path+'"'));
 assert(page.includes('771 × 520 × 539 мм') && page.includes('4,75 кВт') && page.includes('145 мм'));
 assert(page.includes('611') && page.includes('3,55 кВт'));
 for(const source of ['/guide/','/products/d8/d8/','/products/zoe/zoe-competition/','/guide/dvuhgruppnaya-kofemashina/'])assert(html(source).includes('href="'+path+'"'));
 assert(readFileSync('out/sitemap.xml','utf8').includes(path+'</loc>'));
});

test('merchant SKU matches the stable internal catalog code and all variants have unique IDs',()=>{
 const products=JSON.parse(readFileSync('out/shop/catalog.json','utf8')).products;
 const rows=new Map(products.map(p=>[p.code,p])); const seen=new Set();
 for(const path of new Set(products.map(p=>new URL(p.url,'https://sanremomachines.ru').pathname))){
  const group=schema(html(path)).find(g=>g['@type']==='ProductGroup');
  for(const variant of group.hasVariant){const code=new URL(variant.url).searchParams.get('sku');assert.equal(variant.sku,code);assert.equal(variant.offers.price,rows.get(code).price);assert.equal(variant['@id'],variant.url+'#product');assert(!seen.has(code));seen.add(code);}
 }
 assert.equal(seen.size,products.length);
});

test('useful peak workload scenario and documents are available without Javascript',()=>{
 const guide=html('/guide/kofemashina-dlya-kofejni/');assert(guide.includes('id="200-300-cups"')&&guide.includes('45 и 30 секунд'));
 const documents=html('/documents/');for(const file of ['/documents/brochures/zoe-stainless-en.pdf','/documents/d8/81017010-en-ru-r0.pdf','/documents/d8-pro/d8-pro-manual-eng-ru.pdf','/documents/cafe-racer/instruktsiya-cafe-racer.pdf'])assert(documents.includes('href="'+file+'"'));
});
