import { verifiedPartName } from "./verified-part-names.mjs";
import { optimizedImage } from "./responsive-images";
import raw from "@/data/catalog.json";
import reviewedProductMedia from "@/data/verified-product-media.json";
import apiSnapshot from "@/data/bio-catalog.snapshot.json";
import { applyVerifiedProductFacts } from "./verified-product-facts.mjs";

/* ── Модель данных (ТЗ §6). Единый источник для всех страниц. ─────────────── */

export type Availability = "in_stock" | "limited" | "reserved" | "on_order";
export type DescriptionBlock = { type: "heading" | "paragraph"; text: string } | { type: "list"; items: string[] };

export interface Sku {
  code: string;
  vendorCode: string | null;
  family: string;
  model: string;
  modelName: string;
  version: string | null;
  edition: string | null;
  title: string;
  groups: number | null;
  groupHeight: string | null;
  color: string | null;
  colorHex: string | null;
  options: string[];
  rrp: number;
  rrpIsRecommended: boolean;
  availability: Availability;
  free: number;
  markdown: boolean;
  power: number | null;
  voltage: string | null;
  boilerTotal: string | null;
  seat: string | null;
  lighting: string | null;
  economizer: string | null;
  control: string | null;
  sizeNet: { w: number; h: number; d: number } | null;
  weightNet: number | null;
  image: string | null;
  imageLocal?: string | null;
  imageWidth?: number | null;
  imageHeight?: number | null;
  imagePeerCode?: string | null;
  imagePeerGroups?: number | null;
  description: string;
  descriptionBlocks?: DescriptionBlock[];
  docs: { name: string; ref: string; type: string }[];
  spareParts: string[];
  secondaryProps?: { name: string; value: string }[];
  warranty?: string | null;
}

export interface Model {
  slug: string;
  name: string;
  family: string;
  version: string | null;
  skus: string[];
  groupsAvailable: number[];
  colorsAvailable: { name: string; hex: string }[];
  editions: { name: string; count: number }[];
  optionsAvailable: string[];
  docs: { name: string; ref: string; type: string }[];
  priceFrom: number | null;
  priceTo: number | null;
  inStockCount: number;
  skuCount: number;
  description: string;
  heroSku: string | null;
}

export interface Family {
  slug: string;
  name: string;
  order: number;
  tagline: string;
  territory: string;
  architecture: string;
  scenarios: string[];
  rivals: string[];
  photo: string;
}

export interface Part {
  code: string;
  article: string | null;
  name: string;
  model?: string | null;
  node: string;
  category: string;
  rrp: number;
  stock: number;
  availability: Availability;
  image: string | null;
  fits: string[];
  fitsCount: number;
  tier?: number;
}

export interface Analog {
  sanremo: string;
  groups: number | null;
  priceSanremo: number | null;
  brand: string;
  model: string;
  matchType: string;
  segment: string;
  boiler: string;
  priceRival: number | null;
  note: string | null;
}

export interface DealerContact {
  name?: string;
  phone?: string;
  email?: string;
}

export interface Dealer {
  contacts?: DealerContact[];
  name: string;
  contactName?: string;
  phone?: string;
  email?: string;
  city: string | null;
  address: string | null;
  site: string | null;
  note: string | null;
  /** true — адрес и сайт подтверждены справочником BIO */
  verified: boolean;
  raw: string;
}

interface Catalog {
  generatedFrom: string;
  families: Family[];
  models: Model[];
  skus: Sku[];
  grinders: { code: string; name: string; rrp: number; availability: Availability; image: string | null; markdown: boolean; description: string; descriptionBlocks?: DescriptionBlock[]; secondaryProps?: { name: string; value: string }[] }[];
  parts: Part[];
  dealers: Dealer[];
  chains: string[];
  analogs: Analog[];
}

