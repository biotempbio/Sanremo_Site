import test from 'node:test';
import assert from 'node:assert/strict';
import {executionModelName,isD8One,D8_ONE_INTRO} from '../lib/product-execution.mjs';
test('only the single-group D8 receives the ONE name and a single-group introduction',()=>{
 assert.equal(executionModelName('d8','D8',1),'D8 ONE');assert.equal(isD8One('d8',1),true);
 for(const[model,name,groups]of[['d8','D8',2],['d8','D8',3],['d8-pro','D8 PRO',2],['you','YOU',1]]){assert.equal(executionModelName(model,name,groups),name);assert.equal(isD8One(model,groups),false);}
 assert.doesNotMatch(D8_ONE_INTRO,/всех групп|несколько бариста/);
});
