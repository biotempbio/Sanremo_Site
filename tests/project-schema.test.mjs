import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = file => readFileSync(file, "utf8");
const cases = JSON.parse(read("data/cases.json")).filter(c => c.page && c.story);

test("Project articles describe their subject without masquerading as a product listing", () => {
  assert.ok(cases.some(c => c.slug === "coffee-combo"));
  for (const project of cases) {
    const html = read("out/cases/" + project.slug + "/index.html");
    const graph = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m => JSON.parse(m[1]));
    const story = graph.find(item => item["@type"] === "Article");
    assert.ok(story?.image?.length, project.slug);
    assert.doesNotMatch(JSON.stringify(graph), /"@type":"(?:Product|ProductGroup|Offer)"/, project.slug);
    if (!project.model) continue;
    const path = "/products/" + project.model.family + "/";
    assert.equal(story.about.name, "Sanremo " + project.model.value);
    assert.equal(new URL(story.about.url).pathname, path);
    assert.ok(html.includes('href="' + path + '"'));
  }
});
