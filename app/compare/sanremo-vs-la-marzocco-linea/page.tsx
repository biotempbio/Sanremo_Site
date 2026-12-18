import { competitorPrice } from "@/lib/competitor-prices";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { CompetitorComparison } from "../CompetitorComparison";

export const metadata: Metadata = pageMetadata("/compare/sanremo-vs-la-marzocco-linea/", {
  title: "Sanremo или La Marzocco Linea — сравнение для кофейни",
  description: "Сравните двухгруппные Sanremo D8 PRO и F18 MB с La Marzocco Linea Classic S и Linea PB: бойлеры, питание, управление и открытые цены в России.",
});

export default function LineaComparisonPage() {
  return <CompetitorComparison
    path="/compare/sanremo-vs-la-marzocco-linea/"
    published="2026-11-16" modified="2026-12-18"
    title="Sanremo или La Marzocco Linea"
    lead="Что важнее для вашей кофейни — менять температуру на соседних группах или раздельно управлять нагревом воды для кофе и пара? Сравните Sanremo D8 PRO и F18 MB с La Marzocco Linea Classic S и Linea PB."
    sanremoSlugs={["d8-pro", "f18-mb"]}
    choice="D8 PRO подойдёт команде, которой нужна раздельная настройка групп в гибридной платформе. F18 MB — мультибойлерная версия Sanremo. Linea Classic S и Linea PB используют отдельные кофейный и паровой бойлеры; выбор между ними зависит от исполнения и работы команды. Сопоставляйте предложения с одинаковым числом групп и набором опций."
    rivals={[
      { name: "Linea Classic S AV", groups: "2", boiler: "Кофейный и паровой бойлеры", temperature: "Два PID: кофе и пар", steam: "Паровой 7 л; кофейный 3,4 л", control: "Волюметрика (AV)", height: "Зависит от исполнения", electrical: "3,35–5,67 кВт; 220/380 В", dimensions: "690 × 585 × 444 мм", ...competitorPrice("classic"), specUrl: "https://www.lamarzocco.com/uk/en/wp-content/uploads/2025/05/product_brochure_linea_classic_s_eng.pdf" },
      { name: "Linea PB AV · 2GR Tall Cup HW 220V+HL", groups: "2", boiler: "Кофейный и паровой бойлеры", temperature: "PID кофе и пара", steam: "Паровой 7 л; кофейный 3,4 л", control: "Волюметрика (AV)", height: "Зависит от исполнения", electrical: "4,6 кВт · 220/380 В", dimensions: "710 × 590 × 533 мм", ...competitorPrice("pb"), specUrl: "https://www.lamarzocco.com/uk/en/commercial-products/espresso-machines/linea-pb/" },
    ]}
  >
    <h2>Classic S, PB и Linea Mini решают разные задачи</h2>
    <p>Таблица относится к двухгруппным Classic S AV и PB AV для профессиональной стойки. Linea Mini — другое исполнение: не переносите на неё мощность, размеры и бойлеры из этой таблицы. Если нужна одногруппная Sanremo для личной работы с рецептом, отдельно посмотрите <a href="/products/you/you/">YOU</a>.</p>
    <h2>Как оценить альтернативу для кофейни</h2>
    <p>Если утром вы готовите два сорта при разной температуре, проверьте, как бариста меняет настройку каждой группы на <a href="/products/d8/d8-pro/">D8 PRO</a>. Если основная нагрузка приходится на капучино, сравните <a href="/products/f18/f18-mb/">F18 MB</a> и Linea на серии одинаковых заказов. Засеките время от первой порции эспрессо до выдачи последней чашки и отметьте, приходилось ли ждать пара.</p>
    <h2>Поместится ли Sanremo на месте Linea</h2>
    <p>Измерьте свободный участок между кофемолкой и мойкой. Например, на участке шириной 850 мм корпус D8 PRO займёт 807 мм, а F18 MB шириной 902 мм потребует ещё 52 мм. Оставшиеся у D8 PRO 43 мм проверьте по монтажной схеме. На плане отметьте место слива и вывод воды, чтобы при замене машины не перекрыть их ножками.</p>
    <p>Если пересматриваете планировку, <a href="/guide/kofemashina-dlya-malenkoj-kofejni/#counter-space">рассчитайте ширину рабочей зоны</a>. Для сравнения глубины корпуса F18 MB с другими моделями откройте <a href="/compare/sanremo-vs-victoria-arduino-eagle-one/">разбор Eagle One и Café Racer</a>.</p>
    <p>Сравнивайте также монтаж, гарантийные условия и доступность сервиса: они влияют на стоимость владения.</p>
    <p>Если выбранная Linea лучше соответствует привычному процессу команды и условиям обслуживания, это основание сохранить её в коротком списке. Выбор Sanremo стоит проверять на тех же задачах — через <a href="/choose/">подбор</a>, документы и обсуждение запуска с дилером.</p>
  </CompetitorComparison>;
}