const catalog = raw as unknown as Catalog;
type ApiProduct = {
  priceDataAsOf?: string | null; stockDataAsOf?: string | null;
  code: string; name: string; kind: "machine" | "grinder" | "part"; tier: number;
  modelSlug: string | null; vendorCode: string | null; category: string; categoryGroup: string;
  model?: string | null;
  price: number | null; inStock: number; image: string | null;
  imageLocal?: string | null; imageWidth?: number; imageHeight?: number;
  imagePeerCode?: string; imagePeerGroups?: number;
  sizeNet: Sku["sizeNet"]; weightNet: number | null; warranty: string | null;
  secondaryProps: { name: string; value: string }[];
  description?: string;
  descriptionBlocks?: DescriptionBlock[];
};
const api = apiSnapshot as { dataAsOf: string | null; priceDataAsOf?: string | null; stockDataAsOf?: string | null; received: number; products: ApiProduct[] };
const apiReady = Boolean(api.dataAsOf && api.products.length);
export const bioCatalogActive = apiReady;
const statusFromStock = (stock: number): Availability => stock >= 3 ? "in_stock" : stock > 0 ? "limited" : "on_order";
const apiProducts = apiReady ? api.products : [];
const familyOfModel = (slug: string) => catalog.models.find((item) => item.slug === slug)?.family ?? "";
const groupCount = (name: string) => Number(name.match(/\b([1-3])\s*(?:гр\.?|gr\b)/i)?.[1] ?? 0) || null;
const colorOf = (name: string) => {
  const lower = name.toLocaleLowerCase("ru-RU");
  if (/черн|чёрн|black/.test(lower)) return { name: "Чёрная", hex: "#111111" };
  if (/бел|white/.test(lower)) return { name: "Белая", hex: "#f4f2eb" };
  return { name: null, hex: null };
};
const editionOf = (name: string) => {
  const match = name.match(/custom renegade|naked|racing|freedom|dolomiti/i);
  if (!match) return null;
  return match[0].toLocaleLowerCase("en-US") === "custom renegade"
    ? "Custom Renegade"
    : match[0].charAt(0).toLocaleUpperCase("en-US") + match[0].slice(1).toLocaleLowerCase("en-US");
};
function mergeSku(base: Sku | undefined, item: ApiProduct): Sku {
  const slug = item.modelSlug ?? base?.model ?? "";
  const model = catalog.models.find((entry) => entry.slug === slug);
  const color = colorOf(item.name);
  return {
    code: item.code, vendorCode: item.vendorCode ?? base?.vendorCode ?? null,
    family: model?.family ?? base?.family ?? familyOfModel(slug), model: slug,
    modelName: model?.name ?? base?.modelName ?? slug, version: model?.version ?? base?.version ?? null,
    edition: base?.edition ?? editionOf(item.name), title: base?.title ?? item.name,
    groups: groupCount(item.name) ?? base?.groups ?? null, groupHeight: base?.groupHeight ?? null,
    color: base?.color ?? color.name, colorHex: base?.colorHex ?? color.hex,
    options: base?.options ?? [], rrp: item.price ?? 0, rrpIsRecommended: item.price !== null,
    availability: statusFromStock(item.inStock), free: item.inStock, markdown: false,
    power: base?.power ?? null, voltage: base?.voltage ?? null,
    boilerTotal: base?.boilerTotal ?? null, seat: base?.seat ?? null,
    lighting: base?.lighting ?? null, economizer: base?.economizer ?? null, control: base?.control ?? null,
    sizeNet: item.sizeNet ?? base?.sizeNet ?? null, weightNet: item.weightNet ?? base?.weightNet ?? null,
    image: item.image ?? base?.image ?? null,
    imageLocal: item.imageLocal ?? null, imageWidth: item.imageWidth ?? null,
    imageHeight: item.imageHeight ?? null, imagePeerCode: item.imagePeerCode ?? null,
    imagePeerGroups: item.imagePeerGroups ?? null,
    description: item.description || base?.description || "",
    descriptionBlocks: item.descriptionBlocks,
    docs: base?.docs ?? [], spareParts: base?.spareParts ?? [],
    secondaryProps: item.secondaryProps, warranty: item.warranty,
  };
}

/* ── Актуальность коммерческих данных ─────────────────────────────────────
   Дата берётся из выгрузки BIO. В продакшене её проставляет импорт (ТЗ §18). */
