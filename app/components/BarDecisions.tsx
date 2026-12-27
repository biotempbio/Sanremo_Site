import { Starter, HeatChoice } from "./ShopDecisions";
import { editorialOffer } from "@/lib/editorial-offers";
import { money } from "@/lib/catalog";
import { sanremoCases, caseHref } from "@/lib/cases";
import { ResponsiveImage } from "./ResponsiveImage";
import s from "./BarDecisions.module.css";

const formats: Record<string, [string, string, string, number, string, string]> = {
  "kofe-s-soboj": ["Кофе с собой", "Поставьте самый высокий стакан под установленный холдер. Если стакан приходится наклонять, попробуйте высокую группу. Проверьте и место для весов под стаканом.", "zoe-competition", 2, "Один бариста и мало места", "/guide/kofemashina-dlya-malenkoj-kofejni/"],
  kofejnya: ["Кофейня с одним бариста", "Соберите пробный заказ из двух капучино, латте и эспрессо. Отметьте, на каком этапе бариста отвлекается на кассу. Если обе группы свободны, начните с организации выдачи.", "zoe-competition", 2, "Как проверить утреннюю нагрузку", "/guide/kofemashina-dlya-kofejni/#100-cups"],
  pekarnya: ["Пекарня с утренней очередью", "Проверьте, может ли один сотрудник выдавать выпечку, пока другой работает с паром. Для серии больших латте сравните время взбивания молока и ожидания следующего пролива.", "d8", 2, "План стойки с кофемолкой", "/guide/oborudovanie-dlya-kofejni/#counter"],
  restoran: ["Ресторан с завтраками", "Сравните два заказа по шесть чашек. В первом только эспрессо, во втором четыре капучино и два эспрессо. Засеките время от первого пролива до передачи последней чашки официанту.", "d8", 2, "Выбор машины для ресторана", "/guide/kofemashina-dlya-restorana/"],
  otel: ["Отель с лобби-баром", "В лобби бариста может готовить обычный кофе и декаф при разных температурах. Для шведского стола с самообслуживанием отдельно оцените автоматическую машину.", "d8-pro", 2, "Когда нужен суперавтомат", "/guide/rozhkovaya-kofemashina-ili-superavtomat/"],
  "set-kofeen": ["Сеть кофеен", "Для одного бленда зафиксируйте дозу, выход и температуру. Повторите заказ в двух точках. Если различается время пролива, сначала проверьте помол и воду в каждой точке.", "d8", 2, "Вода и повторяемость рецепта", "/guide/vodopodgotovka-dlya-professionalnoy-kofemashiny/"],
  "odnogruppnye-kofemashiny": ["Маленькая кофейня", "При равномерном потоке попробуйте D8 ONE. Если второй подготовленный рожок регулярно ждёт завершения первого пролива, повторите ту же серию на двух группах.", "d8", 1, "Сравнить с двухгрупповой машиной", "/guide/dvuhgruppnaya-kofemashina/"],
  "professionalnye-kofemashiny": ["Открытый specialty-бар", "Когда бариста одновременно готовят эспрессо на двух сортах и взбивают молоко, сравните раздельные бойлеры Café Racer с гибридными группами D8 PRO. Проверьте оба рецепта в одной серии.", "cafe-racer", 2, "Как устроены бойлеры", "/guide/multiboylernaya-kofemashina/"],
};

export function TrialOrder({ kind }: { kind: string }) {
  const format = formats[kind];
  if (!format) return null;
  const [name, text, slug, groups, more, href] = format;
  const offer = editorialOffer(slug, groups);
  return <section className={`wrap ${s.block}`} id="trial-order">
    <h2>{name} · что проверить на демонстрации</h2>
    <p>{text}</p>
    <div className={s.links}>
      {offer && <a href={offer.href}>{groups === 1 ? "D8 ONE" : offer.model.name} · {groups}GR · {money(offer.sku.rrp)} · {offer.sku.free > 0 ? "в наличии" : "под заказ"}</a>}
      <a href={href}>{more}</a>
    </div>
  </section>;
}

function BarPlan() {
  return <figure className={s.plan}>
    <svg viewBox="0 0 320 116" role="img" aria-label="Пример стойки 1500 мм. Зона помола 300, Zoe Tall 720, зона выдачи 480 миллиметров.">
      <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round">
        <rect x="10" y="12" width="300" height="76" rx="3"/>
        <path d="M70 12v76M214 12v76" strokeDasharray="3 4"/>
        <circle cx="40" cy="45" r="15"/><path d="M36 60v10h8V60"/>
        <rect x="74" y="18" width="136" height="60" rx="6"/><path d="M83 47h118M94 26h96M110 64v8m64-8v8"/>
        {[110,174].map(x=><circle key={x} cx={x} cy="57" r="7"/>)}
        {[239,264,289].map(x=><circle key={x} cx={x} cy="48" r="10"/>)}
      </g>
      <g fill="currentColor" fontSize="12" textAnchor="middle"><text x="40" y="107">300</text><text x="142" y="107">720 мм</text><text x="262" y="107">480</text></g>
    </svg>
    <figcaption>Пример разметки 1 500 мм по ширине. Под помол отведено 300 мм, корпус Zoe Competition Tall 2GR занимает 720 мм, остаётся 480 мм до учёта зазоров. Глубина корпуса — 524 мм.</figcaption>
  </figure>;
}

