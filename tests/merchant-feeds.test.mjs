import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const decode=value=>value.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&apos;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>');
const tag=(item,name)=>decode(item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1]??'');
test('both merchant feeds contain the same stocked exact-photo SKUs and checkout prices',async()=>{
 const [yml,google,raw]=await Promise.all(['out/feed/yandex.yml','out/feed/google.xml','out/shop/catalog.json'].map(path=>readFile(path,'utf8')));
 const catalog=JSON.parse(raw).products,expected=catalog.filter(p=>p.free>0&&p.price>0&&p.image).map(p=>p.code).sort();
 const yo=[...yml.matchAll(/<offer id="([^"]+)"[\s\S]*?<\/offer>/g)],go=[...google.matchAll(/<item>([\s\S]*?)<\/item>/g)];
 assert.deepEqual(yo.map(x=>x[1]).sort(),expected);assert.deepEqual(go.map(x=>tag(x[1],'g:id')).sort(),expected);
 for(const[,id]of yo){const product=catalog.find(p=>p.code===id),item=go.find(x=>tag(x[1],'g:id')===id)[1];assert.equal(tag(item,'g:link'),'https://sanremomachines.ru'+product.url);assert.equal(Number(tag(item,'g:price').split(' ')[0]),product.price);assert.equal(tag(item,'g:image_link'),'https://sanremomachines.ru'+product.image);assert.equal(tag(item,'g:availability'),'in_stock');assert.equal(new URL(tag(item,'g:link')).searchParams.get('sku'),id);}
 assert.doesNotMatch(google,/<g:gtin>|<g:identifier_exists>|<g:availability_date>/);
});
test('the verified single-group D8 has its own photo in both feeds and product structured data',async()=>{
 const [yml,google,model]=await Promise.all(['out/feed/yandex.yml','out/feed/google.xml','out/products/d8/d8/index.html'].map(path=>readFile(path,'utf8')));
 const yo=[...yml.matchAll(/<offer id="208483"[\s\S]*?<\/offer>/g)];assert.equal(yo.length,1);assert.equal(tag(yo[0][0],'picture'),'https://sanremomachines.ru/photo/verified/208483.png');
 const item=[...google.matchAll(/<item>([\s\S]*?)<\/item>/g)].find(x=>tag(x[1],'g:id')==='208483')[1];assert.equal(tag(item,'g:image_link'),tag(yo[0][0],'picture'));assert.doesNotMatch(item,/<g:mpn>/,'Multiple unconfirmed manufacturer identifiers must not become one MPN');
 const schemas=[...model.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(x=>JSON.parse(x[1]));const variant=schemas.find(x=>x['@type']==='ProductGroup').hasVariant.find(x=>new URL(x.url).searchParams.get('sku')==='208483');assert.equal(variant.image,tag(yo[0][0],'picture'));assert.equal(variant.size,'1 группы');
});
