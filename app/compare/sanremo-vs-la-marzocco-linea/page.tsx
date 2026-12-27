import { cafeRacerLeadCode, editorialOffer } from "@/lib/editorial-offers";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { CompetitorComparison } from "../CompetitorComparison";

export const metadata: Metadata = pageMetadata("/compare/sanremo-vs-la-marzocco-linea/", {
  title: "Sanremo или La Marzocco Linea — сравнение для кофейни",
  description: "Сравните двухгруппные Sanremo D8 PRO и F18 MB с La Marzocco Linea Classic S и Linea PB. Отдельно сопоставьте Café Racer и Linea PB по глубине и рабочей зоне.",
});

export default function LineaComparisonPage() {
  const racer = editorialOffer("cafe-racer", 2, cafeRacerLeadCode);
  return <CompetitorComparison
    path="/compare/sanremo-vs-la-marzocco-linea/"
    published="2026-11-16" modified="2026-12-27"
    title="Sanremo или La Marzocco Linea"
    lead="У Sanremo D8 PRO один бойлер, при этом температуру каждой группы можно настроить отдельно. Если вам нужны отдельные бойлеры для кофе и пара, сравните Sanremo F18 MB, La Marzocco Linea Classic S и Linea PB. Для замены машины проверьте глубину корпуса и точки подключения."
    sanremoSlugs={["d8-pro", "f18-mb"]}
    choice="D8 PRO подойдёт команде, которой нужна раздельная настройка групп в гибридной платформе. F18 MB — мультибойлерная версия Sanremo. Linea Classic S и Linea PB используют отдельные кофейный и паровой бойлеры; выбор между ними зависит от исполнения и работы команды. Сопоставляйте предложения с одинаковым числом групп и набором опций."
    rivals={[
      { name: "Linea Classic S AV", groups: "2", boiler: "Кофейный и паровой бойлеры", temperature: "Два PID: кофе и пар", steam: "Паровой 7 л; кофейный 3,4 л", control: "Волюметрика (AV)", height: "Зависит от исполнения", electrical: "3,35–5,67 кВт; 220/380 В", dimensions: "693 × 444 × 585 мм (Ш × В × Г)", price: "Уточнить у продавца", priceSources: [], specUrl: "https://www.lamarzocco.com/uk/en/wp-content/uploads/2025/05/product_brochure_linea_classic_s_eng.pdf" },
      { name: "Linea PB AV · 2GR Tall Cup HW 220V+HL", groups: "2", boiler: "Кофейный и паровой бойлеры", temperature: "PID кофе и пара", steam: "Паровой 7 л; кофейный 3,4 л", control: "Волюметрика (AV)", height: "Зависит от исполнения", electrical: "4,6 кВт · 220/380 В", dimensions: "710 × 590 × 533 мм", price: "Уточнить у продавца", priceSources: [], specUrl: "https://www.lamarzocco.com/uk/en/commercial-products/espresso-machines/linea-pb/" },
    ]}
  >
    <h2>Classic S, PB и Linea Mini решают разные задачи</h2>
    <p>Таблица относится к двухгруппным Classic S AV и PB AV для профессиональной стойки. Linea Mini — другое исполнение: не переносите на неё мощность, размеры и бойлеры из этой таблицы. Если нужна одногруппная Sanremo для личной работы с рецептом, отдельно посмотрите <a href="/products/you/you/">YOU</a>.</p>
    <h2>Как оценить альтернативу для кофейни</h2>
    <p>Если утром вы готовите два сорта при разной температуре, проверьте, как бариста меняет настройку каждой группы на <a href="/products/d8/d8-pro/">D8 PRO</a>. Если основная нагрузка приходится на капучино, сравните <a href="/products/f18/f18-mb/">F18 MB</a> и Linea на серии одинаковых заказов. Засеките время от первой порции эспрессо до выдачи последней чашки и отметьте, приходилось ли ждать пара.</p>
    <h2>Поместится ли Sanremo на месте Linea</h2>
    <p>Измерьте свободный участок между кофемолкой и мойкой. Например, на участке шириной 850 мм корпус D8 PRO займёт 807 мм, а F18 MB шириной 902 мм потребует ещё 52 мм. Оставшиеся у D8 PRO 43 мм проверьте по монтажной схеме. На плане отметьте место слива и вывод воды, чтобы при замене машины не перекрыть их ножками.</p>
    <p>Если пересматриваете планировку, <a href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">рассчитайте ширину рабочей зоны</a>. Для сравнения глубины корпуса F18 MB с другими моделями откройте <a href="/compare/sanremo-vs-victoria-arduino-eagle-one/">разбор Eagle One и Café Racer</a>.</p>
    <h2 id="racer-linea-pb" style={{ scrollMarginTop: 120 }}>Café Racer или Linea PB на две группы</h2>
    <div className="table-scroll solution-table-scroll">
      <table className="data solution-table" aria-label="Место на стойке для Café Racer и Linea PB на две группы">
        <thead><tr><th scope="col">Модель</th><th scope="col">Ш×Г корпуса, мм</th><th scope="col">Где проверить исполнение</th></tr></thead>
        <tbody>
          <tr><td data-label="Модель">Sanremo Café Racer 2GR</td><td data-label="Ш×Г, мм">877 × 702</td><td data-label="Исполнение"><a href={racer?.href ?? "/products/cafe-racer/cafe-racer/"}>Артикул и цена</a></td></tr>
          <tr><td data-label="Модель">La Marzocco Linea PB 2GR</td><td data-label="Ш×Г, мм">710 × 590</td><td data-label="Исполнение"><a href="https://lamarzoccousa.com/documents/linea-pb-manual/#page=7">Монтажная схема Linea PB</a></td></tr>
        </tbody>
      </table>
    </div>
    <p>Корпус Café Racer глубже на 112 мм. При замене машины измерьте участок от передней кромки до ближайшего препятствия, затем отдельно отметьте место для магистралей и доступа для обслуживания. Для оценки работы с молоком сравните пар на одинаковой серии напитков и уточните мощность конкретной версии.</p>
    <p>Сравнивайте также монтаж, гарантийные условия и доступность сервиса: они влияют на стоимость владения.</p>
    <p>Если выбранная Linea лучше соответствует привычному процессу команды и условиям обслуживания, это основание сохранить её в коротком списке. Выбор Sanremo стоит проверять на тех же задачах — через <a href="/choose/">подбор</a>, документы и обсуждение запуска с дилером.</p>
    <h2>Сравнить стоимость Café Racer с Linea PB</h2>
    <p>Откройте <a href="/products/cafe-racer/">линейку Sanremo Café Racer</a> для выбора числа групп и <a href="/products/cafe-racer/cafe-racer/#product-availability">таблицу цен Racing, Naked и других исполнений</a>. Для сравнения стоимости владения запросите у поставщика Linea PB предложение на то же число групп с монтажом и запуском. Если проекту важна раздельная настройка температуры групп, включите в расчёт <a href="/products/d8/d8-pro/">Sanremo D8 PRO</a>.</p>
    <h2>Управление порцией и температура</h2><p>Linea Classic S AV имеет программируемые дозы и таймер пролива; у исполнения EE управление отличается. Двойной PID управляет кофейным и паровым бойлерами. У D8 PRO отдельно задаётся температура каждой группы. У Linea PB версии AV и MP отличаются дозированием и механическим рычагом. Сравните управление предсмачиванием Café Racer и режимы работы Linea PB на одинаковом эспрессо-рецепте.</p>
  </CompetitorComparison>;
}
