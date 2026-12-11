import { constants } from "node:fs";
import { lstat, open, readdir, rename, unlink } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { dirname, join, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { validateImageDirectory } from "./validate-images.mjs";

export const MAX_IMAGE_BYTES = 64 * 1024 * 1024;
const ignored = new Set([".DS_Store", ".gitkeep"]);
const digest = bytes => createHash("sha256").update(bytes).digest("hex");

export function validatePhotoPath(path) {
  if (typeof path !== "string" || !/^photo\/(?:[A-Za-z0-9_-][A-Za-z0-9._-]*\/)*[A-Za-z0-9_-][A-Za-z0-9._-]*\.(?:jpe?g|png|webp|avif|gif|svg)$/i.test(path)
      || path.split("/").some(part => part === "." || part === "..")) throw new Error("invalid_manifest_path");
  return path;
}

export async function readRegular(path, limit) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const before = await file.stat();
    if (!before.isFile() || before.size > limit) throw new Error("invalid_local_file");
    const bytes = await file.readFile();
    const after = await file.stat();
    if (bytes.length > limit || before.size !== bytes.length || after.size !== before.size || after.mtimeMs !== before.mtimeMs) throw new Error("local_file_changed");
    return bytes;
  } finally { await file.close(); }
}

export async function writeAtomicJson(path, value, { mode = 0o600 } = {}) {
  if (![0o600, 0o644].includes(mode)) throw new Error("invalid_output_mode");
  const output = resolve(path);
  try { if ((await lstat(output)).isSymbolicLink()) throw new Error("output_symlink"); }
  catch (error) { if (error.code !== "ENOENT") throw error; }
  const temporary = join(dirname(output), `.image-integrity-${randomUUID()}.tmp`);
  let file;
  try {
    file = await open(temporary, "wx", mode);
    await file.writeFile(`${JSON.stringify(value, null, 2)}\n`);
    await file.sync(); await file.close(); file = null;
    await rename(temporary, output);
  } finally {
    if (file) await file.close();
    await unlink(temporary).catch(error => { if (error.code !== "ENOENT") throw error; });
  }
}

async function snapshot(root) {
  if (!(await lstat(root)).isDirectory()) throw new Error("invalid_photo_root");
  const images = [];
  async function collect(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
      if (ignored.has(entry.name)) continue;
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await collect(path);
      else if (entry.isFile()) {
        const name = validatePhotoPath(`photo/${relative(root, path).split(sep).join("/")}`);
        const bytes = await readRegular(path, MAX_IMAGE_BYTES);
        images.push({ path: name, size: bytes.length, sha256: digest(bytes) });
      } else throw new Error("photo_symlink_or_special_file");
    }
  }
  await collect(root);
  images.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return images;
}

async function validatedManifest(root) {
  // Hash both sides of full decoding: never bless bytes changed since validation.
  const before = await snapshot(root);
  const validated = await validateImageDirectory(root);
  if (validated.errors.length) throw new Error(`image_validation_failed:${validated.errors.length}`);
  const after = await snapshot(root);
  if (!before.length || validated.checked !== before.length || JSON.stringify(before) !== JSON.stringify(after)) throw new Error("photo_directory_changed");
  return { version: 1, kind: "sanremo-photo-integrity", root: "photo", images: after };
}

async function expectedManifest(path) {
  const value = JSON.parse((await readRegular(resolve(path), 16 * 1024 * 1024)).toString("utf8"));
  if (value.version !== 1 || value.kind !== "sanremo-photo-integrity" || value.root !== "photo"
      || !Array.isArray(value.images) || !value.images.length || value.images.length > 50_000) throw new Error("invalid_expected_manifest");
  const seen = new Set();
  const images = value.images.map(row => {
    validatePhotoPath(row.path);
    if (seen.has(row.path) || !Number.isSafeInteger(row.size) || row.size < 1 || row.size > MAX_IMAGE_BYTES
        || !/^[a-f0-9]{64}$/.test(row.sha256)) throw new Error("invalid_expected_manifest_entry");
    seen.add(row.path);
    return { path: row.path, size: row.size, sha256: row.sha256 };
  });
  images.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return { version: 1, kind: "sanremo-photo-integrity", root: "photo", images };
}

function requireExpected(actual, expected) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) throw new Error("photo_integrity_mismatch");
}

export async function verifyImageManifest(photoRoot, expectedPath) {
  const expected = await expectedManifest(expectedPath);
  const actual = await validatedManifest(resolve(photoRoot));
  requireExpected(actual, expected);
  return actual;
}

export async function buildImageManifest(photoRoot, outputPath, optionalExpectedFile) {
  const root = resolve(photoRoot), output = resolve(outputPath);
  if (output === root || output.startsWith(root + sep)) throw new Error("manifest_must_be_outside_photo_root");
  if (optionalExpectedFile && output === resolve(optionalExpectedFile)) throw new Error("output_must_not_overwrite_expected_manifest");
  const expected = optionalExpectedFile ? await expectedManifest(optionalExpectedFile) : null;
  const manifest = await validatedManifest(root);
  if (expected) requireExpected(manifest, expected);
  await writeAtomicJson(output, manifest, { mode: 0o644 });
  return manifest;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [root, output, expected, ...extra] = process.argv.slice(2);
  if (!root || !output || extra.length || (output === "--check" && !expected)) {
    console.error("Usage: node scripts/build-image-manifest.mjs <photo-root> <output-json> [expected-json] OR <photo-root> --check <expected-json>"); process.exitCode = 2;
  } else try {
    const manifest = output === "--check" ? await verifyImageManifest(root, expected) : await buildImageManifest(root, output, expected);
    console.log(JSON.stringify({ ok: true, images: manifest.images.length, expected_checked: output === "--check" || Boolean(expected) }));
  } catch (error) { console.error(error.message); process.exitCode = 1; }
}
