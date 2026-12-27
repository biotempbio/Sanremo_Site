import { GuideRequest } from "../GuideRequest";
import { CounterPlan } from "../CounterPlan";
import { OpeningBudget } from "../CafePlanning";
import { editorialOffer } from "@/lib/editorial-offers";
import { xOneEntries, xOneEntryColor, xOneProductPath } from "@/lib/x-one";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { EditorialGuide, GuideModelPrice, GuidePairPrice, GuideProductCard } from "../GuideEditorial";
import { BomberLink } from "../../components/BaristaAccessories";
import { SeoUpgradeBlock } from "@/app/components/SeoUpgrade";

const path = "/guide/oborudovanie-dlya-kofejni/";
const title = "Оборудование для кофейни: список и сколько стоит";
const description = "Какое оборудование нужно для кофейни: кофемашина, кофемолка, водоподготовка, холодильник и инвентарь. Список, порядок выбора и текущие цены Sanremo из каталога.";
export const metadata: Metadata = pageMetadata("/guide/oborudovanie-dlya-kofejni/", { title, description });
const sections = [
  { id: "essentials", label: "Что нужно для открытия" }, { id: "later", label: "Что добавить позже" },
  { id: "turnkey", label: "Комплект под ключ" }, { id: "formats", label: "Комплекты по формату" }, { id: "plan", label: "План стойки и подключений" }, { id: "counter", label: "Расчёт места на стойке" }, { id: "budget", label: "Бюджет оборудования" }, { id: "opening-budget", label: "Рассчитать смету" }, { id: "priorities", label: "Где экономить" },
  { id: "workstation-check", label: "Проверка комплекта" }, { id: "visit", label: "Где посмотреть и купить" },
];
const faq = [
  { question: "Какое оборудование нужно для кофейни в первую очередь?", answer: "Для эспрессо-бара нужны кофемашина, кофемолка, водоподготовка и инвентарь. Холодильник и посуду подбирают под меню и формат обслуживания." },
  { question: "Сколько групп нужно кофемашине для кофейни?", answer: "Одна группа подходит компактной точке, две позволяют готовить параллельно, а три нужны, когда поток и план стойки позволяют их использовать. Выбор уточняют по пиковому часу и меню." },
  { question: "Можно ли оформить кофемашину и кофемолку в лизинг?", answer: "Да, обе модели можно указать в заявке на лизинг через партнёра Аренза. Условия для компании рассчитываются индивидуально." },
  { question: "Где посмотреть Sanremo вживую?", answer: "Официальные шоурумы находятся в Москве и Санкт-Петербурге. Адреса и контакты указаны в разделе дилеров." },
];

