import { normalizeCatalogSearch as normalized } from "../../lib/search-normalization.mjs";

const aliases = {
  помпа: ["насос"], насос: ["помпа"],
  тэн: ["нагреватель", "нагревательный элемент"],
  нагреватель: ["тэн", "нагревательный элемент"],
  нагревательный: ["тэн"],
  клапан: ["электроклапан", "электромагнитный клапан"],
  электроклапан: ["клапан", "электромагнитный клапан"],
  манометр: ["датчик давления"],
};
for (const group of [
  ["рожок", "рожки", "холдер", "портафильтр", "держатель фильтра", "фильтродержатель"],
  ["прокладки", "прокладка", "прокладку", "уплотнение", "уплотнитель", "уплотнительное"],
  ["ремкомплект", "комплект запасных частей", "ремонтный комплект"],
]) {
  for (const word of group) aliases[word] = group;
}
const keys = new Map(Object.entries(aliases).map(([key, terms]) => [normalized(key), terms.map(normalized)]));

// Rows are immutable catalogue records. Release the index with the page.
const searchText = new WeakMap();
function searchable(part) {
  if (!searchText.has(part)) {
    searchText.set(part, normalized([part.name, part.article, part.code, part.node, ...part.models].filter(Boolean).join(" ")));
  }
  return searchText.get(part);
}

export function matchesPart(part, query) {
  const phrase = normalized(query);
  // A spaced or hyphenated number from a diagram may be printed without separators.
  const article = phrase.replace(/[\s.‐‑–-]/g, "");
  if (/\d/.test(article) && article.length >= 4 && [part.article, part.code].some(value =>
    normalized(value).split(/[,;/]/).some(id => id.replace(/[\s.‐‑–-]/g, "") === article)
  )) return true;
  const source = searchable(part);
  if (source.includes(phrase)) return true;
  if (keys.get(phrase)?.some(term => source.includes(term))) return true;
  return phrase.split(/\s+/).every(word => [word, ...(keys.get(word) ?? [])].some(term => source.includes(term)));
}

export function detailForRequest(part, query, node, symptom) {
  const id = part && (part.article || part.code);
  if (id) return part.name.includes(id) ? part.name : `${id} — ${part.name}`;
  return [
    symptom && `Симптом: ${symptom}. Нужна помощь в подборе детали.`,
    query.trim(),
    node && `Узел: ${node}`,
  ].filter(Boolean).join("\n");
}
