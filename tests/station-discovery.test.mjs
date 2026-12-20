import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const page = path => readFileSync("out" + path + "index.html", "utf8");

test("Station pages have a quote and a model entry point", () => {
  for (const slug of ["ofis", "otel", "restoran", "pekarnya", "kofe-s-soboj"]) {
    const html = page("/solutions/" + slug + "/");
    assert.match(html, /id="station-quote"/);
    assert.match(html, /Сколько напитков нужно в час/);
  }
  for (const slug of ["ofis", "otel"]) {
    assert.ok(page("/products/d8/d8/").includes('/solutions/' + slug + '/#station-quote'));
  }
});

test("Each project page includes local gallery images in its sitemap entry", () => {
  const xml = readFileSync("out/sitemap.xml", "utf8");
  const projects = [...xml.matchAll(/<url>\s*<loc>https?:\/\/[^/]+(\/cases\/[^/]+\/)<\/loc>([\s\S]*?)<\/url>/g)];
  assert.ok(projects.length >= 5);
  for (const [, path, entry] of projects) {
    const photos = [...entry.matchAll(/<image:loc>(.*?)<\/image:loc>/g)].map(m => new URL(m[1]).pathname);
    assert.ok(photos.length && photos.length === new Set(photos).size, path);
    const html = page(path);
    for (const src of photos) {
      assert.ok(existsSync("out" + decodeURIComponent(src)), src);
      assert.ok(html.includes(src), src);
    }
  }
});