export const PRICE_DATE_ISO = apiReady ? (api.priceDataAsOf ?? api.dataAsOf)!.slice(0, 10) : "2026-08-25";
export const PRICE_DATE = new Intl.DateTimeFormat("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Moscow" }).format(new Date(apiReady ? (api.priceDataAsOf ?? api.dataAsOf)! : `${PRICE_DATE_ISO}T00:00:00Z`));
const priceValidUntil = new Date(`${PRICE_DATE_ISO}T00:00:00Z`);
priceValidUntil.setUTCDate(priceValidUntil.getUTCDate() + 30);
export const PRICE_VALID_UNTIL = priceValidUntil.toISOString().slice(0, 10);
export const STOCK_DATE_ISO = apiReady ? (api.stockDataAsOf ?? api.dataAsOf)!.slice(0, 10) : "2026-08-25";
export const DATA_OWNER = "Компания BIO — официальный дистрибьютор Sanremo в России";

export const families = [...catalog.families].sort((a, b) => a.order - b.order);
export const skus: Sku[] = (apiReady
  ? apiProducts.filter((item) => item.kind === "machine").map((item) => mergeSku(catalog.skus.find((base) => base.code === item.code), item))
  : catalog.skus).map(applyVerifiedProductFacts);
export const grinders = apiReady
  ? apiProducts.filter((item) => item.kind === "grinder").map((item) => {
      const base = catalog.grinders.find((entry) => entry.code === item.code);
      return { code: item.code, name: item.name, rrp: item.price ?? 0,
        availability: statusFromStock(item.inStock), image: item.image ?? base?.image ?? null,
        markdown: false, description: item.description || base?.description || "", descriptionBlocks: item.descriptionBlocks, inStock: item.inStock,
        secondaryProps: item.secondaryProps, sizeNet: item.sizeNet, weightNet: item.weightNet, warranty: item.warranty };
    })
  : catalog.grinders;
export const parts: Part[] = (apiReady
  ? apiProducts.filter((item) => item.kind === "part").map((item) => {
      const base = catalog.parts.find((entry) => entry.code === item.code);
      return { code: item.code, article: item.vendorCode ?? base?.article ?? null,
        name: item.name, model: item.model ?? base?.model ?? null, node: base?.node ?? (item.categoryGroup || item.category),
        category: item.category, rrp: item.price ?? 0, stock: item.inStock,
        availability: statusFromStock(item.inStock), image: item.image ?? base?.image ?? null,
        fits: base?.fits ?? [], fitsCount: base?.fitsCount ?? 0, tier: item.tier };
    })
  : catalog.parts.filter((p) => p.stock > 0 && p.availability !== "on_order"))
  .map((p) => ({ ...p, name: verifiedPartName(p), node: /^Ст[её]кла и стеклопакеты$/i.test(p.node) ? "Запчасти и комплектующие" : p.node }))
  .sort((a, b) => (a.tier ?? 3) - (b.tier ?? 3) || Number(b.rrp > 0 && !!b.image) - Number(a.rrp > 0 && !!a.image) || b.stock - a.stock);
export const models: Model[] = apiReady ? catalog.models.map((model) => {
  const entries = skus.filter((sku) => sku.model === model.slug);
  const prices = entries.map((sku) => sku.rrp).filter((value) => value > 0);
  const groupsAvailable = [...new Set(entries.map((sku) => sku.groups).filter((value): value is number => value !== null))].sort();
  return { ...model, skus: entries.map((sku) => sku.code), skuCount: entries.length,
    groupsAvailable, priceFrom: prices.length ? Math.min(...prices) : null,
    priceTo: prices.length ? Math.max(...prices) : null,
    inStockCount: entries.reduce((sum, sku) => sum + sku.free, 0),
    heroSku: entries.some((sku) => sku.code === model.heroSku) ? model.heroSku : entries[0]?.code ?? null };
}) : catalog.models;
export const dealers = catalog.dealers;
export const chains = catalog.chains;
export const analogs = catalog.analogs;

