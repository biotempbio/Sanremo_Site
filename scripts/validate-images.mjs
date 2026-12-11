import { constants } from "node:fs";
import { lstat, open, readdir } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import sharp from "sharp";

const extensions = new Map([
  [".jpg", "jpeg"], [".jpeg", "jpeg"], [".png", "png"], [".webp", "webp"],
  [".avif", "avif"], [".gif", "gif"], [".svg", "svg"],
]);
const ignored = new Set([".gitkeep", ".DS_Store"]);
const maxPixels = 32_000_000;
const maxFileBytes = 64 * 1024 * 1024;
const maxSvgBytes = 2 * 1024 * 1024;
const maxBoxPrefix = 64 * 1024;
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const pngEnd = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
const avifBrands = new Set(["avif", "avis"]);

class InvalidImage extends Error {}

function boxType(bytes, offset) {
  return bytes.toString("latin1", offset, offset + 4);
}

function hasAvifBrand(input) {
  const prefix = input.subarray(0, maxBoxPrefix);
  for (let offset = 0; offset + 8 <= prefix.length;) {
    let length = prefix.readUInt32BE(offset);
    const type = boxType(prefix, offset + 4);
    let header = 8;
    if (length === 1) {
      if (offset + 16 > prefix.length) return false;
      const extended = prefix.readBigUInt64BE(offset + 8);
      if (extended > BigInt(prefix.length - offset)) return false;
      length = Number(extended);
      header = 16;
    } else if (length === 0) {
      length = input.length - offset;
    }
    if (length < header || length > prefix.length - offset) return false;
    const end = offset + length;
    if (type === "ftyp") {
      const major = offset + header;
      const compatible = major + 8;
      if (end < compatible || (end - compatible) % 4 !== 0) return false;
      if (avifBrands.has(boxType(prefix, major))) return true;
      for (let index = compatible; index < end; index += 4) {
        if (avifBrands.has(boxType(prefix, index))) return true;
      }
      return false;
    }
    if (type !== "free" && type !== "skip" && type !== "wide") return false;
    offset = end;
  }
  return false;
}

function svgMarkup(text) {
  return text.replace(/<!--[\s\S]*?-->/g, "").trimStart()
    .replace(/^<\?xml\s+[^?]*\?>\s*/u, "");
}

function sniffFormat(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.subarray(0, 8).equals(pngSignature)) return "png";
  if (boxType(bytes, 0) === "RIFF" && boxType(bytes, 8) === "WEBP") return "webp";
  if (["GIF87a", "GIF89a"].includes(bytes.toString("latin1", 0, 6))) return "gif";
  if (hasAvifBrand(bytes)) return "avif";
  if (/^<svg(?=[\s>/])/u.test(svgMarkup(bytes.toString("utf8", 0, maxBoxPrefix)))) return "svg";
  return null;
}

function gifHasCompleteBlocks(bytes) {
  const colorTableBytes = packed => packed & 0x80 ? 3 * 2 ** ((packed & 7) + 1) : 0;
  let offset = 13 + colorTableBytes(bytes[10]);
  let sawFrame = false;
  while (offset < bytes.length) {
    const type = bytes[offset++];
    if (type === 0x3b) return sawFrame && offset === bytes.length;
    if (type === 0x2c) {
      if (offset + 9 > bytes.length) return false;
      offset += 9 + colorTableBytes(bytes[offset + 8]) + 1;
      sawFrame = true;
    } else if (type === 0x21) {
      offset++;
    } else {
      return false;
    }
    // Both image data and GIF extensions end their sequence of sub-blocks with a zero length.
    while (offset < bytes.length && bytes[offset] !== 0) offset += 1 + bytes[offset];
    if (offset >= bytes.length) return false;
    offset++;
  }
  return false;
}

