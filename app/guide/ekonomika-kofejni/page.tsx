import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { editorialOffer } from "@/lib/editorial-offers";
import { money } from "@/lib/catalog";
import { economicsQuestions } from "@/lib/business-buyer-questions";
import { EditorialGuide } from "../GuideEditorial";
import { BusinessEconomics, type EconomicsMachine } from "../BusinessEconomics";
import { purchasePerCup } from "@/lib/cup-cost.mjs";
import styles from "./CupCost.module.css";

const workingDays = 300;
const rubles = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const perCup = (price: number, sales: number, years: number) =>
  `${rubles.format(purchasePerCup(price, sales, workingDays, years))} ₽`;

type CupCostMachine = EconomicsMachine & { name: string; version: string };

function CupCostComparison({ machines }: { machines: CupCostMachine[] }) {
  const d8 = machines.find(item => item.slug === "d8");
  const pro = machines.find(item => item.slug === "d8-pro");
  return <section id="model-investment">
    <h2 id="machine-cost-per-cup" className={styles.comparison}>Сколько стоит покупка кофемашины в расчёте на чашку?</h2>
    <p>При 100 чашках в день и {workingDays} рабочих днях в году получается {100 * workingDays * 3 / 1000} тысяч чашек за три года и {100 * workingDays * 5 / 1000} тысяч за пять лет. Разделите цену кофемашины на число проданных чашек за выбранный срок.</p>
    {d8 && pro && pro.price > d8.price && <p>При таком объёме <strong>D8 PRO</strong> обойдётся на <strong>{perCup(pro.price - d8.price, 100, 3)} за чашку</strong> дороже D8, если распределить разницу в цене ({money(pro.price - d8.price)}) на три года. При расчёте на пять лет разница составит <strong>{perCup(pro.price - d8.price, 100, 5)} за чашку</strong>.</p>}
    {machines.length > 0 && <>
    <p>В таблицах учтена только покупка машины. Для каждой модели показаны три сценария продаж при одинаковом числе рабочих дней.</p>
    <div className={styles.cards}>
      {machines.map(item => <div key={item.code} className={styles.card}>
        <a href={item.href}>{item.name}<small>{item.version}</small></a>
        <strong>{money(item.price)}</strong>
        <table aria-label={`${item.label}. Доля цены покупки в рублях на чашку`} data-cup-cost={item.slug}>
          <thead><tr><th scope="col">Чашек в день</th><th scope="col">3 года</th><th scope="col">5 лет</th></tr></thead>
          <tbody>{[50, 100, 150].map(sales => <tr key={sales}>
            <th scope="row">{sales}</th>
            <td>{perCup(item.price, sales, 3)}</td>
            <td>{perCup(item.price, sales, 5)}</td>
          </tr>)}</tbody>
        </table>
      </div>)}
    </div>
    </>}
    <p>Чтобы учесть монтаж, электричество и обслуживание, <a href="#business-economics">рассчитайте стоимость владения</a>. Для проверки нагрузки <a href="/guide/kofemashina-dlya-kofejni/#daily-capacity">оцените очередь в час пик</a>.</p>
    <p><a href="/prices/#business-budget">Сравнить машины по бюджету</a> · <a href="/guide/oborudovanie-dlya-kofejni/#opening-budget">Составить смету открытия</a></p>
  </section>;
}

const path = "/guide/ekonomika-kofejni/";
const title = "Экономика кофейни: себестоимость чашки, окупаемость кофемашины и расходы";
const description = "Рассчитайте себестоимость кофе, безубыточность кофейни, окупаемость и стоимость владения Sanremo Zoe, D8, D8 PRO и Café Racer на 3 и 5 лет по своим параметрам.";
export const metadata: Metadata = pageMetadata(path, { title, description });

