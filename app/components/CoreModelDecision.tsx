import { ModelChoice } from "@/app/components/BarDecisions";
import { kw, money, modelBySlug, skuHeroMedia, PRICE_DATE, PRICE_DATE_ISO, STOCK_DATE_ISO, type Sku } from "@/lib/catalog";
import { cafeRacerLeadCode, editorialOffer } from "@/lib/editorial-offers";
import { skuProductPath } from "@/lib/product-search";
import { verifiedCoreDimensions } from "@/lib/comparison-specifications";
import { isStainlessZoe } from "@/lib/verified-product-facts.mjs";
import { Stock } from "./Bits";
import { ResponsiveImage } from "./ResponsiveImage";
import styles from "./CoreModelDecision.module.css";

const facts = {
  "zoe-competition": {
    label: "Sanremo Zoe Competition", task: "Классическое меню и компактная стойка", control: "Электронное дозирование, таймер пролива", detail: "Для Zoe Competition 2GR проверьте высоту группы и артикул машины. У исполнений ZRC414 бойлер 7 л из AISI 316L, у ряда прежних версий — 9 л. Высокая группа удобна для напитков с собой.",
    check: "Поставьте высокий стакан под холдер и приготовьте серию капучино. Оцените, хватает ли пространства у паровой трубки и рядом с кофемолкой.", doc: "/documents/zoe-competition/81003016-zoe-ru.pdf", compare: "/compare/sanremo-vs-rancilio-classe-5/",
  },
  d8: {
    label: "Sanremo D8", task: "Стабильный базовый эспрессо в смене", control: "Один бойлер, PID, общая температура групп", detail: "D8 ONE, 2GR и 3GR позволяют выбрать число мест для параллельной работы. Настройка температуры групп общая: бариста использует один температурный режим для всех групп.",
    check: "Отметьте, сколько раз подготовленный рожок ждал свободной группы и как долго.", doc: "/documents/d8/81017010-en-ru-r0.pdf", compare: "/compare/sanremo-vs-nuova-simonelli-appia/",
  },
  "d8-pro": {
    label: "Sanremo D8 PRO", task: "Меню с двумя разными рецептами эспрессо", control: "Один бойлер, отдельная температура каждой гибридной группы, LCD", detail: "D8 PRO даёт возможность задать отдельное значение температуры каждой группы. На 2GR можно закрепить одну группу за основным зерном, вторую — за гостевым сортом. Для 3GR возможен тот же принцип с дополнительным рабочим местом.",
    check: "Для каждой группы запишите дозу, выход, время и температуру. Сравните результаты двух одновременных проливов с эталонными рецептами.", doc: "/documents/d8-pro/d8-pro-manual-eng-ru.pdf", compare: "/compare/sanremo-vs-la-marzocco-linea/",
  },
  "cafe-racer": {
    label: "Sanremo Café Racer", task: "Specialty-кофейня с развитым эспрессо и молочным меню", control: "Мультибойлерная архитектура, PID", detail: "У Café Racer кофейные и паровой контуры разделены. Выбирайте 2GR или 3GR по работе команды, а Racing и Naked — по исполнению корпуса и точному артикулу. Для двух групп корпус занимает 877 × 702 мм по столешнице.",
    check: "Проведите серию заказов на два сорта одновременно с молочными напитками. Сравните доступ к пару и управление рецептом с Eagle One или Linea PB на одинаковом меню.", doc: "/documents/cafe-racer/instruktsiya-cafe-racer.pdf", compare: "/compare/sanremo-vs-victoria-arduino-eagle-one/",
  },
} as const;

type CoreSlug = keyof typeof facts;
const coreSlugs = Object.keys(facts) as CoreSlug[];
function isCore(slug: string): slug is CoreSlug { return Object.hasOwn(facts, slug); }

