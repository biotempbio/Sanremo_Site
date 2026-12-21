import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
require("tsx/cjs");
const {parseProposal,proposalPath}=require("../lib/shared-quote.ts");
test("Shared proposals transfer only SKUs, counts and optional terms",()=>{
 const items=[{code:"194571",quantity:2},{code:"184340",quantity:4}];
 const terms={advance:"0",months:"24"};
 const path=proposalPath(items.map(p=>({...p,expectedPrice:500,contact:"secret"})),terms);
 assert.equal(path,"/cart/#kp=1.194571x2,184340x4~0~24");
 assert.deepEqual(parseProposal(path.slice(6)),{items,terms});
 const many=Array.from({length:20},(_,i)=>({code:String(100000+i),quantity:99}));
 assert.deepEqual(parseProposal(proposalPath(many).slice(6)).items,many);
});
test("Invalid shared selections cannot produce a partial quote",()=>{
 for (const bad of ["","100000x0","100000x-2","100000x1000","100000x4,100000x5","100000x1~100~6","100000x1~2~0","100000x1&price=1",Array.from({length:21},(_,i)=>(100000+i)+"x1").join(",")])
   assert.equal(parseProposal("#kp=1."+bad),null);
});
