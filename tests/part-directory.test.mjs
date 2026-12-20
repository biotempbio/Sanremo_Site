import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { matchesPart } from '../app/parts/part-search.mjs';

const html = path => readFileSync(new URL('../out'+path+'index.html',import.meta.url),'utf8').split('</main>')[0];
const sitemap = readFileSync(new URL('../out/sitemap.xml',import.meta.url),'utf8');

test('Every part is present in HTML via a unique category link, independent of load more',()=>{
  const root = html('/parts/');
  const expected = Number(root.match(/Найдено позиций: <b>(\d+)/)[1]);
  const directory = root.match(/<nav class="part-directory".*?<\/nav>/s)[0];
  const categories = new Set();
  for(const [n,group] of directory.split('</details>').slice(0,2).entries()){
    const paths = Array.from(group.matchAll(/href="(\/parts\/[^"]+\/)"[^>]*>.*?<span>(\d+)/gs));
    assert.ok(paths.length);
    for (const [,path,total] of paths) {
      const page = html(path);
      assert.equal(page.match(/rel="canonical"/g)?.length,1,path);
      assert.ok(page.includes('rel="canonical" href="https://sanremomachines.ru'+path+'"'),path);
      assert.ok(sitemap.includes('<loc>https://sanremomachines.ru'+path+'</loc>'));
      assert.doesNotMatch(page,/name="robots" content="[^"]*noindex/);
      const codes = Array.from(page.matchAll(/data-part-code="([^"]+)"/g),m=>m[1]);
      assert.equal(codes.length,Number(total),path);
      assert.equal(new Set(codes).size,codes.length);
      if(!n)for(const code of codes){assert.ok(!categories.has(code),code);categories.add(code)}
    }
  }
  assert.ok(expected>0);
  assert.equal(categories.size,expected);
});

test('Original article accepts punctuation and Cyrillic lookalikes without joining separate codes',()=>{
  const row={article:'10122050А, 23456789',models:[]};
  for(const q of ['1012-2050A','10 122 050А','2345.6789'])assert.ok(matchesPart(row,q));
  assert.equal(matchesPart(row,'2050A2345'),false);
});

test('Documents and family pages lead to model sections, while individual parts retain their search', () => {
  const directory = html('/parts/').match(/<nav class="part-directory".*?<\/nav>/s)[0];
  const models = Array.from(directory.split('</details>')[1].matchAll(/href="(\/parts\/([^/"]+)\/)"/g));
  assert.ok(models.length > 0);
  const documents = html('/documents/');
  for (const [, path, slug] of models) {
    const model = html(path).match(/href="(\/products\/([^/"]+)\/[^/"]+\/)"/);
    assert.ok(model, path);
    const family = html('/products/' + model[2] + '/');
    assert.ok(family.includes('href="' + path + '"'), path);
    assert.ok(documents.includes('href="' + path + '"'), path);
    const page = html(model[1]);
    assert.ok(page.includes('href="' + path + '"'), slug);
    assert.ok(page.includes('href="' + path + '?q='), slug);
  }
});
