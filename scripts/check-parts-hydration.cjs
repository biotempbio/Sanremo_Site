// Run from the project root after static export with Playwright available on NODE_PATH.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const origin = "https://sanremomachines.ru";
const article = "1012-2050A";

async function check(browser, width, incoming, early) {
  const page = await browser.newPage({
    viewport: { width, height: 900 }, isMobile: width < 600, hasTouch: width < 600,
  });
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  try {
    await page.route("**/*", async route => {
      const req = route.request();
      const url = new URL(req.url());
      if (req.method() !== "GET" || url.origin !== origin) return route.abort();
      if (req.resourceType() === "script") await gate;
      return route.fulfill({ path: "out" + decodeURIComponent(url.pathname).replace(/\/$/, "/index.html") });
    });
    const field = page.getByPlaceholder("Артикул или название");
    const rows = page.locator("[data-part-code]");
    await page.goto(origin + "/parts/elektronika/" + incoming, {waitUntil:"commit"});
    await field.waitFor({ timeout: 5000 });
    assert.ok(await rows.count() > 2);
    if (early) await field.fill(article);
    release();
    await page.waitForLoadState("load");
    await page.waitForFunction(() => document.querySelectorAll("[data-part-code]").length === 2, null, {timeout: 3000})
      .catch(async () => assert.fail("input " + await field.inputValue() + ", rows " + await rows.count()));
    assert.equal(await field.inputValue(), article);
    assert.equal(await page.locator('[data-part-code="201270"]').count(), 1);
    const url = new URL(page.url());
    assert.equal(url.searchParams.get("q"), early ? null : article);
    if (incoming) assert.equal(url.searchParams.get("ref"), "test");
    await field.fill("");
    await page.waitForFunction(() => document.querySelectorAll("[data-part-code]").length > 2);
    await field.pressSequentially(article);
    await page.waitForFunction(() => document.querySelectorAll("[data-part-code]").length === 2);
    assert.deepEqual(errors, []);
  } finally { release(); await page.close(); }
}

(async () => {
  const browser = await chromium.launch({channel: "chrome"});
  try {
    for (const width of [1440,390,320]) {
      for (const [incoming, early] of [["",true],["?q=old&ref=test",true],["?q="+article+"&ref=test",false]]) {
        try {
          await check(browser, width, incoming, early);
          console.log("PASS", width, incoming || "direct", early);
        } catch (error) {
          console.error("FAIL", width, incoming, early, error.message);
          process.exitCode = 1;
        }
      }
    }
  } finally { await browser.close(); }
})();
