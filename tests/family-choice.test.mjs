import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync('out/' + path, 'utf8');
test('family shortcuts select a priced execution with matching model and group count', () => {
  const { products } = JSON.parse(read('shop/catalog.json'));
  for (const [family, expected] of Object.entries({
    'cafe-racer': ['cafe-racer:2', 'cafe-racer:3'],
    d8: ['d8:1', 'd8:2', 'd8-pro:2', 'd8:3', 'd8-pro:3'],
    f18: ['f18-sb:2', 'f18-sb:3', 'f18-mb:2', 'f18-mb:3'],
    opera: ['opera:2', 'you:1'],
    you: ['you:1', 'opera:2'],
  })) {
    const section = read('products/' + family + '/index.html').match(/<section[^>]*aria-label="Выбор исполнения"[^>]*>(.*?)<\/section>/s);
    assert.ok(section, family);
    const links = [...section[1].matchAll(/href="([^"]+)"/g)].map(m => m[1].replaceAll('&amp;', '&'));
    const quotes = links.filter(link => link === '/contacts/#request');
    const productLinks = links.filter(link => link !== '/contacts/#request');
    if (['cafe-racer', 'you', 'd8'].includes(family)) {
      assert.equal(quotes.length, family === 'd8' ? 3 : 2, family);
      const codes = [...section[1].matchAll(/data-quoted-sku="([^"]+)"/g)].map(m => m[1]);
      assert.deepEqual(codes, productLinks.map(link => new URL(link, 'https://sanremomachines.ru').searchParams.get('sku')));
    }
    assert.deepEqual(productLinks.map(link => {
      assert.ok(products.some(p => p.url === link && p.price > 0), link);
      const url = new URL(link, 'https://sanremomachines.ru');
      return url.pathname.split('/')[3] + ':' + url.searchParams.get('groups');
    }), expected);
  }
});

test('Two-group guide preserves the selected SKU for leasing', () => {
  const section = read('guide/dvuhgruppnaya-kofemashina/index.html').split('id="power-choice"')[1].split('</section>')[0];
  const sku = section.match(/href="\/products\/[^"]+\?sku=([^&"]+)&amp;groups=2"/)[1];
  assert.ok(section.includes('href="/leasing/?sku=' + sku + '#leasing-calculator"'));
});

test('Small cafe calculator exposes both documented machine widths', () => {
  const section = read('guide/kofemashina-dlya-malenkoj-kofejni/index.html').split('id="counter-space"')[1].split('</section>')[0];
  const text = section.replace(/<[^>]+>/g,'');
  assert.match(text,/YOU · 328 мм/);
  assert.match(text,/D8 · 808 мм/);
});
