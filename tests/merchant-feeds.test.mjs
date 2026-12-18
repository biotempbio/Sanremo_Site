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
test('D8 ONE keeps its own photo and only enters the feeds when in stock', async () => {
  const [yml, google, model, raw] = await Promise.all([
    'out/feed/yandex.yml', 'out/feed/google.xml', 'out/products/d8/d8/index.html', 'out/shop/catalog.json'
  ].map(path => readFile(path, 'utf8')));
  const sku = JSON.parse(raw).products.find(p => p.code === '208483');
  assert.ok(sku && sku.price > 0);
  assert.equal(sku.image, '/photo/verified/208483.png');
  const picture = 'https://sanremomachines.ru' + sku.image;
  const offers = [...yml.matchAll(/<offer id="208483"[\s\S]*?<\/offer>/g)];
  const items = [...google.matchAll(/<item>([\s\S]*?)<\/item>/g)].filter(x => tag(x[1], 'g:id') === sku.code);
  assert.equal(offers.length, Number(sku.free > 0));
  assert.equal(items.length, Number(sku.free > 0));
  if (sku.free > 0) {
    assert.equal(tag(offers[0][0], 'picture'), picture);
    assert.equal(tag(items[0][1], 'g:image_link'), picture);
    assert.doesNotMatch(items[0][1], /<g:mpn>/, 'Multiple unconfirmed manufacturer identifiers must not become one MPN');
  }
  const schemas = [...model.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(match => JSON.parse(match[1]));
  const variant = schemas.find(x => x['@type'] === 'ProductGroup').hasVariant.find(x => new URL(x.url).searchParams.get('sku') === sku.code);
  assert.equal(variant.image, picture);
  assert.equal(variant.size, '1 группа');
  assert.equal(variant.offers.availability, 'https://schema.org/' + (sku.free > 0 ? 'InStock' : 'PreOrder'));
});
