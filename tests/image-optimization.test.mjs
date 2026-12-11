import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm, stat, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { optimizeImages } from "../scripts/optimize-images.mjs";

const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
const sourceUrl = "/photo/sample.png";
const largeWidths = [480, 900, 960, 1440];

async function fixture(t) {
  const temp = await mkdtemp(join(tmpdir(), "sanremo-responsive-test-"));
  t.after(() => rm(temp, { recursive: true, force: true }));
  const directory = join(temp, "public");
  const manifestFile = join(temp, "data", "image-variants.json");
  await mkdir(join(directory, "photo"), { recursive: true });
  return { directory, manifestFile, file: (url) => join(directory, url.slice(1)) };
}

async function makeSource(filename, colour, width = 1550, height = 60) {
  await mkdir(dirname(filename), { recursive: true });
  await sharp({ create: { width, height, channels: 3, background: colour } }).toFile(filename);
}

test("all four widths and exact image hashes are recorded, with AVIF for the two designated images", async (t) => {
  const project = await fixture(t);
  const you = "/photo/official/you.png";
  const hero = "/photo/home-hero-cafe-racer-v2.jpg";
  const small = "/photo/smaller.png";
  await makeSource(project.file(sourceUrl), "#246aae");
  await makeSource(project.file(you), "#4273ce");
  await makeSource(project.file(hero), "#955241");
  await makeSource(project.file(small), "#63a965", 850);
  const { manifest, created, reused } = await optimizeImages(project);

  assert.equal(created, 22);
  assert.equal(reused, 0);
  assert.deepEqual(JSON.parse(await readFile(project.manifestFile, "utf8")), manifest);
  assert.deepEqual(manifest[sourceUrl].webp.map(item => item.width), largeWidths);
  assert.deepEqual(manifest[small].webp.map(item => item.width), [480, 850]);
  assert.equal(manifest[sourceUrl].avif, undefined);
  assert.equal(manifest[sourceUrl].fallback, "/photo/sample-w1440.webp");
  for (const url of [you, hero]) assert.deepEqual(manifest[url].avif.map(item => item.width), largeWidths);
  for (const [url, entry] of Object.entries(manifest)) {
    assert.equal(entry.sourceSha256, hash(await readFile(project.file(url))));
    for (const variant of [...entry.webp, ...(entry.avif ?? [])]) {
      const bytes = await readFile(project.file(variant.src));
      assert.equal(variant.sha256, hash(bytes));
      assert.equal((await sharp(bytes).raw().toBuffer({ resolveWithObject: true })).info.width, variant.width);
    }
  }
});

test("unchanged, verified variants remain untouched, and a valid source change regenerates the group", async (t) => {
  const project = await fixture(t);
  const source = project.file(sourceUrl);
  await makeSource(source, "#246aae");
  const first = await optimizeImages(project);
  const variant = project.file(first.manifest[sourceUrl].webp[0].src);
  const sentinelTime = new Date("2026-10-10T00:00:00Z");
  await utimes(variant, sentinelTime, sentinelTime);
  await utimes(project.manifestFile, sentinelTime, sentinelTime);
  const stable = await optimizeImages(project);

  assert.deepEqual([stable.created, stable.reused], [0, 4]);
  assert.equal((await stat(variant)).mtimeMs, sentinelTime.getTime());
  assert.equal((await stat(project.manifestFile)).mtimeMs, sentinelTime.getTime());
  await makeSource(source, "#a51f33");
  await utimes(source, sentinelTime, sentinelTime);
  const changed = await optimizeImages(project);
  assert.deepEqual([changed.created, changed.reused], [4, 0]);
  assert.notEqual(changed.manifest[sourceUrl].sourceSha256, first.manifest[sourceUrl].sourceSha256);
  assert.notEqual(changed.manifest[sourceUrl].webp[0].sha256, first.manifest[sourceUrl].webp[0].sha256);
});