const decisions = {
  "zoe-competition": {
    question: "Как выбрать кофемашину для открытия первой кофейни?",
    limit: "Для эспрессо и молочных напитков на одном бленде начните с Zoe Competition 2GR. Если два сорта требуют разной температуры одновременно, одного программирования дозы недостаточно.",
    alternative: "D8 PRO для двух температур", href: "/products/d8/d8-pro/",
    proof: "Кофейная зона с Zoe в XSAI", example: "/cases/utk-xsai/", drawing: 19,
  },
  d8: {
    question: "Когда растущей кофейне нужна третья группа?",
    limit: "Если бариста ждёт помол или занят молоком, третья группа будет простаивать. Переход на 3GR имеет смысл, когда обе группы заняты и есть кому начать следующий пролив.",
    alternative: "Сравнить одну, две и три группы", href: "/guide/dvuhgruppnaya-kofemashina/",
    proof: "Три бариста за D8 в Coffee Combo", example: "/cases/coffee-combo/", drawing: 77,
  },
  "d8-pro": {
    question: "Нужна ли D8 PRO для двух сортов зерна?",
    limit: "Два сорта можно готовить при одной температуре. Если в рецептах меняются только помол, доза и выход, достаточно общей настройки D8. Для двух температур у D8 PRO предусмотрено раздельное управление группами при одном бойлере.",
    alternative: "D8 с общей температурой", href: "/products/d8/d8/",
    proof: "Как задать температуру групп · PDF, с. 112", example: "/documents/d8-pro/d8-pro-manual-eng-ru.pdf#page=112", drawing: 88,
  },
  "cafe-racer": {
    question: "Подойдёт ли Café Racer для открытого specialty-бара?",
    limit: "На стойке глубиной 650 мм корпус Café Racer 2GR выступит на 52 мм. До заказа проверьте положение опор и доступ к соединениям. Если важны две температуры и места мало, сравните D8 PRO 2GR глубиной 554 мм.",
    alternative: "Проверить размеры D8 PRO", href: "/products/d8/d8-pro/#workplace-selection",
    proof: "Café Racer в кафе «Лицей»", example: "/cases/litsey/", drawing: 22,
  },
} satisfies Record<CoreSlug, { question: string; limit: string; alternative: string; href: string; proof: string; example: string; drawing: number }>;

function Connection({ sku }: { sku: Sku }) {
  const values = [sku.voltage && `${sku.voltage} В`, sku.power && `${kw(sku.power)} кВт`].filter(Boolean);
  return values.length ? <p>Питание · {values.join(" · ")}</p> : null;
}

function OfferDates() {
  return <p className={styles.dates}>Цены на <time dateTime={PRICE_DATE_ISO}>{PRICE_DATE}</time> · Наличие на <time dateTime={STOCK_DATE_ISO}>{STOCK_DATE_ISO.split("-").reverse().join(".")}</time></p>;
}

function executionLabel(sku: Sku) {
  return [sku.groups && `${sku.groups} гр.`, sku.groupHeight && `${sku.groupHeight} группа`, sku.edition !== "Base" && sku.edition, sku.color].filter(Boolean).join(" · ");
}

