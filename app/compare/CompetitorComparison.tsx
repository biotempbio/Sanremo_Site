import { RequestLink } from "../components/RequestLink";
import { CounterFit } from "./CounterFit";
import type { ReactNode } from "react";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import { ActionArrow } from "../components/ActionArrow";
import { architectureForModel, money } from "@/lib/catalog";
import { cafeRacerLeadCode, editorialOffer } from "@/lib/editorial-offers";
import { comparisonSpecifications } from "@/lib/comparison-specifications";
import { isStainlessZoe, zoeBrochure } from "@/lib/verified-product-facts.mjs";
import { stockSummary } from "@/lib/format";
import { articleSchema, jsonLd } from "@/lib/seo";

type Rival = {
  name: string;
  groups: string;
  boiler: string;
  temperature: string;
  steam: string;
  control: string;
  height: string;
  electrical: string;
  dimensions: string;
  compact?: { name: string; width: number; depth: number };
  price: string;
  specUrl: string;
  priceSources: { name: string; url: string; price: string }[];
};

function sanremoColumn(slug: string) {
  const offer = editorialOffer(slug, 2, slug === "cafe-racer" ? cafeRacerLeadCode : undefined);
  if (!offer) throw new Error(`Missing 2-group version ${slug}`);
  const { model, sku } = offer;
  const verified = comparisonSpecifications[slug];
  const control = sku.control ?? verified?.control;
  const temperature = slug === "d8-pro" ? "Раздельная настройка групп"
    : slug === "d8" ? "PID"
    : slug === "f18-mb" ? "Индивидуальная настройка температуры групп"
    : slug === "zoe-competition" ? "Теплообменная система (HX)"
    : slug === "cafe-racer" ? "PID-управление температурой бойлеров и групп"
    : null;
  return {
    name: slug === "cafe-racer" && sku.code === cafeRacerLeadCode ? model.name + " Racing" : model.name,
    code: sku.code,
    href: offer.href,
    source: isStainlessZoe(sku) ? zoeBrochure : verified?.source,
    rows: ["2", architectureForModel(model), verified?.temperature ?? temperature, verified?.boiler ?? (sku.boilerTotal ? `${sku.boilerTotal} л суммарно` : null), control ? control.charAt(0).toLocaleUpperCase("ru-RU") + control.slice(1) : null, sku.groupHeight ?? null, verified?.electrical ?? ([sku.power ? `${String(sku.power).replace(".", ",")} кВт` : null, sku.voltage ? `${sku.voltage} В` : null].filter(Boolean).join(" · ") || null), verified?.dimensions ?? "Монтажные размеры — по чертежу исполнения", money(sku.rrp), stockSummary(sku.free)],
  };
}

const labels = ["Группы", "Система бойлеров", "Контроль температуры", "Бойлер", "Управление", "Высота группы", "Мощность и питание", "Габариты", "Цена", "Наличие"];
const rivalRows = (rival: Rival) => [rival.groups, rival.boiler, rival.temperature, rival.steam, rival.control, rival.height, rival.electrical, rival.dimensions, rival.price, "Уточните у продавца"];

