import {executionModelName,isD8One,D8_ONE_INTRO} from "./product-execution.mjs";
import {
  architectureForModel, familyBySlug, modelBySlug, money,
  officialImageForFamily, officialImageForModel, skuHeroMedia, skusOfModel,
  type Family, type Model, type Sku,
} from "./catalog";
import { absoluteUrl } from "./seo";
import { isStainlessZoe } from "./verified-product-facts.mjs";
import { verifiedCoreDimensions } from "./comparison-specifications";

const familyCopy: Record<string, { intro: string; selection: string }> = {
  zoe: {
    intro: "Какую Sanremo Zoe на две группы выбрать для небольшой кофейни? При ширине стойки 1200 мм и запасе 100 мм рядом с Zoe Compact останется 570 мм под кофемолку, а с Zoe Competition Tall — 380 мм. У Competition есть электронное дозирование и таймер пролива.",
    selection: "Для небольшой стойки начните со сравнения габаритов Zoe Compact и других версий Zoe. Затем выберите управление проливом, высоту групп и подключение по характеристикам конкретного исполнения.",
  },
  d8: {
    intro: "Sanremo D8 и D8 PRO — платформа для растущей кофейни и сети. D8 PRO позволяет независимо настраивать температуру групп для разных рецептов; число групп, оснащение и подключение выбирают под рабочую зону.",
    selection: "Сравните D8 и D8 PRO по управлению температурой, числу групп и оснащению. AutoSteam, Cold Touch и подсветку проверяйте в выбранном исполнении: набор опций различается.",
  },
  f18: {
    intro: "Sanremo F18 — профессиональная кофемашина для интенсивной смены и молочного меню. F18 SB оснащена одним бойлером, а в F18 MB кофейный и паровой контуры разделены. Обе версии выпускаются на две и три группы.",
    selection: "Начните с архитектуры: F18 Single Boiler и F18 MB — разные модели. Затем сопоставьте число групп, мощность и напряжение конкретных исполнений с условиями вашей кофейни.",
  },
  "cafe-racer": {
    intro: "Sanremo Café Racer — мультибойлерная кофемашина с PID для открытого specialty-бара. Если бариста готовит эспрессо и взбивает молоко одновременно, воду для кофе и пар нагревают отдельные бойлеры. Корпус на две группы занимает 877 мм по ширине и 702 мм по глубине.",
    selection: "Сравните двух- и трёхгрупповые Café Racer по габаритам и подключению. Затем выберите оформление корпуса: Naked, Racing и другие исполнения представлены отдельными артикулами с собственной ценой и наличием.",
  },
  you: {
    intro: "Sanremo YOU — одногруппная мультибойлерная кофемашина шириной 328 мм. Бариста может менять профиль пролива, сохранить удачный рецепт и повторить его на следующей чашке.",
    selection: "YOU выбирают для компактной рабочей зоны и настройки рецептов. Для одновременной работы нескольких бариста сравните её с многогрупповыми линейками Sanremo; габариты и подключение проверьте в карточке YOU.",
  },
  opera: {
    intro: "Sanremo Opera — мультибойлерная кофемашина с помпой в группе и профилированием для обжарщиков, лабораторий и флагманских кофеен. Она позволяет работать с разными сортами и повторять выбранные рецепты экстракции.",
    selection: "При выборе Opera сопоставьте число групп и возможности профилирования с вашей работой с зерном. Для установки проверьте габариты, мощность и напряжение выбранного артикула.",
  },
};

const modelCopy: Record<string, string> = {
  "zoe-competition": "Две группы, электронное дозирование и таймер пролива для постоянного меню. У Competition Tall ширина 720 мм и глубина 524 мм. Выберите конкретный артикул по высоте группы, объёму бойлера и подключению.",
  "zoe-compact": "Компактная версия Zoe для небольшой кофейной стойки. Сравните размеры и подключение с другими версиями линейки.",
  "zoe-sed": "Автоматическая версия Zoe с электронной системой дозирования для приготовления эспрессо в кафе, ресторане или баре.",
  "zoe-sap": "Полуавтоматическая версия Zoe для кафе, ресторанов и баров с ручным управлением продолжительностью пролива.",
  d8: "Профессиональная рожковая кофемашина с одним бойлером и общей PID-настройкой температуры групп. D8 ONE, 2GR и 3GR — выбор по рабочей зоне и числу бариста.",
  "d8-pro": "Кофемашина с одним бойлером, гибридными группами, отдельной настройкой температуры и LCD-дисплеями каждой группы. D8 PRO 2GR и 3GR для работы с разными рецептами.",
  "f18-sb": "F18 Single Boiler — профессиональная кофемашина с одним бойлером для кофейни, ресторана или бара.",
  "f18-mb": "Мультибойлерная F18 для интенсивной смены и молочного меню с независимым контролем кофе и пара.",
  "cafe-racer": "Мультибойлерная кофемашина с PID, двумя или тремя группами и разными вариантами оформления корпуса для specialty-кофейни.",
  you: "Компактная мультибойлерная кофемашина с профилированием экстракции для specialty-кофейни, лаборатории и дома.",
  opera: "Мультибойлерная кофемашина с помпой в группе и профилированием для работы обжарщика и бариста с разными рецептами.",
};

