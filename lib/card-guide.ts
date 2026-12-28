import { VOLUME_BANDS, type Model, type Sku } from "./catalog";
import { verifiedCoreDimensions } from "./comparison-specifications";
import type { Question } from "./seo";

// Scope the handbook drawings to the product card. Never infer axes from an
// incomplete or unordered triple in the commercial feed.
export function cardDimensions(s: Sku) {
  const verified = verifiedCoreDimensions(s.model, s.groups, s.groupHeight);
  if (verified) return verified;
  const n = s.groups;
  // Café Racer and F18 manuals, p. 22. Single Boiler brochure, p. 4.
  if (s.model === "cafe-racer" && n === 3) return { w: 1057, h: 534, d: 702 };
  if (n === 2 || n === 3) {
    if (s.model === "f18-mb") return { w: n === 2 ? 902 : 1072, h: 526, d: 646.5 };
    if (s.model === "f18-sb") return { w: n === 2 ? 901 : 1071, h: 512, d: 646.5 };
  }
  // YOU English manual p. 61, Zoe Compact p. 10 and Zoe Tall p. 17.
  if (s.model === "you" && n === 1) return { w: 328, h: 393, d: 503 };
  if (s.model === "zoe-compact" && n === 2) return { w: 530, h: 543, d: 528 };
  if (["zoe-sap", "zoe-sed"].includes(s.model) && n === 2 && s.groupHeight === "Высокая")
    return { w: 720, h: 601.5, d: 528 };
  // Opera and Opera Tall, Russian manual p. 15 (A / C / B).
  if (s.model === "opera" && n === 2 && (s.groupHeight === "Высокая" || s.groupHeight === "Низкая"))
    return { w: 745, h: s.groupHeight === "Высокая" ? 523 : 440, d: 654 };
  if (s.model === "d8") return null; // The D8 drawing does not cover ONE.
  const size = s.sizeNet;
  return size?.w && size.h && size.d ? size : null;
}

const settings: Record<string, { venue: string; compare?: Question }> = {
  d8: {
    venue: "Кофейне с одним основным рецептом эспрессо. На D8 бариста задаёт общую температуру для групп и может готовить два заказа параллельно на версии 2GR.",
    compare: { question: "Когда выбрать D8 вместо D8 PRO?", answer: "Если для второго зерна достаточно изменить помол и дозу, подойдёт D8 с общей температурой групп. Для двух температур одновременно выбирайте D8 PRO." },
  },
  "d8-pro": { venue: "Кофейне, где на соседних группах одновременно готовят два сорта при разных температурах." },
  "cafe-racer": {
    venue: "Спешелти-кофейне с открытым баром и плотным утренним потоком. Пока один бариста готовит эспрессо, второй взбивает молоко. Для такой работы у Café Racer раздельные бойлеры кофе и пара.",
    compare: { question: "Café Racer или D8 PRO для молочного меню?", answer: "У Café Racer отдельные бойлеры для кофе и пара. У D8 PRO один бойлер, а температуру задают для каждой группы отдельно. Сравните машины на своей серии капучино." },
  },
  "zoe-competition": { venue: "Первой небольшой кофейне или пекарне с постоянным меню. На Zoe Competition можно задать объём порции, а по таймеру заметить, что тот же объём стал набираться быстрее. Это повод проверить помол перед следующей серией заказов." },
  "zoe-compact": {
    venue: "Небольшому бару, где на две группы можно выделить всего 530 мм по ширине.",
    compare: { question: "Что компактнее, Zoe Compact или Competition Tall?", answer: "Ширина двухгрупповой Compact — 530 мм, Competition Tall — 720 мм. При одинаковой длине стойки Compact оставит под кофемолку на 190 мм больше." },
  },
  "zoe-sap": { venue: "Ресторанному бару, где бариста сам останавливает каждый пролив." },
  "zoe-sed": { venue: "Кафе с постоянным меню, где порцию эспрессо удобно задавать кнопкой." },
  "f18-sb": { venue: "Кофейне с интенсивным потоком и одним основным рецептом эспрессо." },
  "f18-mb": { venue: "Кофейне с большим молочным меню, где нужен раздельный нагрев для кофе и пара." },
  you: { venue: "Кофейной лаборатории или небольшому бару, где бариста настраивает профиль пролива на одной группе." },
  opera: { venue: "Обжарщику или флагманской кофейне, где бариста сравнивает профили экстракции на разных группах." },
};

const pairs: Record<string, Question> = {
  zoe: { question: "Чем Zoe SAP отличается от Zoe SED?", answer: "На SAP бариста останавливает пролив вручную. На SED можно запрограммировать объём порции и повторять его кнопкой." },
  f18: { question: "Чем F18 SB отличается от F18 MB?", answer: "У SB один бойлер. У MB кофейный и паровой контуры разделены. Сравните время приготовления серии молочных напитков в часы пик." },
  profiles: { question: "Что выбрать для настройки рецептов, YOU или Opera?", answer: "На одной группе YOU профили сравнивают по очереди. У Opera с двумя группами можно вести два пролива параллельно." },
};

export function cardGuide(model: Model, skus: Sku[], original: Question[]) {
  const { slug, name } = model;
  const setting = settings[slug];
  // A sample business scenario from the site's selector, not a machine rating.
  const band = VOLUME_BANDS.find(b => b.models.includes(slug));
  const pair = slug === "you" || slug === "opera" ? "profiles" : model.family;
  const compare = setting?.compare ?? original.find(q => q.question.includes(" или ")) ?? pairs[pair];
  const volume = band && {
    question: `Как подобрать Sanremo ${name} по числу чашек в день?`,
    answer: `${slug === "d8" ? "Пример для D8 на две группы" : "Ориентир для подбора"} — ${band.label}. Посчитайте эспрессо и молочные напитки за самые загруженные 15 минут. Повторите эту серию с бариста и замерьте ожидание последнего заказа.`,
  };
  const footprints = new Set<string>();
  for (const sku of skus) {
    const size = cardDimensions(sku);
    if (sku.groups && size) footprints.add(`${sku.groups}GR — ${size.w} × ${size.d} мм`.replaceAll(".", ","));
  }
  const installation = original.find(q => /^(Какие размеры|Что означает D8 ONE|Как проверить подключение)/.test(q.question)) ?? {
    question: `Как подготовить стойку для Sanremo ${name}?`,
    answer: (footprints.size ? `Ширина и глубина корпуса для ${[...footprints].sort().join(", для ")}. ` : "") +
      "Оставьте место для обслуживания, подвода воды и слива. Напряжение и мощность проверьте по артикулу в таблице исполнений.",
  };
  const first = [
    original.find(q => q.question.startsWith("Сколько стоит ")),
    compare,
    volume,
    installation,
  ].filter((q): q is Question => Boolean(q));
  return {
    venue: setting?.venue,
    band: band?.label,
    openCount: first.length,
    questions: [...first, ...original.filter(q => !first.includes(q))],
  };
}
