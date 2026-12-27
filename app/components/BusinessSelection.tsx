import { coreModelVisuals } from "@/lib/core-model-visuals";
import { money, skusOfModel, type Sku } from "@/lib/catalog";
import { compareEditorialSkus, editorialOffer } from "@/lib/editorial-offers";
import { skuProductPath } from "@/lib/product-search";
import { verifiedCoreDimensions } from "@/lib/comparison-specifications";
import { ResponsiveImage } from "./ResponsiveImage";
import { Stock } from "./Bits";
import styles from "./BusinessSelection.module.css";

const core = ["zoe-competition", "d8", "d8-pro", "cafe-racer"];
const routes = {
  zoe: "/products/zoe/zoe-competition/",
  d8: "/products/d8/d8/",
  pro: "/products/d8/d8-pro/",
  racer: "/products/cafe-racer/cafe-racer/",
};

function stockedTwoGroups() {
  return core.flatMap(slug => skusOfModel(slug)).filter(s => s.groups === 2 && s.rrp > 0 && s.free > 0).sort(compareEditorialSkus);
}
function Offer({ sku }: { sku: Sku }) {
  return <div className={styles.offer} data-business-sku={sku.code}>
    <a href={skuProductPath(sku)}>{sku.modelName}{sku.edition && sku.edition !== "Base" ? ` · ${sku.edition}` : ""} · {sku.vendorCode || sku.code}</a>
    <strong>{money(sku.rrp)}</strong><Stock status={sku.availability} free={sku.free} />
  </div>;
}

export function BudgetSelection() {
  const available = stockedTwoGroups();
  const bands = [
    { label: "До 500 тыс. ₽", min: 0, max: 500000, task: "Первая кофейня, пекарня, кофе с собой" },
    { label: "Свыше 500 до 800 тыс. ₽", min: 500000, max: 800000, task: "Растущий поток, выбор управления температурой" },
    { label: "Свыше 800 тыс. ₽", min: 800000, max: Infinity, task: "Открытая стойка, specialty, расширенное управление рецептами" },
  ];
  return <section className={`wrap section-tight ${styles.root}`} id="business-budget" aria-labelledby="business-budget-title">
    <h2 id="business-budget-title">Профессиональные кофемашины по бюджету</h2>
    <p>Цены двухгрупповых исполнений на складе в Москве. Для каждой ценовой группы выбраны наиболее доступные по цене исполнения приоритетных моделей. К стоимости кофемашины отдельно добавьте кофемолку, водоподготовку и монтаж.</p>
    <div className={styles.grid}>{bands.map(band => {
      const matches = available.filter(s => s.rrp > band.min && s.rrp <= band.max);
      const unique = matches.filter((s, index) => matches.findIndex(item => item.model === s.model) === index);
      return <article className={styles.card} key={band.label}><h3>{band.label}</h3><p>{band.task}</p>{unique.length ? unique.map(sku => <Offer key={sku.code} sku={sku} />) : <p>Сейчас нет подходящего исполнения в наличии.</p>}</article>;
    })}</div>
    <p><a href="/guide/oborudovanie-dlya-kofejni/#opening-budget">Рассчитать оборудование для всей кофейни</a> · <a href="/products/">Полный каталог профессиональных кофемашин</a></p>
  </section>;
}

