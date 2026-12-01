import test from 'node:test';
import assert from 'node:assert/strict';
import { makeLeasingOrder, trustedFrameHeight } from '../lib/arenza-core.mjs';

const equipment = { id: 'TEST-SKU', name: 'Sanremo test execution', quantity: 1 };
test('priced execution and a multi-item cart pass unit prices, quantities and the full total', () => {
  const result = makeLeasingOrder([{ ...equipment, quantity: 2, price: 100.25 }, { id: 'OTHER', name: 'Second execution', quantity: 3, price: 0.1 }]);
  assert.equal(result.amount, 200.8);
  assert.deepEqual(result.orderItems.map(({ quantity, price }) => [quantity, price]), [[2, 100.25], [3, 0.1]]);
});
test('unknown prices are absent; mixed baskets never send a partial amount', () => {
  for (const price of [undefined, null, 0]) {
    const result = makeLeasingOrder([{ ...equipment, price }, { ...equipment, id: 'KNOWN', price: 100 }]);
    assert.ok(!Object.hasOwn(result, 'amount'));
    assert.ok(!Object.hasOwn(result.orderItems[0], 'price'));
    assert.equal(result.orderItems[1].price, 100);
  }
});
test('empty, invalid or overflowing equipment is rejected', () => {
  for (const items of [[], null, [{ ...equipment, id: '' }], [{ ...equipment, name: ' ' }], ...[0, -1, 1.5, 1000, NaN].map(quantity => [{ ...equipment, quantity }]), ...[-1, NaN, Infinity, '10', Number.MAX_SAFE_INTEGER].map(price => [{ ...equipment, price }])]) {
    assert.throws(() => makeLeasingOrder(items));
  }
});
test('changing selected execution creates a fresh payload without altering the first selection', () => {
  const first = makeLeasingOrder([{ ...equipment, price: 100 }]);
  const next = makeLeasingOrder([{ ...equipment, id: 'WHITE-3GR', name: 'White, three groups', price: 250 }]);
  assert.equal(first.orderItems[0].id, 'TEST-SKU');
  assert.equal(next.orderItems[0].id, 'WHITE-3GR');
  assert.equal(next.amount, 250);
});

const one = {}, two = {};
const frames = [{ origin: 'https://arenza.ru', window: one }, { origin: 'https://crmpro.arenza.ru', window: two }];
const message = (data, origin = 'https://arenza.ru', source = one) => ({ data, origin, source });
test('only the exact originating iframe receives a validated height', () => {
  assert.deepEqual(trustedFrameHeight(message(['setHeight', 800.2]), frames), { height: 801, frame: frames[0] });
  assert.deepEqual(trustedFrameHeight(message(['setHeight', 1207], 'https://crmpro.arenza.ru', two), frames), { height: 1207, frame: frames[1] });
});
test('a foreign or lookalike origin and a same-origin foreign source are rejected', () => {
  for (const origin of ['null', 'http://arenza.ru', 'https://arenza.ru.evil.test', 'https://unrelated.test']) assert.equal(trustedFrameHeight(message(['setHeight', 800], origin), frames), null);
  for (const source of [null, {}, two]) assert.equal(trustedFrameHeight(message(['setHeight', 800], 'https://arenza.ru', source), frames), null);
});
test('malformed messages and unsafe heights cannot change iframe geometry', () => {
  for (const data of [null, {}, 'setHeight', ['other', 800], ['setHeight'], ['setHeight', 800, 'extra'], ...['800', null, NaN, Infinity, -Infinity, 199, 5001].map(value => ['setHeight', value])]) assert.equal(trustedFrameHeight(message(data), frames), null);
  for (const height of [200, 5000]) assert.equal(trustedFrameHeight(message(['setHeight', height]), frames).height, height);
});

test('article stays in id and is visible in the provider product name', () => {
  const result = makeLeasingOrder([equipment]);
  assert.equal(result.orderItems[0].id, equipment.id);
  assert.equal(result.orderItems[0].name, `${equipment.name} · арт. ${equipment.id}`);
});
test('sandboxed local calculator accepts only its exact opaque window, never another null origin', () => {
  const local = { origin: 'https://sanremomachines.ru', window: {}, opaque: true };
  assert.equal(trustedFrameHeight(message(['setHeight', 1300], 'null', local.window), [local]).height, 1300);
  assert.equal(trustedFrameHeight(message(['setHeight', 1300], 'null', {}), [local]), null);
  assert.equal(trustedFrameHeight(message(['setHeight', 1300], 'https://arenza.ru', local.window), [local]), null);
  assert.equal(trustedFrameHeight(message(['setHeight', 1300], 'null', one), frames), null);
});
