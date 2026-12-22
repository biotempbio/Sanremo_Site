import test from "node:test";
import assert from "node:assert/strict";
import { verifiedPartName } from "../lib/verified-part-names.mjs";
import { matchesPart, exactPartCode } from "../app/parts/part-search.mjs";

test("Keep conflicting panel and valve references out of search, retain current codes", () => {
  for (const [code, article, name, wrong] of [
    ["169700","10122522","Панель 3-кнопочная с дисплеем, арт.10112522","10112522"],
    ["197467","10302184B","Клапан электромагнитный, 3-х ходовой, Sanremo , арт.10216476","10216476"],
    ["202157","KR11A3000000","Гайка паровой трубки для D8, Sanremo, арт. KR11A3600000","KR11A3600000"],
  ]) {
    const part = Object.freeze({code, article, name, models: []});
    assert.ok(matchesPart(part, wrong));
    const updated = {...part, name:verifiedPartName(part)};
    assert.ok(!matchesPart(updated, wrong));
    assert.ok(exactPartCode(updated, article));
    assert.equal(verifiedPartName({...part, article:wrong}), name);
    assert.equal(verifiedPartName({...part, name:"Новая версия"}), "Новая версия");
  }
  assert.ok(exactPartCode({code:"169861",article:"10302184B / 10216476"}, "10216476"));
});