function validateSvg(bytes) {
  let markup;
  try {
    markup = svgMarkup(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw new InvalidImage("SVG is not valid UTF-8");
  }
  if (/<[!?]|<(?:[\w.-]+:)?(?:script|foreignObject|style)\b|[\s:]on[\w.-]+\s*=|\bxml:base\s*=/iu.test(markup)) {
    throw new InvalidImage("SVG contains active markup or unsupported XML declarations");
  }
  for (const [, , target] of markup.matchAll(/[\s:](?:href|src)\s*=\s*(["'])([\s\S]*?)\1/giu)) {
    if (!/^#[\w:.-]+$/u.test(target)) throw new InvalidImage("SVG contains a non-local resource reference");
  }
  const css = markup.replace(/&#(x[0-9a-f]+|[0-9]+);/giu, (_, entity) => {
    const code = /^x/i.test(entity) ? Number.parseInt(entity.slice(1), 16) : Number(entity);
    return code <= 0x10ffff ? String.fromCodePoint(code) : " ";
  }).replace(/\/\*[\s\S]*?\*\//g, "");
  const withoutLocalReferences = css.replace(/\burl\(\s*(?:"#[\w:.-]+"|'#[\w:.-]+'|#[\w:.-]+)\s*\)/giu, "");
  if (/@import\b|\\|\burl\s*\(/iu.test(withoutLocalReferences)) {
    throw new InvalidImage("SVG contains an unsupported CSS resource reference");
  }
}

async function readImage(path, limit) {
  const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat();
    if (!stat.isFile()) throw new InvalidImage("not a regular file");
    if (stat.size > limit) throw new InvalidImage("image exceeds the file size limit");
    const bytes = Buffer.alloc(stat.size);
    let offset = 0;
    while (offset < bytes.length) {
      const { bytesRead } = await handle.read(bytes, offset, bytes.length - offset, offset);
      if (!bytesRead) throw new InvalidImage("file changed while it was being read");
      offset += bytesRead;
    }
    const after = await handle.stat();
    if (after.size !== stat.size || after.mtimeMs !== stat.mtimeMs) {
      throw new InvalidImage("file changed while it was being read");
    }
    return bytes;
  } finally {
    await handle.close();
  }
}

async function validateImage(path) {
  const expected = extensions.get(extname(path).toLowerCase());
  if (!expected) throw new InvalidImage("unsupported file extension in the image directory");
  const input = await readImage(path, expected === "svg" ? maxSvgBytes : maxFileBytes);
  const actual = sniffFormat(input);
  if (actual !== expected) throw new InvalidImage(`expected ${expected}, found ${actual ?? "unrecognized content"}`);
  if (actual === "webp" && input.readUInt32LE(4) + 8 !== input.length) {
    throw new InvalidImage("WebP RIFF length does not match the file");
  }
  // Some decoders return pixels from a prefix even when the file is missing its final records.
  if (actual === "png" && !input.subarray(-pngEnd.length).equals(pngEnd)) {
    throw new InvalidImage("PNG IEND is missing or invalid");
  }
  if (actual === "gif" && !gifHasCompleteBlocks(input)) {
    throw new InvalidImage("GIF blocks or trailer are incomplete");
  }
  if (actual === "svg") validateSvg(input);
  const decoder = sharp(input, { animated: true, failOn: "warning", limitInputPixels: maxPixels });
  let metadata;
  try {
    metadata = await decoder.metadata();
  } catch (error) {
    if (error instanceof Error && error.message === "Input image exceeds pixel limit") {
      throw new InvalidImage("image exceeds the decoded pixel limit");
    }
    throw new InvalidImage("image metadata cannot be decoded");
  }
  // Sharp exposes AVIF through its HEIF loader, including ftyp-compatible AVIF files.
  if (metadata.format !== (actual === "avif" ? "heif" : actual)) {
    throw new InvalidImage("decoder disagrees with the image signature");
  }
  const height = metadata.pageHeight ?? metadata.height;
  const pixels = metadata.width * height * (metadata.pages ?? 1);
  if (!Number.isSafeInteger(pixels) || pixels <= 0 || pixels > maxPixels) {
    throw new InvalidImage("invalid dimensions or image exceeds the decoded pixel limit");
  }
  try {
    // Raw output forces decoding the entire raster, including every animation frame.
    await decoder.raw().toBuffer();
  } catch {
    throw new InvalidImage("image raster cannot be decoded completely");
  }
}

export async function validateImageDirectory(directory) {
  const paths = [];
  const errors = [];
  async function collect(path) {
    let entries;
    try {
      if (!(await lstat(path)).isDirectory()) throw new Error();
      entries = await readdir(path, { withFileTypes: true });
    } catch {
      errors.push({ path, reason: "cannot read image directory" });
      return;
    }
    for (const entry of entries) {
      if (ignored.has(entry.name)) continue;
      const child = join(path, entry.name);
      if (entry.isDirectory()) await collect(child);
      else if (entry.isFile()) paths.push(child);
      else errors.push({ path: child, reason: "not a regular file or directory" });
    }
  }
  await collect(directory);
  if (paths.length === 0 && errors.length === 0) errors.push({ path: directory, reason: "no images found" });
  const iterator = paths.values();
  async function checkFiles() {
    for (const path of iterator) {
      try {
        await validateImage(path);
      } catch (error) {
        errors.push({ path, reason: error instanceof InvalidImage ? error.message : "cannot read image file" });
      }
    }
  }
  await Promise.all([checkFiles(), checkFiles()]);
  errors.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  return { checked: paths.length, errors };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [directory, ...extra] = process.argv.slice(2);
  if (!directory || extra.length) {
    console.error("Usage: node scripts/validate-images.mjs <photo-directory>");
    process.exitCode = 2;
  } else {
    const { checked, errors } = await validateImageDirectory(directory);
    for (const { path, reason } of errors) console.error(`${JSON.stringify(path)}: ${reason}`);
    if (errors.length) process.exitCode = 1;
    else console.log(`Image validation passed: ${checked} files in ${JSON.stringify(directory)}`);
  }
}