export default function CoffeeBusinessEconomics() {
  const machines = ["zoe-competition","d8","d8-pro","cafe-racer"].flatMap(slug => {
    const offer=editorialOffer(slug,2); if (!offer) return [];
    const name = `Sanremo ${offer.model.name}`;
    const version = `2 группы · ${offer.sku.vendorCode || offer.sku.code}`;
    return [{
      slug, name, version, label: `${name} · ${version}`,
      stocked: offer.sku.free > 0, code: offer.sku.code, price: offer.sku.rrp, href: offer.href,
    }];
  });
  return <EditorialGuide path={path} title={title} crumb="Экономика кофейни" description={description} eyebrow="Открытие и развитие бизнеса" modified="2026-12-28" published="2026-12-26"
    lead={<>Для выбора профессиональной кофемашины рассчитайте себестоимость проданной чашки, постоянные расходы и сумму, которая останется на возврат вложений. Сравните <strong>Zoe, D8, D8 PRO и Café Racer</strong> на одинаковом объёме продаж и меню.</>}
    quick={[{lead:"Себестоимость",text:"зерно, молоко, расходники и потери на проданную чашку"},{lead:"Безубыточность",text:"маржа чашки должна покрывать постоянные расходы"},{lead:"Окупаемость",text:"вложения делятся на положительный денежный остаток"},{lead:"Владение",text:"сравните покупку, энергию и обслуживание за три и пять лет"}]}
    sections={[{id:"business-economics",label:"Калькулятор экономики"},{id:"launch-format",label:"Смета открытия по формату"},{id:"cost-cup",label:"Себестоимость чашки"},{id:"payback",label:"Безубыточность и окупаемость"},{id:"machine-cost-per-cup",label:"Цена кофемашины на чашку"},{id:"energy",label:"Энергия и владение"},{id:"upgrade-payback",label:"Окупаемость смены модели"},{id:"replacement-economics",label:"Замена кофемашины"}]}
    aside={{slug:"zoe-competition",heading:"Машина для первой кофейни",text:"Сравните двухгрупповые исполнения по цене и наличию. Расходы на комплектацию и подготовку стойки вводятся отдельно."}} faq={economicsQuestions}
    related={[{href:"/guide/oborudovanie-dlya-kofejni/#opening-budget",label:"Смета открытия кофейни"},{href:"/guide/kofemashina-dlya-kofejni/#daily-capacity",label:"Выбор машины по объёму продаж"},{href:"/guide/kupit-lizing-ili-arenda-kofemashiny/#ownership",label:"Покупка, лизинг или аренда"},{href:"/guide/novaya-ili-bu-kofemashina/#replacement",label:"Ремонт или замена кофемашины"}]}>
    <BusinessEconomics machines={machines} />
    <section id="cost-cup"><h2>Как посчитать себестоимость чашки кофе</h2><p>Разделите стоимость килограмма зерна на 1000 и умножьте на вес дозы. Для капучино добавьте фактический расход молока с учётом потерь. Для напитков с собой включите стакан и крышку. В расчёте среднего меню взвесьте отдельные расходы по доле каждого напитка.</p><div className="solution-table-scroll"><table className="data solution-table"><thead><tr><th>Расход</th><th>Формула</th></tr></thead><tbody><tr><td>Зерно</td><td>Цена за кг × доза в граммах / 1000</td></tr><tr><td>Молоко</td><td>Цена за литр × объём порции в литрах × доля молочных напитков</td></tr><tr><td>Упаковка и другие расходники</td><td>Стоимость на проданную чашку</td></tr><tr><td>Комиссия оплаты</td><td>Средняя цена продажи × ставка комиссии</td></tr><tr><td>Постоянные расходы</td><td>Месячная сумма / количество проданных чашек</td></tr></tbody></table></div><p>Потери при настройке помола и приготовлении учитывайте на основе собственного списания. Для расчёта полного меню используйте средний чек по напитку, а не цену только капучино.</p></section>
    <section id="payback"><h2>Точка безубыточности и окупаемость кофейного оборудования</h2><p>Маржинальный доход чашки — цена продажи минус прямые расходы и комиссия. Точка безубыточности за месяц равна постоянным расходам, делённым на маржу чашки. Разделите это число на рабочие дни, чтобы получить необходимый дневной объём продаж.</p><p>Условная окупаемость оборудования — первоначальные вложения, делённые на положительный месячный денежный остаток. Для новой кофейни учитывайте также помещение, ремонт, депозит, оборотный капитал и налоги. Для действующей кофейни оценивайте именно дополнительный денежный эффект замены, отдельно от общего оборота точки.</p><p>Например, при цене 200 ₽, переменных расходах 70 ₽ на чашку и постоянных расходах 260 000 ₽ в месяц до других затрат необходимо 2 000 проданных чашек за месяц. Это учебный пример: подставьте реальные цифры своей точки.</p></section>
    <CupCostComparison machines={machines} />
    <section id="energy"><h2>Энергопотребление и стоимость владения за 3 и 5 лет</h2><p>Измерьте потребление счётчиком за типичную смену, включая прогрев, серию заказов, паузы и закрытие. Умножьте киловатт-часы на свой тариф и число рабочих дней. Повторите на сравниваемой машине при таком же меню и объёме продаж.</p><p>К цене оборудования и подключению добавьте расходы на обслуживание, фильтры, чистящие средства, энергию и предполагаемые ремонты. Для сравнения за три и пять лет используйте одинаковые допущения по рабочим дням и ценам. Номинальная мощность нужна для выбора линии питания; фактическое потребление определяет замер в кВт·ч.</p><div className="solution-table-scroll"><table className="data solution-table"><thead><tr><th>Модель</th><th>Режим работы</th><th>Руководство</th></tr></thead><tbody><tr><td>Zoe Competition</td><td>Измерьте расход в одинаковой смене и учитывайте выбранное поколение бойлера.</td><td><a href="/documents/brochures/zoe-stainless-en.pdf#page=9">Брошюра Zoe</a></td></tr><tr><td>D8</td><td>Режим ECO всей машины через GR1; отдельно для GR2/GR3.</td><td><a href="/documents/d8/81017010-en-ru-r0.pdf#page=97">D8, раздел 7.7</a></td></tr><tr><td>D8 PRO</td><td>ECO всей машины или группы, автоматический переход по бездействию, программирование временных интервалов.</td><td><a href="/documents/d8-pro/d8-pro-manual-eng-ru.pdf#page=109">ECO</a> · <a href="/documents/d8-pro/d8-pro-manual-eng-ru.pdf#page=122">Расписание</a></td></tr><tr><td>Café Racer</td><td>Режим Energy Saving со ступенчатым снижением нагрева и расписание включения/выключения.</td><td><a href="/documents/cafe-racer/instruktsiya-cafe-racer.pdf#page=53">Расписание</a> · <a href="/documents/cafe-racer/instruktsiya-cafe-racer.pdf#page=56">Energy Saving</a></td></tr></tbody></table></div><p>Режимы могут быть отключены в настройках. Сверьте редакцию инструкции и комплектацию машины. <a href="/guide/multiboylernaya-kofemashina/#boiler-architecture">Различия бойлерных систем Zoe, D8, D8 PRO и Café Racer</a>.</p></section>
    <section id="upgrade-payback"><h2>Когда оправдан переход с Zoe на D8 или Café Racer?</h2><p>Сравнивайте дополнительные вложения в машину и подтверждённый денежный вклад от изменения работы. Например, разница в стоимости оборудования 200 000 ₽ при дополнительном вкладе 20 000 ₽ в месяц окупится за 10 месяцев. При неизменном вкладе денежной окупаемости перехода нет.</p><p>Для D8 PRO проверьте, как отдельные настройки температур влияют на работу с двумя сортами, для Café Racer — параллельный выпуск кофе и молочных напитков. <a href="/guide/kofemashina-dlya-kofejni/#shift-acceptance">Проведите тестовую серию</a> и учтите затраты на обучение и обслуживание.</p></section>
    <section id="replacement-economics"><h2>Старая кофемашина или новая: экономика замены</h2><p>Сравните будущие ремонты, простои и затраты действующей машины с вложениями в новую. Дополнительную выручку учитывайте, только если проверили сценарий смены: например, очередь действительно ограничивается свободной группой или параллельной работой с двумя рецептами.</p><p><a href="/guide/novaya-ili-bu-kofemashina/#replacement">Проверить ремонт и замену оборудования</a> · <a href="/cases/coffee-combo/">Посмотреть реальный кейс D8</a></p></section>
  </EditorialGuide>;
}
