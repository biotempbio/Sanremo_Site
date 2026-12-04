import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { makePayload, runSubmission, endpoint } from '../scripts/submit-indexnow.mjs';

const key = 'a'.repeat(32);
const config = { version: 1, host: 'sanremomachines.ru', releaseCommit: 'b'.repeat(40), keyFile: `public/${key}.txt`, urlList: ['https://sanremomachines.ru/products/'] };
const payload = makePayload(config, key);
const html = '<link href="https://sanremomachines.ru/products/" rel="canonical"><meta name="robots" content="index,follow">';

async function fixture(t, { code = 200, page = html, keyStatus = 200, postError } = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'sanremo-indexnow-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    if (url === endpoint) {
      if (postError) throw postError;
      return new Response('', { status: code });
    }
    return url === payload.keyLocation ? new Response(key, { status: keyStatus }) : new Response(page, { status: 200, headers: { 'Content-Type': 'text/html' } });
  };
  return { receiptPath: join(dir, 'receipt.json'), fetchImpl, calls };
}

test('only exact approved host, canonical paths and matching key are accepted', () => {
  assert.equal(payload.key, key);
  for (const url of ['https://evil.example/products/', 'https://sanremomachines.ru/products/?x=1', 'https://sanremomachines.ru/products/#x', 'https://user@sanremomachines.ru/products/', 'https://sanremomachines.ru//products/', 'https://sanremomachines.ru/%2e/products/']) {
    assert.throws(() => makePayload({ ...config, urlList: [url] }, key));
  }
  assert.throws(() => makePayload({ ...config, keyFile: '../secret.txt' }, key));
  assert.throws(() => makePayload(config, 'wrong'));
  assert.throws(() => makePayload({ ...config, urlList: [...config.urlList, ...config.urlList] }, key));
});

test('default dry run makes no network calls', async t => {
  const f = await fixture(t);
  const r = await runSubmission({ payload, ...f });
  assert.equal(r.status, 'dry_run'); assert.equal(f.calls.length, 0);
});

test('a missing public verification file prevents every POST', async t => {
  const f = await fixture(t, { keyStatus: 404 });
  await assert.rejects(runSubmission({ payload, submit: true, ...f }), /Publish the verification file/);
  assert.equal(f.calls.filter(c => c.options.method === 'POST').length, 0);
});

test('blocked or noncanonical pages cannot be submitted', async t => {
  for (const page of [html.replace('index,follow', 'noindex,follow'), html.replace('/products/"', '/other/"')]) {
    const f = await fixture(t, { page });
    await assert.rejects(runSubmission({ payload, submit: true, ...f }));
    assert.equal(f.calls.filter(c => c.options.method === 'POST').length, 0);
  }
});

test('HTTP 200 and 202 remain distinct and successful receipts prevent duplicate POSTs', async t => {
  for (const code of [200, 202]) {
    const f = await fixture(t, { code });
    const r = await runSubmission({ payload, submit: true, ...f });
    assert.equal(r.status, code === 200 ? 'received' : 'key_validation_pending');
    assert.equal((await runSubmission({ payload, submit: true, ...f })).skipped, true);
    assert.equal(f.calls.filter(c => c.options.method === 'POST').length, 1);
  }
});

test('timeout and quota rejection are recorded and never retried automatically', async t => {
  for (const options of [{ postError: new Error('timeout') }, { code: 429 }]) {
    const f = await fixture(t, options);
    await assert.rejects(runSubmission({ payload, submit: true, ...f }));
    const r = JSON.parse(await readFile(f.receiptPath, 'utf8'));
    assert.equal(r.status, options.postError ? 'unknown' : 'rejected');
    await assert.rejects(runSubmission({ payload, submit: true, ...f }), /no automatic retry/);
    assert.equal(f.calls.filter(c => c.options.method === 'POST').length, 1);
  }
});
