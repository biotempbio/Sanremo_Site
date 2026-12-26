import { money, modelBySlug, skuHeroMedia, skusOfModel, type Sku } from "@/lib/catalog";
import { cafeRacerLeadCode, editorialOffer } from "@/lib/editorial-offers";
import { skuProductPath } from "@/lib/product-search";
import { verifiedCoreDimensions } from "@/lib/comparison-specifications";
import { isStainlessZoe } from "@/lib/verified-product-facts.mjs";
import { Stock } from "./Bits";
import { ResponsiveImage } from "./ResponsiveImage";
import styles from "./CoreModelDecision.module.css";

const facts = {
  "zoe-competition": {
    label: "Sanremo Zoe Competition", task: "Классическое меню и компактная стойка", control: "Электронное дозирование, таймер пролива", detail: "При выборе Zoe 2GR сначала сверяют высоту группы и артикул бойлера: ZRC414 — 7 л из AISI 316L, у ряда прежних исполнений — 9 л. Высокая группа удобна для напитков с собой.",
    check: "Поставьте высокий стакан под холдер и приготовьте серию капучино. Оцените, хватает ли пространства у паровой трубки и рядом с кофемолкой.", doc: "/documents/zoe-competition/81003016-zoe-ru.pdf", compare: "/compare/sanremo-vs-rancilio-classe-5/",
  },
  d8: {
    label: "Sanremo D8", task: "Стабильный базовый эспрессо в смене", control: "PID, общая температура групп", detail: "D8 ONE, 2GR и 3GR позволяют выбрать число мест для параллельной работы. Настройка температуры групп общая: бариста использует один температурный режим для всех групп.",
    check: "В пик проверьте, успевает ли команда взбивать молоко и выдавать заказы без ожидания свободной группы. Для разных температур на соседних группах сравните D8 PRO.", doc: "/documents/d8/81017010-en-ru-r0.pdf", compare: "/compare/sanremo-vs-nuova-simonelli-appia/",
  },
  "d8-pro": {
    label: "Sanremo D8 PRO", task: "Меню с двумя разными рецептами эспрессо", control: "Один бойлер, раздельная температура гибридных групп, LCD", detail: "D8 PRO даёт возможность задать отдельное значение температуры каждой группы. На 2GR можно закрепить одну группу за основным зерном, вторую — за гостевым сортом. Для 3GR возможен тот же принцип с дополнительным рабочим местом.",
    check: "При запуске запишите рецепт для каждой группы: дозу, выход напитка, время и установленную температуру. Проверьте повторяемость при одновременной работе и сохраните настройки в рабочей карте бариста.", doc: "/documents/d8-pro/d8-pro-manual-eng-ru.pdf", compare: "/compare/sanremo-vs-la-marzocco-linea/",
  },
  "cafe-racer": {
    label: "Sanremo Café Racer", task: "Specialty-кофейня с развитым эспрессо и молочным меню", control: "Мультибойлерная архитектура, PID", detail: "У Café Racer кофейные и паровой контуры разделены. Выбирайте 2GR или 3GR по работе команды, а Racing и Naked — по исполнению корпуса и точному артикулу. Для двух групп корпус занимает 877 × 702 мм по столешнице.",
    check: "Проведите серию заказов на два сорта одновременно с молочными напитками. Сравните доступ к пару и управление рецептом с Eagle One или Linea PB на одинаковом меню.", doc: "/documents/cafe-racer/instruktsiya-cafe-racer.pdf", compare: "/compare/sanremo-vs-victoria-arduino-eagle-one/",
  },
} as const;

type CoreSlug = keyof typeof facts;
const coreSlugs = Object.keys(facts) as CoreSlug[];
function isCore(slug: string): slug is CoreSlug { return Object.hasOwn(facts, slug); }

function executionLabel(sku: Sku) {
  return [sku.groups && `${sku.groups} гр.`, sku.groupHeight && `${sku.groupHeight} группа`, sku.edition !== "Base" && sku.edition, sku.color].filter(Boolean).join(" · ");
}