export function CapacityScenarios() {
  const bands = [
    { cups: 50, models: [["Zoe Competition",routes.zoe],["D8 ONE",routes.d8]], task:"Один бариста, спокойная смена. Проверьте очередь у кофемолки и высокие стаканы." },
    { cups: 100, models: [["Zoe Competition",routes.zoe],["D8 2GR",routes.d8]], task:"Сопоставьте параллельный пролив, молоко и выдачу с фактическим пиком." },
    { cups: 200, models: [["D8 2GR",routes.d8],["D8 PRO 2GR",routes.pro]], task:"Два сотрудника: разделите помол, пролив, молоко и выдачу." },
    { cups: 300, models: [["D8 PRO 3GR",routes.pro],["Café Racer",routes.racer]], task:"Сравните три группы и два рабочих места; засеките задержку последнего заказа." },
    { cups: 500, models: [["D8 3GR",routes.d8],["Café Racer 3GR",routes.racer]], task:"Рассчитайте две станции или трёхгрупповую машину с достаточным числом бариста. Проверьте раздельные очереди и резерв оборудования." },
  ];
  return <section id="daily-capacity" className={styles.root} aria-labelledby="daily-capacity-title"><h2 id="daily-capacity-title">Кофемашина для 50–500 чашек в день</h2>
    <p>Пример расчёта: 20% дневных заказов приходятся на пиковый час, половина из них — на 15 минут. Интервал означает необходимый темп всей стойки, а допустимую нагрузку машины определяют пробной серией с вашим меню.</p>
    <div className="solution-table-scroll"><table className="data solution-table"><thead><tr><th>Чашек в день</th><th>Чашек за 15 мин</th><th>Темп выдачи</th><th>Модели для проверки</th><th>Организация работы</th></tr></thead><tbody>{bands.map(b=> <tr key={b.cups}><td data-label="Чашек в день">{b.cups}</td><td data-label="За 15 мин">{b.cups/10}</td><td data-label="Темп выдачи">{900/(b.cups/10)} с/чашку</td><td data-label="Модели">{b.models.map(([name,href],i)=><span key={name}>{i>0?" · ":""}<a href={href}>{name}</a></span>)}</td><td data-label="Организация работы">{b.task}</td></tr>)}</tbody></table></div>
    <p><a href="#peak-load">Рассчитать собственную нагрузку</a> · <a href="#shift-acceptance">Подготовить контрольную серию напитков</a></p>
  </section>;
}

export function ElectricalSelection() {
  const available = stockedTwoGroups();
  const conditions = [
    { name:"Подключение 220–240 В", test:(s:Sku)=>/\b(220|230|240)\b/.test(s.voltage ?? "") },
    { name:"Подключение 380–400 В", test:(s:Sku)=>/\b(380|400)\b/.test(s.voltage ?? "") },
    { name:"Высокая группа для стаканов", test:(s:Sku)=>s.groupHeight==="Высокая" },
  ];
  return <section id="stocked-power-options" className={styles.root} aria-labelledby="stocked-power-title"><h2 id="stocked-power-title">Двухгрупповые кофемашины по подключению и высоте группы</h2><p>Ниже — конкретные артикулы в наличии с паспортным напряжением из каталога. Если указано несколько напряжений, схема подключения зависит от конкретного исполнения. Электрик должен сверить паспорт и требования к линии.</p>
    <div className={styles.grid}>{conditions.map(condition=>{const found=available.filter(condition.test);const rows=found.filter((s,i)=>found.findIndex(x=>x.model===s.model)===i);return <article key={condition.name} className={styles.card}><h3>{condition.name}</h3>{rows.length?rows.map(s=><div key={s.code}><Offer sku={s}/><p className={styles.spec}>{[s.voltage && `${s.voltage} В`,s.power && `${String(s.power).replace('.',',')} кВт`,s.groupHeight && `${s.groupHeight} группа`].filter(Boolean).join(" · ")}</p></div>):<p>Сейчас подходящего исполнения на складе нет.</p>}</article>})}</div><p><a href="#power-choice">Сравнить остальные исполнения по подключению</a></p>
  </section>;
}

const architecture = [
  { name:"Zoe Competition", href:routes.zoe, boxes:["Один бойлер, HX", "Теплообменный контур", "2 группы"], task:"Электронные дозы и таймер; привычное меню, работа с молоком." },
  { name:"D8", href:routes.d8, boxes:["Один бойлер", "Гибридные группы, PID", "Общая температура"], task:"Стандартный температурный режим для всех групп." },
  { name:"D8 PRO", href:routes.pro, boxes:["Один бойлер", "Гибридные группы, PID", "Температура отдельно"], task:"Разные рецепты на соседних группах." },
  { name:"Café Racer", href:routes.racer, boxes:["Паровой бойлер", "Кофейные бойлеры", "PID по группам"], task:"Мультибойлерная specialty-станция с разделением контуров." },
];
export function BoilerArchitecture() {
  return <section id="boiler-architecture" className={styles.root} aria-labelledby="architecture-title"><h2 id="architecture-title">Как устроена настройка температуры у четырёх моделей</h2><p>Сопоставление функциональных узлов и способов управления. У каждой машины проверьте паспорт и точную комплектацию.</p><div className={styles.diagram}>{architecture.map(row=><article key={row.name} className={styles.card}><h3><a href={row.href}>Sanremo {row.name}</a></h3><ol aria-label={`Функциональные узлы ${row.name}`}>{row.boxes.map(box=><li key={box}>{box}</li>)}</ol><p>{row.task}</p></article>)}</div></section>;
}

