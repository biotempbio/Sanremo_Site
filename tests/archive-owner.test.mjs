import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = path => readFileSync('out/'+path+'/index.html','utf8');
test('All six archive models preserve separate paths for service, parts and replacement',()=>{
 const service=html('service'), parts=html('parts');
 assert.ok(parts.includes('id="archive-request"'));
 for(const [slug,name] of Object.entries({cube:'Cube',napoli:'Napoli',torino:'Torino',capri:'Capri',verona:'Verona','verona-rs':'Verona RS'})){
  const page=html('products/'+slug);
  assert.ok(page.includes('href="/service/?model='+slug+'#request"'));
  assert.ok(service.includes('>'+name+'</option>'));
  assert.ok(page.includes('href="/parts/?q='+encodeURIComponent(name)+'#archive-request"'));
  assert.ok(page.includes('href="#replacement"') && page.includes('id="replacement"'));
  assert.match(page,/href="\/contacts\/#request"[^>]*>Запросить подбор замены/);
 }
});