export function ThermalDiagram() {
  return <figure className={s.plan} id="heat-map">
    <svg viewBox="0 0 320 128" role="img" aria-label="Слева D8 PRO с одним бойлером и гибридными группами. Справа Café Racer с отдельными бойлерами кофе и пара.">
      <g stroke="currentColor" fill="none" strokeWidth="1.6" strokeLinejoin="round">
        <rect x="19" y="29" width="119" height="29" rx="14"/>
        <path d="M45 58v25m65-25v25M160 4v118" />
        <rect x="174" y="29" width="127" height="29" rx="14"/>
        {[206,270].map(x=><rect key={x} x={x-21} y="67" width="42" height="21" rx="8"/>)}
        {[45,110,206,270].map(x=><path key={x} d={`M${x} ${x>160?88:83}v9h-16v8h32v-8h-16`}/>)}
      </g>
      <g fill="currentColor" fontSize="12" textAnchor="middle"><text x="78" y="17">D8 PRO</text><text x="239" y="17">Café Racer</text>
      <text x="78" y="48">Один бойлер</text><text x="238" y="48">Паровой бойлер</text>
      <text x="206" y="81">Кофе</text><text x="270" y="81">Кофе</text>
      <text x="78" y="119">Гибридные группы</text><text x="238" y="119">Кофейные бойлеры</text></g>
    </svg>
    <figcaption>Принцип нагрева для двух групп. В D8 PRO температуру задают для каждой гибридной группы при одном бойлере. В Café Racer кофе и пар нагреваются в отдельных бойлерах.</figcaption>
  </figure>;
}

export function ModelChoice({ slug }: { slug: string }) {
  const base = editorialOffer("d8", 2);
  const pro = editorialOffer("d8-pro", 2);
  const zoe = editorialOffer("zoe-competition", 2);
  if (slug === "zoe-competition") return <section className={s.block} id="first-counter">
    <h3>Сколько места оставить под первую кофемашину?</h3>
    <BarPlan />
    <Starter />
    <p>Если помол или выдача занимают больше места, сравните <a href="/products/zoe/zoe-compact/">Zoe Compact</a>. Для кофе с собой примерьте свой стакан с весами под холдером.</p>
    {zoe && zoe.sku.free > 0 && zoe.sku.rrp <= 500000 && <p>При бюджете 500 000 ₽ после покупки <a href={zoe.href}>Zoe Competition 2GR за {money(zoe.sku.rrp)}</a> остаётся {money(500000-zoe.sku.rrp)}. <a href="/guide/oborudovanie-dlya-kofejni/#opening-budget">Проверить смету помола, воды и монтажа</a></p>}
  </section>;
  if (slug === "d8") return <section className={s.block} id="queue-test">
    <h3>Как заменить старую кофемашину без переделки стойки?</h3>
    <p>Запишите число групп, ширину и глубину корпуса прежней машины. На плане отметьте опоры, выводы воды и слива. Для D8 на две группы нужен корпус 808 × 555 мм по столешнице, для трёх групп — 1 036 × 555 мм. Отдельно оставьте монтажные зазоры.</p>
    <div className={s.links}><a href="/choose/#counter-fit">Проверить место и питание</a><a href="/guide/#machine-replacement">Выбрать замену своей модели</a></div>
    <h3>Что изменится при переходе с D8 ONE на две или три группы?</h3>
    <p>На D8 ONE второй эспрессо ждёт окончания первого пролива. На D8 2GR два пролива могут идти одновременно. На D8 3GR появляется третье место, а корпус становится шире на 228 мм по сравнению с 2GR.</p>
    <p>Засеките ожидание на трёх этапах — помол, пролив, молоко. Если за 15 минут из 20 заказов шесть ждали помола и только один ждал группу, сначала проверьте работу кофемолки. <a href="/cases/coffee-combo/">Как три бариста работают на D8</a></p>
  </section>;
  if (slug === "d8-pro") return <section className={s.block} id="recipe-premium">
    <h3>Когда стоит доплачивать за D8 PRO?</h3>
    <ThermalDiagram />
    <HeatChoice />
    {base && pro && base.sku.free > 0 && pro.sku.free > 0 && pro.sku.rrp > base.sku.rrp &&
      <p>Среди доступных двухгрупповых исполнений разница между <a href={base.href}>D8 за {money(base.sku.rrp)}</a> и <a href={pro.href}>D8 PRO за {money(pro.sku.rrp)}</a> составляет {money(pro.sku.rrp-base.sku.rrp)}. Сравните комплектации по артикулу и <a href="/guide/ekonomika-kofejni/#investment-options">расходы на чашку</a>.</p>}
  </section>;
  if (slug !== "cafe-racer") return null;
  return <section className={s.block} id="open-counter">
    <h3>Как выглядит Café Racer в открытом баре?</h3>
    <p>Для specialty-кофейни проверьте обзор со стороны гостя и место для работы питчером. В премиальном ресторане проверьте ещё и маршрут официанта от стойки до зала.</p>
    <div className={s.gallery}>{["litsey", "sedelice", "bistro-9-18", "zatsepi-krasnodar-1", "zatsepi-krasnodar-2", "notik"].map(key=>{
      const c=sanremoCases.find(item=>item.slug===key);
      if(!c) return null;
      return <a key={key} href={caseHref(c)}><ResponsiveImage src={c.cover} width={480} height={320} sizes="(max-width:640px) 90vw, 25vw" alt={c.photos.find(p=>p.value===c.cover)?.alt||`Café Racer в интерьере ${c.name.value}`} /><strong>{c.name.value}</strong><span style={{display:"block",fontSize:15,lineHeight:1.5}}>{c.city.value} · {c.format.value} · {c.model?.value}{c.groups && " · "+c.groups.value+" гр."}</span></a>;
    })}</div>
    <p>Для светлого зала посмотрите «Нотик», для бара с выпечкой — SeDelice. В двух кофейнях Краснодара можно сравнить отделку Renegade и прозрачные боковые панели.</p>
    <a href="#racer-finishes">Сравнить Racing, Naked и Full White</a>
  </section>;
}
