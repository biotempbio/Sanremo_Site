import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
require("tsx/cjs");
test("Static export without Git uses verified dates only, never today's date by default",()=>{
 const original=process.env.PATH;
 try {
   process.env.PATH="";
   const pages=require("../app/sitemap.ts").default();
   const details=pages.filter(page=>new URL(page.url).pathname.match(/^\/parts\/[^/]+\/$/));
   assert.equal(details.length,21);
   for (const page of details) assert.ok(page.lastModified instanceof Date);
   assert.ok(pages.find(page=>new URL(page.url).pathname==="/about/").lastModified instanceof Date);
   assert.equal(pages.find(page=>new URL(page.url).pathname==="/privacy/").lastModified, undefined);
 } finally { process.env.PATH=original; }
});
