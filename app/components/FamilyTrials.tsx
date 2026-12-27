import { caseHref, casesForFamily } from "@/lib/cases";
import { cafeRacerLeadCode, editorialOffer } from "@/lib/editorial-offers";
import { ResponsiveImage } from "./ResponsiveImage";
import ZoeCupFit from "./ZoeCupFit";
import ZoeGrinderSpace from "./ZoeGrinderSpace";
import s from "./FamilyTrials.module.css";

function ZoeTrial() {
  return <section id="zoe-cup-fit" className={`wrap section-tight ${s.block}`}>
    <h2>Поместится ли стакан на весах под рожком Zoe?</h2>
    <p>Измерьте расстояние от решётки до нижней точки носика установленного холдера. Вычтите высоту стакана, весов и подставки. Если меряете от верха подставки, не вычитайте её второй раз.</p>
    <div className={s.pair}>
      <div className={s.sketch}>
        <svg viewBox="0 0 150 176" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M16 8h70v14H16zm14 14v8h12v-8m19 0v8h12v-8m13-8h40M24 46h55l-7 79H31zM16 131h70v13H16zm-4 19h78v8H12zm-6 11h91"/>
          <path d="M91 30h42m-30 131h30M119 30v131m-6-125 6-6 6 6m-12 119 6 6 6-6"/>
          <text x="128" y="100" stroke="none" fill="currentColor" fontSize="16">A</text>
        </svg>
        <div>
          <h3>Просвет A по чертежу Zoe</h3>
          <p>У Standard — 85 мм, у Tall — 149 мм. Проверьте исполнение своей машины. Само название Compact не определяет просвет.</p>
          <a href="/documents/zoe-competition/81003016-zoe-ru.pdf#page=19">Размеры Zoe, стр. 19</a>
        </div>
      </div>
      <ZoeCupFit />
    </div>
    <p>Пример для Tall. Стакан 120 мм на весах 20 мм оставляет 9 мм свободного места. Если добавить подставку 10 мм, стакан уже на 1 мм выше просвета.</p>
  </section>;
}

function D8Trial() {
  const rows = [
    [1, "Бариста ждёт помол или готовит молоко", "Вторая порция готова к проливу, когда первая группа уже свободна. Начните с одной группы и проверьте время на помол и взбивание.", "Открыть D8 ONE"],
    [2, "Готовый рожок ждёт свободную группу", "Кофе для второго напитка уже в рожке, а первая порция ещё проливается. На двух группах можно запустить оба пролива с небольшим интервалом.", "Открыть D8 на две группы"],
  ] as const;
  return <section id="d8-one-barista" className={`wrap section-tight ${s.block}`}>
    <h2>Сколько групп нужно одному бариста?</h2>
    <p>Приготовьте подряд эспрессо, капучино и американо на одном сорте зерна. Для каждого заказа запишите время готовности рожка и время начала пролива. Сравните паузы и отметьте их причину.</p>
    <div className={s.pair}>
      {rows.map(([groups, title, note, link]) => {
        const item = editorialOffer("d8", groups);
        return <div className={s.panel} key={groups}>
          <h3>{title}</h3><p>{note}</p>
          {item && <a href={item.href}>{link} · {item.sku.vendorCode || item.sku.code}</a>}
        </div>;
      })}
    </div>
    <p>Если рожок готов, но бариста занят выдачей, запишите эту паузу отдельно. Вторая группа её не сократит.</p>
  </section>;
}

const studies = [
  { slug: "litsey", photo: "/litsey/04.webp", x: "68%", y: "65%", mark: "Пар", note: "Справа от групп видна паровая трубка. Примерьте питчер в рабочем положении и проверьте, не задевает ли рука соседний рожок." },
  { slug: "notik", photo: "/notik/photo-2.webp", x: "20%", y: "51%", mark: "Обзор", note: "Из зала видна задняя панель машины. Примерьте выдачу справа от машины со стороны гостя. Проверьте, видит ли он бариста и удобно ли забрать напиток." },
];

