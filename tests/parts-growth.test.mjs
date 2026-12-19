import test from "node:test";
import assert from "node:assert/strict";
import { matchesPart, detailForRequest } from "../app/parts/part-search.mjs";

const part = { name: "Портафильтр SF CW D8", article: "10054192", code: "123", models: ["D8"], node: "Запчасти" };
test("Parts search connects buyer vocabulary to catalog terminology", () => {
  for (const q of ["рожок", "Холдер", "держатель фильтра", "10054192", "рожок D8"]) assert.ok(matchesPart(part, q));
  assert.equal(matchesPart(part, "рожок F18"), false);
  assert.ok(matchesPart({...part, name:"Прокладка группы 87SH"}, "прокладки группы"));
  assert.ok(matchesPart({...part, name:"Комплект запасных частей для замены парового крана"}, "ремкомплект"));
});
test("A request carries the selected article or the symptom and current search context", () => {
  assert.equal(detailForRequest(part, "холдер", "Запчасти", ""), "10054192 — Портафильтр SF CW D8");
  const detail = detailForRequest(undefined, " 10054192 ", "Запчасти", "Течёт у рожка");
  assert.match(detail, /Течёт у рожка.*\n10054192\nУзел: Запчасти/);
  assert.equal(detailForRequest(undefined, "", "", ""), "");
});
