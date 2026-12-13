import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = path => readFileSync(new URL('../out/'+path,import.meta.url),'utf8');
const catalog = JSON.parse(read('shop/catalog.json')).products;
const map = read('sitemap.xml');
const guide = read('guide/oborudovanie-dlya-kofejni/index.html');
for(const slug of ['pekarnya','set-kofeen','odnogruppnye-kofemashiny','kofe-s-soboj']){
 test('Solution with catalogue variants and internal links: '+slug,()=>{
  const path = 'solutions/'+slug+'/';
  const page = read(path+'index.html');
  assert.ok(map.includes('/'+path+'</loc>'));
  assert.ok(read('solutions/index.html').includes('href="/'+path+'"'));
  assert.ok((slug.startsWith('odno')?read('guide/dvuhgruppnaya-kofemashina/index.html'):guide).includes('href="/'+path+'"'));
  assert.equal((page.match(/<h1\b/g)||[]).length,1);
  assert.equal((page.match(/rel="canonical"/g)||[]).length,1);
  assert.ok(page.includes('FAQPage'));
  assert.ok(page.includes('id="project-request"'));
  const links=[...page.matchAll(/<h3><a href="(\/products\/[^"]+\?sku=[^"]+)"/g)].map(m=>m[1].replaceAll('&amp;','&'));
  assert.ok(links.length>=2);
  for(const link of links){
   const sku=catalog.find(p=>p.url===link);
   assert.ok(sku,link);
   assert.ok(page.replace(/[^0-9]/g,'').includes(String(sku.price)));
   if(slug.startsWith('odno'))assert.ok(link.endsWith('groups=1'));
  }
 });
}