/** Согласованная последовательность продуктовых линеек в российском каталоге. */
export const CATALOG_LINEUP = [
  { slug: "zoe-competition", label: "Zoe Competition", image: "/photo/official/zoe-competition.jpg" },
  { slug: "d8", label: "D8 / D8 PRO", image: "/photo/official/d8-pro.jpg" },
  { slug: "f18-sb", label: "F18 Single Boiler", image: "/photo/official/f18-single-boiler.jpg" },
  { slug: "f18-mb", label: "F18", image: "/photo/official/f18.jpg" },
  { slug: "cafe-racer", label: "Café Racer", image: "/photo/official/cafe-racer.jpg" },
  { slug: "opera", label: "Opera", image: "/photo/official/opera.jpg" },
  { slug: "you", label: "YOU", image: "/photo/official/you.png" },
] as const;
export const catalogModels = CATALOG_LINEUP
  .map((line) => models.find((model) => model.slug === line.slug))
  .filter((model): model is Model => Boolean(model));

const OFFICIAL_MODEL_IMAGES: Record<string, string> = {
  "zoe-competition": "/photo/official/zoe-competition.jpg",
  "zoe-compact": "/photo/official/zoe-competition.jpg",
  "zoe-sed": "/photo/official/zoe-competition.jpg",
  "zoe-sap": "/photo/official/zoe-competition.jpg",
  "f18-sb": "/photo/official/f18-single-boiler.jpg",
  "f18-mb": "/photo/official/f18.jpg",
  "cafe-racer": "/photo/official/cafe-racer.jpg",
  opera: "/photo/official/opera.jpg",
  you: "/photo/official/you.png",
  d8: "/photo/model-d8.webp",
  "d8-pro": "/photo/official/d8-pro.jpg",
};
export const officialImageForModel = (slug: string) => OFFICIAL_MODEL_IMAGES[slug] ? optimizedImage(OFFICIAL_MODEL_IMAGES[slug]) : null;
/** Use the largest measured full-card image; never stretch an export thumbnail as hero. */
export const skuHeroMedia = (sku: Pick<Sku, "code" | "model" | "imageLocal" | "imageWidth" | "imageHeight" | "imagePeerCode" | "imagePeerGroups" | "groups" | "color" | "edition">) => {
  const reviewed = (reviewedProductMedia as Record<string, {model:string;groups:number|null;color:string;edition:string|null;image:string;width:number;height:number}>)[sku.code];
  if (reviewed?.model === sku.model && reviewed.groups === sku.groups && reviewed.color === sku.color && reviewed.edition === sku.edition) return { image: reviewed.image, exact: true, width: reviewed.width, height: reviewed.height, caption: null, source: "reviewed-original" as const };
  if (sku.imageLocal) return {
    image: sku.imageLocal, exact: !sku.imagePeerCode,
    width: sku.imageWidth ?? 900, height: sku.imageHeight ?? 900,
    caption: sku.imagePeerCode ? `Фото ${sku.imagePeerGroups}-группового исполнения` : null,
    source: sku.imagePeerCode ? "same-color-peer" as const : "bio-full-card" as const,
  };
  // Проверенное фото производителя: базовая чёрная D8 с двумя группами.
  if (sku.model === "d8" && sku.code === "194570") {
    return { image: "/photo/model-d8.webp", exact: false, width: 1440, height: 864, caption: "Фото производителя", source: "official-colour" as const };
  }
  return { image: null, exact: false, width: 1536, height: 864, caption: "Фото этого исполнения скоро добавим", source: "unavailable" as const };
};
export const officialImageForFamily = (slug: string) => {
  if (slug === "d8") return optimizedImage("/photo/model-d8-lineup.webp");
  const preferred: Record<string, string> = {
    zoe: "zoe-competition", f18: "f18-mb", "cafe-racer": "cafe-racer",
    opera: "opera", you: "you", d8: "d8",
  };
  return officialImageForModel(preferred[slug] ?? "");
};

/** Продаваемые сейчас позиции: без уценённых/б-у единиц. */
export const liveSkus = skus.filter((s) => !s.markdown && !/^[УВ]/i.test(s.code.trim()));

