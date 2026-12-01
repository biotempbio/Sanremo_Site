import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';
import { bomberUrl, crossLinkParams } from '../lib/bomber-cross-links.mjs';

const source = await readFile(new URL('../app/components/AnalyticsEvents.tsx', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
function fixture(hostname='sanremomachines.ru') {
  const listeners=new Map(), calls=[], cleanups=[];
  class Target { constructor(anchor){this.anchor=anchor;} closest(){return this.anchor;} }
  const context={exports:{},Element:Target,location:{hostname},process:{env:{NEXT_PUBLIC_METRIKA_ID:'123456'}},window:{ym:(...args)=>calls.push(args)},document:{addEventListener:(name,fn)=>{if(!listeners.has(name))listeners.set(name,new Set());listeners.get(name).add(fn);},removeEventListener:(name,fn)=>listeners.get(name)?.delete(fn)},require:name=>name==='react'?{useEffect:fn=>{const cleanup=fn();if(cleanup)cleanups.push(cleanup);}}:name==='next/navigation'?{usePathname:()=>'/products/d8/d8/'}:name==='@/lib/bomber-cross-links.mjs'?{crossLinkParams}:(()=>{throw new Error(name);})()};
  vm.runInNewContext(compiled,context);context.exports.AnalyticsEvents();
  function fire(type='click',button=0,options={}) {
    const {href=bomberUrl('tempers'),...extra}=options;
    const marker=Object.hasOwn(options,'marker')?options.marker:'mhw-3bomber';
    const link={href,dataset:{crossLink:marker,crossLinkPlacement:'product'},textContent:'Темперы',getAttribute:name=>name==='href'?href:null,hasAttribute:()=>false,matches:()=>false};
    const event={type,button,target:new Target(link),...extra};
    for(const fn of listeners.get(type)||[])fn(event);
  }
  return {calls,fire,listeners,cleanup:()=>cleanups.forEach(fn=>fn())};
}

test('all category referrals use verified destinations and exact campaign parameters',()=>{
 for(const category of ['home','accessories','tempers','pitchers','scales']){
  const url=new URL(bomberUrl(category));assert.equal(url.origin,'https://mhw3-bomber.ru');
  assert.equal(url.searchParams.get('utm_source'),'sanremo');assert.equal(url.searchParams.get('utm_medium'),'referral');assert.equal(url.searchParams.get('utm_campaign'),'bio_cross');
  assert.equal(url.pathname, {home:'/',accessories:'/catalog/accessories/',tempers:'/catalog/espresso/',pitchers:'/catalog/pitchers/',scales:'/catalog/vesy/'}[category]);
 }
 assert.throws(()=>bomberUrl('unknown'));
});
test('ordinary, keyboard, modifier and middle activations emit one goal each',()=>{
 for(const [type,button,extra] of [['click',0,{}],['click',0,{detail:0}],['click',0,{ctrlKey:true}],['click',0,{metaKey:true}],['auxclick',1,{}]]){
  const f=fixture();f.fire(type,button,extra);assert.equal(f.calls.length,1);assert.equal(f.calls[0][2],'cross_link_click');
  assert.equal(f.calls[0][3].placement,'product');assert.equal(f.calls[0][3].page,'/products/d8/d8/');assert.equal(f.calls[0][3].destination,bomberUrl('tempers'));
 }
 const f=fixture();f.fire('click',1);f.fire('auxclick',1);assert.equal(f.calls.length,1);
});
test('unmarked links, right clicks, foreign destinations and local previews do not emit cross goals',()=>{
 for(const options of [{marker:undefined},{marker:'other'},{href:'https://mhw3-bomber.ru.evil.test/'},{href:'http://mhw3-bomber.ru/'},{href:'https://mhw3-bomber.ru/'},{href:'/products/'}]){
  const f=fixture();f.fire('click',0,options);assert.equal(f.calls.filter(c=>c[2]==='cross_link_click').length,0);
 }
 const f=fixture();f.fire('auxclick',2);f.fire('click',2);assert.equal(f.calls.length,0);
 const local=fixture('127.0.0.1');local.fire();assert.equal(local.calls.length,0);
});
test('phone and email goals remain independent; effect cleanup removes cross listeners',()=>{
 const f=fixture();f.fire('click',0,{href:'tel:+70000000000',marker:'other'});f.fire('click',0,{href:'mailto:example@example.com',marker:'other'});
 assert.deepEqual(f.calls.map(c=>c[2]),['phone_click','email_click']);f.cleanup();f.fire();assert.equal(f.calls.length,2);
 assert.equal([...f.listeners.values()].reduce((n,s)=>n+s.size,0),0);
});
