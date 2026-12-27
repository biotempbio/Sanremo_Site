import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import Image from "next/image";
import { Header, Footer } from "../components/Chrome";
import { Crumbs } from "../components/Bits";
import { CardAction } from "../components/ActionArrow";
import { itemList, jsonLd } from "@/lib/seo";
import { optimizedImage } from "@/lib/responsive-images";
import { officialImageForModel } from "@/lib/catalog";

export const metadata: Metadata = pageMetadata("/guide/", {
  title: "Как выбрать кофемашину Sanremo — гид для бизнеса",
  description: "Гид по выбору кофемашины Sanremo для кофейни и ресторана: поток, группы, бойлеры, питание, цены и сервис. Сравните семь линеек.",
});

const articles = [
  { name: "Экономика кофейни", path: "/guide/ekonomika-kofejni/", summary: "Калькулятор себестоимости чашки, безубыточности, окупаемости и владения машиной за 3 и 5 лет.", image: officialImageForModel("zoe-competition"), alt: "Кофемашина Sanremo Zoe Competition", time: "≈ 7 мин", number: "12" },
  { name: "\u0415\u0436\u0435\u0434\u043d\u0435\u0432\u043d\u0430\u044f \u0447\u0438\u0441\u0442\u043a\u0430 Sanremo D8 \u0438 D8 PRO", path: "/guide/ezhednevnaya-chistka-sanremo-d8/", summary: "\u0427\u0442\u043e \u043e\u0447\u0438\u0449\u0430\u0442\u044c \u043f\u043e\u0441\u043b\u0435 \u0440\u0430\u0431\u043e\u0442\u044b \u0441 \u043f\u0430\u0440\u043e\u043c \u0438 \u043f\u0440\u0438 \u0437\u0430\u043a\u0440\u044b\u0442\u0438\u0438 \u0441\u043c\u0435\u043d\u044b: \u0445\u043e\u043b\u0434\u0435\u0440\u044b, \u043a\u043e\u0440\u0437\u0438\u043d\u044b, \u043a\u043e\u0444\u0435\u0439\u043d\u044b\u0435 \u0433\u0440\u0443\u043f\u043f\u044b \u0438 \u043f\u043e\u0434\u0434\u043e\u043d Sanremo D8 \u0438 D8 PRO.", image: optimizedImage("/photo/official/d8-pro.jpg"), alt: "\u0415\u0436\u0435\u0434\u043d\u0435\u0432\u043d\u0430\u044f \u0447\u0438\u0441\u0442\u043a\u0430 Sanremo D8 \u0438 D8 PRO", time: "≈ 3 мин", number: "11" },
  { name: "Кофемолка для кофейни", path: "/guide/kofemolka-dlya-kofejni/", summary: "Жернова, доза по весу и число сортов: как выбрать кофемолку под свою стойку.", image: "/photo/official/x-one.webp", alt: "Кофемолка Sanremo X-One", time: "≈ 6 мин", number: "01" },
  { name: "Купить, лизинг или аренда", path: "/guide/kupit-lizing-ili-arenda-kofemashiny/", summary: "Сравнение способов покупки и текущие цены моделей Sanremo из каталога.", image: officialImageForModel("f18-sb"), alt: "Кофемашина Sanremo F18", time: "≈ 5 мин", number: "02" },
  { name: "Оборудование для кофейни", path: "/guide/oborudovanie-dlya-kofejni/", summary: "Что поставить на стойку сразу, что добавить позже и как оценить бюджет.", image: officialImageForModel("d8"), alt: "Кофемашина Sanremo D8", time: "≈ 6 мин", number: "03" },
  { name: "Как выбрать для кофейни", path: "/guide/kofemashina-dlya-kofejni/", summary: "Поток, группы, бойлеры, молочное меню и бюджет — от задачи до подходящей версии.", image: officialImageForModel("zoe-competition"), alt: "Кофемашина Sanremo Zoe Competition", time: "≈ 8 мин", number: "04" },
  { name: "Как выбрать для ресторана", path: "/guide/kofemashina-dlya-restorana/", summary: "Как учесть пики заказов, работу нескольких сотрудников и подготовку бара.", image: officialImageForModel("f18-sb"), alt: "Кофемашина Sanremo F18 Single Boiler", time: "≈ 4 мин", number: "05" },
  { name: "Линейки Sanremo", path: "/guide/linejki-sanremo/", summary: "Семь линеек в одной таблице: бойлеры, группы, управление, поток и цены.", image: officialImageForModel("cafe-racer"), alt: "Кофемашина Sanremo Café Racer", time: "≈ 4 мин", number: "06" },
  { name: "Двухгруппная кофемашина", path: "/guide/dvuhgruppnaya-kofemashina/", summary: "Когда нужны две группы и чем отличаются двухгруппные версии Sanremo.", image: officialImageForModel("d8"), alt: "Двухгруппная кофемашина Sanremo D8", time: "≈ 5 мин", number: "07" },
  { name: "Мультибойлерная кофемашина", path: "/guide/multiboylernaya-kofemashina/", summary: "Раздельная температура групп, пар и выбор между гибридом и мультибойлером.", image: officialImageForModel("f18-mb"), alt: "Мультибойлерная кофемашина Sanremo F18 MB", time: "≈ 4 мин", number: "08" },
  { name: "Рожковая или суперавтомат", path: "/guide/rozhkovaya-kofemashina-ili-superavtomat/", summary: "Когда работа бариста помогает продавать кофе дороже и как проверить экономику точки.", image: officialImageForModel("zoe-competition"), alt: "Рожковая кофемашина Sanremo Zoe Competition", time: "≈ 9 мин", number: "09" },
  { name: "Водоподготовка для кофемашины", path: "/guide/vodopodgotovka-dlya-professionalnoy-kofemashiny/", summary: "Где взять пробу воды, как подготовить подключение и что проверить после монтажа.", image: optimizedImage("/photo/official/you.png"), alt: "Кофемашина Sanremo YOU", time: "≈ 3 мин", number: "10" },
];
const comparisons = [
  { name: "Sanremo или Rancilio Classe 5 USB", path: "/compare/sanremo-vs-rancilio-classe-5/", summary: "Zoe Competition, D8 и Classe 5 USB Tall: бойлер, рабочая стойка, управление и питание." },
  { name: "Sanremo или La Marzocco Linea", path: "/compare/sanremo-vs-la-marzocco-linea/", summary: "D8 PRO и F18 MB в сравнении с Linea Classic S и Linea PB. Как различаются нагрев, питание и управление." },
  { name: "Sanremo или Nuova Simonelli Appia Life", path: "/compare/sanremo-vs-nuova-simonelli-appia/", summary: "Zoe Competition, D8 и Appia Life XT на две группы. Сравните размеры, подключение и стоимость." },
  { name: "Sanremo и Carimali", path: "/compare/sanremo-vs-carimali/", summary: "Cento и Bubble рядом с Zoe и D8: управление, подключение и полный комплект." },
  { name: "Sanremo и La Cimbali", path: "/compare/sanremo-vs-la-cimbali/", summary: "M26 SE DT2, Zoe и D8: чем отличаются BE, SE и Compact." },
  { name: "Sanremo и Fiamma", path: "/compare/sanremo-vs-fiamma/", summary: "Caravel 2 CV и Compass 2 SE: PID, размеры и переход к раздельным бойлерам." },
  { name: "Sanremo и Victoria Arduino Eagle One", path: "/compare/sanremo-vs-victoria-arduino-eagle-one/", summary: "F18 MB, Café Racer и Eagle One: нагрев, рабочая стойка и выбор исполнения." },
  { name: "Сравнить линейки Sanremo", path: "/compare/", summary: "Группы, бойлеры, управление, цена и наличие в одной таблице." },
];

