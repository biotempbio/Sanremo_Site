import assert from 'node:assert/strict';
import test from 'node:test';
import {ownershipCost} from '../lib/cafe-planning.mjs';

test('Three years include one installation, three annual budgets and 36 monthly charges',()=>{
  assert.deepEqual(ownershipCost(400000,['5000','12000','1000','27000','150000']),
    {estimate:477000,missing:0,keep:477000,difference:0});
  assert.equal(ownershipCost(400000,['0','0','0','0','200000']).difference,-200000);
});
test('Missing quotes cannot create a saving, including when a zero was entered separately',()=>{
  assert.equal(ownershipCost(500000,['','0','0','0','0']).difference,null);
  assert.equal(ownershipCost(500000,['0','0','0','','0']).keep,null);
  for(const s of ['-1','1e3','0.4','1000000000']) assert.ok(ownershipCost(500000,['0',s,'0','0','0']).error);
  assert.ok(ownershipCost(0,['0','0','0','0','0']).error);
});
