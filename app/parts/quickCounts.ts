import { matchesPart } from "./part-search.mjs";
import type { PartRow } from "./PartsClient";

const shortcuts = [
  ["Прокладки группы", "прокладка группы"],
  ["Рожки и детали холдера", "рожок"],
  ["Помпы", "помпа"],
  ["Клапаны", "клапан"],
  ["Ремкомплекты", "ремкомплект"],
];

export function quickCounts(parts: PartRow[]) {
  return shortcuts.map(([label, term]) => ({
    label, term, count: parts.filter(part => matchesPart(part, term)).length,
  })).filter(item => item.count);
}
