import test from 'node:test';
import assert from 'node:assert/strict';
import { createArenzaLoader } from '../lib/arenza-loader.mjs';

function fixture() {
  const scripts = [], timers = new Map();
  let sdk;
  const load = createArenzaLoader({
    getSDK: () => sdk, src: 'https://arenza.ru/test-only.js',
    document: { createElement: () => ({ dataset: {}, remove() { this.removed = true; } }), body: { appendChild: script => scripts.push(script) } },
    timers: { setTimeout: (callback, delay) => { const id = timers.size + 1; timers.set(id, { callback, delay }); return id; }, clearTimeout: id => timers.delete(id) },
  });
  return { load, scripts, timers, setSDK: value => { sdk = value; } };
}
test('loading starts only on activation; simultaneous and subsequent activations share one script', async () => {
  const f = fixture();
  assert.equal(f.scripts.length, 0);
  const first = f.load(), second = f.load();
  assert.equal(first, second);
  assert.equal(f.scripts.length, 1);
  const sdk = { init() {} };
  f.setSDK(sdk); f.scripts[0].onload();
  assert.equal(await first, sdk);
  assert.equal(await f.load(), sdk);
  assert.equal(f.scripts.length, 1);
  assert.equal(f.timers.size, 0);
});
test('network and malformed SDK errors remove the failed script and allow a fresh attempt', async () => {
  for (const event of ['onerror', 'onload']) {
    const f = fixture();
    const pending = f.load();
    f.scripts[0][event]();
    await assert.rejects(pending, new RegExp(event === 'onerror' ? 'load_failed' : 'sdk_unavailable'));
    assert.equal(f.scripts[0].removed, true);
    assert.equal(f.timers.size, 0);
    const retry = f.load();
    assert.equal(f.scripts.length, 2);
    f.setSDK({ init() {} }); f.scripts[1].onload();
    await retry;
  }
});
test('an eight-second timeout rejects once, removes callbacks and recovers on retry', async () => {
  const f = fixture();
  const pending = f.load();
  const timer = [...f.timers.values()][0];
  assert.equal(timer.delay, 8000);
  timer.callback();
  await assert.rejects(pending, /load_timeout/);
  assert.equal(f.scripts[0].removed, true);
  assert.equal(f.scripts[0].onload, null);
  assert.equal(f.scripts[0].onerror, null);
  const retry = f.load();
  f.setSDK({ init() {} }); f.scripts[1].onload();
  await retry;
});
