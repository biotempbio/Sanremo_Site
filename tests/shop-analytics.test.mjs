import test from 'node:test';
import assert from 'node:assert/strict';
import { trackShopGoal } from '../lib/shop-analytics.mjs';

function makeYm() {
  const calls = [];
  return { calls, ym: (...args) => calls.push(args) };
}

test('commerce goals require the production hostname, explicit counter and known event', () => {
  const { calls, ym } = makeYm();
  const base = { counterId: 123, ym, goal: 'shop_cart_add', params: { sku: 'SKU-42', quantity: 1 } };
  assert.equal(trackShopGoal({ ...base, hostname: 'staging.sanremomachines.ru' }), false);
  assert.equal(trackShopGoal({ ...base, hostname: 'sanremomachines.ru', counterId: 0 }), false);
  assert.equal(trackShopGoal({ ...base, hostname: 'sanremomachines.ru', goal: 'lead_sent' }), false);
  assert.equal(trackShopGoal({ ...base, hostname: 'sanremomachines.ru' }), true);
  assert.deepEqual(calls, [[123, 'reachGoal', 'shop_cart_add', { sku: 'SKU-42', quantity: 1 }]]);
});

test('goal parameters are allowlisted and validated without customer or order data', () => {
  const { calls, ym } = makeYm();
  assert.equal(trackShopGoal({
    hostname: 'sanremomachines.ru', counterId: 123, ym, goal: 'shop_checkout_start',
    params: { sku: 'A,B', quantity: 3, itemCount: 2, totalRub: 950000, name: 'Customer', phone: '+70000000000', requestId: 'private-id' },
  }), true);
  assert.deepEqual(calls[0][3], { sku: 'A,B', quantity: 3, itemCount: 2, totalRub: 950000 });
  assert.equal('requestId' in calls[0][3], false);
  assert.equal(trackShopGoal({
    hostname: 'sanremomachines.ru', counterId: 123, ym, goal: 'shop_cart_add',
    params: { sku: 'bad sku with spaces', quantity: 1 },
  }), false);
});

test('successful-order goal deduplicates by request id and stores only a session marker', () => {
  const { calls, ym } = makeYm();
  const values = new Map();
  const sessionStorage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) };
  const args = {
    hostname: 'sanremomachines.ru', counterId: 123, ym, goal: 'shop_order_sent', requestId: 'request-unique-2026', sessionStorage,
    params: { sku: 'A,B', quantity: 3, itemCount: 2, totalRub: 950000 },
  };
  assert.equal(trackShopGoal(args), true);
  assert.equal(trackShopGoal(args), false);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0][3], { sku: 'A,B', quantity: 3, itemCount: 2, totalRub: 950000 });
  assert.equal(JSON.stringify(calls).includes('request-unique-2026'), false);
  assert.deepEqual([...values.values()], ['1']);
});

test('analytics errors and unavailable session storage do not throw into checkout', () => {
  const throwingStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  const storageCalls = [];
  assert.equal(trackShopGoal({
    hostname: 'sanremomachines.ru', counterId: 123, ym: (...args) => storageCalls.push(args), goal: 'shop_order_sent',
    requestId: 'request-unique-error-2026', sessionStorage: throwingStorage,
    params: { sku: 'A', quantity: 1, itemCount: 1, totalRub: 100 },
  }), true);
  assert.equal(storageCalls.length, 1);
  assert.equal(trackShopGoal({
    hostname: 'sanremomachines.ru', counterId: 123, ym() { throw new Error('blocked'); }, goal: 'shop_order_sent',
    requestId: 'request-unique-ym-throw-2026', sessionStorage: throwingStorage,
    params: { sku: 'A', quantity: 1, itemCount: 1, totalRub: 100 },
  }), false);
  const { calls, ym } = makeYm();
  assert.equal(trackShopGoal({
    hostname: 'sanremomachines.ru', counterId: 123, ym, goal: 'shop_order_sent',
    requestId: 'request-unique-ym-throw-2026', sessionStorage: throwingStorage,
    params: { sku: 'A', quantity: 1, itemCount: 1, totalRub: 100 },
  }), true);
  assert.equal(calls.length, 1);
});

test('total rubles accept finite nonnegative fractional amounts', () => {
  const { calls, ym } = makeYm();
  assert.equal(trackShopGoal({ hostname: 'sanremomachines.ru', counterId: 123, ym, goal: 'shop_checkout_start',
    params: { sku: 'A', quantity: 1, itemCount: 1, totalRub: 100.5 } }), true);
  assert.equal(calls[0][3].totalRub, 100.5);
});
