import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const html = path => readFileSync("out/" + path + "/index.html", "utf8").split("</main>")[0];

test("Parts are routed to their own equipment, including the grinder and the archived machine", () => {
  const links = html("products/x-one");
  for (const code of ["209814","209815","209816","209819"]) assert.ok(links.includes('/parts/?q=' + code));
  assert.match(html("products/cube"), /\/parts\/\?q=176270/);
});

test("Initial form cannot submit personal data by native GET before hydration", () => {
  for (const path of ["contacts","service","leasing","solutions/restoran"]) {
    const form = html(path).match(/<form[^>]+method="post"[^>]*>.*?<\/form>/s)?.[0];
    assert.ok(form, path);
    assert.match(form, /<button[^>]*lead-submit[^>]*disabled/);
  }
});

test("Service offers separate topics and the correct model manuals", () => {
  const s = html("service");
  assert.match(s, /name="task"/);
  for (const ref of ["#page=84", "#page=94", "#page=47", "#page=3", "Декальцинация"]) assert.ok(s.includes(ref));
});
