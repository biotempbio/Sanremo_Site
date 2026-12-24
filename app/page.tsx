import { ModelCommercialSummary } from "./components/ModelCommercialSummary";
import { BaristaAccessories } from "./components/BaristaAccessories";
import { pageMetadata } from "@/lib/page-metadata";
import type { Metadata } from "next";
import { Header, Footer } from "./components/Chrome";
import { ResponsiveImage } from "./components/ResponsiveImage";
import { CATALOG_LINEUP, catalogModels, familyBySlug, modelPath, money, VOLUME_BANDS } from "@/lib/catalog";
import { sanremoCases } from "@/lib/cases";
import { CaseCard } from "./cases/CaseCard";
import { WorldTeasers } from "./components/WorldTeasers";
import { CardAction } from "./components/ActionArrow";
import { xOneVariants, xOneStockLabel } from "@/lib/x-one";
import { SeoUpgradeBlock } from "./components/SeoUpgrade";

export const metadata: Metadata = pageMetadata("/", {
  title: "Кофемашины Sanremo (Сан Ремо) — официальный дистрибьютор в России",
  description: "Профессиональные кофемашины Sanremo для кофеен, ресторанов и отелей: цены, наличие на складе в Москве, лизинг, сервис и дилеры по всей России.",
});

const tasks = [
  { href: "/choose/", title: "Подобрать по задаче", text: "Формат, поток, меню и рабочая зона" },
  { href: "/products/", title: "Сравнить линейки", text: "Архитектура, группы, управление и цены" },
  { href: "/dealers/", title: "Найти дилера", text: "Поставка и запуск в вашем регионе" },
];

/** Краткие описания линеек для главной. Длинные тексты выгрузки BIO не выводим. */
const lineupDescriptions: Record<string, string> = {
  "zoe-competition": "Две группы и таймер пролива. Корпус шириной 720 мм позволяет заранее рассчитать место для кофемолки.",
  d8: "D8 выпускается с одной, двумя или тремя группами и PID-контролем. В D8 PRO температуру групп можно настраивать раздельно.",
  "f18-sb": "Один бойлер, две или три группы. Для кофейни, где эспрессо и молочные напитки готовят на одном сорте зерна.",
  "f18-mb": "Две или три группы, мультибойлерная система и отдельная настройка температуры для работы с разными рецептами.",
  "cafe-racer": "Две или три группы, бойлеры объёмом 10 или 13 л и несколько вариантов оформления рабочей станции.",
  opera: "Две группы, бойлер объёмом 11,8 л и управление приготовлением для работы с рецептами.",
  you: "Одна группа и компактный корпус. YOU позволяет сохранять профили экстракции и управлять ими во время приготовления.",
};

function TrustIcon({ kind }: { kind: "warranty" | "warehouse" | "leasing" | "service" }) {
  const paths = {
    warranty: <><path d="M12 2.5 20 6v6c0 5-3.2 8-8 9.5C7.2 20 4 17 4 12V6z" /><path d="m8.5 12 2.4 2.4 4.8-4.8" /></>,
    warehouse: <><path d="M3 9 12 4l9 5v11H3z" /><path d="M8 20v-7h8v7M3 9h18" /></>,
    leasing: <><path d="M4 7h14a3 3 0 0 1 3 3v9H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z" /><path d="M4 7V5a2 2 0 0 1 2-2h12M17 14h2" /></>,
    service: <><circle cx="7" cy="7" r="2" /><circle cx="17" cy="7" r="2" /><path d="M3 19v-3a4 4 0 0 1 8 0v3M13 19v-3a4 4 0 0 1 8 0v3" /></>,
  };
  return <svg className="home-trust-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[kind]}</svg>;
}