export const familyBySlug = (slug: string) => families.find((f) => f.slug === slug);
export const modelBySlug = (slug: string) => models.find((m) => m.slug === slug);
/** A family can contain different boiler systems; model pages must not reuse its generic label. */
export const architectureForModel = (model: Pick<Model, "slug" | "family">) => {
  if (model.family === "d8") return "Один бойлер, гибридные группы, PID";
  if (model.slug === "f18-sb") return "Один бойлер";
  if (model.slug === "f18-mb") return "Мультибойлер";
  return familyBySlug(model.family)?.architecture ?? "—";
};
export const modelsOfFamily = (slug: string) => models.filter((m) => m.family === slug);
export const skusOfModel = (slug: string) => liveSkus.filter((s) => s.model === slug);
/** Физические свободные единицы — единственный источник числа наличия в витрине. */
export const stockUnitsOfModel = (slug: string) =>
  skusOfModel(slug).reduce((total, sku) => total + Math.max(0, sku.free), 0);
export const skuByCode = (code: string) => skus.find((s) => s.code === code);
export const partsForSku = (code: string) => parts.filter((p) => p.fits.includes(code));
/** Названия в мастер-каталоге рынка отличаются от карточек BIO — сопоставляем явно. */
const ANALOG_ALIASES: Record<string, string[]> = {
  "zoe competition": ["zoe competition", "zoe"],
  "zoe sed": ["zoe"],
  "zoe sap": ["zoe"],
  "zoe compact": ["zoe"],
  d8: ["d8", "d8 one"],
  "d8 pro": ["d8 pro"],
  "f18 mb": ["f18"],
  f18: ["f18"],
  "f18 sb": ["f18 sb"],
  "café racer": ["café racer"],
  opera: ["opera 2.0", "opera"],
};

export const analogsFor = (name: string) => {
  const key = name.toLowerCase();
  const targets = ANALOG_ALIASES[key] ?? [key];
  return analogs.filter((a) => targets.includes(a.sanremo.toLowerCase()));
};

export function familyPriceFrom(slug: string): number | null {
  const p = modelsOfFamily(slug).map((m) => m.priceFrom).filter((x): x is number => !!x);
  return p.length ? Math.min(...p) : null;
}

export function familyStockCount(slug: string): number {
  return modelsOfFamily(slug).reduce((total, model) => total + stockUnitsOfModel(model.slug), 0);
}

/* ── Форматирование ───────────────────────────────────────────────────────── */
const nf = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
export const money = (v: number | null | undefined) =>
  v === null || v === undefined ? "—" : `${nf.format(Math.round(v)).replace(/[\u00a0\u202f ]/g, "\u202f")}\u00a0₽`;
export const kw = (v: number) => String(v).replace(".", ",");
export const moneyPrecise = (v: number) =>
  `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(v).replace(/[\u00a0\u202f ]/g, "\u202f")}\u00a0₽`;

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  in_stock: "На складе в Москве",
  limited: "В наличии",
  reserved: "Зарезервировано",
  on_order: "Под заказ · 6–8 недель",
};

/* ── Редакционная матрица нагрузки (ТЗ §9: ориентир, не паспортные данные) ── */
export interface VolumeBand { id: string; label: string; models: string[] }

export const VOLUME_BANDS: VolumeBand[] = [
  { id: "u100", label: "до 100 чашек в день", models: ["zoe-sap", "zoe-sed", "zoe-compact", "you"] },
  { id: "100-200", label: "100–200 чашек в день", models: ["zoe-sed", "zoe-competition", "zoe-compact", "d8", "you"] },
  { id: "200-300", label: "200–300 чашек в день", models: ["zoe-competition", "d8", "d8-pro", "f18-sb"] },
  { id: "300-500", label: "300–500 чашек в день", models: ["d8-pro", "f18-sb", "f18-mb", "cafe-racer"] },
  { id: "500+", label: "500+ чашек в день", models: ["f18-sb", "f18-mb", "cafe-racer", "opera", "d8-pro"] },
];

