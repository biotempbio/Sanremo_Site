import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import { CompetitorComparison } from "../CompetitorComparison";

const path = "/compare/sanremo-vs-victoria-arduino-eagle-one/";
export const metadata: Metadata = pageMetadata(path, {
  title: "Sanremo или Victoria Arduino Eagle One — сравнение для кофейни",
  description: "Сравните двухгруппную Victoria Arduino Eagle One с Sanremo F18 MB и Café Racer: нагрев, управление, место на стойке, подключение и выбор под меню кофейни.",
});

export default function EagleOneComparisonPage() {
  return <CompetitorComparison path={path} published="2026-11-23" modified="2026-12-28" checkCounter
    title="Sanremo или Victoria Arduino Eagle One"
    question="Поместится ли Café Racer вместо Eagle One на стойке глубиной 650 мм?"
    lead="Нет. Корпус двухгруппной Sanremo Café Racer глубиной 702 мм выступит на 52 мм. У Victoria Arduino Eagle One глубина 576 мм, у Sanremo F18 MB — 646,5 мм. Для F18 MB останется всего 3,5 мм, поэтому до заказа проверьте монтажные зазоры и доступ к соединениям."
    sanremoSlugs={["f18-mb", "cafe-racer"]}
    choice="Для открытой стойки разметьте на столешнице контур машины и положение опор. Проверьте, где пройдут слив, вода и кабель. Поставьте рядом кофемолку и весы. Попросите двух бариста одновременно приготовить эспрессо и взбить молоко, чтобы увидеть, где им тесно."
    rivals={[{
      name: "Victoria Arduino Eagle One · 2 groups", groups: "2", boiler: "NEO: оптимизированный нагрев воды", temperature: "Система NEO, сухой нагрев групп", steam: "Объём уточнить в паспорте поставки", control: "Сенсорный интерфейс; комплектацию VIS уточнить", height: "Сверить высоту чашки по паспорту", electrical: "5 кВт; подогрев чашек указан отдельно: 400 Вт", dimensions: "758 × 437 × 576 мм (Ш × В × Г)", price: "Уточнить у продавца", priceSources: [], specUrl: "https://victoriaarduino.com/en/products-machines/eagle-one/",
    }]}>
    <h2>Что проверить в предложении на Eagle One</h2>
    <p>Сверьте число групп. Для этой таблицы выбрана Eagle One на две группы. У трёхгруппной версии другие требования к месту на стойке, а E1 Prima относится к отдельной одногруппной линейке. Если бариста нужен автоматический пар, проверьте наличие опции EasyCream в смете.</p>
    <h2>Как сравнить нагрев и расход электричества</h2>
    <p>В Eagle One за нагрев воды отвечает NEO. Технология TERS использует тепло сливной воды для предварительного нагрева входящей воды. У <a href="/products/f18/f18-mb/">F18 MB</a> и <a href="/products/cafe-racer/cafe-racer/">Café Racer</a> мультибойлерная система.</p>
    <p>Чтобы сравнить расход, запишите показания счётчика до прогрева, после одинаковой серии напитков и после паузы той же длительности. Учтите, включены ли подогрев чашек и режим ECO у Café Racer. Разделите расход в кВт·ч на число выданных чашек. Мощность из паспорта сама по себе не показывает расход за смену.</p>
    <p>Для стойки с несколькими сортами <a href="/compare/sanremo-vs-la-marzocco-linea/#choice-answer">сравните настройку температуры групп у D8 PRO с управлением бойлерами Linea</a>. Если рассматриваете замену Linea PB, проверьте <a href="/compare/sanremo-vs-la-marzocco-linea/#racer-linea-pb">разницу в размерах с Café Racer</a>.</p>
    <h2>Как сравнить бюджет двухгруппной стойки</h2>
    <p>Сопоставьте <a href="/products/cafe-racer/cafe-racer/#product-availability">цены исполнений Café Racer</a> с предложением на Eagle One с тем же числом групп. Выделите в смете доработку столешницы, водоподготовку, монтаж и запуск. Добавьте кофемолку в <a href="/guide/oborudovanie-dlya-kofejni/#opening-budget">расчёт бюджета кофейни</a> и сравните <a href="/guide/kupit-lizing-ili-arenda-kofemashiny/">покупку и лизинг</a>.</p>
  </CompetitorComparison>;
}