export function familySearchCopy(family: Family) {
  return familyCopy[family.slug] ?? { intro: `Sanremo ${family.name}: ${family.territory}`, selection: "Сравните характеристики и оснащение доступных исполнений." };
}

export function modelSearchDescription(model: Model) {
  return modelCopy[model.slug] ?? `${architectureForModel(model)}. ${familyBySlug(model.family)?.territory ?? "Профессиональная кофемашина Sanremo."}`;
}

export function modelSearchImage(model: Model) {
  const entries = skusOfModel(model.slug);
  const pictured = entries.filter((sku) => skuHeroMedia(sku).exact && skuHeroMedia(sku).image);
  const stocked = pictured.filter((sku) => sku.free > 0);
  const candidates = stocked.length ? stocked : pictured;
  const hero = candidates.find((sku) => sku.code === model.heroSku) ?? candidates[0];
  if (hero) return skuHeroMedia(hero).image;
  // The Competition illustration must not stand in for Compact, SED or SAP.
  return ["zoe-compact", "zoe-sed", "zoe-sap"].includes(model.slug) ? null : officialImageForModel(model.slug);
}

/** The picker understands these query parameters; a #sku fragment does not select an execution. */
export function skuProductPath(sku: Sku) {
  const query = new URLSearchParams({ sku: sku.code });
  if (sku.groups) query.set("groups", String(sku.groups));
  return `/products/${sku.family}/${sku.model}/?${query}`;
}

export function skuAvailability(sku: Pick<Sku, "availability" | "free">) {
  return sku.availability === "reserved" ? "https://schema.org/OutOfStock"
    : sku.free > 0 ? "https://schema.org/InStock" : "https://schema.org/PreOrder";
}

export function skuSearchDescription(sku: Sku) {
  const model = modelBySlug(sku.model);
  const dimensions = verifiedCoreDimensions(sku.model, sku.groups, sku.groupHeight);
  const facts = [sku.groups ? `Групп: ${sku.groups}` : null, dimensions ? `Ш × В × Г: ${dimensions.w} × ${dimensions.h} × ${dimensions.d} мм` : null, sku.color, sku.edition && sku.edition !== "Base" ? sku.edition : null, isStainlessZoe(sku) ? `бойлер ${sku.boilerTotal} л из нержавеющей стали AISI 316L` : null].filter(Boolean).join("; ");
  return `Sanremo ${executionModelName(sku.model,sku.modelName,sku.groups)}. ${facts ? `${facts}. ` : ""}${isD8One(sku.model,sku.groups) ? D8_ONE_INTRO : model ? modelSearchDescription(model) : "Профессиональная рожковая кофемашина."}`;
}

/** A family is a catalog of distinct products, not one Product with an aggregated price. */
export function machineOfferCatalog(name: string, entries: Sku[], family?: Family) {
  const image = family ? officialImageForFamily(family.slug) : officialImageForFamily("zoe");
  return {
    "@context": "https://schema.org", "@type": "OfferCatalog", name,
    description: family ? familySearchCopy(family).intro : "Актуальные кофемашины Sanremo: исполнения, цены и наличие в России.",
    ...(image ? { image: absoluteUrl(image) } : {}),
    itemListElement: entries.filter((sku) => sku.rrp > 0).map((sku) => {
      const media = skuHeroMedia(sku);
      return {
        "@type": "Offer", name: `Sanremo ${sku.modelName} — ${sku.title}`,
        description: skuSearchDescription(sku), url: absoluteUrl(skuProductPath(sku)),
        ...(media.image && media.exact ? { image: absoluteUrl(media.image) } : {}),
        sku: sku.vendorCode ?? sku.code, price: sku.rrp, priceCurrency: "RUB",
        availability: skuAvailability(sku),
      };
    }),
  };
}

export function familyPriceDescription(family: Family, entries: Sku[]) {
  const prices = entries.map((sku) => sku.rrp).filter((price) => price > 0);
  const stockTwoGroups = entries.filter(sku => sku.groups === 2 && sku.free > 0 && sku.rrp > 0 && (family.slug !== "zoe" || sku.model === "zoe-competition"));
  const coreFamily = ["zoe", "d8", "cafe-racer"].includes(family.slug);
  const price = coreFamily && stockTwoGroups.length
    ? `${family.slug === "zoe" ? "Competition, две группы" : "Две группы"} в наличии от ${money(Math.min(...stockTwoGroups.map(sku => sku.rrp)))}.`
    : prices.length ? `Цена от ${money(Math.min(...prices))}.` : "Цена по запросу.";
  const purpose: Record<string, string> = {
    zoe: "Competition, Compact, SED и SAP: высота групп и дозирование",
    d8: "(Санремо Д8) и D8 PRO: сравнение групп, температур и габаритов",
    f18: "для интенсивной смены: сравните Single Boiler и мультибойлерную F18 MB",
    "cafe-racer": "(Cafe Racer): мультибойлерная кофемашина с PID, две или три группы и выбор оформления",
    you: "с профилированием экстракции для кофейни, лаборатории и дома",
    opera: "с профилированием и помпой в группе для обжарщиков и флагманских кофеен",
  };
  return `Sanremo ${family.name} ${purpose[family.slug] ?? family.tagline}. ${price} Характеристики, наличие и дилеры в России.`;
}
