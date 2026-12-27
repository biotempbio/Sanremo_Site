import { BudgetSteps } from "@/app/components/ShopDecisions";
import { TrialOrder } from "@/app/components/BarDecisions";
import { BuyingTerms } from "@/app/components/BuyingTerms";
import { HorecaDecision, HorecaReference } from "@/app/components/HorecaReference";
import { BusinessFormats } from "@/app/components/BusinessSelection";
import { RequestLink } from "../../components/RequestLink";
import { StationQuote } from "../StationQuote";
import { shopProducts } from "@/lib/shop-catalog";
import SeoPackageProfessional from "@/app/components/SeoPackageProfessional";
import { ResponsiveImage } from "@/app/components/ResponsiveImage";
import { approvedQuestions, renderInline } from "@/app/components/SeoPackageCopyBody";
import { seoPackageApprovedCopy } from "@/app/components/SeoPackageApprovedCopy";
import { CafeDecisionGuide, type CafeDecisionRow } from "../../components/CafeDecisionGuide";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header, Footer } from "../../components/Chrome";
import { Crumbs, Stock } from "../../components/Bits";
import { FaqBlock } from "../../components/GuideBlocks";
import { LeadForm } from "../../components/LeadForm";
import { architectureForModel, catalogModels, modelBySlug, money, officialImageForModel, type Model } from "@/lib/catalog";
import { editorialOffer } from "@/lib/editorial-offers";
import { caseHref, sanremoCases } from "@/lib/cases";
import { faqSchema, jsonLd } from "@/lib/seo";
import { solutionBySlug, solutionLandings } from "@/lib/solution-landings";
import { SeoUpgradeBlock } from "@/app/components/SeoUpgrade";
import { seoUpgradeContent } from "@/lib/seo-upgrade-content";

export function generateStaticParams() { return solutionLandings.map(({ slug }) => ({ slug })); }
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const entry = solutionBySlug((await params).slug);
  return entry ? pageMetadata(`/solutions/${entry?.slug}/`, { title: entry.title, description: entry.description }, undefined) : {};
}

const stationFormats: Record<string, {title:string; hint:string}> = {
  restoran: { title: "Кофемашина и кофемолка для ресторана или бара", hint: "Для общей барной стойки сравните две группы по глубине корпуса. Уточните, останется ли место для второго сотрудника, когда бариста снимает рожок." },
  ofis: { title: "Кофемашина и кофемолка для офиса с бариста", hint: "Для кофейного уголка с самообслуживанием сначала сравните рожковую машину и суперавтомат. Если напитки готовит сотрудник, оцените очередь перед началом рабочего дня и во время перерывов." },
  otel: { title: "Стоимость кофейной станции для отеля", hint: "Расчёт на одну стойку с бариста. Если завтраки и лобби обслуживают разные команды, укажите в заявке часы работы и число заказов для каждой зоны." },
  pekarnya: { title: "Комплект для пекарни у кассы", hint: "Проверьте габариты обоих приборов у витрины. Оставьте место для снятия бункера кофемолки и выдачи горячих стаканов." },
  "kofe-s-soboj": { title: "Стоимость оборудования для кофе с собой", hint: "Сравните затраты на машину и отдельную кофемолку. Для высокого стакана проверьте расстояние от носика рожка до поддона у выбранного исполнения." },
};

const coffeeSets = [
  { title: "Старт", slug: "zoe-competition", text: "Двухгруппная теплообменная машина для кофейной стойки." },
  { title: "Поток", slug: "d8", text: "Выбор числа групп и PID для растущей кофейни." },
  { title: "Флагман", slug: "cafe-racer", text: "Мультибойлерная машина с двумя или тремя группами." },
];