export function CoreModelDecision({ slug }: { slug: string }) {
  if (!isCore(slug)) return null;
  const fact = facts[slug];
  const model = modelBySlug(slug)!;
  const groups = [...model.groupsAvailable].sort((a, b) => a - b);
  const choices = groups.flatMap(group => {
    const offer = editorialOffer(slug, group, slug === "cafe-racer" ? cafeRacerLeadCode : undefined);
    return offer ? [offer.sku] : [];
  });
  // The existing table lists stocked 2GR SKUs. Show one concrete option per work layout here.
  return <section className={`wrap section-tight ${styles.root}`} id="workplace-selection">
    <div className={styles.heading}><h2>{fact.label}: рабочая станция и выбор исполнения</h2><p>{fact.detail}</p></div>
    <div className={styles.layout}>
      <div className={styles.check}><h3>Проверьте на рабочем меню</h3><p>{fact.check}</p><nav aria-label="Документы и сравнения"><a href={fact.doc}>Руководство по эксплуатации (PDF)</a><a href={fact.compare}>Сравнить с альтернативной машиной</a><a href="/guide/kofemashina-dlya-kofejni/#core-machine-selection">Выбор модели для кофейни</a></nav></div>
      <div className={styles.options}>{choices.map(sku => {
        const dimensions = verifiedCoreDimensions(slug, sku.groups, sku.groupHeight);
        const photo = skuHeroMedia(sku);
        return <article key={sku.code} className={styles.option} data-core-sku={sku.code}>
          {photo.exact && photo.image && <ResponsiveImage src={photo.image} alt={`${fact.label} ${executionLabel(sku)}`} width={240} height={160} sizes="(max-width: 720px) 30vw, 200px" />}
          <div><h3><a href={skuProductPath(sku)}>{fact.label} · {executionLabel(sku)}</a></h3><p>{sku.vendorCode || sku.code}</p>{dimensions && <p>{dimensions.w} × {dimensions.d} мм (Ш × Г)</p>}{slug === "zoe-competition" && sku.boilerTotal && <p>Бойлер {sku.boilerTotal} л{isStainlessZoe(sku) ? " · AISI 316L" : ""}</p>}<strong>{money(sku.rrp)}</strong><Stock status={sku.availability} free={sku.free} /></div>
        </article>;
      })}</div>
    </div>
  </section>;
}

export function CoreModelSelection() {
  return <section className={styles.root} id="core-machine-selection">
    <h2>Четыре модели для профессиональной кофейни</h2>
    <p>Сравните двухгрупповые машины по типу меню и управлению температурой. Для расчёта потока учитывайте заказы в пиковый час, а для установки — кофемолки, проход и подключение.</p>
    <div className={styles.grid}>{coreSlugs.map(slug => {
      const fact = facts[slug];
      const offer = editorialOffer(slug, 2);
      if (!offer) return null;
      const { sku, model } = offer;
      const dimensions = verifiedCoreDimensions(slug, sku.groups, sku.groupHeight);
      return <article key={slug} className={styles.card}>
        {offer.image && skuHeroMedia(sku).exact && <ResponsiveImage src={offer.image} alt={`${fact.label} ${executionLabel(sku)}`} width={360} height={220} sizes="(max-width: 720px) 100vw, 25vw" />}
        <h3><a href={`/products/${model.family}/${slug}/`}>{fact.label}</a></h3><p><strong>{fact.task}</strong></p><p>{fact.control}</p>
        {dimensions && <p>Корпус {dimensions.w} × {dimensions.d} мм (Ш × Г)</p>}
        {slug === "zoe-competition" && <p>7 л AISI 316L (ZRC414) или 9 л у ряда предыдущих исполнений.</p>}
        <p className={styles.price}><strong>{money(sku.rrp)}</strong><Stock status={sku.availability} free={sku.free} /></p><a href={offer.href}>Цена и характеристики артикула {sku.vendorCode || sku.code}</a><a href={fact.compare}>Сравнить с альтернативой</a>
      </article>;
    })}</div>
    <p><a href="/compare/">Сравнить параметры всех линеек Sanremo</a></p>
  </section>;
}
