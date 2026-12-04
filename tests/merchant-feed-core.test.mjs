import test from 'node:test';
import assert from 'node:assert/strict';
import {merchantExclusions,googleMerchantXml} from '../lib/merchant-feed-core.mjs';
const product={id:'a',groupId:'model',title:'Модель & цвет',description:'Для <кофейни>',url:'/products/model/?sku=a&groups=2',image:'/photo/a.webp',imageExact:true,imageWidth:900,imageHeight:900,price:100.5,free:1,reserved:false,mpn:'MA-1',color:'Чёрная',size:'2 группы',category:'Оборудование > Кофемашины'};
test('exclusion reasons retain all actual problems instead of manufacturing stock or exact photos',()=>{
 assert.deepEqual(merchantExclusions(product),[]);
 assert.deepEqual(merchantExclusions({...product,free:0,reserved:true,imageExact:false}),['not_in_stock','reserved','missing_exact_photo']);
 assert.deepEqual(merchantExclusions({...product,price:NaN,imageWidth:299}),['missing_price','photo_too_small']);
 assert.deepEqual(merchantExclusions({...product,imageHeight:399}),['photo_too_small']);
});
test('Google XML keeps SKU selection, real identifiers and escaped Russian copy; ineligible items stay excluded',()=>{
 const xml=googleMerchantXml([product,{...product,id:'b',free:0},{...product,id:'c',imageExact:false}],'https://example.test');
 assert.equal((xml.match(/<item>/g)||[]).length,1);assert.match(xml,/<g:link>https:\/\/example.test\/products\/model\/\?sku=a&amp;groups=2<\/g:link>/);
 assert.match(xml,/<g:title>Модель &amp; цвет<\/g:title>/);assert.match(xml,/Для &lt;кофейни&gt;/);assert.match(xml,/<g:price>100.50 RUB<\/g:price>/);assert.match(xml,/<g:mpn>MA-1<\/g:mpn>/);
 assert.doesNotMatch(xml,/<g:gtin>|<g:identifier_exists>|<g:shipping>|<g:availability_date>/);
 assert.doesNotMatch(googleMerchantXml([{...product,mpn:null}],'https://example.test'),/<g:mpn>/);
});
test('duplicate IDs and offsite product/image URLs cannot leak into a merchant feed',()=>{
 assert.throws(()=>googleMerchantXml([product,product],'https://example.test'),/Duplicate/);
 for(const field of['url','image'])assert.throws(()=>googleMerchantXml([{...product,[field]:'https://other.test/x'}],'https://example.test'),/belong/);
 assert.throws(()=>googleMerchantXml([product],'http://example.test'),/HTTPS/);
});
