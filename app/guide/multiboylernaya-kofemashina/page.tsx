import { BuyerDecisions } from "../BuyerDecisions";
import { HeatChoice } from "@/app/components/ShopDecisions";
import { ThermalDiagram } from "@/app/components/BarDecisions";
import { BoilerArchitecture } from "@/app/components/BusinessSelection";
import { ResponsiveImage } from "@/app/components/ResponsiveImage";
import { pageMetadata } from "@/lib/page-metadata";
import { SeoUpgradeBlock } from "@/app/components/SeoUpgrade";
import type { Metadata } from "next";
import { Header, Footer } from "../../components/Chrome";
import { Crumbs } from "../../components/Bits";
import { FaqBlock } from "../../components/GuideBlocks";
import { architectureForModel, modelBySlug, money } from "@/lib/catalog";
import { editorialOffer } from "@/lib/editorial-offers";
import { articleSchema, jsonLd } from "@/lib/seo";
import { stockSummary } from "@/lib/format";

const path = "/guide/multiboylernaya-kofemashina/";
const title = "Мультибойлерная кофемашина — что это, плюсы и модели Sanremo";
const description = "Что меняет мультибойлерная кофемашина в работе кофейни: раздельная температура групп, пар, управление и стоимость. Сравнение моделей Sanremo из каталога.";
export const metadata: Metadata = pageMetadata("/guide/multiboylernaya-kofemashina/", { title, description });
const slugs = ["cafe-racer", "f18-mb", "opera", "you"];
const rows = slugs.flatMap((slug) => {
  const model = modelBySlug(slug);
  if (!model) return [];
  const offer = editorialOffer(slug, model.groupsAvailable.includes(2) ? 2 : 1);
  if (!offer) return [];
  return [{ model, offer, price: offer.sku.rrp, stock: offer.sku.free }];
});
const faq = [
  { question: "Чем мультибойлер отличается от гибрида?", answer: "В мультибойлерной схеме у групп отдельные температурные контуры. У D8 и D8 PRO по одному бойлеру. У D8 PRO температуру каждой гибридной группы можно настроить отдельно. Схему конкретной версии смотрите в технической карточке." },
  { question: "Нужен ли мультибойлер для одной смеси?", answer: "Если команда работает с одним стабильным рецептом, сначала сравните требуемый поток, пар и бюджет. Раздельная настройка групп особенно полезна, когда одновременно готовят разные сорта." },
  { question: "Сложнее ли обслуживание?", answer: "У мультибойлерной машины больше управляемых узлов. Плановое обслуживание, водоподготовка и доступ к узлам при монтаже важны для любой профессиональной машины; порядок работ уточняют у сервисного партнёра." },
  { question: "Можно ли сравнить модели по цене и наличию?", answer: "Да. В таблице приведены цена и наличие выбранного исполнения, а карточки содержат исполнения и их характеристики.", actionHref: "/compare/", actionLabel: "Сравнить линейки" },
];

