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
    published="2026-11-16" modified="2026-12-28"
    title="Sanremo или La Marzocco Linea"
    question="Нужны ли два бойлера для двух сортов кофе с разной температурой пролива?"
    lead="На Sanremo D8 PRO с одним бойлером можно задать свою температуру для каждой группы. У La Marzocco Linea Classic S и Linea PB бойлеры разделены по назначению — для кофе и пара. Для независимого управления температурой групп на мультибойлерной машине рассмотрите Sanremo F18 MB."
    sanremoSlugs={["d8-pro", "f18-mb"]}
    choice="Закрепите за каждой группой свой сорт. Приготовьте оба эспрессо одновременно, затем повторите заказ во время взбивания молока. Отметьте, пришлось ли менять настройки или ждать пара."
    rivals={[
      { name: "Linea Classic S AV", groups: "2", boiler: "Кофейный и паровой бойлеры", temperature: "Два PID: кофе и пар", steam: "Паровой 7 л; кофейный 3,4 л", control: "Волюметрика (AV)", height: "Зависит от исполнения", electrical: "3,35–5,67 кВт; 220/380 В", dimensions: "693 × 444 × 585 мм (Ш × В × Г)", price: "Уточнить у продавца", priceSources: [], specUrl: "https://www.lamarzocco.com/uk/en/wp-content/uploads/2025/05/product_brochure_linea_classic_s_eng.pdf" },
      { name: "Linea PB AV · 2GR Tall Cup HW 220V+HL", groups: "2", boiler: "Кофейный и паровой бойлеры", temperature: "PID кофе и пара", steam: "Паровой 7 л; кофейный 3,4 л", control: "Волюметрика (AV)", height: "Зависит от исполнения", electrical: "4,6 кВт · 220/380 В", dimensions: "710 × 590 × 533 мм (Ш × Г × В)", price: "Уточнить у продавца", priceSources: [], specUrl: "https://www.lamarzocco.com/uk/en/commercial-products/espresso-machines/linea-pb/" },
    ]}
  >
    <p>Для одного сорта и постоянного меню <a href="/compare/sanremo-vs-nuova-simonelli-appia/#choice-answer">сравните Zoe и Appia Life</a>.</p>
    <h2>Чем отличаются Linea Classic S, PB и Mini</h2>
    <p>Таблица относится к двухгруппным Classic S AV и PB AV. У Classic S AV есть программируемые дозы и таймер пролива. Для PB уточните тип управления — объёмное дозирование AV или механический рычаг MP. Linea Mini относится к одногруппным машинам. В этом формате у Sanremo есть <a href="/products/you/you/">YOU</a>.</p>
    <h2>Поместится ли Sanremo на месте Linea</h2>
    <p>На участке шириной 850 мм корпус D8 PRO оставит 43 мм. Для F18 MB шириной 902 мм не хватит 52 мм. На <a href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">плане рабочей зоны</a> отметьте опоры, слив и подвод воды, затем проверьте доступ к ним при обслуживании.</p>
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
    <p>По сравнению с Linea PB корпус Café Racer шире на 167 мм и глубже на 112 мм. Измерьте расстояние от передней кромки до ближайшего препятствия. Если у стойки ограничена глубина, <a href="/compare/sanremo-vs-victoria-arduino-eagle-one/#choice-answer">сравните Café Racer с Eagle One и F18 MB</a>.</p>
    <h2>Как сравнить стоимость Café Racer и Linea PB</h2>
    <p>Выберите число групп в <a href="/products/cafe-racer/">линейке Café Racer</a> и исполнение в <a href="/products/cafe-racer/cafe-racer/#product-availability">таблице цен Racing и Naked</a>. Запросите расчёт Linea PB с таким же числом групп. В обе сметы включите доставку, монтаж и запуск. При замене машины отдельно посчитайте переделку стойки и перенос коммуникаций.</p>
  </CompetitorComparison>;
}
