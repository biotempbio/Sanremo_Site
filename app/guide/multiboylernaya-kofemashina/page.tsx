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
const slugs = ["d8-pro", "f18-mb", "cafe-racer", "opera", "you"];
const rows = slugs.flatMap((slug) => {
  const model = modelBySlug(slug);
  if (!model) return [];
  const offer = editorialOffer(slug, model.groupsAvailable.includes(2) ? 2 : 1);
  if (!offer) return [];
  return [{ model, offer, price: offer.sku.rrp, stock: offer.sku.free }];
});
const faq = [
  { question: "Чем мультибойлер отличается от гибрида?", answer: "В мультибойлерной схеме у групп отдельные температурные контуры. Гибрид D8 сочетает общую платформу с электронным управлением; в D8 PRO температуру групп можно настраивать раздельно. Схему конкретной версии смотрите в технической карточке." },
  { question: "Нужен ли мультибойлер для одной смеси?", answer: "Если команда работает с одним стабильным рецептом, сначала сравните требуемый поток, пар и бюджет. Раздельная настройка групп особенно полезна, когда одновременно готовят разные сорта." },
  { question: "Сложнее ли обслуживание?", answer: "У мультибойлерной машины больше управляемых узлов. Плановое обслуживание, водоподготовка и доступ к узлам при монтаже важны для любой профессиональной машины; порядок работ уточняют у сервисного партнёра." },
  { question: "Можно ли сравнить модели по цене и наличию?", answer: "Да. В таблице приведены цена и наличие выбранного исполнения, а карточки содержат исполнения и их характеристики.", actionHref: "/compare/", actionLabel: "Сравнить линейки" },
];

