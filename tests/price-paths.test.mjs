import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync('out/'+p+'/index.html','utf8').split('</main>')[0];
test('Price quotes are in the price cell, visible even with the navigation column hidden',()=>{
 const rows=read('prices').split('prices-table')[1].split('</table>')[0].split('<tbody>')[1].split('</tr>').slice(0,-1);
 assert.equal(rows.length,11);
 for(const row of rows){
   const cells=row.split('</td>');
   assert.equal(cells.length,5);
   assert.match(cells[2],/quote-reference.*price-quote/s);
 }
});
test('Every configuration offers a direct quote with stock shown in the same row',()=>{
 for(const family of ['d8','zoe','f18','you','cafe-racer','opera']){
   const rows=read('products/'+family).split('family-matrix')[1].split('<tbody>')[1].split('</tbody>')[0].split('</tr>').slice(0,-1);
   assert.ok(rows.length);
   for(const row of rows){
     assert.equal(row.match(/data-label=/g)?.length,10);
     assert.match(row,/data-label="Наличие".*price-quote.*contacts\/#request/s);
   }
 }
});