export default function HomePage() {
  const showcase = [...sanremoCases].sort((a,b) => Number(!!b.page) - Number(!!a.page)).slice(0, 6);
  const lineup = CATALOG_LINEUP.map((line) => {
    const model = catalogModels.find((item) => item.slug === line.slug);
    return model ? { ...line, model, family: familyBySlug(model.family) } : null;
  }).filter((line): line is NonNullable<typeof line> => Boolean(line));

  return <>
    <Header />
    <main>
      <section className="wrap home-hero-native">
        <div className="home-hero-copy-native">
          <p className="eyebrow">Официальный дистрибьютор Sanremo</p>
          <h1>Профессиональные кофемашины Sanremo в России</h1>
          <p className="home-subtitle">От одной до трёх групп</p>
          <p className="lead">Для кофеен, ресторанов и отелей. Выберите кофемашину по числу групп и ширине стойки. Проверьте <a href="/prices/">цены на кофемашины Sanremo и наличие в Москве</a> или рассчитайте доставку в свой город.</p>
          <div className="home-actions"><a className="btn btn-solid" href="/choose/">Подобрать модель</a><a className="btn" href="/products/">Каталог и цены</a></div>
        </div>
        <figure className="home-hero-image">
          <ResponsiveImage src="/photo/home-hero-cafe-racer-v2.jpg" alt="Кофемашина Sanremo в кофейном пространстве" width={1600} height={1067} priority sizes="(max-width: 900px) 100vw, 50vw" />
        </figure>
      </section>
      

      <section className="home-trust" aria-label="Покупка и поддержка Sanremo"><div className="wrap">
        <div><TrustIcon kind="warranty" /><b>Гарантия 12 месяцев</b></div>
        <div><TrustIcon kind="warehouse" /><b>Склад в Москве<br />6–8 недель под заказ</b></div>
        <div><TrustIcon kind="leasing" /><b>Лизинг</b></div>
        <div><TrustIcon kind="service" /><b>Сервис и дилеры<br />по всей России</b></div>
      </div></section>

      <section className="wrap section">
        <div className="sec-head"><div><p className="eyebrow">Начните с задачи</p><h2>Выберите путь к подходящей машине</h2></div><p className="lead">Для одной группы с настройкой профиля пролива посмотрите <a href="/products/you/">Sanremo YOU</a>. Если нужны две или три группы с одним бойлером, подойдёт <a href="/products/f18/f18-sb/">Sanremo F18 SB</a>.</p></div>
        <div className="home-tasks">{tasks.map((task, index) => <a className="home-task" href={task.href} key={task.href}><span>0{index + 1}</span><h3>{task.title}</h3><p>{task.text}</p><CardAction>Открыть</CardAction></a>)}</div>
        <nav className="home-solution-links" aria-label="Кофемашины по формату"><span>Выбор машины:</span><a href="/solutions/professionalnye-kofemashiny/">Профессиональные кофемашины</a><a href="/solutions/kofejnya/">Для кофейни</a><a href="/solutions/restoran/">Для ресторана</a><a href="/solutions/pekarnya/">Для пекарни</a><a href="/solutions/odnogruppnye-kofemashiny/">На одну группу</a><a href="/guide/dvuhgruppnaya-kofemashina/">На две группы</a><a href="/solutions/otel/">Для отеля</a><a href="/solutions/kofe-s-soboj/">Кофе с собой</a><a href="/leasing/">В лизинг</a><a href="/guide/oborudovanie-dlya-kofejni/#opening-budget">Бюджет открытия кофейни</a></nav>
      </section>

      <section className="bg-gray"><div className="wrap section">
        <div className="sec-head"><div><p className="eyebrow">Линейки Sanremo</p><h2>Машины под разные сценарии работы</h2></div><p className="lead">Для кофейни с одним базовым рецептом рассмотрите <a href="/products/zoe/zoe-competition/">Sanremo Zoe Competition</a> и <a href="/products/d8/d8/">Sanremo D8</a>. Для двух сортов с разной температурой — <a href="/products/d8/d8-pro/">Sanremo D8 PRO</a>. Для флагманской открытой стойки — <a href="/products/cafe-racer/">Sanremo Café Racer</a>.</p></div>
        <div className="home-products">{lineup.map(({ label, image, model, family }) => <a className="card home-product-card" href={modelPath(model)} key={model.slug}>
          <span className="home-product-image"><ResponsiveImage src={image} alt={`Sanremo ${label}`} width={960} height={640} sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, 33vw" /></span>
          <span className="card-body"><span className="eyebrow">{family?.tagline ?? "Профессиональная кофемашина"}</span><h3 className="home-product-title">{label}</h3><span className="small">{lineupDescriptions[model.slug]}</span><span className="card-foot"><ModelCommercialSummary slug={model.slug} /><CardAction>Открыть модель</CardAction></span></span>
        </a>)}</div>
      </div></section>

      <section className="wrap section home-xone">
        <div className="sec-head"><div><p className="eyebrow">К кофемашине</p><h2>Кофемолка к вашей кофемашине</h2></div><p className="lead">Три бункера в одной кофемолке: два основных по 1,2 кг для разных сортов эспрессо и фронтальный для третьего зерна.</p></div>
        <div className="home-xone-card"><a href="/products/x-one/" aria-label="Открыть кофемолку Sanremo X-One"><ResponsiveImage src="/photo/official/x-one.webp" alt="Кофемолка Sanremo X-One Nero" width={1536} height={864} sizes="(max-width: 800px) 100vw, 50vw" /></a><div><h3>X-One</h3><p>Три вида зерна без пересыпания: два сорта эспрессо и разовая порция декафа, сезонного лота или фильтра. Зерно взвешивается до помола.</p><div className="home-xone-variants">{xOneVariants.map((variant)=><div key={variant.color}><b>{variant.color}</b><span>{variant.price ? `от ${money(variant.price)}` : "Цена по запросу"}</span><small>{xOneStockLabel(variant)}</small></div>)}</div><a className="btn btn-solid" href="/products/x-one/">Смотреть кофемолку</a></div></div>
      </section>

      <section className="wrap section">
        <div className="sec-head"><div><p className="eyebrow">По числу чашек</p><h2>От первой чашки до высокого потока</h2></div><p className="lead">Подборщик учитывает формат точки, объём напитков и требования к рабочему месту.</p></div>
        <div className="home-volume" aria-label="Диапазоны нагрузки">{VOLUME_BANDS.map((band, index) => <a href={`/products/?flow=${band.id}`} key={band.id}><span>0{index + 1}</span><b>{band.label}</b></a>)}</div>
        <p style={{ marginTop: 20 }}><a href="/guide/">Как выбрать профессиональную кофемашину →</a></p>
      </section>

      <section className="wrap section home-cases">
        <div className="sec-head"><div><p className="eyebrow">Кофейные пространства России</p><h2>Где варят на Sanremo</h2></div><p className="lead">Машины Sanremo на действующих стойках: от городской кофейни до сетевой точки.</p></div>
        <div className="home-cases-grid">{showcase.map((entry) => <CaseCard key={entry.slug} entry={entry} compact />)}</div>
        <p className="home-cases-more"><a className="btn" href="/cases/">Все проекты</a></p>
      </section>

      <BaristaAccessories placement="home" />

      <WorldTeasers />

      <section className="home-service bg-forest"><div className="wrap section"><div><p className="eyebrow">После выбора машины</p><h2>Поставка, сервис и запчасти у официального дистрибьютора</h2></div><div><p className="lead">Компания BIO — официальный дистрибьютор Sanremo в России. Укажите модель и город, чтобы получить предложение на поставку и запуск.</p><div className="home-actions"><a className="btn" href="/contacts/#request">Запросить предложение</a><a className="btn" href="/service/">Сервис и запчасти</a></div></div></div></section>
    <SeoUpgradeBlock path="/" />
      </main>
    <Footer />
  </>;
}