export interface Scenario {
  id: string; title: string; question: string;
  main: string; alt: string | null; upgrade: string | null; logic: string;
  photo: string;
}

/** Сценарные рекомендации — таблица ТЗ §9.2. Ориентир BIO, не паспортные данные. */
export const SCENARIOS: Scenario[] = [
  { id: "first-cafe", title: "Первая кофейня", question: "Ограниченный CAPEX, нужен предсказуемый старт",
    main: "zoe-competition", alt: null, upgrade: "f18-sb",
    logic: "Zoe Competition — рациональная база для старта. F18 Single Boiler даёт запас на рост потока.",
    photo: "/photo/official/zoe-competition.jpg" },
  { id: "bakery", title: "Пекарня и ресторан", question: "Меню без сложного обучения персонала",
    main: "zoe-competition", alt: null, upgrade: "f18-sb",
    logic: "Простота обучения и предсказуемая volumetric-работа важнее расширенного контроля рецепта.",
    photo: "/photo/official/zoe-competition.jpg" },
  { id: "specialty", title: "Независимая specialty", question: "Контроль рецепта и несколько сортов",
    main: "f18-mb", alt: "f18-sb", upgrade: "cafe-racer",
    logic: "F18 обеспечивает независимость систем, Café Racer добавляет расширенный контроль.",
    photo: "/photo/official/f18.jpg" },
  { id: "flow", title: "Высокий поток и молочное меню", question: "Пики, две-три смены бариста",
    main: "f18-sb", alt: "zoe-competition", upgrade: "f18-mb",
    logic: "SB — рациональный поток. Мультибойлер и Café Racer — поток плюс контроль температуры.",
    photo: "/photo/official/f18-single-boiler.jpg" },
  { id: "flagship", title: "Флагманская дизайн-кофейня", question: "Машина формирует образ точки",
    main: "cafe-racer", alt: "f18-mb", upgrade: "opera",
    logic: "Café Racer — первый образ бренда и одновременно рабочий инструмент. Opera — шаг к R&D.",
    photo: "/photo/official/cafe-racer.jpg" },
  { id: "compact", title: "Компактный specialty и bar", question: "Дефицит места, но нужен профессиональный контроль",
    main: "you", alt: null, upgrade: "f18-sb",
    logic: "YOU — компактная high-end машина с профилированием фаз экстракции для specialty-кофейни, лаборатории или продвинутой домашней кофейной зоны.",
    photo: "/photo/official/you.png" },
  { id: "roaster", title: "Обжарщик и лаборатория", question: "Профилирование и повторяемость",
    main: "opera", alt: "cafe-racer", upgrade: null,
    logic: "Флагман R&D: инструмент профилирования и дифференциации меню.",
    photo: "/photo/official/opera.jpg" },
];

export const modelPath = (m: Pick<Model, "slug" | "family">) => `/products/${m.family}/${m.slug}/`;

/** Города дилерской сети с числом партнёров. */
export function dealerCities(): { city: string; count: number }[] {
  const map = new Map<string, number>();
  for (const d of dealers) {
    const c = d.city ?? "Уточняется";
    map.set(c, (map.get(c) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([city, count]) => ({ city, count }))
    .sort((a, b) => b.count - a.count || a.city.localeCompare(b.city, "ru"));
}

/** Узлы каталога запчастей с числом позиций. */
export function partNodes(): { node: string; count: number }[] {
  const map = new Map<string, number>();
  for (const p of parts) map.set(p.node, (map.get(p.node) ?? 0) + 1);
  return [...map.entries()]
    .map(([node, count]) => ({ node, count }))
    .sort((a, b) => b.count - a.count);
}

// A partial sync can retain the previous observation for individual codes.
export function skuDates(code: string) {
  const row = apiProducts.find(item => item.code === code);
  if (!row) return null;
  return {
    price: (row.priceDataAsOf ?? PRICE_DATE_ISO).slice(0, 10),
    stock: (row.stockDataAsOf ?? STOCK_DATE_ISO).slice(0, 10),
  };
}
