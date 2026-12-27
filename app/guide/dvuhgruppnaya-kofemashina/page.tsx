import { ElectricalSelection } from "@/app/components/BusinessSelection";
import { CoreModelSelection } from "@/app/components/CoreModelDecision";
import { GuideRequest } from "../GuideRequest";
import { ResponsiveImage } from "@/app/components/ResponsiveImage";
import { pageMetadata } from "@/lib/page-metadata";
import { SeoUpgradeBlock } from "@/app/components/SeoUpgrade";
import type { Metadata } from "next";
import { Header, Footer } from "../../components/Chrome";
import { Crumbs } from "../../components/Bits";
import { FaqBlock } from "../../components/GuideBlocks";
import { PowerChoice } from "./PowerChoice";
import { compareEditorialSkus } from "@/lib/editorial-offers";
import { VOLUME_BANDS, skusOfModel, modelPath, kw, architectureForModel, modelBySlug, money } from "@/lib/catalog";
import { editorialOffer } from "@/lib/editorial-offers";
import { articleSchema, jsonLd } from "@/lib/seo";
import { stockSummary } from "@/lib/format";

const path = "/guide/dvuhgruppnaya-kofemashina/";
const title = "Двухгруппная кофемашина для кофейни — цены, 220 и 380 В";
const description = "Как выбрать профессиональную двухрожковую кофемашину для кофейни. Сравните цены, наличие, высоту групп, мощность и глубину корпуса двухгрупповых моделей Sanremo.";
export const metadata: Metadata = pageMetadata("/guide/dvuhgruppnaya-kofemashina/", { title, description });

const modelSlugs = ["zoe-competition", "zoe-compact", "zoe-sed", "zoe-sap", "d8", "d8-pro", "f18-sb", "f18-mb", "cafe-racer", "opera"];
const rows = modelSlugs.flatMap((slug) => {
  const model = modelBySlug(slug);
  if (!model) return [];
  const offer = editorialOffer(slug);
  if (!offer) return [];
  return [{ model, price: offer.sku.rrp, stocked: offer.sku.free, offer }];
});
const options = rows.flatMap(({model}) => skusOfModel(model.slug)
  .filter(s => s.groups === 2 && s.rrp > 0)
  .map(sku => ({model, sku})))
  .sort((a,b) => compareEditorialSkus(a.sku,b.sku))
  .map(({model,sku}) => ({
    price: sku.rrp, code: sku.code, label: [model.name, sku.edition !== "Base" && sku.edition, sku.color, sku.vendorCode || sku.code, money(sku.rrp)].filter(Boolean).join(" · "),
    voltage: sku.voltage ?? "", height: sku.groupHeight ?? "", power: sku.power ? kw(sku.power) + " кВт" : "",
    href: modelPath(model) + "?sku=" + encodeURIComponent(sku.code) + "&groups=2", stocked: sku.free > 0,
  }));
const minPrice = Math.min(...rows.map((row) => row.price));
const maxPrice = Math.max(...rows.map((row) => row.price));
const faq = [
  { question: "Сколько стоит двухгруппная кофемашина Sanremo?", answer: `В сравнении выбранные двухгруппные исполнения стоят от ${money(minPrice)} до ${money(maxPrice)}. Цена зависит от модели и исполнения; в таблице показана цена выбранного двухгруппного исполнения каждой модели.` },
  { question: "Нужно ли для двух групп питание 380 В?", answer: "У двухгруппных исполнений отличаются мощность и схема подключения. В каталоге есть версии на 220 В; проверьте напряжение и мощность выбранной машины до подготовки линии." },
  { question: "Можно ли купить двухгруппную машину в лизинг?", answer: "Да. Выберите модель и оставьте заявку на странице лизинга; условия рассчитают для вашей компании.", actionHref: "/leasing/", actionLabel: "Условия лизинга" },
];

