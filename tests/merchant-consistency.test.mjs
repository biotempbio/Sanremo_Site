import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('Each product page exposes the same variants, prices, photos and stock as checkout and Yandex', async () => {
  const { products } = JSON.parse(await readFile('out/shop/catalog.json', 'utf8'));
  const yml = await readFile('out/feed/yandex.yml', 'utf8');
  const offers = new Map([...yml.matchAll(/<offer id="([^"]+)"[\s\S]*?<\/offer>/g)].map(([xml, code]) => [code, xml.replaceAll('&amp;', '&')]));
  const origin = 'https://sanremomachines.ru';
  const pages = new Set(products.map(product => new URL(product.url, origin).pathname));
  for (const path of pages) {
    const html = await readFile('out' + path + 'index.html', 'utf8');
    const variants = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)]
      .flatMap(match => JSON.parse(match[1]).hasVariant ?? []);
    const items = products.filter(product => new URL(product.url, origin).pathname === path);
    assert.deepEqual(variants.map(v => v.url).sort(), items.map(p => origin + p.url).sort(), path);
    for (const item of items) {
      const url = origin + item.url;
      const v = variants.find(variant => variant.url === url);
      assert.equal(v.image, origin + item.image, item.code);
      assert.equal(v.offers.url, url);
      assert.equal(v.offers.priceCurrency, 'RUB');
      assert.equal(v.offers.price, item.price, item.code);
      assert.equal(v.offers.availability, 'https://schema.org/' + (item.free > 0 ? 'InStock' : 'PreOrder'), item.code);
      const offer = offers.get(item.code);
      if (offer) {
        assert.ok(item.free > 0 && offer.includes('available="true"'), item.code);
        assert.ok(offer.includes('<url>' + url + '</url>'), item.code);
        assert.ok(offer.includes('<picture>' + v.image + '</picture>'), item.code);
        assert.ok(offer.includes('<price>' + item.price + '</price>'), item.code);
      }
    }
  }
});
