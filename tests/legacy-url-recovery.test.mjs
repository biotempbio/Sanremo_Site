import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');

test('both old addresses have instant HTML moves to existing exact targets, without pretending to be HTTP 301', async () => {
  const map = JSON.parse(await read('ops/seo/legacy-url-recovery-20261204.json'));
  assert.equal(map.mode, 'instant_meta_refresh_http_200');
  assert.equal(map.serverRulesChanged, false);
  assert.equal(map.moves.length, 2);
  assert.equal(new Set(map.moves.map(m => m.from)).size, 2);
  const sitemap = await read('out/sitemap.xml');
  for (const move of map.moves) {
    const body = await read(`out${move.from}index.html`);
    assert.ok(body.includes(`content="0;url=${move.to}"`));
    assert.ok(body.includes(`rel="canonical" href="https://sanremomachines.ru${move.to}"`));
    assert.ok(body.includes(`href="${move.to}"`));
    assert.match(body, /<meta name="robots" content="noindex, follow">/);
    assert.doesNotMatch(body, /<script|window\.|location\./i);
    await access(new URL(`out${move.to}index.html`, root));
    assert.ok(!sitemap.includes(`https://sanremomachines.ru${move.from}</loc>`));
  }
});

test('an unidentified PDF and obsolete service URLs are not converted into soft 404 pages', async () => {
  const map = JSON.parse(await read('ops/seo/legacy-url-recovery-20261204.json'));
  assert.equal(map.keep404.length, 4);
  for (const row of map.keep404) {
    await assert.rejects(access(new URL(`out${row.path}${row.path.endsWith('/') ? 'index.html' : ''}`, root)), { code: 'ENOENT' });
  }
});

test('root IndexNow verification survives static export unchanged, with the same 30 approved pages', async () => {
  const cfg = JSON.parse(await read('ops/seo/indexnow-20261204.json'));
  const name = cfg.keyFile.slice('public/'.length);
  const source = await read(cfg.keyFile);
  assert.equal(await read(`out/${name}`), source);
  assert.equal(source.trim(), name.slice(0, -4));
  assert.equal(cfg.urlList.length, 30);
  const sitemap = await read('out/sitemap.xml');
  for (const url of cfg.urlList) assert.ok(sitemap.includes(`<loc>${url}</loc>`));
});
