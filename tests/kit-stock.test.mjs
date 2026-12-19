import test from 'node:test';
import assert from 'node:assert/strict';
import { stockChoice } from '../app/components/ProductPurchaseChoice.mjs';

test('availability prefers same machine, then nearest price with matching groups', () => {
  const selected = {url:'/products/a/?groups=2', code:'A', free:0, price:100};
  const items = [selected, {...selected, code:'B', free:1, url:'/products/a/?groups=3'},
    {...selected, code:'C', free:2, url:'/products/b/?groups=2', price:120},
    {...selected, code:'D', free:1, url:'/products/c/?groups=2', price:90}];
  assert.equal(stockChoice(items,'A').code,'D');
  assert.equal(stockChoice([...items,{...selected,code:'E',free:1,price:160}],'A').code,'E');
  assert.equal(stockChoice(items,'B'),null);
  assert.equal(stockChoice(items.slice(0,2),'A'),null);
});

test('grinder can point to an available colour, never a coffee machine', () => {
  const item = {url:'/products/x-one/?color=white', code:'A', free:0, price:100};
  const items = [item,{...item,url:'/products/b/',code:'B',free:3}];
  assert.equal(stockChoice(items,'A'),null);
  assert.equal(stockChoice([...items,{...item,url:'/products/x-one/?color=nero',code:'C',free:2}],'A').code,'C');
});
