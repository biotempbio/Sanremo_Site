import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import test from "node:test";
import sharp from "sharp";
import { validateImageDirectory } from "../scripts/validate-images.mjs";

const cli = fileURLToPath(new URL("../scripts/validate-images.mjs", import.meta.url));
const run = promisify(execFile);
const pixels = () => sharp({ create: { width: 9, height: 7, channels: 3, background: "#743f9f" } });
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="7"><rect width="9" height="7" fill="#743f9f"/></svg>';

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), "sanremo-image-validity-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

test("valid JPEG, PNG, GIF, WebP, SVG and AVIF decode recursively, including AVIF as compatible brand", async t => {
  const directory = await fixture(t);
  const nested = join(directory, "nested");
  await mkdir(nested);
  const avif = await pixels().avif().toBuffer();
  const compatible = Buffer.from(avif);
  assert.equal(compatible.toString("latin1", 4, 8), "ftyp");
  assert.ok(compatible.subarray(16, compatible.readUInt32BE(0)).includes(Buffer.from("avif")));
  compatible.write("mif1", 8, "latin1");
  await Promise.all([
    writeFile(join(directory, "image.JPG"), await pixels().jpeg().toBuffer()),
    writeFile(join(directory, "image.png"), await pixels().png().toBuffer()),
    writeFile(join(directory, "image.gif"), await pixels().gif().toBuffer()),
    writeFile(join(directory, "image.webp"), await pixels().webp().toBuffer()),
    writeFile(join(directory, "image.svg"), '<?xml version="1.0"?>\n<!-- local icon -->\n' + svg),
    writeFile(join(directory, "image.avif"), avif),
    writeFile(join(nested, "compatible.avif"), compatible),
    writeFile(join(nested, ".gitkeep"), ""),
  ]);
  assert.deepEqual(await validateImageDirectory(directory), { checked: 7, errors: [] });
  const result = await run(process.execPath, [cli, directory]);
  assert.match(result.stdout, /passed: 7 files/);
  assert.equal(result.stderr, "");
});

test("one invalid file in a valid collection fails the CLI and reports its exact path", async t => {
  const directory = await fixture(t);
  const bad = join(directory, "broken image.webp");
  await writeFile(join(directory, "valid.webp"), await pixels().webp().toBuffer());
  await writeFile(bad, Buffer.from([0xaa, 0x31, 0x00, 0x2a, 0x7f, 0xf2]));
  await assert.rejects(run(process.execPath, [cli, directory]), error => {
    assert.equal(error.code, 1);
    assert.equal(error.stdout, "");
    assert.equal(error.stderr.trim(), `${JSON.stringify(bad)}: expected webp, found unrecognized content`);
    return true;
  });
});

test("rejects SVG as WebP, wrong raster formats, clipped WebP, and a JPEG that passes metadata only", async t => {
  const directory = await fixture(t);
  const clipped = (await pixels().webp().toBuffer()).subarray(0, 20);
  const jpeg = await pixels().jpeg().toBuffer();
  const jpegWithoutTail = jpeg.subarray(0, jpeg.length - 5);
  assert.equal((await sharp(jpegWithoutTail).metadata()).width, 9);
  const avif = await pixels().avif().toBuffer();
  const nonAvifBrand = Buffer.from(avif);
  nonAvifBrand.write("mif1", 8, "latin1");
  for (let offset = 16; offset < nonAvifBrand.readUInt32BE(0); offset += 4) {
    if (nonAvifBrand.toString("latin1", offset, offset + 4) === "avif") nonAvifBrand.write("mif1", offset, "latin1");
  }
  nonAvifBrand.write("avif", 12, "latin1");
  const files = {
    "clipped.webp": clipped,
    "incomplete.jpg": jpegWithoutTail,
    "minor-version.avif": nonAvifBrand,
    "png-in-jpeg.jpeg": await pixels().png().toBuffer(),
    "svg-in-webp.webp": svg,
  };
  await Promise.all(Object.entries(files).map(([name, data]) => writeFile(join(directory, name), data)));
  const { checked, errors } = await validateImageDirectory(directory);
  assert.equal(checked, 5);
  assert.deepEqual(errors.map(error => error.path), Object.keys(files).map(name => join(directory, name)));
  assert.match(errors[0].reason, /RIFF length/);
  assert.match(errors[1].reason, /raster cannot be decoded completely/);
  assert.match(errors[2].reason, /expected avif, found unrecognized/);
  assert.match(errors[3].reason, /expected jpeg, found png/);
  assert.match(errors[4].reason, /expected webp, found svg/);
});

