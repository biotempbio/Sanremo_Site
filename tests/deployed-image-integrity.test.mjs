import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import test from "node:test";
import sharp from "sharp";
import { buildImageManifest, verifyImageManifest } from "../scripts/build-image-manifest.mjs";
import { verifyDeployedImages } from "../scripts/verify-deployed-images.mjs";

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "sanremo-integrity-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const photo = join(root, "photo"); await mkdir(photo);
  const first = await sharp({ create: { width: 3, height: 3, channels: 3, background: "red" } }).webp({ lossless: true }).toBuffer();
  const second = await sharp({ create: { width: 3, height: 3, channels: 3, background: "blue" } }).webp({ lossless: true }).toBuffer();
  await writeFile(join(photo, "one.webp"), first); await writeFile(join(photo, "two.webp"), second);
  const manifestPath = join(root, "manifest.json"), reportPath = join(root, "report.json");
  const manifest = await buildImageManifest(photo, manifestPath);
  const bodies = new Map([["/photo/one.webp", first], ["/photo/two.webp", second]]);
  let requests = 0;
  const server = createServer((request, response) => {
    requests++;
    const body = bodies.get(request.url);
    if (body === "redirect") { response.writeHead(302, { location: "/photo/two.webp" }); response.end(); return; }
    if (!body) { response.writeHead(404); response.end("missing"); return; }
    response.writeHead(200, { "Content-Type": "image/webp", "Content-Length": body.length }); response.end(body);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const options = { manifestPath, reportPath, baseUrl: `http://127.0.0.1:${server.address().port}/`, allowLocalhostForTests: true };
  return { root, photo, first, second, manifest, bodies, options, requests: () => requests };
}

test("validated local manifest hashes every file and two deployed files pass", async t => {
  const f = await fixture(t);
  assert.deepEqual(f.manifest.images.map(row => row.path), ["photo/one.webp", "photo/two.webp"]);
  assert.equal(f.manifest.images[0].sha256, createHash("sha256").update(f.first).digest("hex"));
  const report = await verifyDeployedImages(f.options);
  assert.equal(report.ok, true); assert.equal(report.checked, 2); assert.equal(report.failed, 0);
  assert.ok(report.results.every(row => row.hash_valid && row.size_valid && row.http_status === 200));
  assert.deepEqual(JSON.parse(await readFile(f.options.reportPath)), report);
});

test("valid HTTP200 WebP with the wrong pixels fails the entire verification", async t => {
  const f = await fixture(t);
  // Use exactly the same bytes from another valid image: format checks alone would pass.
  assert.equal(f.first.length, f.second.length, "fixture must prove same-size wrong content");
  f.bodies.set("/photo/one.webp", f.second);
  const report = await verifyDeployedImages(f.options);
  assert.equal(report.ok, false); assert.equal(report.failed, 1); assert.equal(report.passed, 1);
  assert.equal(report.results[0].http_status, 200); assert.equal(report.results[0].hash_valid, false);
  assert.equal(report.results[0].size_valid, true);
  assert.equal(report.results[0].error, "content_mismatch");
});

test("missing HTTP file fails, even while the other file passes", async t => {
  const f = await fixture(t); f.bodies.delete("/photo/two.webp");
  const report = await verifyDeployedImages(f.options);
  assert.equal(report.ok, false); assert.equal(report.failed, 1);
  assert.equal(report.results[1].http_status, 404); assert.equal(report.results[1].error, "http_status");
});

test("redirects are not followed or accepted as integrity success", async t => {
  const f = await fixture(t); f.bodies.set("/photo/one.webp", "redirect");
  const report = await verifyDeployedImages(f.options);
  assert.equal(report.ok, false); assert.equal(report.results[0].error, "transport_error");
  assert.equal(f.requests(), 2);
});

test("untrusted paths and duplicates stop before any network request", async t => {
  const f = await fixture(t);
  for (const path of ["../photo/a.webp", "photo/../a.webp", "/photo/a.webp", "https://example.com/a.webp", "photo/%2e%2e/a.webp", "photo/a.webp?x=1", "photo/a.webp#x", "photo/\\a.webp"]) {
    await writeFile(f.options.manifestPath, JSON.stringify({ ...f.manifest, images: [{ ...f.manifest.images[0], path }] }));
    await assert.rejects(verifyDeployedImages(f.options), /invalid_manifest_path/);
  }
  await writeFile(f.options.manifestPath, JSON.stringify({ ...f.manifest, images: [f.manifest.images[0], f.manifest.images[0]] }));
  await assert.rejects(verifyDeployedImages(f.options), /invalid_manifest_entry/);
  assert.equal(f.requests(), 0);
});

test("HTTP loopback requires the explicit test option and report cannot overwrite trust", async t => {
  const f = await fixture(t);
  await assert.rejects(verifyDeployedImages({ ...f.options, allowLocalhostForTests: false }), /invalid_base_url/);
  await assert.rejects(verifyDeployedImages({ ...f.options, reportPath: f.options.manifestPath }), /report_must_not_overwrite_manifest/);
  assert.equal(f.requests(), 0);
});

test("builder rejects corrupt bytes and symlinks without replacing a trusted manifest", async t => {
  const f = await fixture(t); const previous = await readFile(f.options.manifestPath);
  await writeFile(join(f.photo, "bad.webp"), Buffer.alloc(40));
  await assert.rejects(buildImageManifest(f.photo, f.options.manifestPath), /image_validation_failed/);
  assert.deepEqual(await readFile(f.options.manifestPath), previous);
  await rm(join(f.photo, "bad.webp")); await symlink(join(f.photo, "one.webp"), join(f.photo, "linked.webp"));
  await assert.rejects(buildImageManifest(f.photo, f.options.manifestPath), /photo_symlink_or_special_file/);
  assert.deepEqual(await readFile(f.options.manifestPath), previous);
});

test("CLI exits nonzero and preserves the per-file JSON report on one wrong image", async t => {
  const f = await fixture(t); f.bodies.set("/photo/one.webp", f.second);
  await assert.rejects(promisify(execFile)(process.execPath, ["scripts/verify-deployed-images.mjs", "--manifest", f.options.manifestPath, "--base-url", f.options.baseUrl, "--report", f.options.reportPath, "--allow-localhost-for-tests"]), error => error.code === 1);
  const report = JSON.parse(await readFile(f.options.reportPath));
  assert.equal(report.ok, false); assert.equal(report.failed, 1); assert.equal(report.results.length, 2);
});


test("frozen reference rejects valid changed pixels and never re-signs expected or existing output", async t => {
  const f = await fixture(t);
  const expected = await readFile(f.options.manifestPath), output = join(f.root, "frozen-output.json");
  await writeFile(output, "previous approved output");
  assert.equal((await verifyImageManifest(f.photo, f.options.manifestPath)).images.length, 2);
  await writeFile(join(f.photo, "one.webp"), f.second);
  await assert.rejects(verifyImageManifest(f.photo, f.options.manifestPath), /photo_integrity_mismatch/);
  await assert.rejects(buildImageManifest(f.photo, output, f.options.manifestPath), /photo_integrity_mismatch/);
  assert.deepEqual(await readFile(f.options.manifestPath), expected);
  assert.equal(await readFile(output, "utf8"), "previous approved output");
});

test("frozen reference rejects added and missing files without replacing any reference", async t => {
  const f = await fixture(t), output = join(f.root, "frozen-output.json");
  const expected = await readFile(f.options.manifestPath); await writeFile(output, "keep this output");
  await writeFile(join(f.photo, "added.webp"), f.first);
  await assert.rejects(buildImageManifest(f.photo, output, f.options.manifestPath), /photo_integrity_mismatch/);
  await rm(join(f.photo, "added.webp")); await rm(join(f.photo, "two.webp"));
  await assert.rejects(verifyImageManifest(f.photo, f.options.manifestPath), /photo_integrity_mismatch/);
  await assert.rejects(buildImageManifest(f.photo, output, f.options.manifestPath), /photo_integrity_mismatch/);
  assert.deepEqual(await readFile(f.options.manifestPath), expected);
  assert.equal(await readFile(output, "utf8"), "keep this output");
});
