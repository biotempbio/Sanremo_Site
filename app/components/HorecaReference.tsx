import { editorialOffer } from "@/lib/editorial-offers";
import { money } from "@/lib/catalog";
import { caseHref, caseModelHref, sanremoCases } from "@/lib/cases";
import { ResponsiveImage } from "./ResponsiveImage";
import { Stock } from "./Bits";
import styles from "./CommercialReference.module.css";

const examples = [
  { slug: "utk-xsai", format: "Кофейня на небольшой стойке", href: "/solutions/kofe-s-soboj/", note: "Эспрессо и авторские напитки; перед открытием проверяют фактическую ширину зоны помола и выдачи." },
  { slug: "coffee-combo", format: "Экспресс-кофейня с несколькими бариста", href: "/solutions/kofejnya/", note: "Три группы и три бариста: распределите пролив, молоко и выдачу между рабочими местами." },
  { slug: "litsey", format: "Кафе с завтраками и выпечкой", href: "/solutions/pekarnya/", note: "Café Racer в открытом зале; оцените очередь за кофе вместе с заказами кухни." },
] as const;

export function HorecaReference() {
  return <section className={`wrap section-tight ${styles.root}`} id="horeca-projects"><h2>Профессиональные кофемашины HoReCa в реальных проектах</h2><p>Три формата кофейных пространств: от небольшой точки на Zoe до трёхгруппной D8 и Café Racer в кафе с кухней.</p><div className={styles.projectGrid}>{examples.map(item => {
    const entry = sanremoCases.find(c => c.slug === item.slug);
    if (!entry) return null;
    return <article key={item.slug} className={styles.project}><a href={caseHref(entry)}><ResponsiveImage src={entry.cover} alt={`${entry.name.value}, ${entry.city.value} — кофейная стойка с Sanremo ${entry.model?.value ?? ""}`} width={720} height={420} sizes="(max-width: 760px) 100vw, 33vw" /></a><div><h3>{item.format}</h3><p>{item.note}</p><a href={caseHref(entry)}>{entry.name.value} — фотографии</a><a href={caseModelHref(entry)}>Sanremo {entry.model?.value}</a><a href={item.href}>Подбор для этого формата</a></div></article>;
  })}</div><p><a href="/solutions/restoran/">Оборудование для ресторана</a> · <a href="/solutions/otel/">Кофейная зона отеля</a> · <a href="/prices/#investment-gaps">Сравнить стоимость оборудования</a></p></section>;
}

const decisions = {
  restoran: { heading: "Два сценария кофейного меню ресторана", choices: [{slug:"zoe-competition",task:"Эспрессо и классические молочные напитки к завтракам и десертам"},{slug:"cafe-racer",task:"Кофейная программа с несколькими рецептами и открытой стойкой"}], detail:"Сопоставьте пиковые заказы кухни и бара; проверьте запас места под чашки для одновременной подачи к столу." },
  otel: { heading: "Выбор профессиональной кофемашины для лобби-бара", choices: [{slug:"zoe-competition",task:"Классический эспрессо и капучино при обслуживании бариста"},{slug:"d8",task:"Единый температурный стандарт и возможность выбрать 2 или 3 группы"}], detail:"Для завтраков и лобби в разных залах измерьте поток отдельно. На самообслуживании сравните суперавтомат." },
  pekarnya: { heading: "Кофемашина для пекарни с кофе с собой", choices: [{slug:"zoe-competition",task:"Повторяющееся меню и высокие стаканы в соответствующем исполнении"},{slug:"d8-pro",task:"Отдельные температуры групп для двух рецептов при работе с разными сортами"}], detail:"Проверьте, можно ли принять следующий заказ, пока готовится молоко, и сравните высоту группы выбранной версии." },
} as const;

export function HorecaDecision({ format }: {format:string}) {
  const info = decisions[format as keyof typeof decisions];
  if (!info) return null;
  return <section className={`wrap section-tight ${styles.root}`} id="horeca-choice"><h2>{info.heading}</h2><p>{info.detail}</p><div className={styles.grid}>{info.choices.map(choice => { const offer=editorialOffer(choice.slug,2); if (!offer) return null; return <article key={choice.slug} className={styles.card}><h3><a href={offer.href}>Sanremo {offer.model.name} · 2 группы</a></h3><p>{choice.task}</p><p><strong>{money(offer.sku.rrp)}</strong> · {offer.sku.vendorCode || offer.sku.code}</p><Stock status={offer.sku.availability} free={offer.sku.free}/></article>; })}</div><p><a href="/guide/kofemashina-dlya-kofejni/#shift-acceptance">Проверить работу на своём меню</a> · <a href="/prices/#investment-gaps">Сравнить бюджет</a></p></section>;
}

export function InvestmentGaps() {
  const offers=["zoe-competition","d8","d8-pro","cafe-racer"].flatMap(slug=>{const offer=editorialOffer(slug,2);return offer&&offer.sku.free>0?[offer]:[]});
  if (offers.length < 2) return <section className={styles.root} id="investment-gaps"><h2>Разница в бюджете двухгрупповых кофемашин</h2><p>Сравните цены всех исполнений ниже. Для сравнения машин со склада требуется наличие как минимум двух моделей.</p></section>;
  const base=offers[0];
  return <section className={styles.root} id="investment-gaps"><h2>Разница в бюджете двухгрупповых кофемашин</h2><p>Сравнение доступных исполнений. Отталкивайтесь от цены {base.model.name}; разница показывает дополнительную сумму покупки самой машины.</p><div className="solution-table-scroll"><table className="data solution-table"><thead><tr><th>Модель и артикул</th><th>Цена</th><th>Разница с {base.model.name}</th><th>Наличие</th></tr></thead><tbody>{offers.map(o=><tr key={o.sku.code}><td data-label="Модель и артикул"><a href={o.href}>{o.model.name} · {o.sku.vendorCode||o.sku.code}</a></td><td data-label="Цена">{money(o.sku.rrp)}</td><td data-label="Разница">{o===base?"Базовая цена":`${o.sku.rrp>=base.sku.rrp?"+":"−"}${money(Math.abs(o.sku.rrp-base.sku.rrp))}`}</td><td data-label="Наличие"><Stock status={o.sku.availability} free={o.sku.free}/></td></tr>)}</tbody></table></div><p><a href="/guide/ekonomika-kofejni/#upgrade-payback">Рассчитать окупаемость дополнительных вложений</a> · <a href="/compare/#commercial-reference">Сопоставить функции и характеристики</a></p></section>;
}
