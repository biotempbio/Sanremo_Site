import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { existsSync } from "node:fs";

const require = createRequire(import.meta.url);
require("tsx/cjs");
const sitemap = require("../app/sitemap.ts").default;
const { families, officialImageForFamily } = require("../lib/catalog.ts");
const { sanremoCases } = require("../lib/cases.ts");
const { xOneEntries, xOneProductImage } = require("../lib/x-one.ts");

test("Family covers, X-One colors and standalone project galleries are local sitemap images", () => {
  const pages = new Map(sitemap().map(page => [new URL(page.url).pathname, page]));
  function verify(path, sources) {
    const page = pages.get(path);
    const images = page.images.map(src => decodeURIComponent(new URL(src).pathname));
    assert.deepEqual(images, [...new Set(sources.filter(Boolean))], path);
    for (const src of images) assert.ok(existsSync("public" + src), src);
  }
  for (const family of families) verify("/products/"+family.slug+"/", [officialImageForFamily(family.slug)]);
  verify("/products/x-one/", xOneEntries.map(xOneProductImage));
  const standalone = sanremoCases.filter(item => !item.page);
  verify("/cases/", standalone.flatMap(item => item.photos.map(photo => photo.value)));
  for (const entry of standalone) {
    for (const photo of entry.photos) assert.ok(photo.alt?.trim(), photo.value);
  }
});