export default function TwoGroupGuide() {
  return <><Header active="/guide/" /><Crumbs items={[{ href: "/", label: "Главная" }, { href: "/guide/", label: "Как выбрать" }, { label: "Две группы" }]} />
    <main className="wrap section guide-page guide-long"><article className="prose">
      <p className="eyebrow">Гид по выбору · рабочие места</p>
      <h1>Двухгруппная кофемашина: кому подходит и как выбрать</h1>
      <p className="lead">Двухгрупповая кофемашина нужна, если в час пик бариста начинает второй пролив до окончания первого. Если выбираете двухрожковую машину, проверьте число групп в паспорте. Для кофейни с одним блендом сравните Zoe Competition и D8, для разных температур на двух группах — D8 PRO и Café Racer.</p>
      <nav className="guide-actions" aria-label="Выбор машины на две группы">
        <a className="btn btn-solid" href="#two-group-prices">Цены и наличие</a>
        <a className="btn" href="#power-choice">Подобрать по подключению</a>
      </nav>
      <section className="guide-reading" id="two-group-selection"><h2>Какую двухгруппную рожковую кофемашину купить для кофейни</h2>
        <p>Если бариста готовят один основной эспрессо-бленд и молочные напитки, начните с <a href="/products/zoe/zoe-competition/">Zoe Competition</a>. Для стойки с одним температурным стандартом и PID рассмотрите <a href="/products/d8/d8/">D8</a>. Если два сорта требуют разных температур, сравните <a href="/products/d8/d8-pro/">D8 PRO</a>. Для открытой стойки с мультибойлерной системой и выразительным корпусом посмотрите <a href="/products/cafe-racer/cafe-racer/">Café Racer</a>.</p>
        <p>Сравните ниже цены двухгруппных исполнений, характеристики питания и реальные размеры. Отдельно предусмотрите кофемолку, водоподготовку и место выдачи.</p></section>

      <SeoUpgradeBlock path="/guide/dvuhgruppnaya-kofemashina/" includeFaq={false} />
      <p className="guide-primary-link"><a href="/solutions/kofejnya/">Подобрать кофемашину для кофейни →</a></p>
      <h2>Двухрожковая и двухгруппная кофемашина — в чём разница?</h2>
      <p>Рожок снимается, и второй в комплекте может быть запасным. Два носика у одного рожка делят порцию между чашками.</p>
      <p>Группа — узел, в который бариста устанавливает рожок для приготовления эспрессо. Две группы дают два рабочих места у машины. Это удобно, когда на стойке одновременно работают два сотрудника или один бариста чередует несколько заказов. На скорость выдачи влияют и соседние процессы: помол, работа с молоком, выдача и очистка. Если второй сотрудник не помещается у стойки, сама по себе вторая группа не уберёт очередь.</p>
      <p>Для небольшого кафе с одним сотрудником сравните также <a href="/solutions/odnogruppnye-kofemashiny/">одногруппные исполнения</a>. При большой команде и постоянном пике откройте <a href="/products/?groups=3">трёхгруппные версии</a>. Выбирайте число групп вместе с планом бара и количеством кофемолок.</p>
      <h2>Одна, две или три группы для кофейни?</h2>
      <p><a href="/products/#group-choice">Сравните ширину и глубину трёх исполнений</a>. Если число групп уже известно, откройте <a href="/products/?groups=2#catalog">модели на две группы</a> или <a href="/products/?groups=3#catalog">на три группы</a>.</p>
      <ul>
        <li><strong>Одна группа.</strong> Если бариста готовит заказы по очереди, проверьте на практике время выдачи двух следующих друг за другом напитков.</li>
        <li><strong>Две группы.</strong> Пока идёт пролив на одной группе, бариста может начать второй заказ. Для работы вдвоём проверьте, могут ли оба сотрудника одновременно взять рожок и подойти к кофемолке.</li>
        <li><strong>Три группы.</strong> Рассмотрите этот вариант, если в пиковые минуты обе группы заняты и следующий рожок уже подготовлен. Проверьте запас места на стойке и требования к питанию.</li>
      </ul>
      <h2 id="counter-depth" style={{ scrollMarginTop: 135 }}>Поместится ли двухгруппная кофемашина на стойке глубиной 600 мм?</h2>
      <p>Допустим, под машину отвели участок шириной 900 мм и глубиной 600 мм. Сначала сравните с ним размеры корпуса по чертежам двухгруппных версий.</p>
      <ul>
        <li><a href="/products/zoe/zoe-competition/">Zoe Competition с высокими группами</a> занимает 720 × 524 мм. По ширине остаётся 180 мм, по глубине — 76 мм.</li>
        <li><a href="/products/d8/d8/">D8</a> занимает 808 × 555 мм. По ширине остаётся 92 мм, по глубине — 45 мм.</li>
        <li>У <a href="/products/cafe-racer/cafe-racer/">Café Racer</a> ширина 877 мм, но глубина 702 мм. Для полного размещения корпуса потребуется ещё 102 мм глубины.</li>
      </ul>
      <p>Разметьте контур малярной лентой. Проверьте зазоры по инструкции, место для шлангов, поворот рожка и доступ к поддону. Для узкого бара отдельно <a href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">рассчитайте место под машину и кофемолку</a>.</p>
      <p><a href="/guide/oborudovanie-dlya-kofejni/#counter">Сравнить размеры двух и трёх групп D8 на вашей стойке</a> · <a href="/cases/coffee-combo/">Посмотреть стойку Coffee Combo</a></p>
      <h2>Как оценить поток за день и в час пик</h2>
      <p>Начните с фактических заказов за день и самого загруженного часа. В подборщике используются диапазоны: {VOLUME_BANDS.map((band) => band.label).join(", ")}. Это помогает сократить список моделей, а окончательный выбор определяется пиком, молочным меню и числом бариста. Для двухгруппных машин в каталоге представлены Zoe, D8, D8 PRO, F18 SB, F18 MB, Café Racer и Opera; их рабочие сценарии различаются.</p>
      <p>Если утром напитки идут один за другим, заранее определите, сколько заказов нужно готовить одновременно. Отдельно посчитайте капучино и латте: паровая система работает в тот же момент, что и группы. Для смены с несколькими сотрудниками важны доступ к кранам и место перед машиной, а не только её паспортная ширина.</p>
      <p>В <a href="/solutions/pekarnya/#station-quote">расчёте для пекарни</a> укажите число напитков, проданных вместе с выпечкой и отдельно за один и тот же утренний интервал. Для <a href="/solutions/otel/#station-quote">кофейной станции в отеле</a> посчитайте заказы на одной стойке, даже если в соседнем зале тоже подают кофе.</p>
      <h2>Как сравнить бойлеры и температуру</h2>
      <p>Zoe использует теплообменную схему: вода для эспрессо проходит собственным контуром, пар формируется в бойлере. D8 относится к гибридной платформе и использует PID; в D8 PRO температуру групп можно настраивать раздельно. F18 SB — версия с одним бойлером, F18 MB — мультибойлерная. Café Racer и Opera также представлены в мультибойлерном сегменте. Если вы работаете с несколькими сортами и рецептами, сравните возможность отдельной температурной настройки каждой группы.</p>
      <p>Объём бойлера и мощность различаются между исполнениями. Число в таблице конкретной машины относится именно к выбранной версии. Для двух сортов <a href="/guide/multiboylernaya-kofemashina/#recipe-test">проверьте смену рецептов на двух группах</a>. Сравнивайте паровой кран и расположение рабочих зон вместе с бойлерной схемой: для молочного меню это ежедневная часть работы.</p>
      <h2>Как выбрать двухгруппную машину по меню</h2>
      <p>Для постоянного эспрессо и молочных напитков сравните <a href="/products/zoe/zoe-competition/">Zoe Competition</a> и <a href="/products/d8/d8/">D8</a>. На D8 обе группы работают с общей заданной температурой. Для двух сортов с разными температурными настройками откройте <a href="/products/d8/d8-pro/">D8 PRO</a>. Если стойка открыта в зал и важны отдельные кофейные и паровой бойлеры, сравните <a href="/products/cafe-racer/cafe-racer/">Café Racer</a>.</p>
      <p>Подготовьте один эспрессо и два молочных напитка одновременно, затем повторите серию на другом зерне. Оцените время выдачи, доступ к пару и удобство работы двух сотрудников. <a href="/guide/kofemashina-dlya-kofejni/#200-300-cups">Расчёт пиков на 200 и 300 чашек</a>.</p>
      <h2>Управление, высота групп и питание</h2>
      <p>Волюметрика останавливает пролив после заданного объёма воды и помогает повторять базовые напитки в смене. Полуавтомат оставляет момент остановки за бариста. В линейке Zoe есть оба подхода — SAP и SED. Решение зависит от того, как команда ведёт рецепты и обучает новых сотрудников.</p>
      <p>Высокая группа оставляет место под стакан; проверьте высоту именно у нужной версии. До заказа сопоставьте мощность, напряжение и габариты с проектом стойки. Подготовьте линию питания, водоподвод, слив и место для фильтрации. На одной стойке рядом с кофемашиной должны разместиться кофемолка, питчеры и зона выдачи.</p>
      <p><a href="/compare/#commercial-reference">Сравнение четырёх двухгрупповых машин: цена, размеры и управление</a></p>
      <CoreModelSelection />
      <h2 id="water-and-power">Как выбрать профессиональную кофемашину на 220 В с подключением к водопроводу?</h2>
      <p>Сначала проверьте доступную мощность линии и напряжение выбранного артикула. Две машины с маркировкой 220 В могут потреблять разную мощность. Для исполнения 220/380 В согласуйте схему подключения с электриком до заказа.</p>
      <p>На плане стойки отметьте подачу воды, слив и место под фильтр с доступом для замены картриджа. Для <a href="/guide/vodopodgotovka-dlya-professionalnoy-kofemashiny/">подбора водоподготовки</a> возьмите пробу из точки подключения. Если планируется кофе с собой, проверьте высоту стакана под холдером вместе с весами.</p>
      <ElectricalSelection />
      <PowerChoice options={options} />
      <h2 id="two-group-prices" style={{ scrollMarginTop: 135 }}>Двухгруппные модели Sanremo</h2>
      <p>Сравните двухгруппные исполнения: их комплектацию, цену и доступное количество.</p>
      <div className="table-scroll solution-table-scroll"><table aria-label="Двухгруппные модели Sanremo" className="data guide-model-table solution-table"><thead><tr><th>Модель</th><th>Система</th><th>Цена исполнения</th><th>Наличие в Москве</th></tr></thead><tbody>{rows.map(({ model, price, stocked, offer }) => <tr key={model.slug}><td data-label="Модель"><a href={offer.href}>{model.name}</a></td><td data-label="Система">{architectureForModel(model)}</td><td data-label="РРЦ">{money(price)}</td><td data-label="Москва">{stockSummary(stocked)}</td></tr>)}</tbody></table></div>
      <p>Если решаете между D8 и F18 SB, проверьте ширину корпуса, питание и наличие именно двухгруппной версии. <a href="/products/d8/d8/#group-offers">Исполнения Sanremo D8</a> · <a href="/products/f18/f18-sb/#group-offers">Исполнения Sanremo F18 SB</a>.</p>
      <p>Для открытой стойки сравните Café Racer по отделке и доступу к коммуникациям. Сначала измерьте полную глубину рабочей поверхности, затем разметьте места подводов по чертежу. <a href="/products/cafe-racer/cafe-racer/#product-availability">Цены и исполнения Café Racer</a> · <a href="/compare/sanremo-vs-victoria-arduino-eagle-one/#counter-fit">Сравнение с Eagle One по месту на стойке</a>.</p>
      <p className="guide-note">У двухгруппных машин с одинаковым питанием может различаться ширина корпуса. <a href="/products/zoe/">Сравните размеры Zoe Compact и Competition</a> перед заказом стойки.</p>
      <p>Для ресторана проверьте, успеет ли команда подать кофе к десертам за один подход. В <a href="/solutions/restoran/#station-quote">расчёте комплекта для ресторана</a> укажите число чашек и время подачи в минутах.</p>
      <div className="guide-model-cards">{rows.slice(0, 4).map(({model, price, offer}) => <a className="guide-model-card" href={offer?.href ?? `/products/${model.family}/${model.slug}/`} key={model.slug}>{offer?.image && <ResponsiveImage src={offer.image} width={240} height={130} sizes="(max-width:760px) 45vw, 230px" alt={`Sanremo ${model.name} · 2 группы`} />}<span>{model.name} · 2 группы</span><small>{money(price)} →</small></a>)}</div>
      <div className="guide-actions"><a className="btn btn-solid" href="/choose/">Подобрать машину</a><a className="btn" href="/dealers/">Найти дилера</a></div>
      <p className="guide-note"><a href="/compare/sanremo-vs-rancilio-classe-5/">Сравнить Zoe и D8 с Rancilio Classe 5 USB Tall</a>. Если на стойке уже стоит Appia Life, <a href="/compare/sanremo-vs-nuova-simonelli-appia/">сравните габариты и подключение с двухгруппной Sanremo</a> до заказа машины.</p>
      <GuideRequest topic="two" />
    <FaqBlock questions={faq} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleSchema("Двухгруппная кофемашина: кому подходит и как выбрать", description, path, { modified: "2026-12-27" })) }} />
    </article></main><Footer /></>;
}
