import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join, parse, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const publicDirectory = fileURLToPath(new URL("../public/", import.meta.url));
const defaultManifestFile = fileURLToPath(new URL("../data/image-variants.json", import.meta.url));
const generatedPattern = /(?:-w\d+\.(?:jpe?g|webp|avif)|-optimized\.webp)$/i;
const temporaryPrefix = ".image-opt-";
const sourceFormats = { ".jpg": "jpeg", ".jpeg": "jpeg", ".png": "png", ".webp": "webp" };
const inputOptions = { failOn: "warning", limitInputPixels: 100_000_000 };
const avifBrands = new Set(["avif", "avis"]);

async function* walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries.sort((a, b) => a.name < b.name ? -1 : Number(a.name > b.name))) {
    if (entry.name.startsWith(temporaryPrefix)) continue;
    const filename = join(directory, entry.name);
    if (entry.isDirectory()) yield* walk(filename);
    else if (entry.isFile()) yield filename;
  }
}

function assetPath(directory, filename) {
  return `/${relative(directory, filename).split(sep).join("/")}`;
}

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function hasAvifBrand(buffer) {
  if (buffer.length < 16 || buffer.toString("latin1", 4, 8) !== "ftyp") return false;
  const length32 = buffer.readUInt32BE(0);
  const extended = length32 === 1;
  if (extended && buffer.length < 24) return false;
  const offset = extended ? 16 : 8;
  const length = extended ? buffer.readBigUInt64BE(8) : BigInt(length32 || buffer.length);
  if (length > BigInt(buffer.length) || length < BigInt(offset + 8) || (length - BigInt(offset)) % 4n) return false;
  if (avifBrands.has(buffer.toString("latin1", offset, offset + 4))) return true;
  for (let brand = offset + 8; brand < Number(length); brand += 4) {
    if (avifBrands.has(buffer.toString("latin1", brand, brand + 4))) return true;
  }
  return false;
}