export default function EquipmentGuide() {
  const machines = ["d8", "zoe-competition", "d8-pro", "cafe-racer"].flatMap(slug => {
    const offer = editorialOffer(slug, 2);
    return offer ? [{ model: offer.model.name, code: offer.sku.code, label: [offer.model.name, offer.sku.color].filter(Boolean).join(" · "), href: offer.href, price: offer.sku.rrp, free: offer.sku.free }] : [];
  });
  const grinders = xOneEntries.filter(row => row.rrp > 0).map(row => ({
    model: "X-One", label: "X-One " + xOneEntryColor(row), code: row.code, price: row.rrp,
    href: xOneProductPath(row), free: "inStock" in row ? Number(row.inStock) : 0,
  })).sort((a,b) => Number(b.free > 0) - Number(a.free > 0) || a.price - b.price);
  return <EditorialGuide path={path} title={title} crumb="Оборудование" description={description} modified="2026-12-27" eyebrow="Гид по открытию кофейни" lead={<>Для открытия кофейни с бариста нужны <strong>рожковая кофемашина, кофемолка, водоподготовка и инвентарь</strong>. Для капучино и латте добавьте холодильник и питчеры. В смете отдельно учтите подключение и монтаж. Начните с Zoe Competition для классического меню или сравните D8 и D8 PRO, если планируете менять рецепты.</>}
    quick={[{ lead: "Основа", text: "машина, кофемолка, водоподготовка, холодильник и рабочий инвентарь." }, { lead: "План стойки", text: "место для приготовления, молока, выдачи и обслуживания." }, { lead: "Рост", text: "второй сорт, фильтр и витрину можно добавить позже." }, { lead: "Бюджет", text: "цены машин Sanremo показаны из каталога; остальное считайте отдельно." }]}
    sections={sections} aside={{ slug: "zoe-competition", heading: "Начните с машины", text: "Выберите число групп и исполнение, затем сравните цену с бюджетом на помол, воду и монтаж." }} faq={faq}
    related={[{ href: "/guide/kofemolka-dlya-kofejni/", label: "Как выбрать кофемолку" }, { href: "/guide/kupit-lizing-ili-arenda-kofemashiny/", label: "Покупка, лизинг или аренда" }, { href: "/products/", label: "Каталог Sanremo" }, { href: "/products/x-one/", label: "Кофемолка X-One" }, { href: "/leasing/", label: "Лизинг" }, { href: "/dealers/?filter=showroom", label: "Шоурумы" }]}>
    
    <section id="essentials"><h2>Список оборудования для кофейни на старте</h2>
      <p><a href="#opening-budget">Собрать список покупок к открытию</a> · <a href="/guide/vodopodgotovka-dlya-professionalnoy-kofemashiny/#premises-check">Проверить помещение до аренды</a></p>
      <p>Сначала внесите в смету машину, помол и водоподготовку. К каждой позиции добавьте стоимость подготовки места: розетки, подачи воды, слива и монтажа. Для напитков с молоком предусмотрите холодильник в рабочей зоне. <a href="#budget">Сверить цены основных машин</a> · <a href="/guide/dvuhgruppnaya-kofemashina/#two-group-prices">Сравнить машины на две группы</a>.</p><p>Ниже — комплект для стойки с бариста. Если ещё выбираете формат обслуживания, сравните <a href="/guide/rozhkovaya-kofemashina-ili-superavtomat/">рожковую кофемашину и суперавтомат по работе, ценности для гостя и расходам</a>.</p><ol>
      <li><strong>Кофемашина.</strong> Число групп выбирайте по пиковому потоку и тому, сколько сотрудников готовят напитки одновременно. Для старта сравните <a href="/products/zoe/zoe-competition/#workplace-selection">исполнения Zoe Competition</a>. Если два сорта требуют разных температур, проверьте <a href="/products/d8/d8-pro/#workplace-selection">D8 PRO</a>. Для открытого бара с раздельными контурами кофе и пара посмотрите <a href="/products/cafe-racer/cafe-racer/#workplace-selection">габариты Café Racer</a>.</li>
      <li><strong>Кофемолка.</strong> Для эспрессо нужен стабильный помол под порцию. Если в меню несколько сортов, продумайте вторую кофемолку или станцию на несколько видов зерна. <a href="/guide/kofemolka-dlya-kofejni/">Как выбрать кофемолку</a>.</li>
      <li><strong>Водоподготовка.</strong> Систему фильтрации выбирают после проверки воды в помещении и требований выбранной машины.</li>
      <li><strong>Холодильник.</strong> Разместите молоко так, чтобы бариста не пересекал путь коллег у машины.</li>
      <li><strong>Инвентарь.</strong> Питчеры, темпер, весы, нокбокс и средства очистки подбирают под меню и рабочее место.</li>
      <li><strong>Посуда и расходники.</strong> Чашки, стаканы и упаковка нужны в количестве под зал и заказы с собой.</li>
      <li><strong>Касса и мебель.</strong> Это отдельные статьи бюджета, которые нельзя подменять ценой одной кофемашины.</li>
    </ol><p>Аксессуары для работы с эспрессо — темперы, питчеры и весы — собраны также на <BomberLink placement="equipment-guide">MHW-3BOMBER</BomberLink>.</p></section>
    <section id="later"><h2>Что добавить, когда вырастет поток</h2><ul><li><strong>Второй помол.</strong> Отдельная кофемолка под другой сорт или <a href="/products/x-one/">Sanremo X-One</a> для трёх видов зерна.</li><li><strong>Фильтр-кофе.</strong> Оборудование и место под новый способ приготовления.</li><li><strong>Витрина.</strong> Холодильная витрина, если десерты станут постоянной частью меню.</li></ul><p>Проверяйте рост по фактическому меню и пиковому часу, а не только по среднему числу чашек за день.</p></section>
    <section id="turnkey">
      <h2>Как сравнить комплекты оборудования для кофейни под ключ</h2>
      <p>Дайте поставщикам один план стойки и одинаковый список напитков. Попросите указать артикул каждой позиции и разделить стоимость техники, работ и первой партии расходников.</p>
      <ul>
        <li><strong>До монтажа.</strong> Кто готовит розетки, слив и воду? Потребуется ли переделать столешницу? Если работы оплачиваются отдельно, внесите их в смету.</li>
        <li><strong>При запуске.</strong> Кто установит фильтр, настроит кофемолку на вашем зерне и покажет сотрудникам ежедневную чистку?</li>
        <li><strong>После открытия.</strong> К кому обращаться при остановке машины? Запишите контакты сервиса и сроки замены картриджей.</li>
      </ul>
      <p>В <a href="#opening-budget">расчёте комплекта</a> отметьте, что уже купили и что отложите на потом. Включите только расходы к открытию. Готовую смету можно перенести в расчёт окупаемости одной машины или передать менеджеру.</p>
    </section>
    <section id="formats">
      <h2>Какое оборудование нужно для мини-кофейни и пекарни</h2>
      <p><strong>Мини-кофейня.</strong> Отметьте на стойке место для помола, приготовления и выдачи. Если машина встаёт вплотную к стене, проверьте доступ к поддону и паровому крану. <a href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">Рассчитайте свободное место</a>.</p>
      <p><strong>Островок на вынос.</strong> До заказа проверьте точки подключения, место для стаканов и холодильника. Сверьте <a href="/solutions/kofe-s-soboj/">список оборудования для кофе с собой</a> с планом островка.</p>
      <p><strong>Кондитерская.</strong> Сравните высоту чашек и стаканов, проверьте, остаётся ли место на выдаче для подноса с десертами. <a href="/solutions/pekarnya/#dessert">План стойки с витриной</a>.</p>
      <p><strong>Пекарня.</strong> Разнесите упаковку выпечки и приготовление кофе. Оцените, сколько времени заказы на напитки занимают у кассира. <a href="/solutions/pekarnya/">Сравните кофемашины для пекарни</a>.</p>
      <p><strong>Несколько адресов.</strong> Соберите отдельную смету для каждой точки и отметьте, какие позиции повторяются. <a href="/solutions/set-kofeen/">Проверьте комплектацию для сети кофеен</a> на пробной смене.</p>
    </section>
    <section id="plan"><h2>Как собрать комплект под свою кофейню</h2><p>До покупки разложите оборудование на плане стойки. Компактной точке, кофейне с посадкой и ресторану могут требоваться разные комплекты даже при одинаковом дневном числе напитков.</p><ol><li><strong>Опишите меню и пиковый час.</strong> Отдельно учтите эспрессо, молочные напитки, фильтр и заказы с собой.</li><li><strong>Назначьте рабочие места.</strong> Оставьте бариста доступ к кофемолке, темперу, пару, холодильнику и выдаче.</li><li><strong>Выберите машину и помол вместе.</strong> Сверьте группы, дозирование, число сортов и пространство для обслуживания.</li><li><strong>Получите схему подключений.</strong> Передайте монтажнику паспорт конкретной версии, данные о воде, электропитании и сливе.</li><li><strong>Разделите смету.</strong> Оборудование, доставка, подготовка площадки, запуск и дальнейшее обслуживание — отдельные строки.</li></ol><p>Сопоставьте исполнения <a href="/products/d8/">D8 и D8 PRO</a> по группам, управлению, цене и подключению. Для другой бойлерной схемы откройте семейство <a href="/products/f18/">F18</a>, а отличия линеек сведите через <a href="/compare/">сравнение Sanremo</a>. При расчёте сметы учитывайте полный состав станции и требования к подключениям.</p></section>
    <CounterPlan />
    <section id="installation-checklist"><h2>Что передать монтажнику перед открытием кофейни</h2><ul><li>Выбранные артикул и чертёж: <a href="/documents/zoe-competition/81003016-zoe-ru.pdf">Zoe предыдущего исполнения</a>, <a href="/documents/d8/81017010-en-ru-r0.pdf">D8</a> или <a href="/documents/d8-pro/d8-pro-manual-eng-ru.pdf">D8 PRO</a>.</li><li>Место кофемолки, холодильника, весов, молочной станции и проходы бариста.</li><li>Выделенную мощность, подходящую линию питания, воду, фильтрацию и слив по паспорту исполнения.</li></ul><p>По проекту <a href="/cases/coffee-combo/">Coffee Combo</a> сравните расположение оборудования при работе троих бариста. Для меньшей точки проверьте <a href="/guide/kofemashina-dlya-kofejni/#100-cups">модель для 100 чашек в день</a>.</p></section>
    <section id="budget"><h2>Сколько стоит основное оборудование</h2><p>Ниже — начальные цены двухгруппных исполнений Sanremo из каталога. Это стоимость кофемашины, а не готовой кофейни. Для бюджета всей точки добавьте стоимость помола, воды, инвентаря и подготовки помещения.</p>
      <div className="editorial-table-scroll"><table aria-label="Начальные цены кофемашин для кофейни" className="editorial-data editorial-data-stack"><thead><tr><th>Формат</th><th>Кофемашина Sanremo</th><th>Цена за 2 группы</th></tr></thead><tbody>
        <tr><th>Кофейная стойка</th><td><a href="/products/d8/">D8</a></td><td><GuideModelPrice slug="d8" /></td></tr>
        <tr><th>Кофейня</th><td><a href="/products/zoe/">Zoe Competition</a></td><td><GuideModelPrice slug="zoe-competition" /></td></tr>
        <tr><th>Плотный поток</th><td><a href="/products/d8/">D8 PRO</a></td><td><GuideModelPrice slug="d8-pro" /></td></tr>
        <tr><th>Открытая стойка</th><td><a href="/products/cafe-racer/">Café Racer</a></td><td><GuideModelPrice slug="cafe-racer" /></td></tr>
      </tbody></table></div>
      <p>Для нескольких сортов можно сравнить цену комплекта двухгруппной Sanremo D8 и X-One: <strong><GuidePairPrice machineSlug="d8" /></strong>. Сумма рассчитывается из начальных цен двух товаров; она не включает водоподготовку, монтаж и другие расходы.</p>
      <OpeningBudget machines={machines} grinders={grinders} />
      <p>После формирования стартовой сметы <a href="/guide/ekonomika-kofejni/#business-economics">рассчитайте себестоимость кофе, безубыточность и срок возврата вложений</a> с собственными параметрами продаж и расходов.</p>
      <h3>Как составить смету на открытие кофейни</h3>
      <p>Разделите смету на оборудование, подготовку помещения и запуск. Для каждой позиции запишите количество, цену за единицу и сумму. Проверьте, какие услуги поставщик уже включил в предложение.</p>
      <ul>
        <li>К цене машины и кофемолки добавьте фильтр, холодильник, весы, питчеры и инвентарь для очистки.</li>
        <li>По плану помещения запросите стоимость подготовки стойки, электрики, подачи воды и слива.</li>
        <li>Уточните стоимость доставки, монтажа, настройки помола и обучения. Отдельно посчитайте запас зерна, молока и упаковки на первую смену.</li>
      </ul>
      <div className="editorial-product-grid"><GuideProductCard slug="d8" /><GuideProductCard slug="x-one" /></div>
      <p>Кофемолку к Sanremo подбирают по потоку заказов, количеству сортов и способу дозирования. Стоимость открытия кофейни в целом зависит также от помещения, ремонта и города.</p></section>
    <section id="workstation-check">
      <h2>Что проверить перед заказом комплекта</h2>
      <ul>
        <li><strong>Стойка.</strong> Отметьте корпус, свес столешницы, места подводов и доступ для сервиса. Для открытой стойки <a href="/products/cafe-racer/cafe-racer/#product-availability">сравните отделки Café Racer</a> и ширину рабочей зоны.</li>
        <li><strong>Помол и молоко.</strong> Поставьте кофемолку, весы и питчер на план стойки. Проверьте, смогут ли два бариста одновременно молоть кофе, готовить эспрессо и взбивать молоко.</li>
        <li><strong>Смета и срок.</strong> Разделите цены машины, помола, системы фильтрации, монтажа и доставки. Перед заказом сверяйте срок по выбранным артикулам.</li>
      </ul>
    </section>
    <section id="priorities"><h2>Где экономить, а где проверить дважды</h2><ul><li><strong>Кофемашина и кофемолка.</strong> Сравните нужный поток, рецепты, питание и удобство работы в часы пик.</li><li><strong>Вода.</strong> Не выбирайте фильтрацию только по цене: её параметры должны соответствовать воде на площадке.</li><li><strong>То, что можно докупить.</strong> Второй помол, фильтр-кофе и витрину можно планировать по мере расширения меню.</li></ul><p>Если важно распределить оплату машины и кофемолки, посмотрите <a href="/leasing/">лизинг через Арензу</a> и <a href="/guide/kupit-lizing-ili-arenda-kofemashiny/">сравнение способов покупки</a>.</p></section>
    <GuideRequest topic="equipment" />
    <section id="visit"><h2>Где посмотреть и купить</h2><p>Кофемашины Sanremo можно увидеть в <a href="/dealers/?filter=showroom">официальных шоурумах</a> в <a href="/dealers/moskva/">Москве</a> и <a href="/dealers/sankt-peterburg/">Санкт-Петербурге</a>. Для поставки, монтажа и сервиса найдите <a href="/dealers/">дилера</a> в своём регионе.</p><p>Выбранное исполнение можно добавить в корзину из <a href="/products/">каталога</a> и оформить заказ по опубликованной цене. Онлайн-оплаты пока нет: менеджер уточнит поставку и подготовит счёт. <a href="/order-terms/">Порядок заказа</a> и <a href="/delivery/">условия доставки</a>.</p></section>
    <SeoUpgradeBlock path="/guide/oborudovanie-dlya-kofejni/" includeIntro={false} includeFaq={false} />
  </EditorialGuide>;
}
