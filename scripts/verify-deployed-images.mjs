import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { MAX_IMAGE_BYTES, readRegular, validatePhotoPath, writeAtomicJson } from "./build-image-manifest.mjs";

function loadManifest(bytes) {
  const manifest = JSON.parse(bytes.toString("utf8"));
  if (manifest.version !== 1 || manifest.kind !== "sanremo-photo-integrity" || manifest.root !== "photo"
      || !Array.isArray(manifest.images) || !manifest.images.length || manifest.images.length > 50_000) throw new Error("invalid_manifest");
  const seen = new Set();
  for (const row of manifest.images) {
    validatePhotoPath(row.path);
    if (seen.has(row.path) || !Number.isSafeInteger(row.size) || row.size < 1 || row.size > MAX_IMAGE_BYTES
        || !/^[a-f0-9]{64}$/.test(row.sha256)) throw new Error("invalid_manifest_entry");
    seen.add(row.path);
  }
  return manifest;
}

function publicBase(value, allowLocalhostForTests) {
  const url = new URL(value);
  const localTest = allowLocalhostForTests && url.protocol === "http:" && url.hostname === "127.0.0.1";
  if ((!localTest && url.protocol !== "https:") || url.username || url.password || url.search || url.hash || url.pathname !== "/") throw new Error("invalid_base_url");
  return url;
}

async function verifyOne(row, base) {
  const url = new URL(row.path, base).href;
  const result = { path: row.path, url, http_status: null, bytes: 0, sha256: null, size_valid: false, hash_valid: false, ok: false, error: null };
  let reader;
  try {
    const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(20_000), headers: { "Accept-Encoding": "identity" } });
    result.http_status = response.status;
    if (response.status !== 200) { await response.body?.cancel(); result.error = "http_status"; return result; }
    const length = response.headers.get("content-length");
    if (length !== null && (!/^\d+$/.test(length) || Number(length) > MAX_IMAGE_BYTES)) {
      await response.body?.cancel(); result.error = "response_too_large"; return result;
    }
    const hash = createHash("sha256");
    if (!response.body) { result.error = "empty_response"; return result; }
    reader = response.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      result.bytes += value.length;
      if (result.bytes > MAX_IMAGE_BYTES) { await reader.cancel(); result.error = "response_too_large"; return result; }
      hash.update(value);
    }
    result.sha256 = hash.digest("hex");
    result.size_valid = result.bytes === row.size;
    result.hash_valid = result.sha256 === row.sha256;
    result.ok = result.size_valid && result.hash_valid;
    result.error = result.ok ? null : "content_mismatch";
  } catch (error) {
    result.error = error.name === "TimeoutError" || error.name === "AbortError" ? "request_timeout" : "transport_error";
  } finally { reader?.releaseLock(); }
  return result;
}

export async function verifyDeployedImages({ manifestPath, baseUrl, reportPath, allowLocalhostForTests = false }) {
  // Reference comes only from an explicitly selected local file, never from this host.
  if (resolve(manifestPath) === resolve(reportPath)) throw new Error("report_must_not_overwrite_manifest");
  const trustedBytes = await readRegular(resolve(manifestPath), 16 * 1024 * 1024);
  const manifest = loadManifest(trustedBytes);
  const base = publicBase(baseUrl, allowLocalhostForTests);
  const results = new Array(manifest.images.length);
  let next = 0;
  async function worker() {
    while (next < manifest.images.length) { const index = next++; results[index] = await verifyOne(manifest.images[index], base); }
  }
  await Promise.all([worker(), worker()]);
  const failed = results.filter(row => !row.ok).length;
  const report = { version: 1, kind: "sanremo-deployed-photo-integrity", checked_at_utc: new Date().toISOString(), base_url: base.href,
    manifest_sha256: createHash("sha256").update(trustedBytes).digest("hex"),
    checked: results.length, passed: results.length - failed, failed, ok: failed === 0, results };
  await writeAtomicJson(reportPath, report);
  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const flags = new Map(), args = process.argv.slice(2); let local = false, invalid = false;
  while (args.length) {
    const key = args.shift();
    if (key === "--allow-localhost-for-tests" && !local) { local = true; continue; }
    if (!["--manifest", "--base-url", "--report"].includes(key) || flags.has(key) || !args.length) { invalid = true; break; }
    flags.set(key, args.shift());
  }
  if (invalid || flags.size !== 3) { console.error("Usage: node scripts/verify-deployed-images.mjs --manifest <trusted-local-json> --base-url https://sanremomachines.ru/ --report <report-json>"); process.exitCode = 2; }
  else try {
    const report = await verifyDeployedImages({ manifestPath: flags.get("--manifest"), baseUrl: flags.get("--base-url"), reportPath: flags.get("--report"), allowLocalhostForTests: local });
    console.log(JSON.stringify({ ok: report.ok, checked: report.checked, passed: report.passed, failed: report.failed }));
    if (!report.ok) process.exitCode = 1;
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
