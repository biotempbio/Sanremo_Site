import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("new brand comparisons have independent metadata, verifiable versions and crawlable entry points", () => {
  const cases = [
    ["carimali", "Carimali", "Cento 2 GR", "Bubble 2 GR", "https://carimali.com/wp-content/uploads/2023/10/Cento_EN.pdf", "https://carimali.com/wp-content/uploads/2023/10/Bubble_EN.pdf"],
    ["la-cimbali", "La Cimbali", "M26 SE DT2 Tall Cup", "M23UP", "https://www.cimbali.com/sites/default/files/dati_tecnici_m26.pdf", "https://www.cimbali.com/sites/default/files/documenti/6l_lc_m26-final.pdf"],
    ["fiamma", "Fiamma", "Caravel 2 CV", "Compass 2 SE", "https://fiammaespresso.com/en/p/caravel-2-cv-2262563301", "https://fiammaespresso.com/en/p/compass-2-se-1711524845"],
  ];
  const sitemap = readFileSync("out/sitemap.xml", "utf8");
  const titles = new Set();
  const descriptions = new Set();
  for (const [slug, brand, ...facts] of cases) {
    const path = `/compare/sanremo-vs-${slug}/`;
    const page = readFileSync(`out${path}index.html`, "utf8");
    assert.equal([...page.matchAll(/<h1\b/g)].length, 1, path);
    assert.ok(page.match(/<h1[^>]*>(.*?)<\/h1>/s)[1].includes(brand), path);
    assert.ok(page.includes(`rel="canonical" href="https://sanremomachines.ru${path}"`), path);
    assert.doesNotMatch(page, /<meta name="robots" content="[^"]*noindex/);
    titles.add(page.match(/<title>(.*?)<\/title>/s)[1]);
    descriptions.add(page.match(/<meta name="description" content="([^"]+)"/)[1]);
    for (const fact of facts) assert.ok(page.includes(fact), `${path}: ${fact}`);
    const schemas = [...page.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((match) => JSON.parse(match[1]));
    const article = schemas.find((schema) => schema["@type"] === "Article");
    assert.ok(article, path);
    assert.equal(article.datePublished, "2026-11-24");
    assert.equal(article.dateModified, slug === "la-cimbali" ? "2026-12-20" : "2026-11-24");
    assert.ok(sitemap.includes(`https://sanremomachines.ru${path}`), path);
    for (const route of ["guide"]) {
      assert.ok(readFileSync(`out/${route}/index.html`, "utf8").includes(`href="${path}"`), `${route} must link to ${path}`);
    }
    assert.ok(page.includes('href="/leasing/"') && page.includes('href="/dealers/"'), path);
    const reading = page.match(/<section class="competitor-reading">(.*?)<\/section>/s)[1];
    assert.doesNotMatch(reading, /проверен[ыо].*\d{2}\.\d{2}\.\d{4}|Материал подготовлен|не является.*офертой|TODO/i);
  }
  assert.equal(titles.size, 3);
  assert.equal(descriptions.size, 3);
});

// The approved 3 December package keeps existing comparison URLs while the main hub compares Sanremo models only.
test("main comparison hub focuses on Sanremo while archived comparisons retain navigation", () => {
 const html=readFileSync("out/compare/index.html","utf8");
 const visible=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"").replace(/<[^>]+>/g," ");
 assert.doesNotMatch(visible,/Carimali|La Cimbali|Fiamma|Nuova Simonelli|La Marzocco|Victoria Arduino/i);
 for(const path of ["/products/d8/","/products/f18/","/products/you/"])assert.ok(html.includes('href="'+path+'"'));
});

test("counter comparison uses body width and depth, including fractional millimetres", () => {
  for (const [slug, figures] of [
    ["nuova-simonelli-appia", ["116", "105", "180", "126", "92", "95"]],
    ["la-cimbali", ["106", "122", "180", "126", "92", "95"]],
    ["victoria-arduino-eagle-one", ["142", "74", "2", "3,5", "23", "52"]],
  ]) {
    const html = readFileSync("out/compare/sanremo-vs-" + slug + "/index.html", "utf8");
    const table = html.split('id="counter-fit"')[1].split("</table>")[0];
    const actual = [...table.matchAll(/<td>(?:Не хватает|Остаётся) ([\d,]+) мм<\/td>/g)].map(item => item[1]);
    assert.deepEqual(actual, figures, slug);
    if (slug.includes("eagle")) {
      assert.match(table, /Не хватает 52 мм/);
      assert.doesNotMatch(table, /value="compact"/);
    } else {
      assert.ok(table.includes(slug === "la-cimbali" ? "La Cimbali M26 DT2 Compact" : "Appia Life Standard Compact 2 GR"));
      assert.ok(html.includes('href="#counter-fit"'));
    }
  }
});

test("Replacement guide, thermal diagram and eight trial orders can be read without JS",()=>{
 const page=(slug)=>readFileSync("out/"+slug+"/index.html","utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
 const rows=page("guide").split('id="machine-replacement"')[1].split('</tbody>')[0];
 for(const item of ["Appia Life","Aurelia Wave","Classe 5","M26","Linea Classic S","Linea PB","Eagle One","E61"]) assert.ok(rows.includes(item),item);
 const heating=page("guide/multiboylernaya-kofemashina");
 assert.ok(heating.includes('id="heat-map"') && heating.includes("одном бойлере"));
 for(const slug of ["professionalnye-kofemashiny","kofe-s-soboj","kofejnya","pekarnya","restoran","otel","set-kofeen","odnogruppnye-kofemashiny"]){
   const order=page("solutions/"+slug).split('id="trial-order"')[1].split("</section>")[0];
   assert.match(order,/sku=\d+/,slug);
 }
});
