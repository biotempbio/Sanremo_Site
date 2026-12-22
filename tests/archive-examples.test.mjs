import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = path => readFileSync("out" + path + "index.html", "utf8");

test("Archived models lead to current machines and exact part anchors", () => {
  for (const [slug, model] of Object.entries({
    verona:"d8/d8", "verona-rs":"f18/f18-mb", torino:"zoe/zoe-sed", napoli:"opera/opera", cube:"you/you", capri:"zoe/zoe-compact"
  })) {
    const html = page("/products/" + slug + "/").split("</main>")[0];
    const path = "/products/" + model + "/";
    assert.ok(html.includes('href="' + path + '"') && page(path), slug);
    if (slug === "capri" || slug === "cube") continue;
    const anchors = [...html.matchAll(/href="(\/parts\/[a-z-]+\/)#(part-\d+)"/g)];
    assert.equal(anchors.length, 3, slug);
    for (const [, section, id] of anchors) assert.ok(page(section).includes('id="' + id + '"'), id);
  }
});