export default function MultiboilerGuide() {
  return <><Header active="/guide/" /><Crumbs items={[{ href: "/", label: "Главная" }, { href: "/guide/", label: "Как выбрать" }, { label: "Мультибойлер" }]} />
    <main className="wrap section guide-page guide-long"><article className="prose">
      <p className="eyebrow">Гид по выбору · бойлерная система</p><h1>Мультибойлерная кофемашина: что это и когда нужна</h1>
      <p className="lead">Мультибойлерная кофемашина нагревает воду для эспрессо и пара в отдельных бойлерах. Для specialty-кофейни с двумя сортами зерна и молочным меню рассмотрите <a href="/products/cafe-racer/cafe-racer/">Sanremo Café Racer</a>. Если нужны только разные температуры на двух группах, эту задачу решает и однобойлерная <a href="/products/d8/d8-pro/">D8 PRO</a>.</p>
      <ThermalDiagram />
      <HeatChoice />
      <p>Например, для одного рецепта вы выбрали 92 °C, а для другого 94 °C. Разница в два градуса требует двух настроек, если оба эспрессо готовят одновременно. <a href="/products/d8/d8-pro/#recipe-settings">Сравнить свои рецепты на D8 PRO</a>.</p>
      <SeoUpgradeBlock path="/guide/multiboylernaya-kofemashina/" includeFaq={false} />
      <h2>Как устроены бойлеры профессиональной машины</h2>
      <p>В теплообменной системе вода для эспрессо идёт через отдельный контур внутри нагретой системы, а пар формируется в бойлере. Такой принцип используется в Zoe. В однобойлерной F18 SB приготовление и пар объединены одной платформой. Мультибойлерная схема выделяет температурный контур для каждой группы и отдельный паровой бойлер. Между ними есть гибридные решения: D8 использует PID, а D8 PRO позволяет отдельно задавать температуру групп.</p>
      <p>Архитектура важна не сама по себе, а для ежедневной работы: сколько сортов кофе одновременно на баре, как часто меняются рецепты, сколько сотрудников работают у машины и сколько молочных напитков готовят подряд. По этим вопросам легче выбрать нужное управление, чем по одному названию бойлера.</p>
      <h2>Гибридная группа или мультибойлер</h2>
      <p>У <a href="/products/d8/">Sanremo D8</a> общая бойлерная платформа сочетается с гибридными группами: в описании модели указан собственный нагревательный элемент и датчик температуры в группе. Поэтому D8 нельзя описывать просто как классическую однобойлерную машину.</p>
      <p>В мультибойлерной <a href="/products/f18/">F18 MB</a> группы работают с отдельными температурными контурами. Такая схема даёт возможность готовить разные сорта с независимыми настройками. F18 SB — другая версия линейки, с одним бойлером; при сравнении смотрите именно исполнение.</p>
      <h2 id="recipe-test" style={{ scrollMarginTop: 135 }}>Как проверить две настройки температуры на своём кофе</h2>
      <p>Возьмите два сорта, которые бариста готовит в одну смену. Для сравнения <a href="/products/d8/d8-pro/">D8 PRO с раздельной настройкой групп</a> и <a href="/products/f18/f18-mb/">мультибойлерной F18 MB</a> повторите на каждой машине одну и ту же серию заказов.</p>
      <ol>
        <li><strong>Запишите рецепты.</strong> Для каждого сорта укажите температуру, массу молотого кофе, выход эспрессо в граммах и время пролива. Отметьте вкус контрольной чашки.</li>
        <li><strong>Чередуйте группы.</strong> На первой приготовьте базовую смесь, на второй — другой сорт, затем вернитесь к смеси. Сохраните помол и дозу для каждого сорта. Сравните первую и последнюю чашки одного рецепта.</li>
        <li><strong>Добавьте молочные напитки.</strong> Повторите серию со взбиванием молока. Отметьте, на каком этапе бариста ждёт дольше всего и приходится ли менять настройки между заказами.</li>
      </ol>
      <p>Если очередь возникает у кофемолки, проверьте <a href="/guide/kofemolka-dlya-kofejni/">организацию помола для двух сортов</a>. Если сотрудникам тесно у парового крана, начните с <a href="/guide/dvuhgruppnaya-kofemashina/#counter-depth">разметки стойки под две группы</a>. Раздельная температура особенно полезна, когда в смене регулярно чередуются два рецепта с разными настройками нагрева.</p>
      <h2>Цена, электричество и обслуживание</h2>
      <p>Количество нагреваемых контуров влияет на устройство машины и её требования к питанию. Сопоставляйте не только цену, но и мощность конкретного исполнения с доступной линией на площадке. Для нового бара предусмотрите воду, фильтрацию, слив и доступ к узлам при сервисе. Чем больше отдельных регулируемых контуров, тем внимательнее команда должна вести рецепты и плановое обслуживание.</p>
      <p>Мощность, напряжение и объём бойлеров зависят от версии. Они приведены на странице исполнения вместе с габаритами. Для выбора между соседними моделями полезно открыть их рядом в <a href="/compare/">сравнении линеек</a> и затем проверить техническую карточку нужного варианта.</p>
      <p>Если машина уже работает за стойкой, для подбора запчасти начните с точной модели на заводской табличке. Откройте каталог для <a href="/parts/you/">YOU</a>, <a href="/parts/opera/">Opera</a>, <a href="/parts/f18-mb/">F18 MB</a> или <a href="/parts/cafe-racer/">Café Racer</a>. Для проверки детали до заказа укажите серийный номер и позицию на схеме.</p>
      <BoilerArchitecture />
      <p><a href="/products/d8/#temperature-reference">Как выглядят общая и раздельная настройки температуры D8 и D8 PRO</a> · <a href="/compare/#commercial-reference">Сравнить цены машин</a></p>
      <h2>Как выбрать D8 PRO или Café Racer</h2>
      <p>У <a href="/products/d8/d8-pro/">D8 PRO</a> один бойлер, а температуру гибридных групп можно задавать отдельно. У <a href="/products/cafe-racer/cafe-racer/">Café Racer</a> раздельные кофейные и паровой бойлеры с PID. Если бариста работает с одним температурным стандартом, сравните также <a href="/products/d8/d8/">D8</a>. Для выбора машины с двумя рецептами сопоставьте работу групп и пара на серии заказов.</p>
      <h2>Мультибойлерные кофемашины Sanremo</h2>
      <p>Для одной рабочей группы рассмотрите YOU. Для двух параллельных проливов сравните Café Racer, F18 MB и Opera.</p>
      <div className="table-scroll solution-table-scroll"><table aria-label="Мультибойлерные модели Sanremo" className="data guide-model-table solution-table"><thead><tr><th>Модель</th><th>Архитектура</th><th>Группы</th><th>Цена исполнения</th><th>Наличие в Москве</th></tr></thead><tbody>{rows.map(({ model, price, stock, offer }) => <tr key={model.slug}><td data-label="Модель"><a href={offer.href}>{model.name}</a></td><td data-label="Архитектура">{architectureForModel(model)}</td><td data-label="Группы">{model.groupsAvailable.includes(2) ? "2" : "1 · отдельная задача"}</td><td data-label="Цена">{price ? money(price) : "По запросу"}</td><td data-label="Наличие">{stockSummary(stock)}</td></tr>)}</tbody></table></div>
      <p className="guide-note">Характеристики подключения смотрите в карточке выбранной версии.</p>
      <div className="guide-model-cards">{rows.filter((row) => row.price).slice(0, 4).map(({model, price, offer}) => <a className="guide-model-card" href={offer?.href ?? `/products/${model.family}/${model.slug}/`} key={model.slug}>{offer?.image && <ResponsiveImage src={offer.image} width={240} height={130} sizes="(max-width:760px) 45vw, 230px" alt={`Sanremo ${model.name} · ${offer.sku.groups} гр.`} />}<span>{model.name} · {offer?.sku.groups} гр.</span><small>{money(price)} →</small></a>)}</div>
      <div className="guide-actions"><a className="btn btn-solid" href="/choose/">Подобрать машину</a><a className="btn" href="/dealers/">Найти дилера</a></div>
      <BuyerDecisions topic="heat" />
      <FaqBlock questions={faq} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleSchema("Мультибойлерная кофемашина: что это и когда нужна", description, path, { modified: "2026-12-27" })) }} />
    </article></main><Footer /></>;
}
