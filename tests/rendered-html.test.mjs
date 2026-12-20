import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../out/${path}`, import.meta.url), "utf8");

for (const slug of ["vodopodgotovka-dlya-professionalnoy-kofemashiny", "ezhednevnaya-chistka-sanremo-d8"]) {
  test(`guide ${slug} has one canonical and valid article metadata`, async (t) => {
    try { await stat(new URL(`../app/guide/${slug}/page.tsx`, import.meta.url)); }
    catch (error) { if (error.code === "ENOENT") { t.skip("This article is a later release in the approved queue"); return; } throw error; }
    const body = await read(`guide/${slug}/index.html`);
    const canonical = [...body.matchAll(/<link\b[^>]*rel="canonical"[^>]*>/gi)];
    assert.equal(canonical.length, 1, "exactly one canonical is rendered");
    assert.ok(canonical[0][0].includes(`href="https://sanremomachines.ru/guide/${slug}/"`));
    assert.equal([...body.matchAll(/<h1\b/gi)].length, 1);
    assert.doesNotMatch(body, /<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/gi);
    const schemas = [...body.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((match) => JSON.parse(match[1]));
    assert.ok(schemas.some((schema) => schema["@type"] === "Article"));
    assert.match(body, /<picture>/);
  });
}

test("home preserves the approved branded presentation", async () => {
  const home = await read("index.html");
  assert.doesNotMatch(home, /<iframe/);
  assert.match(home, /Профессиональные кофемашины Sanremo в России/);
  assert.match(home, /href="\/products\/"/);
  const lowerCards = [...home.matchAll(/class="home-product-image"[^>]*>([\s\S]*?)<\/span>/g)];
  assert.ok(lowerCards.length > 0);
  for (const [, card] of lowerCards) assert.match(card, /<img[^>]*loading="lazy"/);
  const hero = home.match(/class="home-hero-image"[^>]*>([\s\S]*?)<\/figure>/)?.[1];
  assert.match(hero ?? '', /<img[^>]*loading="eager"[^>]*fetchPriority="high"/i);
});

test("Zoe Competition uses the same scoped price and stock summary on home and prices", async () => {
  const [home, prices] = await Promise.all([read("index.html"), read("prices/index.html")]);
  const homeCard = home.match(/<h3 class="home-product-title">Zoe Competition<\/h3>[\s\S]*?<\/a>/)?.[0];
  const priceRow = prices.match(/<tr><td><b><a href="\/products\/zoe\/zoe-competition\/">Zoe Competition<\/a><\/b>[\s\S]*?<\/tr>/)?.[0];
  const summary = /<span class="model-commercial-summary">((?:<span>[\s\S]*?<\/span>)+?)<\/span>/;
  const fromHome = homeCard?.match(summary)?.[1];
  const fromPrices = priceRow?.match(summary)?.[1];
  assert.ok(fromHome, "home card displays a model commercial summary");
  assert.ok(fromPrices, "prices row displays a model commercial summary");
  assert.equal(fromHome, fromPrices);
});

test("favicon links use versioned, self-contained Sanremo assets", async () => {
  const home = await read("index.html");
  const svg = await read("favicon.svg");
  assert.match(home, /href="\/favicon\.ico\?v=3"/);
  assert.match(home, /href="\/favicon-120\.png\?v=3"/);
  assert.match(home, /href="\/apple-touch-icon\.png\?v=3"/);
  assert.doesNotMatch(home, /rel="icon"[^>]+favicon\.svg/);
  assert.doesNotMatch(home, /href="\/icon\.png"/);
  assert.match(svg, /href="data:image\/png;base64,/);
  assert.doesNotMatch(svg, /href="\/(?!\/)/);
  for (const asset of ["favicon.ico", "favicon-120.png", "apple-touch-icon.png", "icon.png"]) {
    assert.ok((await stat(new URL(`../out/${asset}`, import.meta.url))).size > 0, asset);
  }
});

test("mobile contact and grinder layouts have no fixed outer width", async () => {
  const [contacts, grinders, xOne] = await Promise.all([
    read("contacts/index.html"), read("products/grinders/index.html"), read("products/x-one/index.html"),
  ]);
  assert.match(contacts, /class="data contact-routes"/);
  assert.doesNotMatch(contacts, /min-width:460px/);
  assert.match(grinders, /class="data spec-table"/);
  assert.match(xOne, /id="xone-specs"/);
  assert.match(xOne, /class="xone-spec-table"/);
  const cssRoot = new URL("../out/_next/static/", import.meta.url);
  const cssFiles = [];
  const collectCss = async (dir) => {
    for (const item of await readdir(dir, { withFileTypes: true })) {
      const child = new URL(`${item.name}${item.isDirectory() ? "/" : ""}`, dir);
      if (item.isDirectory()) await collectCss(child);
      else if (item.name.endsWith(".css")) cssFiles.push(child);
    }
  };
  await collectCss(cssRoot);
  const css = (await Promise.all(cssFiles.map((file) => readFile(file, "utf8")))).join("\n");
  assert.match(css, /\.contacts-layout/);
  assert.match(css, /\.spec-table/);
  assert.match(css, /grid-template-columns:minmax\(0,1fr\)/);
});

test("SEO output includes canonical, organization, breadcrumbs and families", async () => {
  const [contacts, sitemap, robots, home] = await Promise.all([read("contacts/index.html"), read("sitemap.xml"), read("robots.txt"), read("index.html")]);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://staging.sanremomachines.ru";
  const production = siteUrl === "https://sanremomachines.ru" && process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true";
  assert.ok(contacts.includes(`rel="canonical" href="${siteUrl}/contacts/"`));
  assert.ok(sitemap.includes(`<loc>${siteUrl}/`));
  assert.ok(robots.includes(`Sitemap: ${siteUrl}/sitemap.xml`));
  assert.match(robots, production ? /Allow: \// : /Disallow: \//);
  if (production) {
    for (const crawler of ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User", "anthropic-ai", "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Bingbot", "YandexBot", "YandexAdditional", "CCBot", "Amazonbot", "DuckAssistBot", "meta-externalagent"]) {
      assert.ok(robots.includes(`User-Agent: ${crawler}\nAllow: /`), crawler);
    }
  }
  assert.equal(home.includes("mc.yandex.ru/metrika/tag.js"), production && Boolean(process.env.NEXT_PUBLIC_METRIKA_ID));
  assert.match(home, /location\.hostname!=='sanremomachines\.ru'/);
  if (production) assert.match(home, /rel="canonical" href="https:\/\/sanremomachines\.ru\/"/);
  assert.match(contacts, /"@type":"Organization"/);
  assert.match(contacts, /"@type":"BreadcrumbList"/);
  for (const family of ["zoe", "d8", "f18"]) assert.match(sitemap, new RegExp(`/products/${family}/</loc>`));
});

test("lead forms are submit-ready without exposing email credentials", async () => {
  const [contacts, service] = await Promise.all([read("contacts/index.html"), read("service/index.html")]);
  for (const name of ["name", "contact", "city", "format", "model", "timeline", "task", "consent"]) assert.match(contacts, new RegExp(`name="${name}"`));
  for (const name of ["model", "serial", "city", "contact", "symptom", "consent"]) assert.match(service, new RegExp(`name="${name}"`));
  assert.match(contacts, /type="submit"/); assert.match(service, /type="submit"/);
  assert.doesNotMatch(contacts, /SMTP_PASS|SMTP_USER/);
});

test("product pages contain only Sanremo lineup comparisons", async () => {
  const html = await read("products/d8/d8/index.html");
  assert.doesNotMatch(html, /Прямые аналоги рынка|РРЦ конкурента|С чем реально сравнивают/);
  assert.match(html, /Sanremo D8/);
  assert.doesNotMatch(html, /priceValidUntil/);
});

test("guide, FAQ and product pages expose linked HTML and valid structured data", async () => {
  const [home, cafe, restaurant, lineups, faq, catalog, family, model, sitemap, llms] = await Promise.all([
    read("index.html"), read("guide/kofemashina-dlya-kofejni/index.html"),
    read("guide/kofemashina-dlya-restorana/index.html"), read("guide/linejki-sanremo/index.html"),
    read("faq/index.html"), read("products/index.html"), read("products/d8/index.html"),
    read("products/d8/d8/index.html"), read("sitemap.xml"), read("llms.txt"),
  ]);
  const objects = (html) => [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
  assert.match(home, /href="\/guide\/"/);
  for (const html of [cafe, restaurant, lineups, faq, catalog, family, model]) {
    assert.match(html, /"@type":"BreadcrumbList"/);
    assert.ok(objects(html).length > 0);
  }
  assert.ok(objects(cafe).some((entry) => entry["@type"] === "Article"));
  assert.ok(objects(restaurant).some((entry) => entry["@type"] === "Article"));
  assert.ok(objects(faq).some((entry) => entry["@type"] === "FAQPage" && entry.mainEntity.length >= 12));
  assert.ok(objects(catalog).some((entry) => entry["@type"] === "ItemList"));
  assert.ok(objects(family).some((entry) => entry["@type"] === "ItemList"));
  const group = objects(model).find((entry) => entry["@type"] === "ProductGroup");
  assert.ok(group?.hasVariant?.every((variant) => variant["@type"] === "Product" && variant.sku && variant.offers?.priceCurrency === "RUB" && variant.offers?.seller?.name === "BIO"));
  assert.ok(objects(model).some((entry) => entry["@type"] === "FAQPage"));
  for (const route of ["/faq/", "/guide/", "/guide/kofemashina-dlya-kofejni/", "/guide/kofemashina-dlya-restorana/", "/guide/linejki-sanremo/"]) assert.match(sitemap, new RegExp(`${route}</loc>`));
  assert.match(llms, /\/guide\//);
});

test("document library serves every unique PDF and links model files directly", async () => {
  const manifest = JSON.parse(await readFile(new URL("../data/documents.json", import.meta.url), "utf8"));
  const [library, model] = await Promise.all([read("documents/index.html"), read("products/d8/d8/index.html")]);
  assert.equal(manifest.length, 44);
  assert.equal(new Set(manifest.map((entry) => entry.href)).size, manifest.length);
  assert.match(library, /Все модели/);
  assert.match(library, /Все типы/);
  assert.match(library, /Декларация о соответствии — действует до 23\.01\.2029/);
  assert.match(library, /Взрыв-схема и каталог запчастей Zoe Compact/);
  assert.match(library, /предыдущая ревизия/);
  assert.match(library, /Исходный файл: <!-- -->83011300 ESPLOSI D8\.pdf/);
  assert.match(library, /Запросить документ/);
  assert.match(library, /по запросу/);
  assert.match(model, /Скачать PDF/);
  for (const entry of manifest) {
    const path = new URL(`../out${entry.href}`, import.meta.url);
    assert.equal((await stat(path)).size, entry.bytes, entry.href);
    assert.equal((await readFile(path)).subarray(0, 5).toString(), "%PDF-", entry.href);
    assert.ok(library.includes(`href="${entry.href}"`), entry.href);
  }
});

test("case archive has traceable facts, local photos and only substantive detail pages", async () => {
  const entries = JSON.parse(await readFile(new URL("../data/cases.json", import.meta.url), "utf8"));
  const [listing, detail, home, d8, sitemap] = await Promise.all([
    read("cases/index.html"), read("cases/coffee-combo/index.html"), read("index.html"),
    read("products/d8/index.html"), read("sitemap.xml"),
  ]);
  assert.equal(entries.length, 25);
  assert.equal(new Set(entries.map((entry) => entry.slug)).size, entries.length);
  assert.match(listing, /Где варят на Sanremo/);
  assert.match(detail, /Coffee Combo — Москва/);
  assert.match(detail, /"@type":"Article"/);
  assert.match(home, /href="\/cases\/"/);
  assert.match(d8, /Где работает/);
  assert.match(d8, /Музей транспорта Москвы/);
  const detailed = entries.filter((entry) => entry.page);
  assert.deepEqual(detailed.map((entry) => entry.slug), ["sibaristica-moskva", "st-riders", "coffee-combo", "utk-xsai", "litsey"]);
  for (const entry of entries) {
    for (const [field, value] of Object.entries(entry)) {
      if (["slug", "page", "order", "cover"].includes(field)) continue;
      for (const fact of Array.isArray(value) ? value : [value]) {
        assert.match(fact.source, /^(old-site|telegram-\d+|(?:sergey|manager)-\d{4}-\d{2}-\d{2}|https:\/\/[^\s]+)$/, `${entry.slug}.${field}`);
        if (field === "photos") await stat(new URL(`../out${fact.value}`, import.meta.url));
      }
    }
    assert.ok(Number.isInteger(entry.order) && entry.order >= 0 && entry.order < entries.length, entry.slug);
    assert.ok(entry.photos.some((photo) => photo.value === entry.cover), entry.slug);
    await stat(new URL(`../out${entry.cover}`, import.meta.url));
    if (entry.page) {
      const project = await read(`cases/${entry.slug}/index.html`);
      assert.ok(listing.includes(`href="/cases/${entry.slug}/"`));
      assert.ok(project.includes(`href="https://sanremomachines.ru/cases/${entry.slug}/"`));
      assert.match(project, /"@type":"Article"/);
      assert.match(project, /href="\/contacts\/#request"/);
      if (entry.model) assert.ok(project.includes(`href="/products/${entry.model.family}/"`));
      assert.ok(entry.story.map((paragraph) => paragraph.value).join(" ").split(/\s+/).length >= 120, entry.slug);
      assert.match(sitemap, new RegExp(`/cases/${entry.slug}/</loc>`));
    } else assert.doesNotMatch(sitemap, new RegExp(`/cases/${entry.slug}/</loc>`));
  }
  assert.deepEqual(entries.map((entry) => entry.order).sort((a, b) => a - b), Array.from({ length: entries.length }, (_, index) => index));
});

test('City dealer cards track the website link, not the map', async () => {
  for (const city of ['moskva', 'sankt-peterburg']) {
    const html = await read('dealers/' + city + '/index.html');
    const cards = [...html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/g)]
      .map(match => match[1]).filter(card => card.includes('Сайт дилера'));
    assert.ok(cards.length > 0);
    for (const card of cards) {
      assert.match(card, /<a [^>]*data-dealer-link[^>]*>Сайт дилера<\/a>/);
      assert.doesNotMatch(card, /<a [^>]*data-dealer-link[^>]*>На карте<\/a>/);
    }
  }
});

test("product purchase, dealer and inquiry routes precede detailed copy", async () => {
  for (const [path, request, lead] of [
    ["products/d8/d8-pro", "product-request", "unified-product-lead"],
    ["products/x-one", "xone-request", "xone-detail-lead"],
  ]) {
    const html = await read(path + "/index.html");
    const start = html.indexOf('class="product-purchase"');
    const end = html.indexOf('class="' + lead + '"');
    assert.ok(start > html.indexOf("<h1") && end > start, path);
    const purchase = html.slice(start, end);
    assert.match(purchase, /class="product-offer"/);
    assert.match(purchase, /В корзину|Узнать цену/);
    assert.match(purchase, /href="\/dealers\/\?sku=[^"&]+#partners" data-analytics-action="dealer-buy"/);
    assert.ok(purchase.includes('href="#' + request + '"'));
    assert.ok(html.includes('id="' + request + '"'));
  }
});
