import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read = path => readFileSync("out"+path+"index.html","utf8").split("</main>")[0];
const groups = read("/parts/").split('class="part-directory"')[1].split("</details>").slice(0,2);
const [nodes, machines] = groups.map(group => [...group.matchAll(/href="(\/parts\/[^/]+\/)"/g)].map(m=>m[1]));
const codes = path => new Set([...read(path).matchAll(/data-part-code="([^"]+)"/g)].map(m=>m[1]));
const byPath = new Map([...nodes,...machines].map(path=>[path,codes(path)]));

test("Model and category shortcuts agree with actual catalogue intersections",()=>{
  assert.equal(nodes.length,10);
  assert.equal(machines.length,11);
  for (const path of byPath.keys()) {
    const expected = [];
    for(const other of machines.includes(path) ? nodes : machines) {
      const n = [...byPath.get(path)].filter(code=>byPath.get(other).has(code)).length;
      if(!n) continue;
      const [machine,node] = machines.includes(path) ? [path,other] : [other,path];
      expected.push([node+"?model="+machine.split("/")[2],String(n)]);
    }
    const actual = [...read(path).matchAll(/action="([^"]+)#all-parts" method="get"><input type="hidden" name="model" value="([^"]+)"\s*\/><button type="submit" data-intersection="(\d+)"/g)].map(m=>[m[1]+"?model="+m[2],m[3]]);
    assert.deepEqual(actual.sort(),expected.sort(),path);
  }
});

test("Drawing requests pass the machine and the matching document, without sending a lead",()=>{
  const documents=JSON.parse(readFileSync("data/documents.json","utf8"));
  for(const path of machines){
    const machine = path.split("/")[2];
    const expected=documents.filter(d=>d.models.includes(machine)&&d.type==="Взрыв-схема").map(d=>d.id);
    const actual=[...read(path).matchAll(/<form\b[^>]*action="\/parts\/"[^>]*>.*?<\/form>/gs)].map(([form])=>{
      assert.match(form,/method="get"/i);
      assert.ok(form.includes('name="model" value="'+machine+'"'));
      return form.match(/name="drawing" value="([^"]+)"/)[1];
    });
    assert.deepEqual(actual,expected,path);
  }
});
