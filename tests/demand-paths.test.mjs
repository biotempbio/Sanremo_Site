import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const html = path => readFile(new URL('../out/' + path + 'index.html', import.meta.url), 'utf8');

test('Planning tools link to editable contact form', async () => {
  for (const page of ['guide/kofemashina-dlya-kofejni/', 'guide/oborudovanie-dlya-kofejni/']) {
    assert.match(await html(page), /href="\/contacts\/#request"/);
  }
  assert.match(await html('contacts/'), /id="request"/);
});

test('Model-specific service and parts navigation survives static export', async () => {
  const page = await html('service/');
  assert.match(page, /id="service-model"/);
  assert.match(page, /href="\/parts\/\?model=d8"/);
  for (const city of ['moskva', 'sankt-peterburg']) assert.match(await html('dealers/' + city + '/'), /id="dealer-request"/);
});