function signature(buffer) {
  if (buffer.length >= 12 && buffer.toString("latin1", 0, 4) === "RIFF"
    && buffer.toString("latin1", 8, 12) === "WEBP" && buffer.readUInt32LE(4) + 8 === buffer.length) return "webp";
  if (hasAvifBrand(buffer)) return "avif";
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpeg";
  if (buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  return null;
}

async function validatedDimensions(buffer, expectedFormat) {
  const format = signature(buffer);
  if (!format || expectedFormat && format !== expectedFormat) {
    throw new Error(expectedFormat ? `Ожидался файл ${expectedFormat.toUpperCase()} с корректным заголовком.` : "Неизвестный формат изображения.");
  }
  const image = sharp(buffer, { ...inputOptions, animated: true });
  const metadata = await image.metadata();
  await image.raw().toBuffer();
  const dimensions = metadata.autoOrient ?? metadata;
  if (!dimensions.width || !dimensions.height) throw new Error("Не удалось определить размеры изображения.");
  return { width: dimensions.width, height: dimensions.height };
}

async function readManifest(manifestFile) {
  try {
    const text = await readFile(manifestFile, "utf8");
    const manifest = JSON.parse(text);
    return { text, manifest: manifest && typeof manifest === "object" ? manifest : {} };
  } catch (error) {
    if (error.code === "ENOENT" || error instanceof SyntaxError) return { text: null, manifest: {} };
    throw error;
  }
}

async function reusableVariant(output, recorded, format, width) {
  if (!recorded || !/^[0-9a-f]{64}$/.test(recorded.sha256)) return false;
  let buffer;
  try {
    if (!(await lstat(output)).isFile()) return false;
    buffer = await readFile(output);
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
  if (sha256(buffer) !== recorded.sha256) return false;
  try {
    return (await validatedDimensions(buffer, format)).width === width;
  } catch {
    return false;
  }
}

function temporaryPath(destination, runId) {
  const file = parse(destination);
  return join(file.dir, `${temporaryPrefix}${runId}-${file.base}`);
}

export async function optimizeImages({ directory, manifestFile, force = false }) {
  const root = resolve(directory);
  manifestFile = resolve(manifestFile);
  const previous = await readManifest(manifestFile);
  const runId = randomUUID();
  const manifest = {};
  const replacements = [];
  const scratch = new Set();
  const outputs = new Map();
  let created = 0;
  let reused = 0;
  let skipped = 0;

  try {
    for await (const source of walk(root)) {
      const file = parse(source);
      const expectedFormat = sourceFormats[file.ext.toLowerCase()];
      if (!expectedFormat || generatedPattern.test(source)) continue;
      const url = assetPath(root, source);
      const inPhoto = url.startsWith("/photo/");
      const bytes = await readFile(source);
      let dimensions;
      try {
        dimensions = await validatedDimensions(bytes, inPhoto ? expectedFormat : undefined);
      } catch (error) {
        if (inPhoto) throw new Error(`Повреждён исходник ${url}: ${error.message}`, { cause: error });
        console.warn(`Responsive images: skipped unsupported ${url}`);
        skipped++;
        continue;
      }

      const sourceSha256 = sha256(bytes);
      const old = previous.manifest[url];
      const maxWidth = Math.min(1440, dimensions.width);
      const widths = [...new Set([480, 900, 960, maxWidth].filter(size => size <= maxWidth))];
      const entry = { ...dimensions, sourceSha256, fallback: url, webp: [] };
      const formats = /(?:\/official\/you\.png|\/home-hero-cafe-racer-v2\.jpg)$/.test(url) ? ["webp", "avif"] : ["webp"];
      for (const format of formats) {
        entry[format] = [];
        const oldVariants = old?.sourceSha256 === sourceSha256 && Array.isArray(old[format]) ? old[format] : [];
        for (const width of widths) {
          const output = join(file.dir, `${file.name}-w${width}.${format}`);
          const src = assetPath(root, output);
          if (outputs.has(src)) {
            throw new Error(`Для варианта ${src} найдены два исходника: ${outputs.get(src)} и ${url}.`);
          }
          outputs.set(src, url);
          const recorded = oldVariants.find(variant => variant?.src === src && variant.width === width);
          if (!force && await reusableVariant(output, recorded, format, width)) {
            entry[format].push({ src, width, sha256: recorded.sha256 });
            reused++;
            continue;
          }

          const staged = temporaryPath(output, runId);
          scratch.add(staged);
          const pipeline = sharp(bytes, inputOptions).rotate().resize({ width, withoutEnlargement: true });
          const encoded = format === "avif" ? pipeline.avif({ quality: 55, effort: 4 }) : pipeline.webp({ quality: 80, effort: 4 });
          await encoded.toFile(staged);
          const generated = await readFile(staged);
          const verified = await validatedDimensions(generated, format);
          if (verified.width !== width) throw new Error(`Вариант ${src} получил ширину ${verified.width} вместо ${width}.`);
          entry[format].push({ src, width, sha256: sha256(generated) });
          replacements.push({ staged, output });
          created++;
        }
      }
      entry.fallback = entry.webp.at(-1).src;
      manifest[url] = entry;
    }

    const manifestText = `${JSON.stringify(manifest)}\n`;
    if (manifestText !== previous.text) {
      await mkdir(dirname(manifestFile), { recursive: true });
      const staged = temporaryPath(manifestFile, runId);
      scratch.add(staged);
      await writeFile(staged, manifestText, { flag: "wx" });
      replacements.push({ staged, output: manifestFile });
    }

    // Only replace existing files after every new variant has passed full decoding.
    for (const { staged, output } of replacements) {
      await rename(staged, output);
      scratch.delete(staged);
    }
    return { manifest, created, reused, skipped };
  } finally {
    for (const staged of scratch) await rm(staged, { force: true });
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== "--force")) throw new Error("Запуск: node scripts/optimize-images.mjs [--force]");
  const { manifest, created, reused, skipped } = await optimizeImages({
    directory: publicDirectory, manifestFile: defaultManifestFile, force: args.includes("--force"),
  });
  console.log(`Responsive images: ${Object.keys(manifest).length} sources, ${created} generated, ${reused} verified unchanged, ${skipped} skipped`);
}
