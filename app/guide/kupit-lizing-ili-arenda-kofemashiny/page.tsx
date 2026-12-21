import { GuideRequest } from "../GuideRequest";
import { Ownership } from "../CafePlanning";
import { editorialOffer } from "@/lib/editorial-offers";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { EditorialGuide, GuideModelPrice, GuideProductCard } from "../GuideEditorial";

const path = "/guide/kupit-lizing-ili-arenda-kofemashiny/";
const title = "Купить, взять в лизинг или в аренду: что выбрать для кофейни";
const description = "Сравниваем покупку, лизинг и аренду профессиональной кофемашины для кофейни. Текущие цены Sanremo из каталога и порядок заявки на лизинг через Арензу.";
export const metadata: Metadata = pageMetadata("/guide/kupit-lizing-ili-arenda-kofemashiny/", { title: "Кофемашина для кофейни: купить, взять в лизинг или в аренду", description });
const sections = [
  { id: "prices", label: "Текущие цены Sanremo" }, { id: "comparison", label: "Сравнение способов" },
  { id: "purchase", label: "Покупка" }, { id: "leasing", label: "Лизинг" },
  { id: "rent", label: "Аренда" }, { id: "total-cost", label: "Сравнить полную стоимость" }, { id: "ownership", label: "Расходы за три года" }, { id: "decision", label: "Как принять решение" },
];
const faq = [
  { question: "Сколько стоит профессиональная кофемашина для кофейни?", answer: "Цена зависит от модели и исполнения. Актуальные начальные цены Sanremo показаны в карточках и таблице этой статьи; точную стоимость выбранной версии смотрите в каталоге." },
  { question: "Можно ли подать заявку на лизинг от ИП?", answer: "Да. Индивидуальные предприниматели и юридические лица могут подать заявку; решение и условия определяет Аренза после рассмотрения документов." },
  { question: "Можно ли указать кофемолку вместе с кофемашиной?", answer: "Да, укажите обе модели в заявке. Менеджер уточнит комплектацию, а условия предложит лизинговая компания." },
  { question: "Сдаёте ли вы машины Sanremo в аренду?", answer: "Нет. Доступны заказ на сайте по опубликованной цене, покупка у дилера и заявка на лизинг через Арензу." },
  { question: "Можно ли оформить покупку на сайте?", answer: "Да. Выберите исполнение, добавьте его в корзину и оформите заказ. Онлайн-оплаты пока нет: менеджер подтвердит условия и подготовит счёт." },
];
const models = [
  { slug: "zoe-competition", label: "Zoe Competition" }, { slug: "d8", label: "D8" },
  { slug: "d8-pro", label: "D8 PRO" }, { slug: "f18-sb", label: "F18 SB" },
  { slug: "cafe-racer", label: "Café Racer" }, { slug: "opera", label: "Opera" },
];

