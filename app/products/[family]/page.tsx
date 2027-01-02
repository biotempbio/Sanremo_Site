import { TemperatureReference } from "@/app/components/CommercialReference";
import { StockedTwoGroup, stockedTwoGroup } from "@/app/components/StockedTwoGroup";
import { byModel, partPath } from "@/app/parts/sections";
import { variantsForImage } from "@/lib/responsive-images";
import { RequestLink } from "@/app/components/RequestLink";
import { ProjectShelf } from "@/app/components/ProjectPath";
import { FamilyCare } from "@/app/components/ModelCare";
import FamilyTrials from "@/app/components/FamilyTrials";
import FamilyChoice from "@/app/components/FamilyChoice";
import SeoPackageD8Family from "@/app/components/SeoPackageD8Family";
import { approvedQuestions } from "@/app/components/SeoPackageCopyBody";
import { seoPackageApprovedCopy } from "@/app/components/SeoPackageApprovedCopy";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Header, Footer } from "../../components/Chrome";
import { ShowroomVisit } from "../../components/ShowroomVisit";
import { Crumbs, Stock } from "../../components/Bits";
import SkuImage from "../../components/SkuImage";
import { ResponsiveImage } from "../../components/ResponsiveImage";
import { FaqBlock } from "../../components/GuideBlocks";
import { familyQuestions } from "@/lib/model-faq";
import { itemList, jsonLd } from "@/lib/seo";
import { familySearchCopy, familyPriceDescription, machineOfferCatalog, modelSearchImage } from "@/lib/product-search";
import { casesForFamily } from "@/lib/cases";
import { CaseCard } from "../../cases/CaseCard";
import { stockSummary } from "@/lib/format";
import { initialGroup } from "../catalogSelection.mjs";
import { compareEditorialSkus, editorialOffer } from "@/lib/editorial-offers";
import { skuProductPath } from "@/lib/product-search";
import { SeoUpgradeBlock } from "@/app/components/SeoUpgrade";
import {
  families,
  familyBySlug,
  modelsOfFamily,
  skusOfModel,
  stockUnitsOfModel,
  money,
  kw,
  officialImageForFamily,
  architectureForModel,
} from "@/lib/catalog";

type Props = { params: Promise<{ family: string }> };

export function generateStaticParams() {
  return families.map((f) => ({ family: f.slug }));
}