export default async function SolutionLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const entry = solutionBySlug((await params).slug);
  if (!entry) notFound();
  const professional = entry.slug === "professionalnye-kofemashiny";
  const professionalCopy = seoPackageApprovedCopy["/solutions/professionalnye-kofemashiny/"];
  const seoUpgradePath = `/solutions/${entry.slug}/`;
  const seoUpgrade = seoUpgradeContent[seoUpgradePath];
  const usesSeoUpgrade = ["kofejnya", "restoran", "otel", "ofis"].includes(entry.slug) && Boolean(seoUpgrade);
  const photo = officialImageForModel(entry.photoModel);
  const selected = entry.models.map((item) => ({ ...item, model: modelBySlug(item.slug) })).filter((item): item is { slug: string; groups?: 1 | 2; reason: string; model: Model } => item.model !== undefined);
  const station = stationFormats[entry.slug];
  const products = shopProducts();
  const byAvailability = (a: typeof products[number], b: typeof products[number]) =>
    Number(b.free > 0) - Number(a.free > 0) || a.price - b.price;
  const mill = products.filter(item => item.url.startsWith("/products/x-one/")).sort(byAvailability)[0];
  const machines = (station ? selected : []).flatMap(item => {
    const offer = editorialOffer(item.slug, item.groups ?? (item.slug === "you" ? 1 : 2));
    return products.filter(product => product.code === offer?.sku.code);
  }).sort(byAvailability);
  const stationBlock = station && mill && machines.length > 0 ? <StationQuote format={entry.slug} {...station} machines={machines} mill={mill} /> : null;
  const featured: Record<string,string[]> = {
    "set-kofeen": ["coffee-combo", "baggins", "pravda-coffee"],
    "kofe-s-soboj": ["coffee-combo", "utk-xsai", "pravda-coffee"],
    kofejnya: ["coffee-combo", "st-riders", "notik"],
    pekarnya: ["sedelice", "chaika-krichala"],
  };
  const picks = featured[entry.slug] ?? [];
  const cases = [...picks.flatMap(slug => sanremoCases.filter(item => item.slug === slug)),
    ...sanremoCases.filter(item => !picks.includes(item.slug) && entry.caseFormats.some(format => item.format.value.includes(format)))].slice(0, 3);
  const commercial = ["kofejnya", "professionalnye-kofemashiny"].includes(entry.slug);
  const entryOffer = editorialOffer("zoe-competition");
  const questions = commercial ? [...entry.questions, ...(entryOffer ? [{ question: entry.slug === "kofejnya" ? "Сколько стоит кофемашина для кофейни?" : "Сколько стоит двухгруппная профессиональная кофемашина?", answer: `Двухгруппная Sanremo Zoe Competition в выбранном исполнении стоит ${money(entryOffer.sku.rrp)}. Цена зависит от модели и комплектации: сравните конкретные исполнения в таблице и карточках.` }] : []), { question: "Можно ли оформить заказ на сайте?", answer: "Да. Выберите исполнение, добавьте его в корзину и оформите заказ по указанной РРЦ. Оплата — по счёту. Поставку и монтаж также можно согласовать с дилером в своём городе." }] : entry.questions;
  const packageQuestions = professional ? approvedQuestions(professionalCopy.path) : [];
  const quoteLink = (code: string, withMill = false) => {
    const machine = products.find(item => item.code === code);
    if (!machine || (withMill && !mill)) return null;
    const items = withMill ? [machine, mill] : [machine];
    const task = [
      entry.h1,
      ...items.map(item => item.name + ", код " + item.code + " — 1 шт."),
      "Стоимость по каталогу — " + money(items.reduce((sum, item) => sum + item.price, 0)) + ".",
      "Прошу подтвердить наличие, срок поставки и стоимость доставки.",
    ].join("\n");
    return <RequestLink origin={withMill ? "station" : "selection"} task={task} className="btn">
      {withMill ? "Запросить комплект" : "Запросить предложение"}
    </RequestLink>;
  };
  const cafeScenarios = [
    { id: "compact", scenario: "Мало места на стойке", check: "Сопоставьте ширину и глубину машины с местом под кофемолку, питчеры и работу бариста. Проверьте подвод воды, слив и питание.", models: ["zoe-compact"] },
    { id: "daily", scenario: "Базовое сравнение для кофейни", check: "Начните с меню, пикового часа и числа бариста. Сравните выбранные двухгруппные исполнения по управлению, цене и требованиям к подключению.", models: ["zoe-competition", "d8"] },
    { id: "recipes", scenario: "Команда работает с разными рецептами", check: "Сравните бойлерную схему и возможности настройки температуры. Выбирайте оснащение после проверки рецептов, рабочего места и характеристик конкретной версии.", models: ["f18-mb"] },
  ];
  const cafeRows: CafeDecisionRow[] = entry.slug === "kofejnya" ? cafeScenarios.flatMap((scenario) => {
    const offers = scenario.models.flatMap((slug) => {
      const offer = editorialOffer(slug, 2);
      return offer ? [{ name: offer.model.name, groups: offer.sku.groups, color: offer.sku.color, href: offer.href, price: money(offer.sku.rrp), stock: <Stock status={offer.sku.availability} free={offer.sku.free} /> }] : [];
    });
    return offers.length ? [{ id: scenario.id, scenario: scenario.scenario, check: scenario.check, offers }] : [];
  }) : [];
  const showModelsFirst = commercial || ["restoran", "pekarnya", "set-kofeen", "odnogruppnye-kofemashiny"].includes(entry.slug);
  // The navigation groups D8 with PRO. Buyers need a separate SKU and price for each.
  const professionalSlugs = new Set(catalogModels.flatMap(({ slug }) => slug === "d8" ? [slug, "d8-pro"] : [slug]));
  const twoGroupOffers = professional ? Array.from(professionalSlugs).flatMap(slug => {
    const offer = editorialOffer(slug, 2);
    return offer ? [offer] : [];
  }) : [];
  const budgetOffers = twoGroupOffers.filter(({ sku }) => sku.free > 0 && sku.rrp <= 700_000)
    .sort((a, b) => a.sku.rrp - b.sku.rrp);
  const modelSection = (<section className="wrap section-tight solution-section" id="models"><div className="solution-heading"><p className="eyebrow">Линейки Sanremo</p><h2>{entry.slug === "professionalnye-kofemashiny" ? "Двухгруппные модели: цены и наличие" : entry.slug === "kofejnya" ? "Кофемашины для кофейни: цены и наличие" : entry.slug === "odnogruppnye-kofemashiny" ? "D8 и YOU с одной группой — цены и наличие" : "Модели для этой задачи"}</h2></div>
      {professional && <div className="guide-reading" id="two-portafilters">
        <h3>Как выбрать профессиональную двухрожковую кофемашину?</h3>
        <p>Для двух одновременных проливов нужна машина с двумя рабочими группами. В каждую вставляют свой рожок. Два носика на одном рожке делят один пролив между чашками.</p>
        <p>Сравнивайте машины на две группы при одинаковом подключении. Если в помещении доступно только 220 В, сначала сверьте напряжение и мощность конкретного исполнения, затем сравните цены.</p>
        <nav className="solution-anchors" aria-label="Как выбрать две группы">
          <a href="/guide/dvuhgruppnaya-kofemashina/#group-diagram">Посмотреть схему двух групп</a>
          <a href="/compare/#d8-price-gap">Сравнить цены D8 и D8 PRO</a>
        </nav>
      </div>}
      {budgetOffers.length > 0 && <div id="budget-2gr" className="guide-reading">
        <h3>Какую двухгрупповую кофемашину купить до 700 000 ₽?</h3>
        <p>Двухгрупповые модели в наличии</p>
        <nav className="solution-anchors" aria-label="Исполнения до 700 000 рублей" style={{ gap: "4px 24px", marginBlock: "8px 16px" }}>
          {budgetOffers.map(({ model, sku, href }) =>
            <a key={sku.code} href={href} style={{ display: "inline-flex", alignItems: "center", minHeight: 44, fontWeight: 600, textDecoration: "underline", textUnderlineOffset: "4px" }}>
              {model.name} — {money(sku.rrp)}
            </a>)}
        </nav>
        <p>Цены указаны за машину. Если из тех же денег нужно оплатить кофемолку, фильтр и монтаж, сначала <a style={{ textDecoration: "underline" }} href="/guide/oborudovanie-dlya-kofejni/#opening-budget">рассчитайте смету всей стойки</a>.</p>
      </div>}
      {entry.slug === "professionalnye-kofemashiny" ? <><div className="solution-table-scroll"><table className="data solution-table"><thead><tr><th>Линейка</th><th>Бойлер</th><th>Группы</th><th>РРЦ · 2 группы</th><th>Наличие</th></tr></thead><tbody>{twoGroupOffers.map(offer => { const { model } = offer; return <tr key={model.slug}><td data-label="Модель"><a href={offer.href}>{model.name}</a><br/><small>{offer.sku.vendorCode || offer.sku.code}</small></td><td data-label="Бойлер">{architectureForModel(model)}</td><td data-label="Группы">2</td><td data-label="РРЦ">{money(offer.sku.rrp)}</td><td data-label="Наличие"><Stock status={offer.sku.availability} free={offer.sku.free} /></td></tr>; })}</tbody></table></div><BuyingTerms /><p className="tiny">Одногруппная <a href="/products/you/you/">YOU</a> — отдельный выбор для индивидуальной работы с рецептом. Размеры и подключение — в карточках исполнений.</p><nav className="solution-anchors"><a href="/guide/dvuhgruppnaya-kofemashina/#stocked-power-options">Исполнения на 220 В и 380 В</a><a href="/guide/vodopodgotovka-dlya-professionalnoy-kofemashiny/">Подключение к водопроводу</a><a href="/guide/multiboylernaya-kofemashina/">Мультибойлерные машины</a><a href="/guide/dvuhgruppnaya-kofemashina/">Двухгруппные машины</a><a href="/guide/kofemashina-dlya-malenkoj-kofejni/">Выбор для маленькой кофейни</a><a href="/compare/">Сравнить линейки</a></nav></> : <div className="solution-models">{selected.map(({ model, reason, groups }) => { const offer = editorialOffer(model.slug, groups ?? (model.groupsAvailable.includes(2) ? 2 : 1)); if (!offer) return null; return <article key={model.slug}><a href={offer.href}>{offer.image && <ResponsiveImage
          src={offer.image}
          alt={`Sanremo ${model.name} · ${offer.sku.groups} гр.`}
          width={900}
          height={900}
          style={{ width: "auto", height: "auto" }}
          sizes="(max-width: 310px) calc(100vw - 64px), (max-width: 620px) 270px, (max-width: 900px) 30vw, 270px"
        />}</a><div><h3><a href={offer.href}>{model.name}</a></h3><p>{offer.sku.groups === 1 ? "1 группа" : "2 группы"}</p><p>{reason}</p><p className="solution-model-price">{money(offer.sku.rrp)}</p><p className="small">РРЦ · {[offer.sku.color, offer.sku.edition !== "Base" ? offer.sku.edition : null].filter(Boolean).join(" · ")}</p><Stock status={offer.sku.availability} free={offer.sku.free} /><div className="solution-actions">
          <a href={offer.href} className="btn btn-solid">Выбрать исполнение</a>
          {quoteLink(offer.sku.code)}
        </div></div></article>; })}</div>}
      </section>);
  return <><Header active="/solutions/" /><Crumbs items={[{ href: "/", label: "Главная" }, { href: "/solutions/", label: "Решения" }, { label: entry.label }]} />
    <main className="solution-landing">
      <section className="wrap solution-hero"><div><p className="eyebrow">Решения / {entry.label}</p><h1>{entry.h1}</h1><p className="lead">{professional ? professionalCopy.intro : usesSeoUpgrade ? seoUpgrade?.intro : entry.intro}</p><div className="solution-actions"><a className="btn btn-solid" href={entry.slug === "kofejnya" ? "#cafe-fit" : "#models"}>{entry.slug === "kofejnya" ? "Сравнить модели" : professional ? "Сравнить модели и цены" : "Смотреть модели"}</a><a className="btn" href="/choose/">{entry.slug === "kofejnya" ? "Помощь с подбором" : professional ? "Подобрать под мою задачу" : "Подобрать по задаче"}</a>{stationBlock && <a className="btn" href="#station-quote">Рассчитать комплект</a>}</div></div><div className="solution-hero-image">{photo && <ResponsiveImage
        src={photo}
        alt={`Профессиональная кофемашина Sanremo ${modelBySlug(entry.photoModel)?.name ?? ""}`}
        width={1536}
        height={864}
        style={{ height: "auto" }}
        sizes="(max-width: 900px) calc(100vw - 80px), (max-width: 1400px) 46vw, 610px"
        priority
      />}</div></section>
      {entry.slug === "kofejnya" && <CafeDecisionGuide rows={cafeRows} />}
      {entry.slug === "kofejnya" && <nav className="wrap solution-actions" aria-label="Расчёты для кофейни">
        {mill && <a className="btn" href="#coffee-sets">Комплекты с кофемолкой</a>}
        <a className="btn" href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">Рассчитать место на стойке</a>
        <a className="btn" href="/guide/kofemashina-dlya-kofejni/#peak-load">Оценить поток по чекам</a>
        <a className="btn" href="/guide/oborudovanie-dlya-kofejni/#opening-budget">Рассчитать бюджет открытия</a>
        <a className="btn" href="/solutions/set-kofeen/">Подобрать для сети кофеен</a>
      </nav>}
      {entry.slug === "restoran" && <section className="wrap section-tight solution-section">
        <div className="solution-heading"><h2>Как организована подача кофе в ресторане?</h2></div>
        <div className="solution-priorities">
          <article><h3>Завтраки</h3><p>Если заказы на капучино приходят вместе с горячими блюдами, проверьте, удобно ли взбивать молоко и одновременно отдавать готовые чашки.</p></article>
          <article><h3>Кофе к десертам</h3><p>Чтобы подать шесть чашек за три минуты, команде нужно выдавать в среднем одну каждые 30 секунд. Проверьте темп на реальном заказе с молоком. <a href="/guide/kofemashina-dlya-restorana/">Посмотреть пример на шесть чашек</a>.</p></article>
          <article><h3>Бар и кофе за одной стойкой</h3><p>Оставьте отдельное место для чистой посуды. <a href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">Рассчитайте длину кофейной зоны</a>.</p></article>
        </div>
      </section>}
      {entry.slug === "otel" && <section className="wrap section-tight solution-section">
        <div className="solution-heading"><h2>Одна кофемашина на завтрак и лобби или две?</h2></div>
        <div className="solution-priorities">
          <article><h3>Одна стойка</h3><p>Если за четверть часа гости заказали 18 чашек на завтраке и 6 в лобби, введите в расчёт 24 напитка за 15 минут. На выдачу одной чашки у команды в среднем 37,5 секунды.</p></article>
          <article><h3>Две стойки</h3><p>Когда заказы готовят в разных залах, рассчитайте каждую точку отдельно. Для завтрака с двумя бариста <a href="/guide/dvuhgruppnaya-kofemashina/#power-choice">проверьте подключение машины на две группы</a>. Для лобби сравните время ожидания и место на стойке.</p></article>
          <article><h3>Кофе без бариста</h3><p>Если гости сами готовят напитки за шведским столом, <a href="/guide/rozhkovaya-kofemashina-ili-superavtomat/">сравните рожковую машину и суперавтомат</a>. Уточните, кто будет пополнять запас молока и промывать систему.</p></article>
        </div>
      </section>}
      {entry.slug === "professionalnye-kofemashiny" && <HorecaReference />}
      {professional && <BudgetSteps />}
      <TrialOrder kind={entry.slug} />
      <HorecaDecision format={entry.slug} />
      {stationBlock}
      {showModelsFirst && modelSection}
      {["kofejnya", "professionalnye-kofemashiny", "set-kofeen"].includes(entry.slug) && <BusinessFormats kind={entry.slug} />}
      {commercial && <p className="wrap"><a href="/compare/#commercial-reference">Сравнить профессиональные двухгрупповые кофемашины с ценами и техническими параметрами</a> · <a href="/products/d8/#temperature-reference">Как выбрать D8 или D8 PRO для двух рецептов</a> · <a href="/guide/multiboylernaya-kofemashina/#boiler-architecture">Сравнение бойлерных систем</a> · <a href="/compare/sanremo-vs-rancilio-classe-5/">Zoe и Rancilio Classe 5</a></p>}
      {commercial && <nav className="wrap solution-actions" aria-label="Экономика открытия кофейни"><a className="btn" href="/guide/ekonomika-kofejni/#business-economics">Рассчитать экономику кофейни</a><a className="btn" href="/guide/novaya-ili-bu-kofemashina/#model-replacement">Выбрать замену старой машины</a></nav>}
      {entry.slug === "restoran" && <section className="wrap section-tight solution-section" id="bar">
        <div className="solution-heading"><h2>Кофемашина для бара с общей стойкой</h2></div>
        <p>Проверьте два заказа одновременно. Пока бармен готовит коктейль со льдом, второй сотрудник должен успеть смолоть кофе, взбить молоко и поставить чашки на выдачу. Отметьте, где их руки и посуда пересекаются. Если оба тянутся к одному месту, сначала перенесите выдачу или кофемолку.</p>
        <p>Если для перекрёстного движения мало места, сравните <a href="/products/zoe/zoe-compact/">Zoe Compact</a> и <a href="/products/d8/d8/">D8</a> по габаритам и положению паровых кранов. Для одновременной подачи нескольких эспрессо <a href="/products/#group-choice">сопоставьте число групп и ширину машины</a>.</p>
      </section>}
      {entry.slug === "pekarnya" && <section className="wrap section-tight solution-section" id="dessert">
        <div className="solution-heading"><h2>Кофемашина для кондитерской с витриной</h2></div>
        <p>Если за столом одновременно ждут четыре десерта и четыре капучино, проверьте время между первой и последней чашкой. Сравните выдачу на <a href="/products/zoe/zoe-compact/">Zoe Compact</a> и <a href="/products/d8/d8/">D8</a> с той посудой, в которой будете подавать кофе.</p>
        <p>Проверьте на стойке один заказ в зал и один навынос. Разложите блюдца, коробку для торта и стаканы с крышками. Измерьте оставшуюся ширину для кофемашины и кофемолки. Оставьте свободный проход от витрины к выдаче.</p>
        <p>Когда один сотрудник и упаковывает десерт, и готовит кофе, отдельно замерьте время упаковки. Если очередь растёт именно там, дополнительная группа не ускорит выдачу. <a href="/guide/kofemashina-dlya-kofejni/#peak-load">Рассчитайте темп по чекам</a> и <a href="/guide/oborudovanie-dlya-kofejni/#opening-budget">оцените стоимость комплекта</a>.</p>
      </section>}
      {entry.slug === "kofe-s-soboj" && <section className="wrap section-tight solution-section">
        <div className="solution-heading"><h2>Что нужно для открытия точки кофе с собой</h2></div>
        <p>На АЗС и в магазине сначала решите, кто готовит напиток. <a href="/guide/rozhkovaya-kofemashina-ili-superavtomat/#azs">Сравнить работу с бариста и самообслуживание</a>.</p>
        <div className="solution-priorities">
          <article><h3>Приготовление</h3><p>Поставьте рядом кофемолку, весы, темпер и ёмкость для кофейного жмыха. Для одного рабочего места сравните <a href="/solutions/odnogruppnye-kofemashiny/">одногруппные машины</a>.</p></article>
          <article><h3>Молоко и вода</h3><p>Оставьте место под холодильник, питчеры, мойку и фильтр. До заказа проверьте, где пройдут подвод воды и слив, как менять картридж и открывать дверцу холодильника.</p></article>
          <article><h3>Выдача</h3><p>Разложите стаканы, крышки и держатели по размерам. Проверьте высоту самого большого стакана под рожком и выделите отдельное место для готовых заказов.</p></article>
        </div>
        <p><a href="/guide/oborudovanie-dlya-kofejni/#budget">Сравнить стоимость оборудования</a> · <a href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">Рассчитать место на стойке</a></p>
      </section>}
      {entry.slug === "pekarnya" && <div className="wrap solution-actions">
        <a className="btn" href="/guide/rozhkovaya-kofemashina-ili-superavtomat/">Рожковая или автоматическая?</a>
        <a className="btn" href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">Проверить место у витрины</a>
      </div>}
      {entry.slug === "set-kofeen" && <section className="wrap section-tight solution-section">
        <div className="solution-heading"><h2>Что включить в заявку на несколько адресов</h2></div>
        <p>Для каждого филиала укажите город, дату открытия, число рабочих мест и заказы за пиковые 15 минут. Приложите к внутренней спецификации схему стойки и согласуйте, кто принимает оборудование и обучает новую смену.</p>
        <p><a href="/guide/oborudovanie-dlya-kofejni/#counter">Проверить размеры стойки</a> · <a href="/guide/kofemashina-dlya-kofejni/#peak-load">Как оценить поток по чекам</a> · <a href="/service/">Сервис и обслуживание</a> · <a href="#project-request">Отправить описание точек</a></p>
      </section>}
      {entry.slug === "odnogruppnye-kofemashiny" && <div className="wrap solution-actions">
        <a className="btn" href="/guide/dvuhgruppnaya-kofemashina/">Когда нужны две группы</a>
        <a className="btn" href="/products/#group-choice">Сравнить размеры машин с одной, двумя и тремя группами</a>
        {mill && <a className="btn" href="/solutions/kofejnya/#coffee-sets">Комплекты с кофемолкой</a>}
        <a className="btn" href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">Рассчитать место на стойке</a>
      </div>}
      {!professional && entry.slug !== "ofis" && <section className="wrap section-tight solution-section"><div className="solution-heading"><p className="eyebrow">Что проверить</p><h2>{entry.focus}</h2></div><div className="solution-priorities">{entry.priorities.map((point, index) => <article key={point.title}><span>{String(index + 1).padStart(2, "0")}</span><h3>{point.title}</h3><p>{point.text}</p></article>)}</div></section>}


      {entry.slug === "kofejnya" && mill && <section id="coffee-sets" className="wrap section-tight solution-section">
        <div className="solution-heading">
          <p className="eyebrow">Машина и кофемолка</p>
          <h2>Сколько стоит комплект для кофейни?</h2>
          <p>В каждом комплекте двухгруппная кофемашина и отдельная кофемолка X-One. В сумму входят только эти две позиции.</p>
        </div>
        <div className="solution-sets">{coffeeSets.map(set => {
          const offer = editorialOffer(set.slug);
          if (!offer) return null;
          const { model, sku } = offer;
          return <article key={set.slug}>
            <p className="eyebrow">{set.title}</p>
            <h3>{model.name} · 2 группы + X-One</h3>
            <p>{set.text}</p>
            <p><a href={offer.href}>{model.name} · {sku.color}</a> — {money(sku.rrp)}</p>
            <p><a href={mill.url}>{mill.name}</a> — {money(mill.price)}</p>
            <strong>{money(sku.rrp + mill.price)}</strong>
            <p>{sku.free > 0 && mill.free > 0 ? "Обе позиции в наличии" : sku.free <= 0 && mill.free <= 0 ? "Комплект под заказ" : sku.free > 0 ? "Кофемолка под заказ" : "Кофемашина под заказ"}</p>
            {quoteLink(sku.code, true)}
          </article>;
        })}</div>
      </section>}
      {entry.slug === "kofejnya" && <section className="wrap section-tight solution-section"><div className="solution-heading"><p className="eyebrow">Выбор модели</p><h2>Сопоставьте исполнения Sanremo</h2></div><p>Для базовой кофейной стойки сравните <a href="/products/zoe/zoe-competition/">Sanremo Zoe Competition</a> и <a href="/products/d8/d8/">Sanremo D8</a>. Для работы с рецептами при разных температурах рассмотрите <a href="/products/d8/d8-pro/">Sanremo D8 PRO</a>, а для открытой стойки с мультибойлерной системой — <a href="/products/cafe-racer/">Sanremo Café Racer</a>. Если важно рассмотреть другую схему бойлеров, откройте семейство <a href="/products/f18/">F18</a>.</p><p>Перед выбором сверьте число групп, управление, габариты, питание и подключение с планом стойки. Общее <a href="/compare/">сравнение линеек Sanremo</a> поможет собрать различия в одном месте, а <a href="/guide/oborudovanie-dlya-kofejni/">список оборудования для кофейни</a> — учесть помол, воду и запуск.</p></section>}
      {professional && <><nav className="wrap solution-actions" aria-label="Выбор по числу групп">
        <a className="btn" href="/guide/dvuhgruppnaya-kofemashina/#power-choice">Сравнить две группы на 220 и 380 В</a>
        <a className="btn" href="/products/#group-choice">Сравнить габариты</a>
        <a className="btn" href="/products/?groups=2#catalog">Двухгруппные машины</a>
        <a className="btn" href="/products/?groups=3#catalog">Трёхгруппные машины</a>
      </nav>
      <section className="wrap section-tight solution-section">
        <h2>Как выбрать профессиональную кофемашину для бизнеса</h2>
        <p>Сравните две точки с одинаковыми продажами. В кофейне за утренние 15 минут заказали 20 чашек, в ресторане за те же 15 минут после обеда — 10. У бариста в первом случае в среднем 45 секунд на выдачу, во втором — 90. Если большая часть заказов приходится на капучино, на пробной смене проверьте ещё и скорость взбивания молока.</p>
        <p>Для кофейни с постоянным меню сравните <a href="/products/zoe/zoe-competition/">Zoe Competition</a> и <a href="/products/d8/d8/">D8</a> на две группы. Если требуется разная температура эспрессо на соседних группах, посмотрите <a href="/products/d8/d8-pro/">D8 PRO</a>. Для точки на 100 чашек в день используйте <a href="/guide/kofemashina-dlya-kofejni/#100-cups">сценарий выбора и расчёт пикового потока</a>.</p>
        <p><a href="/compare/sanremo-vs-rancilio-classe-5/">Сравнить Zoe и D8 с Classe 5 USB</a> · <a href="/guide/kofemashina-dlya-kofejni/#200-300-cups">Кофемашина на 200–300 чашек</a> · <a href="/guide/kofemashina-dlya-kofejni/#peak-load">Рассчитать свой темп выдачи</a> · <a href="/guide/oborudovanie-dlya-kofejni/#opening-budget">Оценить затраты на комплект с кофемолкой</a></p>
      </section><SeoPackageProfessional /></>}
      {!showModelsFirst && modelSection}
      {!commercial && usesSeoUpgrade && <SeoUpgradeBlock path={seoUpgradePath} includeIntro={false} includeFaq={false} />}
      {commercial && usesSeoUpgrade && <SeoUpgradeBlock path={seoUpgradePath} includeIntro={false} includeFaq={false} />}
      {cases.length > 0 && <section className="wrap section-tight solution-section"><div className="solution-heading"><p className="eyebrow">На практике</p><h2>Где работают Sanremo</h2></div><div className="solution-cases">{cases.map((item) => <a href={caseHref(item)} key={item.slug}><ResponsiveImage src={item.cover} alt={`${item.name.value}, ${item.city.value}`} width={800} height={600} sizes="(max-width: 620px) 100vw, 33vw" /><strong>{item.name.value}</strong><span>{item.city.value}{item.slug === "coffee-combo" ? " · 3 группы · 3 бариста" : ""}{item.model ? ` · ${item.model.value}` : ""}</span></a>)}</div><a href="/cases/">Все проекты</a></section>}
      <section className="wrap section-tight solution-section solution-next"><div><p className="eyebrow">Следующий шаг</p><h2>Сравните исполнение и условия покупки</h2><p>Выберите машину и её исполнение по числу групп, оснащению, размерам и подключению. Цена РРЦ и наличие показаны рядом с выбранной версией.</p>{!professional && <ul><li>Добавьте выбранную машину в корзину и оформите заказ. Оплата — по счёту.</li><li>До поставки подготовьте электропитание, воду, слив и место для кофемолки.</li><li>С дилером в своём регионе можно согласовать поставку, установку и запуск.</li></ul>}</div><div><a href="/order-terms/">Заказ и оплата</a><a href="/delivery/">Доставка и самовывоз</a><a href="/choose/">Подобрать кофемашину</a><a href="/leasing/">Кофемашина в лизинг</a><a href="/dealers/">Найти дилера</a></div></section>
      <section className="wrap section-tight solution-section"><div className="solution-heading"><p className="eyebrow">Ответы</p><h2>Частые вопросы</h2></div>{professional ? (
        <div className="guide-faq">
          {[...questions, ...packageQuestions].map(({ question, answer }) => <details key={question}>
            <summary>{question}</summary><p>{renderInline(answer, question)}</p>
          </details>)}
        </div>
      ) : <FaqBlock questions={questions} title="" schema={false} />}</section>
      {["kofejnya", "pekarnya", "kofe-s-soboj", "restoran", "set-kofeen"].includes(entry.slug) && <nav className="wrap solution-actions" aria-label="Стоимость проекта">
        {["restoran", "kofe-s-soboj", "kofejnya"].includes(entry.slug) && <a className="btn" href="/guide/dvuhgruppnaya-kofemashina/#power-choice">{entry.slug === "kofe-s-soboj" ? "Выбрать высоту группы под стакан" : "Проверить питание двухгруппной машины"}</a>}
        <a className="btn" href="/prices/#machine-budget">Выбрать машину по бюджету</a>
        <a className="btn" href="/guide/oborudovanie-dlya-kofejni/#opening-budget">Собрать смету оборудования</a>
        <a className="btn" href="/service/#service-cost">Оценить обслуживание</a>
      </nav>}
      <section id="project-request" style={{ scrollMarginTop: 100 }} className="wrap section-tight solution-section solution-request"><div><p className="eyebrow">Ваш проект</p><h2>Задать вопрос о модели</h2><p>Укажите город, формат и способ связи. Компания BIO подберёт исполнение и ближайшего дилера.</p></div><LeadForm form="contacts" className="solution-form" submitLabel="Отправить запрос"><input type="hidden" name="task" value={`Вопрос о кофемашине: ${entry.label}`} /><label className="field"><span>Имя</span><input name="name" required /></label><label className="field"><span>Телефон или e-mail</span><input name="contact" required /></label><label className="field"><span>Город</span><input name="city" /></label><label className="field"><span>Вопрос</span><textarea name="message" rows={4} placeholder={entry.slug === "set-kofeen" ? "Города, число точек, сроки запуска и нагрузка по адресам" : undefined} /></label><label className="leasing-consent"><input type="checkbox" name="consent" value="yes" required /><span>Согласен на <a href="/privacy/">обработку персональных данных</a></span></label></LeadForm></section>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema([...questions, ...packageQuestions.map(({ question, answer }) => ({ question, answer: answer.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") }))])) }} />
    </main><Footer /></>;
}
