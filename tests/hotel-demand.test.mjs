import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read = route => readFileSync("out/" + route + "/index.html","utf8").split("</main>")[0];
test("Two-group price and power shortcuts precede the long technical guide",()=>{
 const guide=read("guide/dvuhgruppnaya-kofemashina");
 for(const id of ["two-group-prices","power-choice"]) {
   const jump=guide.indexOf('href="#'+id+'"');
   assert.ok(jump>0 && jump<guide.indexOf("Проверьте рабочую зону"),id);
   assert.ok(guide.indexOf('id="'+id+'"')>jump);
 }
 assert.ok(guide.includes('href="/solutions/pekarnya/#station-quote"'));
 assert.ok(guide.includes('href="/solutions/otel/#station-quote"'));
});
test("Hotel quotes distinguish staffed counters without forcing a zone",()=>{
 const quote=read("solutions/otel").split('id="station-quote"')[1].split("</section>")[0];
 assert.equal((quote.match(/name="hotel-counter"/g)||[]).length,3);
 assert.ok(quote.includes('href="/solutions/odnogruppnye-kofemashiny/"'));
 assert.ok(!read("solutions/pekarnya").includes("hotel-counter"));
});