test("SVG accepts fragment references and rejects active XML, external resources and excessive dimensions", async t => {
  const directory = await fixture(t);
  const withLocalUse = svg.replace("<rect", '<defs><linearGradient id="color"><stop offset="0" stop-color="#fff"/></linearGradient></defs><rect')
    .replace('fill="#743f9f"', 'fill="url(#color)"');
  await Promise.all([
    writeFile(join(directory, "allowed.svg"), withLocalUse),
    writeFile(join(directory, "active.svg"), svg.replace("<rect", "<script>void 0</script><rect")),
    writeFile(join(directory, "doctype.svg"), '<!DOCTYPE svg [<!ENTITY example "synthetic">]>' + svg),
    writeFile(join(directory, "external.svg"), svg.replace('<rect', '<image href="https://invalid.example/example.png"/><rect')),
    writeFile(join(directory, "large.svg"), svg.replace('width="9" height="7"', 'width="8000" height="8000"')),
  ]);
  const report = await validateImageDirectory(directory);
  assert.equal(report.checked, 5);
  assert.deepEqual(report.errors.map(error => error.path), ["active", "doctype", "external", "large"].map(name => join(directory, name + ".svg")));
  assert.match(report.errors[2].reason, /non-local resource/);
  assert.match(report.errors[3].reason, /pixel limit/);
});

test("rejects incomplete PNG and animated GIF containers even when Sharp returns pixels", async t => {
  const directory = await fixture(t);
  const png = await pixels().png().toBuffer();
  const framePixels = Buffer.concat([Buffer.alloc(9 * 7 * 3, 50), Buffer.alloc(9 * 7 * 3, 200)]);
  const gif = await sharp(framePixels, { raw: { width: 9, height: 14, pageHeight: 7, channels: 3 } }).gif().toBuffer();
  assert.equal((await sharp(gif, { animated: true }).metadata()).pages, 2);
  const clipped = {
    "clipped.gif": gif.subarray(0, -5),
    "clipped.png": png.subarray(0, -5),
  };
  await writeFile(join(directory, "valid-animation.gif"), gif);
  for (const [file, bytes] of Object.entries(clipped)) {
    assert.ok((await sharp(bytes, { animated: true, failOn: "warning" }).raw().toBuffer()).length > 0);
    await writeFile(join(directory, file), bytes);
  }
  const report = await validateImageDirectory(directory);
  assert.equal(report.checked, 3);
  assert.deepEqual(report.errors, [
    { path: join(directory, "clipped.gif"), reason: "GIF blocks or trailer are incomplete" },
    { path: join(directory, "clipped.png"), reason: "PNG IEND is missing or invalid" },
  ]);
});

test("fails missing or empty roots and does not follow symlinked web assets", async t => {
  const directory = await fixture(t);
  assert.equal((await validateImageDirectory(directory)).errors[0].reason, "no images found");
  assert.equal((await validateImageDirectory(join(directory, "missing"))).errors[0].reason, "cannot read image directory");
  const target = join(directory, "valid.png");
  const link = join(directory, "link.png");
  await writeFile(target, await pixels().png().toBuffer());
  await symlink(target, link);
  const report = await validateImageDirectory(directory);
  assert.equal(report.checked, 1);
  assert.deepEqual(report.errors, [{ path: link, reason: "not a regular file or directory" }]);
});