test("a fresh-mtime variant is regenerated if its SHA mismatches or if a matching SHA cannot establish decode validity", async (t) => {
  const project = await fixture(t);
  await makeSource(project.file(sourceUrl), "#246aae");
  const { manifest } = await optimizeImages(project);
  const variant = manifest[sourceUrl].webp[0];
  const filename = project.file(variant.src);
  const good = await readFile(filename);
  const future = new Date("2031-02-01T00:00:00Z");
  await writeFile(filename, Buffer.alloc(good.length, 0xab));
  await utimes(filename, future, future);
  let fixed = await optimizeImages(project);
  assert.deepEqual([fixed.created, fixed.reused], [1, 3]);
  assert.deepEqual(await readFile(filename), good);

  // The shortened file still has its proper RIFF/WEBP header, but the pixel data are incomplete.
  const truncated = Buffer.from(good.subarray(0, 20));
  truncated.writeUInt32LE(truncated.length - 8, 4);
  await writeFile(filename, truncated);
  await utimes(filename, future, future);
  const alteredManifest = JSON.parse(await readFile(project.manifestFile, "utf8"));
  alteredManifest[sourceUrl].webp[0].sha256 = hash(truncated);
  await writeFile(project.manifestFile, JSON.stringify(alteredManifest));
  fixed = await optimizeImages(project);
  assert.deepEqual([fixed.created, fixed.reused], [1, 3]);
  assert.deepEqual(await readFile(filename), good);
  assert.equal(fixed.manifest[sourceUrl].webp[0].sha256, hash(good));
});

test("missing manifest hashes trigger one regeneration, force regenerates, and existing unused URLs survive", async (t) => {
  const project = await fixture(t);
  await makeSource(project.file(sourceUrl), "#246aae");
  const { manifest } = await optimizeImages(project);
  const oldUrl = "/photo/sample-w1280.webp";
  await makeSource(project.file(oldUrl), "#b895a3", 1280);
  const previousBytes = await readFile(project.file(oldUrl));

  delete manifest[sourceUrl].sourceSha256;
  for (const variant of manifest[sourceUrl].webp) delete variant.sha256;
  await writeFile(project.manifestFile, JSON.stringify(manifest));
  const migrated = await optimizeImages(project);
  assert.deepEqual([migrated.created, migrated.reused], [4, 0]);
  const stable = await optimizeImages(project);
  assert.deepEqual([stable.created, stable.reused], [0, 4]);
  const forced = await optimizeImages({ ...project, force: true });
  assert.deepEqual([forced.created, forced.reused], [4, 0]);
  assert.deepEqual(await readFile(project.file(oldUrl)), previousBytes);
});

test("a failed source decode leaves all previously valid outputs and the manifest unchanged", async (t) => {
  const project = await fixture(t);
  await makeSource(project.file(sourceUrl), "#246aae");
  const { manifest } = await optimizeImages(project);
  const oldManifest = await readFile(project.manifestFile);
  const previous = await Promise.all(manifest[sourceUrl].webp.map(item => readFile(project.file(item.src))));
  await makeSource(project.file(sourceUrl), "#a51f33");
  await writeFile(project.file("/photo/z-invalid.jpg"), Buffer.from([0xff, 0xd8, 0xff, 0xdb, 0x00, 0x43]));

  await assert.rejects(() => optimizeImages({ ...project, force: true }), /Повреждён исходник \/photo\/z-invalid\.jpg/);
  assert.deepEqual(await readFile(project.manifestFile), oldManifest);
  const after = await Promise.all(manifest[sourceUrl].webp.map(item => readFile(project.file(item.src))));
  assert.deepEqual(after, previous);
  assert.equal((await readdir(join(project.directory, "photo"))).some(name => name.startsWith(".image-opt-")), false);
});

test("the legacy invalid file outside photo does not block image generation", async (t) => {
  const project = await fixture(t);
  await makeSource(project.file(sourceUrl), "#246aae");
  await writeFile(project.file("/barista-cup.jpg"), Buffer.alloc(20));
  const warn = t.mock.method(console, "warn", () => {});
  const { manifest, created, skipped } = await optimizeImages(project);
  assert.deepEqual([created, skipped], [4, 1]);
  assert.equal(manifest["/barista-cup.jpg"], undefined);
  assert.match(warn.mock.calls[0].arguments[0], /skipped unsupported \/barista-cup\.jpg/);
});
