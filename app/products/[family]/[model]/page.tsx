import { GroupRecipes } from "@/app/components/GroupRecipes";
import { RacerFinishReference } from "@/app/components/CommercialReference";
import { ModelEconomics } from "@/app/components/ModelEconomics";
import { ModelVisual } from "@/app/components/BusinessSelection";
import { CoreModelDecision } from "@/app/components/CoreModelDecision";
import { isStainlessZoe } from "@/lib/verified-product-facts.mjs";
import { verifiedCoreDimensions } from "@/lib/comparison-specifications";
import { StockedTwoGroup, stockedTwoGroup } from "@/app/components/StockedTwoGroup";
import { GroupOffers } from "@/app/components/GroupOffers";
import { NodeLinks } from "@/app/parts/NodeLinks";
import { partNodes, modelPartsPath, rowsForModel } from "@/app/parts/sections";
import { ProjectShelf } from "@/app/components/ProjectPath";
import { regionalDealerPath } from "@/lib/dealer-regions";
import { SelectionLinks } from "@/app/components/ModelCare";
import {executionModelName} from "@/lib/product-execution.mjs";
import SeoPackageD8Model from "@/app/components/SeoPackageD8Model";
import SeoPackageD8ProModel from "@/app/components/SeoPackageD8ProModel";
import { approvedQuestions } from "@/app/components/SeoPackageCopyBody";
import { seoPackageApprovedCopy } from "@/app/components/SeoPackageApprovedCopy";
import { modelSearchDescription, modelSearchImage, skuSearchDescription, skuProductPath, skuAvailability } from "@/lib/product-search";
import { showDescription } from "@/lib/product-card-copy";
import { pageMetadata } from "@/lib/page-metadata";
import { SeoUpgradeBlock } from "@/app/components/SeoUpgrade";
import type { Metadata } from "next";
import { pluralize } from "@/lib/format";
import { notFound } from "next/navigation";
import { Header, Footer } from "../../../components/Chrome";
import { ShowroomVisit } from "../../../components/ShowroomVisit";
import { Crumbs, Stock } from "../../../components/Bits";
import type { CardSku } from "./UnifiedProductCard";
import { variantsForImage } from "@/lib/responsive-images";
import UnifiedProductCard from "./UnifiedProductCard";
import { ResponsiveImage } from "../../../components/ResponsiveImage";
import { modelQuestions } from "@/lib/model-faq";
import { DocumentPages } from "@/app/documents/DocumentPages";
import { documentsForModel, fileSizeMb } from "@/lib/documents";
import { absoluteUrl, faqSchema, jsonLd, sanremoBrandSchema } from "@/lib/seo";
import {
  models,
  modelBySlug,
  modelsOfFamily,
  familyBySlug,
  skusOfModel,
  dealerCities,
  money,
  moneyPrecise,
  officialImageForModel,
  skuHeroMedia,
  catalogModels,
  stockUnitsOfModel,
  architectureForModel,
} from "@/lib/catalog";

type Props = { params: Promise<{ family: string; model: string }> };
const groupsLabel = (groups: number[]) => groups.length === 1
  ? `${groups[0]} ${pluralize(groups[0], "группа", "группы", "групп")}`
  : `${groups.join("/")} группы`;