export function ModelVisual({slug}:{slug:string}) {
  const visual=coreModelVisuals[slug];if(!visual)return null;
  const scenario:Record<string,string>={"zoe-competition":"Zoe для небольшой кофейни с капучино, эспрессо и напитками с собой: проверьте высоту стаканов и доступ к паровым кранам.",d8:"D8 для растущей кофейни: сравните условия смены на одной, двух или трёх группах и подготовьте общий температурный стандарт.","d8-pro":"D8 PRO для сети: сохраните карту настроек температуры по каждой группе, сверяйте артикул и подключение при тиражировании станции.","cafe-racer":"Café Racer для specialty-кофейни: отдельные кофейные и паровой контуры, PID-настройка температуры по группам и электронное предсмачивание. Для открытой стойки проверьте доступ гостям к зоне выдачи, корпус Racing или Naked и свободное место для питчеров."};
  return <section className={`wrap section-tight ${styles.root}`} id="model-in-use"><h2>Рабочее место бариста крупным планом</h2><p>{scenario[slug]}</p><figure className={styles.visual}><ResponsiveImage src={visual.image} alt={visual.caption} width={800} height={450} sizes="(max-width:760px) 100vw, 600px"/><figcaption>{visual.caption}<br/><a href={visual.href}>{visual.link}</a></figcaption></figure></section>;
}

export function BusinessFormats({kind}:{kind:string}) {
  const detail:Record<string,{title:string;lead:string;slugs:string[];links:{href:string;label:string}[]}>={
    "kofejnya":{title:"Выбор кофемашины для малого бизнеса и растущей кофейни",lead:"Zoe Competition — для стандартного меню и компактной стойки. D8 — для смены с единым температурным рецептом. D8 PRO — для двух сортов, Café Racer — для открытой specialty-стойки с раздельными бойлерами.",slugs:core,links:[{href:"/guide/kofemashina-dlya-kofejni/#daily-capacity",label:"Рассчитать 50–500 чашек в день"},{href:"/prices/#business-budget",label:"Сравнить бюджет покупки"}]},
    "professionalnye-kofemashiny":{title:"Подбор профессиональной кофемашины для бизнеса",lead:"Сначала определите число рабочих мест и температурных рецептов. Сравните актуальные исполнения Zoe, D8, D8 PRO и Café Racer по цене, габаритам и подключению.",slugs:core,links:[{href:"/guide/dvuhgruppnaya-kofemashina/#stocked-power-options",label:"Подбор по напряжению и высокой группе"},{href:"/guide/multiboylernaya-kofemashina/#boiler-architecture",label:"Сравнить бойлерные системы"}]},
    "set-kofeen":{title:"Стандарт кофемашины для сети кофеен",lead:"Сохраните одинаковый артикул, напряжение, высоту групп и сценарий настройки по точкам. Для единого рецепта сравните D8, для второго сорта — D8 PRO. При проектировании новых точек сравните размеры и количество машин на складе.",slugs:["d8","d8-pro"],links:[{href:"/cases/coffee-combo/",label:"Проект Coffee Combo"},{href:"/guide/kofemashina-dlya-kofejni/#daily-capacity",label:"Подбор по пиковому потоку"}]},
    "small":{title:"Маленькая кофейня и кофе с собой: две модели для сравнения",lead:"Для постоянного меню начинайте с Zoe Competition, для одного температурного стандарта и увеличения числа рабочих групп — с D8. Для гостевого сорта проверьте D8 PRO. Ширину помещения измеряйте вместе с кофемолкой и зоной выдачи.",slugs:["zoe-competition","d8","d8-pro"],links:[{href:"/solutions/kofe-s-soboj/",label:"Формат кофе с собой"},{href:"/guide/dvuhgruppnaya-kofemashina/#stocked-power-options",label:"Подключение и высокая группа"}]},
  };
  const item=detail[kind];if(!item)return null;
  return <section className={`wrap section-tight ${styles.root}`} id="business-format"><h2>{item.title}</h2><p>{item.lead}</p><div className={styles.grid}>{item.slugs.map(slug=>{const offer=editorialOffer(slug);if(!offer)return null;const dims=verifiedCoreDimensions(slug,offer.sku.groups,offer.sku.groupHeight);return <article className={styles.card} key={slug}><h3>{offer.model.name}</h3><Offer sku={offer.sku}/>{dims&&<p>{dims.w} × {dims.d} мм (Ш × Г)</p>}</article>})}</div><p>{item.links.map((link,index)=><span key={link.href}>{index>0?" · ":""}<a href={link.href}>{link.label}</a></span>)}</p></section>;
}
