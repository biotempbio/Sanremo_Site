import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const page = async path => (await readFile(new URL('../out/'+path+'/index.html',import.meta.url),'utf8')).split('<main')[1].split('</main>')[0];

test('Both commercial pages have one price section and lead to the counter calculation', async () => {
  for (const slug of ['restoran','kofejnya']) {
    const html = await page('solutions/'+slug);
    assert.equal(html.split('id="models"').length,2);
    assert.ok(html.includes('href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space"'));
    assert.match(html,/class="solution-model-price"/);
  }
});
test('Guides connect sizing, workload and actual catalogue choices', async () => {
  const size = await page('guide/kofemashina-dlya-malenkoj-kofejni');
  assert.match(size,/id="counter-space"/);
  assert.match(size,/href="\/solutions\/kofejnya\/#cafe-fit"/);
  assert.match(await page('solutions/kofejnya'),/id="cafe-fit"/);
  assert.match(await page('guide/kofemashina-dlya-kofejni'),/50 секунд/);
  assert.match(await page('guide/kofemashina-dlya-restorana'),/href="\/solutions\/restoran\/#models"/);
  assert.match(await page('guide/dvuhgruppnaya-kofemashina'),/data-label="РРЦ"/);
});