// Use the very same drawing axes as the visible table. Other formats require explicit review.
function footprint(name: string, dimensions: string) {
  const parts = dimensions.match(/^(\d+) × \d+ × (\d+(?:,\d+)?) мм \(Ш × В × Г/);
  if (!parts) throw new Error("Check dimensions for " + name);
  return { name, width: Number(parts[1]), depth: Number(parts[2].replace(",", ".")) };
}

export function CompetitorComparison({ checkCounter, question, title, lead, sanremoSlugs, rivals, choice, path, children, published, modified = "2026-11-23" }: { checkCounter?: boolean; question?: string; title: string; lead: string; sanremoSlugs: string[]; rivals: Rival[]; choice: string; path: string; children?: ReactNode; published?: string; modified?: string }) {
  const ours = sanremoSlugs.map(sanremoColumn);
  const pair = [
    "Прошу сравнить два варианта для одной стойки и рассчитать каждый отдельно.",
    ...ours.map(item => item.name + " · код " + item.code),
    "Интересуют наличие, срок поставки, габариты, подключение и стоимость монтажа.",
  ].join("\n");
  const columns = [...ours.map((item) => ({ name: item.name, href: item.href, rows: item.rows })), ...rivals.map((item) => ({ name: item.name, href: item.specUrl, rows: rivalRows(item) }))];
  return <><Header active="/compare" /><Crumbs items={[{ href: "/", label: "Главная" }, { href: "/compare/", label: "Сравнение" }, { label: title }]} />
    <main className="wrap section guide-page competitor-page">
      <header className="competitor-intro">
        <p className="eyebrow">Сравнение для кофейни</p>
        <h1>{title}</h1>
        {question ? (
          <section id="choice-answer" aria-labelledby="choice-question" style={{ marginTop: 24 }}>
            <h2 id="choice-question" style={{ fontSize: "clamp(20px, 2vw, 26px)" }}>{question}</h2>
            <p className="lead">{lead}</p>
            <p>Цены двухгруппных Sanremo — {ours.map(item => (
              <a key={item.code} href={item.href} style={{ display: "inline-flex", alignItems: "center", minHeight: 44, marginRight: 16, textDecoration: "underline", textUnderlineOffset: "4px" }}>{item.name}</a>
            ))}</p>
          </section>
        ) : <><p className="lead">{lead}</p><p>Сравниваем двухгруппные исполнения. Откройте карточку, чтобы выбрать комплектацию.</p></>}
        {checkCounter && <a className="link-arrow" href="#counter-fit">Проверить размеры стойки <ActionArrow /></a>}
      </header>
      <section className="competitor-wide">
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Let keyboard users scroll the wide comparison table horizontally. */}
        <div className="competitor-scroll" role="region" aria-label="Таблица сравнения моделей" tabIndex={0}><table className="data competitor-table"><thead><tr><th>Параметр</th>{columns.map((item) => <th key={item.name}><a href={item.href}>{item.name} <ActionArrow /></a></th>)}</tr></thead><tbody>{labels.map((label, index) => <tr key={label}><th>{label}</th>{columns.map((item) => <td key={item.name}>{item.rows[index] ?? "Нет данных"}</td>)}</tr>)}</tbody></table></div><div className="competitor-mobile">{columns.map((item) => <article key={item.name}><h2><a href={item.href}>{item.name} <ActionArrow /></a></h2><dl>{labels.map((label, index) => item.rows[index] ? <div key={label}><dt>{label}</dt><dd>{item.rows[index]}</dd></div> : null)}</dl></article>)}</div></section>
      {checkCounter && <CounterFit compact={rivals[0].compact} machines={[
        ...rivals.map(item => footprint(item.name, item.dimensions)),
        ...ours.map((item, index) => footprint(item.name, comparisonSpecifications[sanremoSlugs[index]].dimensions)),
      ]} />}
      <section className="competitor-reading"><h2>Как выбрать по задаче</h2><p>{choice}</p>
        {question ? <p>Сверьте <a href="/documents/">монтажный чертёж выбранной версии</a> с планом стойки.</p> : (<p>Для проекта с несколькими сортами сравните управление температурой, для молочного меню — пар и работу бариста в пиковый час. До заказа проверьте питание, место на стойке и сервис в вашем городе. Для планировки используйте <a href="/documents/">монтажный чертёж нужной версии</a>; суммарный объём бойлеров не равен объёму парового бойлера.</p>)}
        {children}
        {!question && <><h2>Сравнение на одинаковом рабочем цикле</h2><p>{sanremoSlugs.includes("cafe-racer") ? "Для оценки мультибойлерной машины задайте два рецепта и повторите серию эспрессо вместе с молочными напитками. Сравните управление температурой и доступ к пару." : sanremoSlugs.includes("d8-pro") ? "Задайте одинаковый температурный рецепт на обеих машинах, затем проверьте второй рецепт. Сопоставьте число перенастроек, доступ к группам и время ожидания." : "Проверьте воспроизводимость запрограммированной порции и серию напитков с молоком. Сравните время ожидания, высоту стакана и место под питчер."} На каждой машине используйте одинаковое зерно, помол и размер порций.</p></>}
        <p><a href="/guide/kofemashina-dlya-kofejni/#shift-acceptance">План контрольной серии</a> · <a href="/prices/#investment-gaps">Разница в бюджете выбранных Sanremo</a></p><h2>Документы для подготовки стойки</h2>
        <ul>{ours.filter(item => item.source).map(item =>
          <li key={item.name}><a href={item.source}>Sanremo {item.name} · документация</a></li>
        )}</ul>
      </section>
      <section className="competitor-reading">
        <h2>Запросить предложение на две группы</h2>
        <p>Запросите два расчёта для сравнения или выберите одну машину. Коды исполнений добавятся в заявку. Укажите город и дату запуска, чтобы обсудить доставку и монтаж.</p>
        <div className="competitor-actions">
          <RequestLink origin="comparison" task={pair} className="btn btn-solid">Получить расчёт обоих вариантов</RequestLink>
          {ours.map(item => <a className="btn" key={item.code}
            href={`/contacts/?model=${encodeURIComponent(item.name)}&sku=${encodeURIComponent(item.code)}#request`}>
            {item.name} · {item.code} <ActionArrow />
          </a>)}
        </div>
      </section>
      <div className="competitor-actions"><a className="btn" href="/choose/">Подобрать другую модель</a><a className="btn" href="/leasing/">Купить в лизинг</a><a className="btn" href="/dealers/">Найти дилера</a></div>
      <nav className="competitor-back"><a href="/guide/#comparisons">Все сравнения марок <ActionArrow /></a></nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleSchema(title, lead, path, { published, modified })) }} />
    </main><Footer /></>;
}