export default function GuidePage() {
  return <><Header active="/guide/" /><Crumbs items={[{ href: "/", label: "Главная" }, { label: "Как выбрать" }]} />
    <main className="wrap section guide-page guide-index"><header className="guide-intro"><p className="eyebrow">Как выбрать</p><h1>Как выбрать кофемашину Sanremo</h1>
      <p className="lead">Начните с формата заведения, числа групп или бойлерной системы. В каждой статье — ссылки на модели и доступные версии.</p></header>
      <a className="guide-choose-panel" href="/choose/"><span><small>Начните с вашей задачи</small><strong>Подобрать по задаче</strong><em>Ответьте на несколько вопросов о потоке, меню и рабочей зоне.</em></span><CardAction className="guide-choose-button">Начать подбор</CardAction></a>
      <section id="comparisons" className="guide-comparisons"><div className="sec-head"><div><p className="eyebrow">Выбор между моделями</p><h2>Сравнения моделей</h2></div></div><div className="guide-comparison-grid">{comparisons.map((item) => <a href={item.path} key={item.path}><strong>{item.name}</strong><span>{item.summary}</span><CardAction>Сравнить</CardAction></a>)}</div></section>
      <section id="machine-replacement" className="section-tight">
        <h2>Чем заменить профессиональную кофемашину на две группы?</h2>
        <p>Запишите полное название вашей версии и измерьте свободную столешницу. Сравните число групп, ширину, глубину и точки подключения. До покупки проверьте расположение опор и сервисные зазоры по монтажному чертежу.</p>
        <div className="solution-table-scroll"><table className="data solution-table">
          <thead><tr><th>Текущая машина</th><th>С чем сравнить</th><th>Что проверить</th></tr></thead>
          <tbody>{[
            ["Nuova Simonelli Appia Life XT", "Zoe Competition и D8", "Для одного бленда сравните высоту стакана с Zoe. Если важна общая настройка температуры групп, проверьте D8.", "/compare/sanremo-vs-nuova-simonelli-appia/"],
            ["Nuova Simonelli Aurelia Wave VOL", "D8 PRO", "Глубина возрастёт с 537 до 554 мм. Проверьте запас 17 мм и подключения.", "/products/d8/d8-pro/#workplace-selection"],
            ["Rancilio Classe 5 USB Tall", "Zoe Competition Tall и D8", "Для смены с высокими стаканами сравните высоту под холдером и место под кофемолку.", "/compare/sanremo-vs-rancilio-classe-5/"],
            ["La Cimbali M26 SE DT2", "Zoe Competition и D8", "Уточните, полноразмерная ли у вас машина. Для Compact проверьте чертёж отдельно до выбора замены.", "/compare/sanremo-vs-la-cimbali/"],
            ["La Marzocco Linea Classic S", "D8 PRO", "Если достаточно раздельной температуры групп при одном бойлере, проверьте D8 PRO на двух рецептах.", "/compare/sanremo-vs-la-marzocco-linea/"],
            ["La Marzocco Linea PB", "Café Racer", "Сравните независимый нагрев кофе и пара, доступ к узлам и положение слива.", "/compare/sanremo-vs-la-marzocco-linea/"],
            ["Victoria Arduino Eagle One", "Café Racer", "Для корпуса нужно дополнительно 126 мм глубины", "/compare/sanremo-vs-victoria-arduino-eagle-one/"],
            ["Faema E61 Legend 2GR", "Café Racer 2GR", "Корпус 715 × 540 мм сменит машина 877 × 702 мм. По ширине и глубине нужно ещё по 162 мм.", "/products/cafe-racer/cafe-racer/#workplace-selection"],
          ].map(([old, candidate, check, href])=><tr key={old}><td data-label="Текущая машина">{old}</td><td data-label="С чем сравнить"><a href={href}>{candidate}</a></td><td data-label="Что проверить">{check}</td></tr>)}</tbody>
        </table></div>
        <h3>Что сравнить до демонтажа старой машины?</h3>
        <ol><li>Сопоставьте ширину и глубину по чертежам, затем проверьте расположение ножек, ввод воды, слив и зазоры.</li>
        <li>Запишите напряжение и номинальную мощность с обеих табличек. Попросите монтажника подтвердить подключение на действующей линии.</li>
        <li>Для каждой машины сложите стоимость покупки и монтажа с расходами на обслуживание и электроэнергию за три года. Введите фактическое потребление, стоимость сервиса и срок простоя для каждого варианта.</li></ol>
        <p><a href="/choose/#counter-fit">Сравнить по месту, группам и питанию</a> · <a href="/guide/ekonomika-kofejni/#investment-options">Рассчитать стоимость замены и простоя</a> · <a href="/guide/ekonomika-kofejni/#ownership-comparison">Сравнить расходы на две машины за три года</a></p>
      </section>
      <section className="guide-articles"><div className="sec-head"><div><p className="eyebrow">Разобраться в деталях</p><h2>Статьи и гайды</h2></div></div><div className="guide-index-grid">{articles.map((a) => <a className="guide-index-card" href={a.path} key={a.path}>
        <span className="guide-index-visual"><Image src={a.image ?? ""} alt={a.alt} width={600} height={400} unoptimized /></span>
        <div className="guide-index-meta"><span>{a.number} / ГИД</span><span>{a.time} чтения</span></div>
        <h2>{a.name}</h2><p>{a.summary}</p><CardAction>Читать</CardAction>
      </a>)}</div></section>
      <nav className="guide-index-next" aria-label="Новые материалы по выбору"><a href="/guide/kofemashina-dlya-malenkoj-kofejni/">Кофемашина для маленькой кофейни</a><a href="/guide/novaya-ili-bu-kofemashina/">Новая или б/у кофемашина</a><a href="/solutions/ofis/">Кофемашина для офиса</a></nav>
      <div className="guide-index-next"><p>Уже знаете поток и меню?</p><a className="btn btn-solid" href="/choose/">Перейти к подбору</a></div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(itemList("Гайды по выбору Sanremo", articles)) }} />
    </main><Footer /></>;
}
