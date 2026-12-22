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
    searchText.set(part, normalized([part.name, part.article, part.code, part.node, ...part.models].filter(Boolean).join(" ").replace(/é/gi, "e")));
  }
  return searchText.get(part);
}

// Labels copied from invoices and diagrams are not part of the manufacturer's code.
// Compare individual identifiers. Do not join alternatives or discard suffixes.
function compact(value) {
  return normalized(value).replace(/[\s.‐‑–—−-]/g, "");
}

const identifiers = new WeakMap();
export function exactPartCode(part, query) {
  const clean = query.trim().replace(/^(?:(?:sanremo\b|арт(?:икул)?\.?|код(?:\s+позиции)?|sku\b|(?:art|cod(?:ice)?|part\s+no|p\/n)\b\.?|№|#)\s*[:№#-]?\s*)+/iu, "");
  const key = compact(clean);
  if (!key) return false;
  if (!identifiers.has(part)) {
    identifiers.set(part, [part.code, ...(part.article ?? "").split(/[,;/]/)].map(compact));
  }
  return identifiers.get(part).includes(key);
}

// Model spelling affects search only. Never transliterate manufacturer's codes.
const modelWords = new Map(Object.entries({
  "д8":"d8", "про":"pro", "ф18":"f18", "мб":"mb", "сб":"sb",
  "зое":"zoe", "зои":"zoe", "зоэ":"zoe", "компакт":"compact", "компетишн":"competition",
  "сед":"sed", "сап":"sap", "кафе":"cafe", "рейсер":"racer", "ю":"you",
  "опера":"opera", "милано":"milano", "лх":"lx", "капри":"capri", "верона":"verona",
}));
function modelQuery(query) {
  const clean = query.trim().toLowerCase().replace(/^(?:сан[ -]?ремо|san[ -]?remo)\s+/u, "");
  return clean.split(/\s+/).map(word => modelWords.get(word) ?? word).join(" ");
}

export function matchesPart(part, query) {
  if (exactPartCode(part, query)) return true;
  const words = modelQuery(query);
  if (["milano", "milano lx", "d8 pro", "zoe compact", "zoe competition", "zoe sed", "zoe sap", "f18 mb", "f18 sb"].includes(words)) {
    return part.models.some(name => name.toLowerCase() === words);
  }
  const phrase = normalized(words.replace(/é/gi, "e"));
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

// An exact identifier outside the model filter is a lead for verification only.
// Do not guess when an alternate article belongs to more than one part.
export function unverifiedPart(parts, query, node) {
  if (!query.trim()) return;
  const matches = parts.filter(part => exactPartCode(part, query));
  if (matches.length !== 1) return;
  const part = matches[0];
  if (!part.models.length && !part.modelSlugs.length && (!node || part.node === node)) return part;
}
