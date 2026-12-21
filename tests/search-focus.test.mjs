import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const page = path => readFileSync("out" + path + "index.html","utf8");
test("Family and execution search results have distinct titles and matching social metadata",()=>{
  for (const [family, model] of [["d8","d8"],["zoe","zoe-competition"],["cafe-racer","cafe-racer"],["you","you"],["f18","f18-mb"]]) {
    const base = "/products/"+family+"/";
    const titles = [base,base+model+"/"].map(path=>{
      const html=page(path);
      const title=html.match(/<title>(.*?)<\/title>/)[1];
      assert.ok(html.includes('property="og:title" content="'+title+'"'),path);
      assert.ok(html.includes('rel="canonical" href="https://sanremomachines.ru'+path+'"'),path);
      return title;
    });
    assert.notEqual(...titles);
  }
});
test("Brand and support pages connect the named models to their own pages",()=>{
  for(const [path,families] of [["/about/",["zoe","d8","f18","you","cafe-racer"]],["/service/",["verona","verona-rs","capri"]]]){
    const main=page(path).split("<main")[1].split("</main>")[0];
    for(const slug of families) assert.ok(main.includes('href="/products/'+slug+'/"'),slug);
  }
});
