/* eslint-disable @typescript-eslint/no-require-imports -- standalone CommonJS runner resolves Playwright via NODE_PATH */
// Run after static export with Playwright available on NODE_PATH. No requests leave the browser.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

(async () => {
  const browser = await chromium.launch(fs.existsSync(chrome) ? { executablePath: chrome } : {});
  try {
    for (const width of [320,390,1440]) {
      const page = await browser.newPage({ viewport: {width,height:640}, isMobile: width < 400, hasTouch: width < 400 });
      page.setDefaultTimeout(5000);
      const host = "https://sanremomachines.ru";
      let attempts = 0;
      await page.route("**/*", route => {
        const req = route.request(), url = new URL(req.url());
        if (url.pathname === "/v1/contact-leads") {
          const headers = {"access-control-allow-origin":host, "access-control-allow-headers":"content-type"};
          if (req.method() === "OPTIONS") return route.fulfill({status:204,headers});
          attempts++;
          if (attempts === 1) return route.fulfill({status:503,headers,json:{error:"offline"}});
          return route.fulfill({status:200,headers,json:{ok:true,id:"offline"}});
        }
        if (req.method() !== "GET" || url.origin !== host) return route.abort();
        return route.fulfill({path:"out" + url.pathname.replace(/\/$/,"/index.html")});
      });
      await page.addInitScript(() => { window.events = []; window.ym = (...args) => window.events.push(args); });
      await page.goto(host+"/contacts/");
      const f = page.locator("form.contacts-form"), send = f.locator("[type=submit]");
      const count = () => page.evaluate(() => window.events.filter(e => e[2]?.lead_validation).length);
      const edits = () => page.evaluate(() => window.events.filter(e => e[2]?.lead_form?.contacts?.edit).length);
      await send.click();
      assert.equal(await edits(),0);
      const hint = f.locator('[role="alert"]');
      await hint.waitFor();
      assert.equal(await count(),1);
      assert.ok(await hint.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight && el.closest("label")?.querySelector("input")?.name === "name"));
      await f.locator("[name=name]").fill("Проверка");
      await f.locator("[name=contact]").fill("abc1234567");
      await f.locator("[name=consent]").check();
      await send.click();
      await f.locator('[name=contact][aria-invalid=true]').waitFor();
      assert.equal(await count(),2);
      assert.equal(attempts,0);
      await f.locator("[name=contact]").fill("+7 (495) 555-00-00 доб. 123");
      assert.equal(await edits(),1);
      await send.click();
      await f.locator(".form-error:focus").waitFor();
      assert.equal(await f.locator("[name=contact]").inputValue(),"+7 (495) 555-00-00 доб. 123");
      assert.equal(await page.evaluate(() => window.events.filter(e => e[2]?.lead_failure?.contacts?.http).length),1);
      assert.equal(await page.evaluate(() => window.events.filter(e => e[2] === "lead_sent").length),0);
      assert.equal(attempts,1);
      await send.click();
      await page.getByText("Заявка отправлена",{exact:true}).waitFor();
      assert.equal(attempts,2);
      assert.equal(await page.evaluate(() => window.events.filter(e => e[2] === "lead_sent").length),1);
      assert.ok(!await page.evaluate(() => JSON.stringify(window.events).includes("555-00-00")));
      console.log(width, "PASS");
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode=1; });
