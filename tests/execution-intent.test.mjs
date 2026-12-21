import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html = path => readFileSync('out/'+path+'/index.html','utf8').replaceAll('<!-- -->','');
const products=JSON.parse(readFileSync("out/shop/catalog.json","utf8")).products;
test("Family purchase options quote exact variants and retain control of group count",()=>{
  for(const family of ["f18","d8","cafe-racer","opera","you"]){
    const block=html('products/'+family).split('aria-label="Выбор исполнения"')[1].split('</section>')[0];
    const rows=block.split('data-quoted-sku="').slice(1);
    assert.equal(rows.length,{"f18":4,"d8":3}[family]??2);
    for(const row of rows){
      const id=row.split('"')[0];
      const offer=products.find(x=>x.code===id);
      assert(offer);
      const content=row.split('</a>')[0];
      assert(content.includes(offer.article),id);
      if(family==='cafe-racer') assert(content.includes(offer.url.includes('groups=2')?'877 мм':'1057 мм'));
    }
  }
});
test("Two-group equipment selector includes equipment-only budget and stock",()=>{
  const block=html("guide/dvuhgruppnaya-kofemashina").split('id="power-choice"')[1].split('</section>')[0];
  assert.match(block,/Бюджет на машину/);
  assert.match(block,/Только в наличии/);
});