export function CoreModelDecision({ slug }: { slug: string }) {
  if (!isCore(slug)) return null;
  const fact = facts[slug];
  const decision = decisions[slug];
  const model = modelBySlug(slug)!;
  const groups = [...model.groupsAvailable].sort((a, b) => a - b);
  const choices = groups.flatMap(group => {
    const offer = editorialOffer(slug, group, slug === "cafe-racer" ? cafeRacerLeadCode : undefined);
    return offer ? [offer.sku] : [];
  });
  // The existing table lists stocked 2GR SKUs. Show one concrete option per work layout here.
  return <section className={`wrap section-tight ${styles.root}`} id="workplace-selection">
    <div className={styles.heading}><h2>{fact.label}: рабочая станция и выбор исполнения</h2><p>{fact.detail}</p><p style={{fontSize:15,lineHeight:1.55,marginTop:12}}>Технические характеристики проверены 27 декабря 2026 года. <a style={{textDecoration:"underline"}} href={fact.doc+"#page="+decision.drawing}>Чертёж {fact.label}, с. {decision.drawing}</a></p></div>
    <div className={styles.layout}>
      <div className={styles.check}><h3>{decision.question}</h3>
        <p>{decision.limit}</p>
        <a href={decision.href}>{decision.alternative}</a>
        <h3 className={styles.trial}>Проверка перед заказом</h3>
        <ol>
          <li>Владелец составляет список заказов за пиковые 15 минут по чекам. До открытия кофейни используйте пример очереди из вашего меню.</li>
          <li>Бариста готовит напитки по порядку. {fact.check}</li>
          <li>Если команда укладывается в исходное время, монтажник сверяет питание, воду, слив и зазоры с планом стойки для выбранного артикула.</li>
        </ol>
        <nav aria-label="Документы и сравнения">
          <a href={decision.example}>{decision.proof}</a>
          <a href={fact.doc + "#page=" + decision.drawing}>Габариты в руководстве · PDF, с. {decision.drawing}</a>
          {slug === "zoe-competition" && <a href="/documents/brochures/zoe-stainless-en.pdf#page=9">Бойлеры Zoe из нержавеющей стали · PDF, с. 9</a>}<a href={fact.compare}>Сравнить с альтернативной машиной</a><a href="/guide/kofemashina-dlya-kofejni/#core-machine-selection">Выбор модели для кофейни</a></nav></div>
      <div className={styles.options}>{choices.map(sku => {
        const dimensions = verifiedCoreDimensions(slug, sku.groups, sku.groupHeight);
        const photo = skuHeroMedia(sku);
        return <article key={sku.code} className={styles.option} data-core-sku={sku.code}>
          {photo.exact && photo.image && <ResponsiveImage src={photo.image} alt={`${fact.label} ${executionLabel(sku)}`} width={240} height={160} sizes="(max-width: 720px) 30vw, 200px" />}
          <div><h3><a href={skuProductPath(sku)}>{fact.label} · {executionLabel(sku)}</a></h3><p>{sku.vendorCode || sku.code}</p><Connection sku={sku} />{dimensions && <p>{dimensions.w} × {dimensions.d} мм (Ш × Г)</p>}{slug === "zoe-competition" && sku.boilerTotal && <p>Бойлер {sku.boilerTotal} л{isStainlessZoe(sku) ? " · AISI 316L" : ""}</p>}<strong>{money(sku.rrp)}</strong><Stock status={sku.availability} free={sku.free} /></div>
        </article>;
      })}<OfferDates /></div>
    </div>
    <ModelChoice slug={slug} />
  </section>;
}

export function CoreModelSelection() {
  return <section className={styles.root} id="core-machine-selection">
    <h2>Четыре модели для профессиональной кофейни</h2>
    <p>Для одного рецепта эспрессо сравните дозирование Zoe с общей настройкой температуры D8. Когда двум сортам нужны разные температуры, выбирайте между гибридными группами D8 PRO и раздельными контурами кофе и пара Café Racer.</p>
    <OfferDates />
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
        <Connection sku={sku} />
        {slug === "zoe-competition" && sku.boilerTotal && <p>Бойлер этого исполнения · {sku.boilerTotal} л{isStainlessZoe(sku) ? " · AISI 316L" : ""}</p>}
        <a href={decisions[slug].example}>{decisions[slug].proof}</a>
        <p className={styles.price}><strong>{money(sku.rrp)}</strong><Stock status={sku.availability} free={sku.free} /></p><a href={offer.href}>Цена и характеристики артикула {sku.vendorCode || sku.code}</a><a href={fact.compare}>Сравнить с альтернативой</a>
      </article>;
    })}</div>
    <p><a href="/compare/">Сравнить параметры всех линеек Sanremo</a></p>
  </section>;
}