// Two-group drawings in lib/comparison-specifications.ts, D8 and YOU in
// lib/counter-machines.ts, F18 SB brochure p. 4, Café Racer widths in FamilyChoice.
function CounterFit({ family }: { family: string }) {
  switch (family) {
    case "zoe":
      return <p className="small">У двухгруппной Zoe Competition Tall корпус шириной 720 мм, глубиной 524 мм и высотой 570 мм. Если над машиной полка, оставьте место для чашек. <a href="/guide/dvuhgruppnaya-kofemashina/">Как выбрать машину на две группы</a></p>;
    case "d8":
      return <p className="small">У D8 переход с двух групп на три добавляет 228 мм к ширине корпуса (808 и 1036 мм). Глубина обеих версий — 555 мм. <a href="/guide/oborudovanie-dlya-kofejni/#counter">Сколько места останется на стойке</a></p>;
    case "f18":
      return <p className="small">Двухгруппные F18 SB и F18 MB отличаются по ширине всего на 1 мм (901 и 902 мм). Глубина обеих машин — 646,5 мм. <a href="/guide/multiboylernaya-kofemashina/">Когда нужны разные температуры пролива</a></p>;
    case "cafe-racer":
      return <p className="small">Трёхгруппная Café Racer шире двухгруппной на 180 мм. Проверьте, останется ли место для весов и питчера. <a href="/guide/dvuhgruppnaya-kofemashina/">Как проверить, хватит ли двух групп в час пик</a></p>;
    case "you":
      return <p className="small">Корпус Sanremo YOU занимает 328 мм по ширине и 503 мм в глубину. Разметьте этот прямоугольник на столешнице и проверьте, где будете наполнять рожок. <a href="/guide/oborudovanie-dlya-kofejni/#counter">Рассчитать место для машины и кофемолки</a></p>;
    default:
      return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { family } = await params;
  const f = familyBySlug(family);
  if (!f) return {};
  const entries = modelsOfFamily(family).flatMap((model) => skusOfModel(model.slug));
  const meta = pageMetadata(`/products/${family}/`, {
    title: family === "d8" ? "Sanremo D8 и D8 PRO — сравнение кофемашин и выбор модели" : family === "zoe" ? "Кофемашины Sanremo Zoe — Competition, Compact, SED, SAP" : family === "cafe-racer" ? "Кофемашина Sanremo Café Racer (Cafe Racer) — цены и наличие" : `Кофемашина Sanremo ${f.name} — цены и наличие в России`,
    description: familyPriceDescription(f, entries),
  }, officialImageForFamily(f.slug) ?? undefined);
  if (!["zoe", "d8", "cafe-racer"].includes(family)) return meta;
  const description = familyPriceDescription(f, entries);
  return { ...meta, description, openGraph: { ...meta.openGraph, description }, twitter: { ...meta.twitter, description } };
}

export default async function FamilyPage({ params }: Props) {
  const { family } = await params;
  const f = familyBySlug(family);
  if (!f) notFound();

  const fmodels = modelsOfFamily(family);
  const allSkus = fmodels.flatMap((m) => skusOfModel(m.slug));
  const coreOffers = family === "zoe"
    ? stockedTwoGroup(allSkus.filter(sku => sku.model === "zoe-competition"))
    : ["d8", "cafe-racer"].includes(family) ? stockedTwoGroup(allSkus) : [];
  const coreTitle = family === "zoe" ? "Zoe Competition на 2 группы со склада" : family === "d8" ? "D8 и D8 PRO на 2 группы на складе" : "Café Racer на 2 группы на складе";
  const firstOffer = allSkus.filter(s => s.rrp > 0).sort(compareEditorialSkus)[0];
  const colors = [...new Map(allSkus.filter((s) => s.color).map((s) => [s.color!, s.colorHex!])).entries()];
  const familyCases = casesForFamily(family).sort((a,b) => Number(!!b.page) - Number(!!a.page));
  const d8Copy = family === "d8" ? seoPackageApprovedCopy["/products/d8/"] : undefined;
  const familyFaq = [...familyQuestions(f, fmodels, allSkus), ...(d8Copy ? approvedQuestions(d8Copy.path) : [])];
  const searchCopy = familySearchCopy(f);
  const hero = variantsForImage(officialImageForFamily(f.slug) ?? "");
  const candidates = hero?.avif?.length ? hero.avif : hero?.webp;
  const heroSizes = family === "d8" ? "(max-width: 900px) 800px, 1200px" : "(max-width: 900px) 100vw, 50vw";
  const offerCatalog = machineOfferCatalog(`Кофемашины Sanremo ${f.name}: исполнения`, allSkus, f);


  return (
    <>
      <Header active="/products" />
      <Crumbs
        items={[
          { href: "/", label: "Главная" },
          { href: "/products/", label: "Кофемашины" },
          { label: f.name },
        ]}
      />
      <main>
        {/* Первый экран семейства */}
        <section>
          <div className="module a">
            <div className="module-photo" style={{ minHeight: family === "d8" ? 280 : 420, height: family === "d8" ? "clamp(280px, 30vw, 420px)" : undefined }}>
              {candidates?.length ? <link rel="preload" as="image" type={hero?.avif?.length ? "image/avif" : "image/webp"} fetchPriority="high"
                imageSrcSet={candidates.map(v => v.src + " " + v.width + "w").join(", ")} imageSizes={heroSizes} /> : null}
              <ResponsiveImage src={officialImageForFamily(f.slug) ?? ""} alt={family === "d8" ? "Семейство Sanremo D8 и D8 PRO" : `Sanremo ${f.name}`} width={family === "d8" ? 1500 : 1536} height={family === "d8" ? 559 : 864} priority sizes={heroSizes} />
            </div>
            <div className="module-copy">
              <p className="eyebrow">Линейка · {f.architecture}</p>
              <h1>Кофемашины Sanremo {f.name}{family === "d8" ? " и D8 PRO" : ""}</h1>
              {family === "zoe" || family === "cafe-racer"
                ? <a className="plaque plaque-lg" href={family === "zoe" ? "#family-prices" : "#racer-or-pro"}>
                    {family === "zoe" ? "Сравнить цены и подключение Zoe" : "Когда выбрать Café Racer вместо D8 PRO?"}
                  </a>
                : <span className="plaque plaque-lg">{family === "f18" ? "F18 SB или F18 MB?" : family === "d8" ? "Одна температура или две разные?" : f.tagline}</span>}
              <p className="lead">{d8Copy?.intro ?? searchCopy.intro}</p>
              {family === "d8" ? <nav className="chips" aria-label="Выбор D8 по температуре" style={{margin: "6px 0 20px"}}>
                <a className="btn btn-sm" style={{minHeight:44}} href="/products/d8/d8/">D8 · 1–3 группы · общая температура</a>
                <a className="btn btn-sm" style={{minHeight:44}} href="/products/d8/d8-pro/">D8 PRO · 2–3 группы · раздельная температура</a>
                <a className="btn btn-sm" style={{minHeight:44}} href="/compare/#d8-price-gap">Разница в цене D8 и D8 PRO →</a>
              </nav> : <div className="chips" style={{ margin: "6px 0 20px" }}>
                {["f18", "you"].includes(family) ? fmodels.map(model =>
                  <a key={model.slug} className="btn btn-sm" style={{minHeight:44}} href={`/products/${family}/${model.slug}/`}>
                    {model.name} · {model.slug === "you" ? "1 группа" : "2–3 группы"}
                  </a>
                ) : f.scenarios.map((s) => <span className="tag tag-solid" key={s}>{s}</span>)}
              </div>}
              <div className="grid g3" style={{ gap: 14, marginBottom: 24 }}>
                <Fact k="Моделей" v={String(fmodels.length)} />
                <Fact k="Исполнений" v={String(allSkus.length)} />
                {firstOffer && <Fact k={firstOffer.free > 0 ? "Со склада от" : "Под заказ от"} v={money(firstOffer.rrp)} />}
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <a className="btn btn-solid" href={coreOffers.length ? "#stocked-two-group" : "#family-models"}>
                  {coreOffers.length ? "Двухгрупповые на складе" : "Смотреть цены и исполнения"}
                </a>
                {coreOffers.length > 0 && <a className="btn" href="#family-models">Все версии линейки</a>}
                {family === "zoe" && <a className="btn" href="/products/zoe/zoe-competition/">Zoe Competition — цены и характеристики</a>}
                {family === "zoe" && <a className="btn" href="#zoe-grinder-space">Рассчитать место под кофемолку</a>}
                {family === "cafe-racer" && <a className="btn" href="/products/cafe-racer/cafe-racer/#racer-finishes">Racing, Naked и другие отделки — цены</a>}
                {(["zoe","d8","cafe-racer"].includes(family)) && <a className="btn" href="/compare/#commercial-reference">Сравнить двухгрупповые модели</a>}
                <RequestLink className="btn" origin="family" model={fmodels.length === 1 ? fmodels[0].name : undefined}
                  task={`Интересует Sanremo ${f.name}. Прошу предложить доступные исполнения, указать стоимость, требования к подключению и срок доставки.`}>Запросить предложение</RequestLink>
                <a className="btn" href="/dealers/">Где купить</a>
                <a className="btn" href={`/leasing/?model=${encodeURIComponent(f.name)}#leasing-request`}>Купить в лизинг</a>
              </div>
              <ul className="family-trust-details"><li>Гарантия 12 месяцев с даты продажи</li><li>Со склада в Москве или под заказ из Италии за 6–8 недель</li><li>Покупка в лизинг</li><li>Дилеры и сервис по всей России</li></ul>
            </div>
          </div>
        </section>


        <StockedTwoGroup offers={coreOffers} title={coreTitle} />
        <FamilyChoice family={family} />
        {family !== "zoe" && <FamilyTrials family={family} />}
        {family === "d8" && <TemperatureReference />}
        {d8Copy ? <SeoPackageD8Family /> : !["zoe", "f18", "opera", "you", "cafe-racer"].includes(family) && <section className="wrap section-tight guide-decision">
          <div><p className="eyebrow">Для каких задач</p><h2>Кому подходит {f.name}</h2>
            <p>{f.scenarios.join(", ")}. Проверьте число групп, архитектуру и условия вашей площадки по выбранной версии.</p></div>
          <div><p className="eyebrow">Выбор исполнения</p><h2>Как выбрать {f.name}</h2>
            <p>{searchCopy.selection}</p><a href="/guide/linejki-sanremo/">Сравнить линейки →</a></div>
        </section>}

        {/* Модели внутри семейства */}
        <section className="section wrap" id="family-models">
          <div className="sec-head">
            <div>
              <p className="eyebrow">Что доступно в России</p>
              <h2>{family === "d8" ? "Цены и исполнения Sanremo D8 и D8 PRO" :
                family === "f18" ? "Цены и исполнения F18 SB и F18 MB" :
                family === "you" ? "Цены и исполнения Sanremo YOU" : "Модели и версии"}</h2>
            </div>
            <p className="small" style={{ maxWidth: "56ch" }}>
              Сравните <a href="#family-prices">цены, мощность и напряжение всех исполнений</a>. Выберите строку с нужным цветом и числом групп, чтобы запросить предложение.
            </p>
          </div>
          <div className="grid g3">
            {fmodels.map((m) => {
              const sk = skusOfModel(m.slug);
              const stockUnits = stockUnitsOfModel(m.slug);
              const offer = editorialOffer(m.slug, initialGroup(sk, m.slug) ?? undefined);
              const hero = offer?.sku ?? sk.find((s) => s.free > 0) ?? sk[0];
              const href = offer?.href ?? `/products/${family}/${m.slug}/`;
              return (
                <article className="card catalog-card" key={m.slug}>
                  <a className="card-visual catalog-card-visual" href={href} aria-label={`Открыть ${m.name}`}>
                    <SkuImage src={offer ? offer.image : modelSearchImage(m)} alt={`Sanremo ${m.name}${offer ? ` · ${offer.sku.groups} гр.` : ""}`} groups={hero?.groups} color={hero?.colorHex} fit="contain" eager={false} />
                  </a>
                  <div className="card-body">
                    <h3><a href={href}>{m.name}</a></h3>
                    {offer && <p className="small family-offer-label">{offer.sku.groups} гр. · {[offer.sku.color, offer.sku.edition !== "Base" ? offer.sku.edition : null].filter(Boolean).join(" · ")}</p>}
                    {m.version ? <p className="small" style={{ margin: 0 }}>Версия: {m.version}</p> : null}
                    <div className="chips catalog-card-tags">
                      <span className="tag">{offer ? offer.sku.groups : m.groupsAvailable.join("/")} гр.</span>
                      {(offer ? offer.sku.options : m.optionsAvailable).slice(0, 3).map((o) => <span className="tag" key={o}>{o}</span>)}
                    </div>
                    <div className="card-foot catalog-card-foot">
                      <p className="catalog-card-price"><span className="price-from">{offer ? "РРЦ" : "от"}</span> <span className="price num">{money(offer?.sku.rrp ?? m.priceFrom)}</span></p>
                      <div className="catalog-card-availability">
                        {offer ? <Stock status={offer.sku.availability} free={offer.sku.free} /> : <><i className={`dot ${stockUnits >= 3 ? "st-in_stock" : stockUnits ? "st-limited" : "st-on_order"}`} aria-hidden="true" /><span>{stockSummary(stockUnits)}</span></>}
                      </div>
                      <div className="family-actions">
                        {offer && <p className="small family-offer-action"><a href={href}>Выбрать это исполнение →</a></p>}
                        <a className="small" href={`/products/${family}/${m.slug}/`}>Все исполнения {m.name}</a>
                        {byModel.some(section => section.slug === m.slug) &&
                          <a className="small" href={partPath(m.slug)}>Запчасти Sanremo {m.name}</a>}
                        {offer && <RequestLink origin="family" model={m.name} className="btn family-quote"
                          task={`Прошу прислать КП на Sanremo ${m.name}, ${offer.sku.groups} гр. ${[offer.sku.color, offer.sku.edition !== "Base" && offer.sku.edition].filter(Boolean).join(" ")} (код ${offer.sku.code}). Цена на сайте ${money(offer.sku.rrp)}. Уточните срок поставки и условия доставки.`}>Запросить КП</RequestLink>}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Матрица конфигураций */}
        <section className="section bg-gray" id="family-prices">
          <div className="wrap">
            <div className="sec-head">
              <div>
                <p className="eyebrow">Все исполнения</p>
                <h2>Sanremo {f.name} — цены и подключение</h2>
              </div>
              <CounterFit family={family} />
            </div>
            <div className="table-scroll family-matrix">
              <table className="data">
                <thead>
                  <tr>
                    <th>Модель</th>
                    <th className="num">Групп</th>
                    <th>Высота групп</th>
                    <th>Исполнение / цвет</th>
                    <th>Опции</th>
                    <th>Бойлеры</th>
                    <th>Мощность</th>
                    <th>Напряжение</th>
                    <th className="num">Цена</th>
                    <th>Наличие</th>
                  </tr>
                </thead>
                <tbody>
                  {allSkus
                    .sort(compareEditorialSkus)
                    .map((s) => (
                      <tr key={s.code}>
                        <td data-label="Модель">
                          <a className="link-arrow" href={skuProductPath(s)} style={{ border: 0 }}>
                            {s.modelName}
                          </a>
                          <div className="tiny sku">{s.vendorCode ?? s.code}</div>
                        </td>
                        <td data-label="Групп" className="num">{s.groups ?? "—"}</td>
                        <td data-label="Высота групп">{s.groupHeight ?? "—"}</td>
                        <td data-label="Цвет и версия">
                          <span className="swatches">
                            {s.colorHex ? <i className="swatch" style={{ background: s.colorHex }} /> : null}
                            {s.color ?? "—"}
                          </span>
                          {s.edition && s.edition !== "Base" ? <div className="tiny">{s.edition}</div> : null}
                        </td>
                        <td data-label="Опции" className="tiny">{s.options.join(", ") || "—"}</td>
                        <td data-label="Бойлеры">{s.boilerTotal ? `${s.boilerTotal}\u00a0л` : architectureForModel({ slug: s.model, family: s.family })}</td>
                        <td data-label="Мощность">{s.power ? `${kw(s.power)}\u00a0кВт` : "—"}</td>
                        <td data-label="Напряжение">{s.voltage ? `${s.voltage}\u00a0В` : "—"}</td>
                        <td data-label="Цена" className="num">{money(s.rrp)}</td>
                        <td data-label="Наличие"><Stock status={s.availability} free={s.free} />
                          <RequestLink className="btn price-quote" origin="family" model={s.modelName}
                            task={`Прошу КП на Sanremo ${s.modelName}, ${s.groups} гр., код ${s.code}${s.vendorCode ? " ("+s.vendorCode+")" : ""}. ${s.title}. Цена на сайте ${money(s.rrp)}. Уточните наличие, подключение и срок доставки.`}>Запросить КП</RequestLink>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {colors.length > 0 && (
              <div style={{ marginTop: 28 }}>
                <h4 style={{ marginBottom: 12 }}>Исполнения и цвета в российском ассортименте</h4>
                <div className="chips">
                  {colors.map(([name, hex]) => (
                    <span className="tag" key={name}>
                      <i className="swatch" style={{ background: hex, marginRight: 7, verticalAlign: "-3px" }} />
                      {name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {family === "zoe" && <FamilyTrials family={family} />}
        <ProjectShelf family={family} />
        <FamilyCare name={f.name} models={fmodels} />

        {familyCases.length > 0 && <section className="wrap section family-cases">
          <div className="sec-head"><div><p className="eyebrow">Реальные проекты</p><h2>Где работает {f.name}</h2></div><p className="small">Фотографии кофеен, где модель указана в опубликованном проекте.</p></div>
          <div className="home-cases-grid">{familyCases.slice(0, 3).map((entry) => <CaseCard key={entry.slug} entry={entry} compact />)}</div>
          <p className="home-cases-more"><a href={`/cases/?model=${family}`}>Все проекты с {f.name} →</a></p>
        </section>}

        {family !== "d8" && ["zoe", "f18", "cafe-racer", "you"].includes(family) && <SeoUpgradeBlock path={`/products/${family}/`} includeFaq={false} />}

        <section className="wrap section-tight"><FaqBlock questions={familyFaq} title={`Частые вопросы о ${f.name}`} />
          <p><a href="/guide/">Как выбрать кофемашину →</a> · <a href="/faq/">Все вопросы о покупке и сервисе →</a></p>
          <p><a href="/solutions/professionalnye-kofemashiny/">Сравнить профессиональные кофемашины</a> · <a href="/solutions/kofejnya/">Подобрать комплект для кофейни</a></p>
        </section>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(offerCatalog) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemList(`Модели Sanremo ${f.name}`, fmodels.map((model) => ({ name: `Sanremo ${model.name}`, path: `/products/${family}/${model.slug}/` })))) }} />
      </main>
      <ShowroomVisit />

      <Footer />
    </>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div style={{ borderTop: "2px solid var(--ink)", paddingTop: 10 }}>
      <span className="tiny" style={{ textTransform: "uppercase", letterSpacing: ".1em" }}>{k}</span>
      <b className="num" style={{ display: "block", fontFamily: "var(--sans)", fontSize: 19 }}>{v}</b>
    </div>
  );
}
