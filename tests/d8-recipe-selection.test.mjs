import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const page = path => readFileSync("out/"+path+"/index.html","utf8");
const visible = path => page(path).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<!--.*?-->/g,"");

test("D8 PRO provides independently adjustable group examples and manual values in HTML", () => {
  const pro = visible("products/d8/d8-pro");
  assert.match(pro,/от 90 до 98 °C с шагом 1 °C/);
  const lab = pro.split('id="recipe-settings"')[1].split('</details>')[0];
  assert.equal((lab.match(/<option /g) || []).length,18);
  assert.match(lab,/d8-pro-manual-eng-ru.pdf#page=112/);
  assert.ok(!visible("products/d8/d8").includes('id="recipe-settings"'));
  for(const path of ["compare","guide/multiboylernaya-kofemashina"])
    assert.ok(visible(path).includes('/products/d8/d8-pro/#recipe-settings'));
});

test("D8 PRO temperature range is consistent on every offer", () => {
  const group = Array.from(page("products/d8/d8-pro").matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs), m=>JSON.parse(m[1])).find(x=>x["@type"]==="ProductGroup");
  assert.ok(group.hasVariant.length);
  for (const variant of group.hasVariant) {
    const temp = variant.additionalProperty.find(row=>row.name==="Температура группы");
    assert.deepEqual([temp.minValue,temp.maxValue,temp.unitText],[90,98,"°C"]);
  }
});