function RacerComparison() {
  const pro = editorialOffer("d8-pro", 2);
  const racer = editorialOffer("cafe-racer", 2, cafeRacerLeadCode);
  return <section id="racer-or-pro" className={`wrap section-tight ${s.block}`}>
    <h2>Когда для specialty-кофейни стоит выбрать Café Racer вместо D8 PRO?</h2>
    <p>Для двух сортов с разными температурами достаточно D8 PRO. Рассмотрите Café Racer, если во время пролива бариста часто взбивает молоко и вам нужен отдельный бойлер для пара.</p>
    <div className={s.pair}>
      <div className={s.panel}>
        <h3>D8 PRO · две группы</h3>
        <p>Один бойлер, две гибридные группы с независимой настройкой температуры. Приготовьте эспрессо на гостевом зерне и капучино на основной смеси одновременно. Замерьте, когда готовы обе чашки.</p>
        <p>Корпус шириной 807 мм и глубиной 554 мм. На стойке глубиной 600 мм останется 46 мм до учёта зазоров и подключения.</p>
        <a href={pro?.href ?? "/products/d8/d8-pro/"}>Посмотреть D8 PRO 2GR</a>
      </div>
      <div className={s.panel}>
        <h3>Café Racer · две группы</h3>
        <p>У мультибойлерной Café Racer вода для эспрессо нагревается отдельно от парового бойлера. Повторите тот же заказ с теми же рецептами и объёмом молока. Проверьте, сократилась ли пауза между взбиваниями в серии заказов.</p>
        <p>Корпус шириной 877 мм и глубиной 702 мм. Если машина должна целиком помещаться на столешнице глубиной 600 мм, не хватит 102 мм даже без зазоров.</p>
        <a href={racer?.href ?? "/products/cafe-racer/cafe-racer/"}>Посмотреть Café Racer 2GR</a>
      </div>
    </div>
    <p>Если напитки задерживаются на помоле или выдаче, переход на отдельный паровой бойлер эту задержку не устранит.</p>
    <a href="/choose/#counter-fit">Проверить размеры и питание на своей стойке</a>
  </section>;
}

function RacerTrial() {
  const cases = casesForFamily("cafe-racer");
  return <section id="racer-bar-tour" className={`wrap section-tight ${s.block}`}>
    <h2>Как разместить Café Racer в открытом specialty-баре?</h2>
    <div className={s.pair}>
      {studies.map(sample => {
        const item = cases.find(entry => entry.slug === sample.slug);
        const shot = item?.photos.find(photo => photo.value.endsWith(sample.photo));
        if (!item || !shot) return null;
        return <article key={sample.slug} className={s.story}>
          <div className={s.photo}>
            <ResponsiveImage src={shot.value} alt={shot.alt || item.name.value} width={600} height={800} sizes="(max-width: 520px) 74vw, 210px" />
            <span style={{ left: sample.x, top: sample.y }}>{sample.mark}</span>
            {sample.slug === "notik" && <span style={{ left: "69%", top: "59%" }}>Пример выдачи</span>}
          </div>
          <div><h3>{item.name.value}</h3><p>{sample.note}</p><a href={caseHref(item)}>Смотреть проект · {item.city.value}</a></div>
        </article>;
      })}
    </div>
    <h3>Как сравнить предсмачивание на одном зерне?</h3>
    <p>Сварите две порции на одной группе при одинаковых дозе, помоле, температуре и массе эспрессо в чашке. Во второй порции измените только длительность предсмачивания. Запишите время пролива и сравните вкус после остывания обеих чашек до одной температуры.</p>
    <a href="/products/cafe-racer/cafe-racer/">Сравнить исполнения Café Racer</a>
  </section>;
}

export default function FamilyTrials({ family }: { family: string }) {
  if (family === "zoe") {
    const compact = editorialOffer("zoe-compact", 2);
    const competition = editorialOffer("zoe-competition", 2);
    return <>
      <ZoeGrinderSpace compact={compact?.href ?? "/products/zoe/zoe-compact/"}
        competition={competition?.sku.groupHeight === "Высокая" ? competition.href : "/products/zoe/zoe-competition/"} />
      <ZoeTrial />
    </>;
  }
  if (family === "d8") return <D8Trial />;
  if (family === "cafe-racer") return <><RacerComparison /><RacerTrial /></>;
  return null;
}
