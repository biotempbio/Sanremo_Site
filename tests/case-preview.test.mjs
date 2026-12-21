import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const main = route => read("out/cases/" + route + "index.html").split("</main>")[0].split("<main").pop();

test("Project photos can be found before hydration with descriptive alt text", () => {
  const cases = JSON.parse(read("data/cases.json"));
  const listing = main("");
  const variants = JSON.parse(read("data/image-variants.json"));
  for (const entry of cases) {
    const card = listing.split('id="' + entry.slug + '"')[1].split("</article>")[0];
    const page = entry.page ? main(entry.slug + "/") : card;
    for (const photo of entry.photos) {
      assert.ok(photo.alt?.trim(), photo.value);
      const src = variants[photo.value]?.fallback ?? photo.value;
      const image = page.match(/<img [^>]+>/g).find(tag => tag.includes('src="' + src + '"'));
      assert.ok(image && /alt="[^"]+"/.test(image), photo.value);
      if (!entry.page && photo.value !== entry.cover) {
        assert.match(image, /loading="lazy"/);
        assert.ok(card.includes('href="' + photo.value + '"'), photo.value);
      }
    }
  }
});