export default function MultiboilerGuide() {
  return <><Header active="/guide/" /><Crumbs items={[{ href: "/", label: "Главная" }, { href: "/guide/", label: "Как выбрать" }, { label: "Мультибойлер" }]} />
    <main className="wrap section guide-page guide-long"><article className="prose">
      <p className="eyebrow">Гид по выбору · бойлерная система</p><h1>Мультибойлерная кофемашина: что это и когда нужна</h1>
      <SeoUpgradeBlock path="/guide/multiboylernaya-kofemashina/" includeFaq={false} />
      <p className="lead">У каждой группы свой температурный контур, а пар готовится отдельно. Это даёт возможность держать разные настройки эспрессо на одной стойке.</p>
      <h2>Как устроены бойлеры профессиональной машины</h2>
      <p>В теплообменной системе вода для эспрессо идёт через отдельный контур внутри нагретой системы, а пар формируется в бойлере. Такой принцип используется в Zoe. В однобойлерной F18 SB приготовление и пар объединены одной платформой. Мультибойлерная схема выделяет температурный контур для каждой группы и отдельный паровой бойлер. Между ними есть гибридные решения: D8 использует PID, а D8 PRO позволяет отдельно задавать температуру групп.</p>
      <p>Архитектура важна не сама по себе, а для ежедневной работы: сколько сортов кофе одновременно на баре, как часто меняются рецепты, сколько сотрудников работают у машины и сколько молочных напитков готовят подряд. По этим вопросам легче выбрать нужное управление, чем по одному названию бойлера.</p>
      <h2>Гибридная группа или мультибойлер</h2>
      <p>У <a href="/products/d8/">Sanremo D8</a> общая бойлерная платформа сочетается с гибридными группами: в описании модели указан собственный нагревательный элемент и датчик температуры в группе. Поэтому D8 нельзя описывать просто как классическую однобойлерную машину.</p>
      <p>В мультибойлерной <a href="/products/f18/">F18 MB</a> группы работают с отдельными температурными контурами. Такая схема даёт возможность готовить разные сорта с независимыми настройками. F18 SB — другая версия линейки, с одним бойлером; при сравнении смотрите именно исполнение.</p>
      <p>Если на стойке один основной рецепт, сравните D8 и F18 по потоку, питанию, управлению и цене нужной версии. Когда команда одновременно готовит несколько сортов с разными температурными настройками, отдельные контуры F18 MB могут быть полезны. Решение принимайте после проверки меню и плана бара.</p>
      <h2>Что даёт отдельная температура групп</h2>
      <p>Если на первой группе готовят базовую смесь, а на второй — другой сорт, бариста может сохранить разную температуру приготовления. Это помогает не перестраивать всю машину при смене рецепта. Отдельный паровой контур полезен, когда одновременно готовят эспрессо и взбивают молоко. При высокой нагрузке важны также число групп, мощность и план стойки: мультибойлер не заменяет второе рабочее место.</p>
      <p>Такая схема подходит кофейням с несколькими сортами и регулярно меняющимися рецептами, specialty-проектам и командам, которые фиксируют настройки. Если в меню одна смесь и небольшая смена, теплообменная или другая более простая версия может закрыть задачу. Сравните стоимость машины, подключение и будущий сервис до покупки.</p>
      <h2>Цена, электричество и обслуживание</h2>
      <p>Количество нагреваемых контуров влияет на устройство машины и её требования к питанию. Сопоставляйте не только цену, но и мощность конкретного исполнения с доступной линией на площадке. Для нового бара предусмотрите воду, фильтрацию, слив и доступ к узлам при сервисе. Чем больше отдельных регулируемых контуров, тем внимательнее команда должна вести рецепты и плановое обслуживание.</p>
      <p>Мощность, напряжение и объём бойлеров зависят от версии. Они приведены на странице исполнения вместе с габаритами. Для выбора между соседними моделями полезно открыть их рядом в <a href="/compare/">сравнении линеек</a> и затем проверить техническую карточку нужного варианта.</p>
      <p>Если машина уже работает за стойкой, для подбора запчасти начните с точной модели на заводской табличке. Откройте каталог для <a href="/parts/you/">YOU</a>, <a href="/parts/opera/">Opera</a>, <a href="/parts/f18-mb/">F18 MB</a> или <a href="/parts/cafe-racer/">Café Racer</a>. Для проверки детали до заказа укажите серийный номер и позицию на схеме.</p>
      <h2>Модели Sanremo с раздельным управлением</h2>
      <p>F18 MB, Café Racer, Opera и YOU представлены в мультибойлерном сегменте. D8 PRO включена для сравнения как гибридная платформа с отдельной настройкой температуры групп. У YOU одна группа; остальные модели предлагают два или три рабочих места в зависимости от исполнения.</p>
      <div className="table-scroll solution-table-scroll"><table aria-label="Мультибойлерные и гибридные модели Sanremo" className="data guide-model-table solution-table"><thead><tr><th>Модель</th><th>Архитектура</th><th>Группы</th><th>Цена исполнения</th><th>Наличие в Москве</th></tr></thead><tbody>{rows.map(({ model, price, stock, offer }) => <tr key={model.slug}><td data-label="Модель"><a href={offer.href}>{model.name}</a></td><td data-label="Архитектура">{architectureForModel(model)}</td><td data-label="Группы">{model.groupsAvailable.includes(2) ? "2" : "1 · отдельная задача"}</td><td data-label="Цена">{price ? money(price) : "По запросу"}</td><td data-label="Наличие">{stockSummary(stock)}</td></tr>)}</tbody></table></div>
      <p className="guide-note">Характеристики подключения смотрите в карточке выбранной версии.</p>
      <div className="guide-model-cards">{rows.filter((row) => row.price).slice(0, 4).map(({model, price, offer}) => <a className="guide-model-card" href={offer?.href ?? `/products/${model.family}/${model.slug}/`} key={model.slug}>{offer?.image && <ResponsiveImage src={offer.image} width={240} height={130} sizes="(max-width:760px) 45vw, 230px" alt={`Sanremo ${model.name} · ${offer.sku.groups} гр.`} />}<span>{model.name} · {offer?.sku.groups} гр.</span><small>{money(price)} →</small></a>)}</div>
      <div className="guide-actions"><a className="btn btn-solid" href="/choose/">Подобрать машину</a><a className="btn" href="/dealers/">Найти дилера</a></div>
      <FaqBlock questions={faq} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleSchema("Мультибойлерная кофемашина: что это и когда нужна", description, path, { modified: "2026-12-21" })) }} />
    </article></main><Footer /></>;
}