export default function BuyingGuide() {
  const machines = ["zoe-competition", "d8", "d8-pro", "f18-mb", "cafe-racer"].flatMap(slug => {
    const offer = editorialOffer(slug, 2);
    if (!offer) return [];
    const { model, sku, href } = offer;
    return [{ model: model.name, code: sku.code, label: [model.name, sku.color].filter(Boolean).join(" · "), price: sku.rrp, href }];
  });
  return <EditorialGuide path={path} title={title} crumb="Покупка и лизинг" description={description} modified="2026-12-18" eyebrow="Гид по выбору · бюджет" lead={<>Способ оплаты влияет на стартовый бюджет и будущие обязательства. <strong>Сравните полную стоимость, условия договора и нужную модель</strong> прежде, чем выбирать между покупкой, лизингом и арендой.</>}
    quick={[{ lead: "Покупка", text: "заказ на сайте или у дилера; оплата и передача по условиям продажи." }, { lead: "Лизинг", text: "условия финансирования предлагает Аренза после рассмотрения заявки." }, { lead: "Аренда", text: "собственной аренды Sanremo у нас нет; условия стороннего договора проверяйте отдельно." }, { lead: "Выбор", text: "сначала машина под меню и подключение, затем способ приобретения." }]}
    sections={sections} aside={{ slug: "d8", heading: "Выбрать машину сначала", text: "Сравните модель и исполнения, затем решайте вопрос оплаты. Цена и наличие карточки берутся из каталога." }} faq={faq}
    related={[{ href: "/guide/kofemolka-dlya-kofejni/", label: "Кофемолка для кофейни" }, { href: "/guide/oborudovanie-dlya-kofejni/", label: "Список оборудования" }, { href: "/products/", label: "Каталог Sanremo" }, { href: "/products/x-one/", label: "Кофемолка X-One" }, { href: "/leasing/", label: "Лизинг" }, { href: "/dealers/?filter=showroom", label: "Шоурумы" }]}>
    <section id="prices"><h2>Сколько стоит профессиональная кофемашина</h2><p>Начальная цена модели и наличие рассчитываются по опубликованным исполнениям каталога. Для бюджета проекта сверяйте конкретный артикул, число групп и условия поставки.</p>
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- таблица прокручивается с клавиатуры */}
      <div className="editorial-table-scroll" role="region" aria-label="Начальные цены моделей Sanremo" tabIndex={0}><table className="editorial-data"><thead><tr><th>Модель Sanremo</th><th>Цена за 2 группы</th></tr></thead><tbody>{models.map((model) => <tr key={model.slug}><th><a href={`/products/${model.slug === "zoe-competition" ? "zoe" : model.slug.startsWith("f18") ? "f18" : model.slug === "d8-pro" ? "d8" : model.slug}/`}>{model.label}</a></th><td><GuideModelPrice slug={model.slug} /></td></tr>)}</tbody></table></div>
      <p>Кофемолку и водоподготовку учитывайте отдельно. Для нескольких сортов в меню посмотрите <a href="/products/x-one/">Sanremo X-One</a>.</p></section>
    <section id="comparison"><h2>Три способа: сравнение</h2><p className="editorial-table-hint">Листайте таблицу вправо →</p>{/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- таблица прокручивается с клавиатуры */}
      <div className="editorial-table-scroll" role="region" aria-label="Сравнение покупки, лизинга и аренды" tabIndex={0}><table className="editorial-data"><thead><tr><th>Вопрос</th><th>Покупка</th><th>Лизинг</th><th>Аренда</th></tr></thead><tbody>
      <tr><th>Платёж в начале</th><td>Полная цена</td><td>По договору лизинга</td><td>По договору аренды</td></tr>
      <tr><th>Собственность</th><td>После покупки</td><td>По условиям выкупа</td><td>У арендодателя</td></tr>
      <tr><th>Выбор модели</th><td>Из каталога</td><td>Из каталога с согласованием</td><td>Из предложения арендодателя</td></tr>
      <tr><th>Обязательства</th><td>Договор покупки</td><td>График платежей</td><td>Условия аренды и возврата</td></tr>
    </tbody></table></div><p>Сравнивайте договоры целиком: сервис, страховку, досрочное завершение и право собственности. Универсального ответа «что дешевле» без условий нет.</p></section>
    <section id="purchase"><h2>Купить кофемашину на сайте или у дилера</h2><p>Откройте <a href="/products/">каталог</a>, выберите число групп, питание и конкретное исполнение. Добавьте машину в корзину и оформите заказ по опубликованной цене. Менеджер подтвердит условия поставки и подготовит счёт; онлайн-оплаты пока нет. Порядок описан в <a href="/order-terms/">условиях заказа</a>.</p><p>Также можно купить машину через <a href="/dealers/">дилера</a> в своём регионе. До заказа учтите кофемолку, воду, монтаж и оборотные средства первых месяцев. Посмотреть машины вживую можно в <a href="/dealers/?filter=showroom">шоурумах</a> Москвы и Санкт-Петербурга.</p></section>
    <section id="leasing"><h2>Лизинг через Арензу</h2><p>Вы выбираете модель Sanremo и оставляете заявку на сайте. Менеджер уточняет исполнение и помогает подготовить документы. Аренза рассматривает заявку и предлагает условия для вашей компании.</p><ol><li><strong>Заявка.</strong> Выберите машину и укажите контакты.</li><li><strong>Документы.</strong> Менеджер уточнит комплектацию и перечень документов.</li><li><strong>Решение.</strong> Аренза рассчитает индивидуальные условия.</li><li><strong>Передача.</strong> После договора лизинговая компания покупает машину и передаёт её клиенту.</li><li><strong>Запуск.</strong> Монтаж выполняют дилеры и сервисные партнёры.</li></ol><p>Размер платежей, условия выкупа и применимые налоговые последствия зависят от договора и вашей компании. <a href="/leasing/#leasing-calculator">Рассчитать стоимость оборудования для заявки</a>.</p></section>
    <section id="rent"><h2>Аренда</h2><p>У сторонних поставщиков аренда иногда связана с условиями закупки кофе или ограниченным выбором моделей. Проверьте срок, сервис, ремонт, возврат и последствия смены поставщика до подписания договора.</p><p>Мы не сдаём кофемашины Sanremo в аренду. Если нужен способ распределить оплату, рассмотрите <a href="/leasing/">лизинг</a>; условия для вашей компании предложит Аренза.</p></section>
    <section id="total-cost"><h2>Аренда, лизинг или покупка: как сравнить стоимость</h2><p>Возьмите одинаковую машину или сопоставимые исполнения и один срок расчёта. Сравнение месячного платежа аренды с полной ценой покупки не отвечает на вопрос, какой вариант выгоднее для вашей кофейни.</p><ul><li><strong>Для покупки:</strong> машина, доставка, запуск, плановое обслуживание и расходники.</li><li><strong>Для лизинга:</strong> аванс, все платежи по графику, выкуп и обязательные дополнительные расходы из предложения партнёра.</li><li><strong>Для аренды:</strong> все арендные платежи, невозвратные сборы, доставка и возврат; отдельно — условия закупки кофе, если они есть.</li></ul><p>Уточните, кто оплачивает ремонт, что происходит при простое и досрочном прекращении договора, кому принадлежит оборудование в конце срока. При аренде «под кофе» сравнивайте ещё сорт, цену и обязательный объём закупки с вашим меню. Точный расчёт возможен по предложениям поставщиков, а не по универсальной ставке.</p></section>
    <Ownership machines={machines} />
    <p>Если машина уже работает, сначала <a href="/guide/novaya-ili-bu-kofemashina/#replacement">сравните ремонт и замену</a>. Для новой точки составьте <a href="/guide/oborudovanie-dlya-kofejni/#turnkey">смету открытия под ключ</a>.</p>
    <GuideRequest topic="finance" />
    <section id="decision"><h2>Как принять решение</h2><ul><li><strong>Есть бюджет на покупку.</strong> Сравните стоимость машины с расходами на запуск и запасом оборотных средств.</li><li><strong>Нужно распределить оплату.</strong> Запросите индивидуальный расчёт лизинга и сравните итоговые условия.</li><li><strong>Тестируете точку.</strong> Если рассматриваете аренду у другого поставщика, изучите ограничения по модели и возврату.</li></ul><div className="editorial-product-grid"><GuideProductCard slug="d8" /><GuideProductCard slug="x-one" /></div></section>
  </EditorialGuide>;
}