export function generateStaticParams() {
  return models.map((m) => ({ family: m.family, model: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { model } = await params;
  const m = modelBySlug(model);
  if (!m) return {};
  const groups = m.groupsAvailable.length ? `, ${groupsLabel(m.groupsAvailable)}` : "";
  const title = m.slug === "d8" ? "Кофемашина Sanremo D8 — купить, цены на 1, 2 и 3 группы"
    : m.slug === "d8-pro" ? "Кофемашина Sanremo D8 PRO — купить, цены на 2 и 3 группы"
    : m.slug === "zoe-competition" ? "Кофемашина Sanremo Zoe Competition — купить, цена, 2 группы"
    : m.slug === "cafe-racer" ? "Кофемашина Sanremo Café Racer — купить, цены 2 и 3 группы"
    : `Sanremo ${m.name}${groups} — купить, цены и наличие`;
  const d8Description = m.slug === "d8"
    ? "Профессиональная рожковая кофемашина с общей настройкой температуры групп и цифровым таймером пролива."
    : m.slug === "d8-pro"
      ? "Профессиональная рожковая кофемашина с отдельной настройкой температуры каждой группы и цветными LCD-дисплеями."
      : undefined;
  const meta = pageMetadata(`/products/${m.family}/${m.slug}/`, {
    title,
    description: `Sanremo ${m.name}${groups}. ${m.slug === "you" ? "Одногруппная кофемашина с профилированием экстракции. Характеристики, инструкция в PDF и схемы." : d8Description ?? modelSearchDescription(m)} ${m.priceFrom ? `Цена от ${money(m.priceFrom)}.` : "Цена по запросу."} Наличие, дилеры и сервис в России.`,
  }, modelSearchImage(m) ?? undefined);
  const commercialCopy: Record<string,string> = {
    "zoe-competition": "Sanremo Zoe (Санремо Зое) Competition 2GR: электронные дозы, таймер, бойлер 7 л AISI 316L в новых артикулах.",
    d8: "Профессиональная кофемашина Sanremo D8 (Санремо Д8): один бойлер, PID, общая температура групп.",
    "d8-pro": "Sanremo D8 PRO: один бойлер, гибридные группы, раздельная температура и LCD.",
    "cafe-racer": "Профессиональная кофемашина Sanremo Café Racer: Racing, Naked, Full White, мультибойлер и PID.",
  };
  if (!commercialCopy[m.slug]) return meta;
  const stocked = skusOfModel(m.slug).filter(s=>s.groups===2&&s.free>0&&s.rrp>0).map(s=>s.rrp);
  const description = commercialCopy[m.slug] + (stocked.length ? ` Две группы в наличии от ${money(Math.min(...stocked))}.` : " Цены и сроки по артикулам.");
  return {...meta, description,openGraph:{...meta.openGraph,description},twitter:{...meta.twitter,description}};
}

const buyerIntro: Record<string, string> = {
  "zoe-competition": "Sanremo Zoe Competition 2GR подходит для классического меню кофейни с эспрессо, капучино и латте. Электронное дозирование и таймер помогают повторять объём пролива. У новых артикулов ZRC414 — бойлер 7 л из AISI 316L, у ряда прежних — 9 л. Выбирайте высоту группы, питание и актуальную цену по конкретному артикулу.",
  "cafe-racer": "Sanremo Café Racer — мультибойлерная профессиональная кофемашина для specialty-кофейни с двумя или тремя группами и PID-управлением. Двухгрупповый корпус занимает 877 × 702 мм по столешнице. Racing, Naked и Full White отличаются оформлением и конкретными артикулами. Сравните доступные исполнения по цене, подключению и цвету, а кофейную и паровую работу проверьте на собственном меню.",
};

export default async function ModelPage({ params }: Props) {
  const { family, model } = await params;
  const m = modelBySlug(model);
  if (!m || m.family !== family) notFound();
  const f = familyBySlug(family)!;

  const sk = skusOfModel(m.slug);
  const siblings = modelsOfFamily(family).filter((x) => x.slug !== m.slug);
  const modelParts = rowsForModel(m.slug);
  const cities = dealerCities().slice(0, 8);
  const currentLineSlug = m.family === "d8" ? "d8" : m.family === "zoe" ? "zoe-competition" : m.slug;
  const d8Copy = family === "d8" ? seoPackageApprovedCopy[`/products/d8/${m.slug}/`] : undefined;
  const questions = [...modelQuestions(m), ...(d8Copy ? approvedQuestions(d8Copy.path) : [])];
  const modelDocuments = documentsForModel(m.slug);

  // Flight reuses references; repeated specification blocks need only one payload.
  const sharedValues = new Map<string, unknown>();
  function shared<T>(value: T): T {
    const key = JSON.stringify(value);
    if (!sharedValues.has(key)) sharedValues.set(key, value);
    return sharedValues.get(key) as T;
  }
  // Serialize only the selected model's photo sources, without build checksums.
  function photoSources(src: string | null | undefined) {
    const entry = src && variantsForImage(src);
    if (!entry) return undefined;
    const source = ({ src, width }: { src: string; width: number }) => ({ src, width });
    return shared({ width: entry.width, height: entry.height, fallback: entry.fallback,
      webp: entry.webp.map(source), avif: entry.avif?.map(source) });
  }
  const pickerSkus: CardSku[] = sk.map((s) => ({
    code: s.code, vendorCode: s.vendorCode, groups: s.groups,
    groupHeight: s.groupHeight, color: s.color, colorHex: s.colorHex, edition: s.edition,
    options: shared(s.options), rrp: s.rrp, free: s.free,
    power: s.power, voltage: s.voltage, boilerTotal: s.boilerTotal,
    sizeNet: shared(verifiedCoreDimensions(s.model, s.groups, s.groupHeight) ??
      (s.model === "d8" || (s.model === "zoe-compact" && s.groups === 2) ? null : s.sizeNet)), weightNet: s.weightNet,
    secondaryProps: shared(s.model === "zoe-compact" && s.groups === 2
      ? [{ name: "Ширина корпуса", value: "530 мм" }, ...(s.secondaryProps ?? [])]
      : s.secondaryProps ?? []), descriptionBlocks: shared(showDescription(s.descriptionBlocks ?? [], s.description ?? "", m.name)),
    image: skuHeroMedia(s).image,
    photo: photoSources(skuHeroMedia(s).image),
    imageExact: skuHeroMedia(s).exact,
    imageWidth: skuHeroMedia(s).width,
    imageHeight: skuHeroMedia(s).height,
    imageCaption: skuHeroMedia(s).caption,
  }));

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    name: `Sanremo ${m.name}`,
    brand: sanremoBrandSchema(),
    category: "Профессиональные рожковые кофемашины",
    description: `Sanremo ${m.name}. ${modelSearchDescription(m)}`,
    image: modelSearchImage(m) ? absoluteUrl(modelSearchImage(m)!) : undefined,
    url: absoluteUrl(`/products/${family}/${m.slug}/`),
    "@id": absoluteUrl(`/products/${family}/${m.slug}/#product-group`),
    productGroupID: m.slug,
    variesBy: ["https://schema.org/color", "https://schema.org/size"],
    hasVariant: sk.map((s) => ({
      "@type": "Product", name: `Sanremo ${executionModelName(s.model,m.name,s.groups)} — ${s.title} · код ${s.code}`,
      description: skuSearchDescription(s),
      "@id": absoluteUrl(skuProductPath(s)) + "#product",
      sku: s.code,
      mpn: s.vendorCode && /^[A-Za-z0-9._-]+$/.test(s.vendorCode) ? s.vendorCode : undefined,
      brand: sanremoBrandSchema(),
      image: skuHeroMedia(s).exact && skuHeroMedia(s).image ? absoluteUrl(skuHeroMedia(s).image!) : undefined,
      color: s.color ?? undefined,
      size: s.groups ? `${s.groups} ${pluralize(s.groups, "группа", "группы", "групп")}` : undefined,
      additionalProperty: ["zoe-competition", "d8", "d8-pro", "cafe-racer"].includes(m.slug) ? [
        ...(m.slug === "zoe-competition" && (isStainlessZoe(s) || s.groups === 2 && s.boilerTotal === "9") ? [{ "@type": "PropertyValue", name: "Объём бойлера", value: s.boilerTotal, unitText: "л" }] : []),
        ...(isStainlessZoe(s) ? [{ "@type": "PropertyValue", name: "Материал бойлера", value: "AISI 316L" }] : []),
        ...(["d8", "d8-pro"].includes(m.slug) ? [{ "@type": "PropertyValue", name: "Архитектура бойлеров", value: "Один бойлер, гибридные группы" }, { "@type": "PropertyValue", name: "Настройка температуры групп", value: m.slug === "d8-pro" ? "Отдельная для каждой группы" : "Общая" }] : []),
        ...(m.slug === "d8-pro" ? [
          { "@type": "PropertyValue", name: "Температура группы", minValue: 90, maxValue: 98, unitText: "°C" },
          { "@type": "PropertyValue", name: "Шаг настройки температуры группы", value: 1, unitText: "°C" },
        ] : []),
        ...(s.groupHeight ? [{ "@type": "PropertyValue", name: "Высота группы", value: s.groupHeight }] : []),
        ...(s.voltage ? [{ "@type": "PropertyValue", name: "Напряжение", value: s.voltage, unitText: "В" }] : []),
        ...(s.power ? [{ "@type": "PropertyValue", name: "Мощность", value: s.power, unitText: "кВт" }] : []),
        ...(m.slug === "cafe-racer" && s.edition ? [{ "@type": "PropertyValue", name: "Отделка", value: s.edition }] : []),
      ] : undefined,
      url: absoluteUrl(skuProductPath(s)),
      offers: s.rrp > 0 ? { "@type": "Offer", price: s.rrp, priceCurrency: "RUB",
        url: absoluteUrl(skuProductPath(s)),
        availability: skuAvailability(s),
        seller: { "@type": "Organization", name: "BIO", url: absoluteUrl("/") },
      } : undefined,
    })),
  };

  return (
    <>
      <Header active="/products" />
      <Crumbs
        items={[
          { href: "/", label: "Главная" },
          { href: "/products/", label: "Кофемашины" },
          ...(f.name !== m.name ? [{ href: `/products/${family}/`, label: f.name }] : []),
          { label: m.name },
        ]}
      />
      <main>
        <section className="wrap unified-product-shell">
          <UnifiedProductCard skus={pickerSkus} modelName={m.name} modelSlug={m.slug} familyName={f.name} territory={d8Copy?.intro ?? buyerIntro[m.slug] ?? modelSearchDescription(m)} architecture={architectureForModel(m)} />
        </section>

        {["zoe-competition", "d8", "d8-pro", "cafe-racer"].includes(m.slug) &&
          <StockedTwoGroup offers={stockedTwoGroup(sk)} title={`${m.name} на 2 группы на складе`} />}
        {m.slug === "zoe-competition" && <section className="wrap section-tight" id="zoe-boilers" style={{ scrollMarginTop: 120 }}>
          <h2>Sanremo Zoe Competition 2GR: бойлеры 7 и 9 литров</h2>
          <p>Исполнения на платформе ZRC414 оснащены бойлером 7 л из нержавеющей стали AISI 316L. У ряда предшествующих двухгрупповых версий объём 9 л. Выбирайте по артикулу, высоте группы и параметрам электропитания.</p>
          <div className="solution-table-scroll"><table className="data solution-table"><thead><tr><th>Артикул</th><th>Бойлер, л</th><th>Цена</th><th>Наличие</th></tr></thead><tbody>{sk.filter(s => s.groups === 2 && s.boilerTotal && (isStainlessZoe(s) || s.boilerTotal === "9")).map(s => <tr key={s.code}><td data-label="Артикул"><a href={skuProductPath(s)}>{s.vendorCode || s.code}</a></td><td data-label="Бойлер">{s.boilerTotal} л{isStainlessZoe(s) ? " · AISI 316L" : ""}</td><td data-label="Цена">{s.rrp > 0 ? money(s.rrp) : "По запросу"}</td><td data-label="Наличие"><Stock status={s.availability} free={s.free} /></td></tr>)}</tbody></table></div>
          <p><a href="/guide/kofemashina-dlya-kofejni/#100-cups">Выбор кофемашины на 100 чашек в день</a></p>
        </section>}
        {m.slug === "d8" && <GroupOffers slug={m.slug} name="Sanremo D8" groups={[1, 2, 3]} />}
        {m.slug === "d8-pro" && <GroupOffers slug={m.slug} name="Sanremo D8 PRO" groups={[2, 3]} />}
        {m.slug === "d8-pro" && <section className="wrap section-tight" id="d8-pro-recipes" style={{ scrollMarginTop: 120 }}>
          <h2>Как настроить две температуры на Sanremo D8 PRO</h2>
          <p>Sanremo D8 PRO использует один общий бойлер и гибридные группы. Температуру каждой группы можно задать отдельно от 90 до 98 °C с шагом 1 °C. Заводская настройка групп — 93 °C.</p>
          <GroupRecipes />
          <div className="solution-table-scroll"><table className="data solution-table"><thead><tr><th>Исполнение</th><th>Рабочая задача</th><th>Размер корпуса</th></tr></thead><tbody><tr><td data-label="Исполнение"><a href="#group-offers">D8 PRO 2GR</a></td><td data-label="Задача">Два рецепта на соседних группах</td><td data-label="Размер">807 × 554 мм (Ш × Г)</td></tr><tr><td data-label="Исполнение"><a href="#group-offers">D8 PRO 3GR</a></td><td data-label="Задача">Дополнительное рабочее место при плотной очереди</td><td data-label="Размер">1037 × 554 мм (Ш × Г)</td></tr></tbody></table></div>
          <p>Перед покупкой подготовьте на своём зерне две серии заказов и проверьте, удобно ли менять настройки, ставить чашки и взбивать молоко. <a href="/documents/d8-pro/d8-pro-manual-eng-ru.pdf">Инструкция D8 PRO</a> · <a href="/products/d8/d8/">Сравнить с D8</a> · <a href="/guide/kofemashina-dlya-kofejni/#200-300-cups">Рассчитать пиковую нагрузку</a>.</p>
        </section>}
        {family === "d8" && <nav className="wrap solution-actions" aria-label="Сравнение моделей D8">
          <a className="btn" href="/products/d8/#d8-comparison">Сравнить D8 и D8 PRO</a>
          <a className="btn" href={m.slug === "d8" ? "/compare/sanremo-vs-carimali/" : "/compare/sanremo-vs-la-marzocco-linea/"}>{m.slug === "d8" ? "Сравнить с Carimali" : "Сравнить с La Marzocco"}</a>
          {m.slug === "d8" ? <a className="btn" href="/products/d8/d8-pro/#group-offers">Цены Sanremo D8 PRO · 2 и 3 группы</a>
            : <a className="btn" href="/products/d8/d8/#group-offers">Цены Sanremo D8 · 1–3 группы</a>}
        </nav>}
        {m.slug === "zoe-competition" && <nav className="wrap solution-actions" aria-label="Сравнение версий Zoe">
          <a className="btn" href="/products/zoe/">Все кофемашины Sanremo Zoe</a>
          <a className="btn" href="/products/zoe/zoe-compact/">Сравнить с Zoe Compact</a>
          <a className="btn" href="/compare/sanremo-vs-nuova-simonelli-appia/">Сравнить с Appia Life</a>
          <a className="btn" href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">Проверить место на стойке</a>
          <a className="btn" href="/compare/sanremo-vs-rancilio-classe-5/">Сравнить с Rancilio Classe 5</a>
        </nav>}
        {m.slug === "f18-sb" && <GroupOffers slug={m.slug} name="Sanremo F18 SB" groups={[2, 3]} />}

        {m.slug === "you" && <nav className="wrap solution-actions" aria-label="Документация YOU">
          <a href="/documents/you/you-eng.pdf">Инструкция Sanremo YOU · PDF, 18 МБ</a>
          <a href="/documents/?model=you">Схемы и документы YOU</a>
          <a href="/service/?model=you#request">Обслуживание YOU</a>
        </nav>}
        {m.slug === "cafe-racer" && <nav className="wrap solution-actions" aria-label="Выбор Café Racer для кофейни">
          <a className="btn" href="/products/cafe-racer/">Sanremo Café Racer · обзор линейки</a>
          <a className="btn" href="/compare/sanremo-vs-victoria-arduino-eagle-one/">Сравнить с Eagle One</a>
          <a className="btn" href="/compare/sanremo-vs-la-marzocco-linea/#racer-linea-pb">Сравнить с Linea PB</a>
          <a className="btn" href="/guide/dvuhgruppnaya-kofemashina/#counter-depth">Проверить место на стойке</a>
        </nav>}
        <CoreModelDecision slug={m.slug} />
        <ModelVisual slug={m.slug} />
        <ModelEconomics slug={m.slug} />
        {m.slug === "cafe-racer" && <RacerFinishReference />}
        <ProjectShelf family={family} modelPage />
        {m.slug === "f18-sb" && <SeoUpgradeBlock path={`/products/${family}/${m.slug}/`} includeFaq={false} />}
        {m.slug === "d8" && <SeoPackageD8Model />}
        {m.slug === "d8-pro" && <SeoPackageD8ProModel />}
        <div className="wrap"><SelectionLinks slug={m.slug} /></div>

        {/* 7.2.6 — сравнение версий в семействе */}
        {siblings.length > 0 && (
          <section className="section bg-cream">
            <div className="wrap">
              <div className="sec-head">
                <div>
                  <p className="eyebrow">Внутри семейства</p>
                  <h2>{m.name} и другие версии {f.name}</h2>
                </div>
                <p className="small" style={{ maxWidth: "54ch" }}>
                  Сравниваем конкретные исполнения и объясняем, за какие функции есть смысл
                  доплачивать именно в вашем сценарии.
                </p>
              </div>
              <div className="table-scroll">
                <table className="data">
                  <thead>
                    <tr>
                      <th>Параметр</th>
                      <th>{m.name}</th>
                      {siblings.map((s) => <th key={s.slug}>{s.name}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    <CmpRow label="Версия" a={m.version ?? "—"} rest={siblings.map((s) => s.version ?? "—")} />
                    <CmpRow label="Групп" a={m.groupsAvailable.join(" / ")} rest={siblings.map((s) => s.groupsAvailable.join(" / "))} />
                    <CmpRow label="Конфигураций в РФ" a={String(m.skuCount)} rest={siblings.map((s) => String(s.skuCount))} />
                    <CmpRow label="Опции" a={m.optionsAvailable.join(", ") || "—"} rest={siblings.map((s) => s.optionsAvailable.join(", ") || "—")} />
                    <CmpRow label="Цена от" a={money(m.priceFrom)} rest={siblings.map((s) => money(s.priceFrom))} />
                    <CmpRow label="На складе в Москве" a={String(stockUnitsOfModel(m.slug))} rest={siblings.map((s) => String(stockUnitsOfModel(s.slug)))} />
                    <CmpRow
                      label="Карточка"
                      a="—"
                      rest={siblings.map((s) => s.slug)}
                      linkFamily={family}
                    />
                  </tbody>
                </table>
              </div>
              {d8Copy && <p><a href="/solutions/kofejnya/">Подобрать кофемашину для кофейни</a></p>}
            </div>
          </section>
        )}

        {/* 7.2.8 — сервис и запчасти */}
        <section className="section bg-gray" id="model-care" style={{ scrollMarginTop: 120 }}>
          <div className="wrap">
            <div className="sec-head">
              <div>
                <p className="eyebrow">Владение</p>
                <h2>Сервис, расходники и запчасти для {m.name}</h2>
              </div>
              <p className="small" style={{ maxWidth: "54ch" }}>Запчастей для модели: <b>{modelParts.length}</b>.</p>
            </div>
            {modelParts.length > 0 ? (
              <div className="table-scroll solution-table-scroll">
                <table className="data solution-table">
                  <thead>
                    <tr>
                      <th>Артикул</th>
                      <th>Наименование</th>
                      <th>Узел</th>
                      <th className="num">Цена</th>
                      <th>Статус</th>
                    </tr>
                  </thead>
                  <tbody>
                    {modelParts.slice(0, 10).map((p) => (
                      <tr key={p.code}>
                        <td data-label="Артикул" className="tiny sku">
                          <a className="link-arrow" href={modelPartsPath(m.slug, String(p.article || p.code))}>
                            {p.article || p.code}
                          </a>
                        </td>
                        <td data-label="Деталь">{p.name}</td>
                        <td data-label="Узел" className="tiny">{p.node}</td>
                        <td data-label="Цена" className="num">{moneyPrecise(p.rrp)}</td>
                        <td data-label="Статус"><Stock status={p.availability} free={p.stock} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty">
                <p className="small" style={{ margin: 0 }}>
                  Для подбора детали укажите узел и серийный номер кофемашины в заявке.
                </p>
              </div>
            )}
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 20 }}>
              <a className="btn" href={modelPartsPath(m.slug)}>{modelParts.length ? "Все запчасти модели" : "Подобрать деталь"}</a>
              <a className="btn" href={`/service/?model=${m.slug}#request`}>Сервисное обращение</a>
              {family === "d8" && <a className="btn" href="/guide/ezhednevnaya-chistka-sanremo-d8/">Ежедневная чистка {m.name}</a>}
            </div>
            <NodeLinks nodes={partNodes(m.slug)} model={m.slug} label={`Запчасти ${m.name} по узлам`} />
          </div>
        </section>

        {["you", "d8", "zoe-compact", "f18-sb"].includes(m.slug) && (
          <div className="wrap section-tight">
            <h2>Как оценить нагрузку на {m.name}</h2>
            <div className="solution-actions">
              {m.slug !== "f18-sb" && <a className="btn" href="/solutions/ofis/#station-quote">Кофейная станция для офиса с бариста</a>}
              {m.slug !== "you" && <a className="btn" href="/solutions/otel/#station-quote">Стойка для завтраков в отеле</a>}
            </div>
          </div>
        )}

        {/* 7.2.10 — документы */}
        {modelDocuments.length > 0 && (
          <section className="section wrap">
            <div className="sec-head">
              <div>
                <p className="eyebrow">Документы</p>
                <h2>Инструкции, схемы и декларации</h2>
              </div>
              <p className="lead">Файлы для {m.name} можно скачать без запроса и регистрации.</p>
            </div>
            <ul className="model-documents">{modelDocuments.map((document) => <li key={document.id}>
              <span><b>{document.name}</b><small>{document.type}</small><DocumentPages href={document.href} /></span>
              <a className="link-arrow" href={document.href} download>Скачать PDF · {fileSizeMb(document.bytes)}</a>
            </li>)}</ul>
            <p style={{ marginTop: 20 }}><a href={`/documents/?model=${m.slug}`}>Все документы для {m.name} →</a></p>
          </section>
        )}

        {/* 7.2.11 — FAQ + дилеры */}
        <section className="section bg-petrol">
          <div className="wrap" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.2fr) minmax(0,1fr)", gap: "clamp(24px,4vw,64px)" }}>
            <div>
              <p className="eyebrow">Частые вопросы</p>
              <h2 style={{ marginBottom: 24 }}>О покупке и эксплуатации {m.name}</h2>
              {questions.map(({ question, answer }) => (
                <details key={question} style={{ borderTop: "1px solid var(--line-strong)", padding: "14px 0" }}>
                  <summary style={{ cursor: "pointer", fontFamily: "var(--sans)", fontWeight: 600, fontSize: 15.5 }}>{question}</summary>
                  <p className="small" style={{ margin: "10px 0 0" }}>{answer}</p>
                </details>
              ))}
              <p style={{ marginTop: 20 }}><a href="/faq/">Все вопросы о покупке и сервисе →</a></p>
            </div>
            <div>
              <p className="eyebrow">Где купить</p>
              <h3 style={{ marginBottom: 16 }}>Дилеры в вашем регионе</h3>
              <div className="chips">
                {cities.map((c) => (
                  <a className="tag" key={c.city} href={regionalDealerPath(c.city)} style={{ textDecoration: "none" }}>
                    {c.city} · {c.count}
                  </a>
                ))}
              </div>
              <a className="btn btn-block btn-solid" style={{ marginTop: 20 }} href="/dealers/">Все дилеры</a>
            </div>
          </div>
        </section>

        {/* 7.2.12 — весь модельный ряд */}
        <section className="section wrap">
          <div className="sec-head">
            <div>
              <p className="eyebrow">Каталог Sanremo</p>
              <h2>Весь модельный ряд Sanremo</h2>
            </div>
            <p className="small" style={{ maxWidth: "54ch" }}>
              Остальные шесть линеек бренда — от рациональной базы до флагманских инструментов
              контроля и профилирования.
            </p>
          </div>
          <div className="grid g3 lineup-related-grid">
            {catalogModels
              .filter((x) => x.slug !== currentLineSlug)
              .map((x) => (
                <article className={`card lineup-related-card${x.slug === "opera" ? " is-opera" : ""}`} key={x.slug}>
                  <div className="card-media">
                    <ResponsiveImage src={modelSearchImage(x) ?? officialImageForModel(x.slug)!} alt={`Sanremo ${x.name}`} width={1536} height={864} sizes="(max-width: 620px) 100vw, 33vw" />
                  </div>
                  <div className="card-body">
                    <p className="eyebrow" style={{ margin: 0 }}>{familyBySlug(x.family)!.name}</p>
                    <h3><a href={`/products/${x.family}/${x.slug}/`}>{x.name}</a></h3>
                    <p className="small" style={{ margin: 0 }}>{familyBySlug(x.family)!.tagline}</p>
                    <div className="card-foot">
                      <div>
                        <span className="price-from">Цена от</span>
                        <span className="price num" style={{ fontSize: 19 }}>{money(x.priceFrom)}</span>
                      </div>
                      <a className="link-arrow" href={`/products/${x.family}/${x.slug}/`} aria-label={`Открыть Sanremo ${x.name}`}>Открыть →</a>
                    </div>
                  </div>
                </article>
              ))}
          </div>
        </section>

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(productSchema) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema(questions)) }} />
      </main>
      <ShowroomVisit />
      <Footer />
    </>
  );
}

function CmpRow({
  label, a, rest, linkFamily,
}: { label: string; a: string; rest: string[]; linkFamily?: string }) {
  return (
    <tr>
      <td style={{ color: "var(--muted)" }}>{label}</td>
      <td><b>{a}</b></td>
      {rest.map((r, i) =>
        linkFamily ? (
          <td key={i}><a className="link-arrow" href={`/products/${linkFamily}/${r}/`}>Открыть →</a></td>
        ) : (
          <td key={i}>{r}</td>
        )
      )}
    </tr>
  );
}
